import "server-only";
import Razorpay from "razorpay";
import { and, eq } from "drizzle-orm";
import { getDb, schema } from "@/lib/db";
import type { Interval, PaidPlan } from "./config";

export function razorpayEnabled(email: string): boolean {
  const testers = (process.env.RAZORPAY_CHECKOUT_TESTERS ?? "").split(",").map((s) => s.trim().toLowerCase()).filter(Boolean);
  return Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET && process.env.RAZORPAY_WEBHOOK_SECRET &&
    ["STARTER_MONTHLY", "STARTER_YEARLY", "PRO_MONTHLY", "PRO_YEARLY"].every((p) => process.env["RAZORPAY_PLAN_" + p]) &&
    (!testers.length || testers.includes(email.toLowerCase())));
}

export function razorpayClient() {
  if (!process.env.RAZORPAY_KEY_ID || !process.env.RAZORPAY_KEY_SECRET) throw new Error("Razorpay is unavailable.");
  return new Razorpay({ key_id: process.env.RAZORPAY_KEY_ID, key_secret: process.env.RAZORPAY_KEY_SECRET });
}

export function planId(plan: PaidPlan, interval: Interval): string {
  const id = process.env[`RAZORPAY_PLAN_${plan.toUpperCase()}_${interval.toUpperCase()}`];
  if (!id?.startsWith("plan_")) throw new Error("Razorpay plan is unavailable.");
  return id;
}

export async function razorpayQuote(plan: PaidPlan, interval: Interval) {
  const id = planId(plan, interval);
  const quote = await razorpayClient().plans.fetch(id);
  const amount = Number(quote.item.amount);
  if (!["INR", "USD", "EUR", "GBP"].includes(quote.item.currency) || !Number.isSafeInteger(amount) || amount < 100 ||
      quote.period !== (interval === "monthly" ? "monthly" : "yearly") || Number(quote.interval) !== 1) {
    throw new Error("Razorpay plan configuration is invalid.");
  }
  return { plan, interval, providerPlanId: id, amount, currency: quote.item.currency };
}

/** Locks the site across all server instances, including creation, reconciliation and cancellation. */
export async function createRazorpaySubscription(userId: string, siteId: string, plan: PaidPlan, interval: Interval) {
  const quote = await razorpayQuote(plan, interval);
  let createdId: string | null = null;
  try {
    return await getDb().transaction(async (tx) => {
    const [site] = await tx.select().from(schema.site).where(and(eq(schema.site.id, siteId), eq(schema.site.userId, userId))).for("update");
    if (!site) throw new Error("Website could not be found.");
    if (site.paddleSubscriptionId || (site.plan !== "free" && (!site.planUntil || site.planUntil > new Date()))) {
      throw new Error("Manage the current paid plan before starting another subscription.");
    }
    const [existing] = await tx.select().from(schema.razorpaySubscription).where(eq(schema.razorpaySubscription.siteId, siteId));
    const client = razorpayClient();
    if (existing) {
      const current = await client.subscriptions.fetch(existing.subscriptionId);
      if (!["cancelled", "completed", "expired"].includes(current.status)) {
        if (current.status === "created" && existing.plan === plan && existing.interval === interval && existing.amount === quote.amount && existing.currency === quote.currency) {
          return { ...quote, subscription_id: existing.subscriptionId, key_id: process.env.RAZORPAY_KEY_ID! };
        }
        throw new Error("Cancel the current Razorpay subscription before choosing another plan.");
      }
    }
    // Notes allow support to find orphaned subscriptions if the database commit fails.
    const subscription = await client.subscriptions.create({
      plan_id: quote.providerPlanId, quantity: 1, total_count: interval === "monthly" ? 120 : 10,
      customer_notify: 1, notes: { siteId, userId },
    });
    createdId = subscription.id;
    const values = { siteId, subscriptionId: subscription.id, plan, interval, providerPlanId: quote.providerPlanId,
      amount: quote.amount, currency: quote.currency, status: subscription.status, paidUntil: null, updatedAt: new Date() };
    await tx.insert(schema.razorpaySubscription).values(values).onConflictDoUpdate({ target: schema.razorpaySubscription.siteId, set: values });
    return { ...quote, subscription_id: subscription.id, key_id: process.env.RAZORPAY_KEY_ID! };
  });
  } catch (error) {
    if (createdId) await razorpayClient().subscriptions.cancel(createdId, false).catch(() => {
      console.error("Unbound Razorpay subscription requires reconciliation", createdId);
    });
    throw error;
  }
}

/** Fetches canonical provider state under the site lock, so webhook order cannot roll access back. */
export async function reconcileRazorpay(subscriptionId: string) {
  const [binding] = await getDb().select().from(schema.razorpaySubscription).where(eq(schema.razorpaySubscription.subscriptionId, subscriptionId));
  if (!binding) return false;
  await getDb().transaction(async (tx) => {
    const [site] = await tx.select().from(schema.site).where(eq(schema.site.id, binding.siteId)).for("update");
    if (!site) return;
    const [current] = await tx.select().from(schema.razorpaySubscription).where(eq(schema.razorpaySubscription.siteId, site.id));
    if (current?.subscriptionId !== subscriptionId) return;
    const subscription = await razorpayClient().subscriptions.fetch(subscriptionId);
    if (subscription.plan_id !== current.providerPlanId) throw new Error("Subscription plan does not match.");
    const invoices = await razorpayClient().invoices.all({ subscription_id: subscriptionId, count: 10 });
    const end = Math.max(0, ...invoices.items.filter((invoice) => invoice.status === "paid" &&
      invoice.currency === current.currency && Number(invoice.amount_paid) === current.amount)
      .map((invoice) => Number(invoice.billing_end) || 0));
    const until = Number.isSafeInteger(end) && end > 0 ? new Date(end * 1000) : current.paidUntil;
    const paidUntil = until && (!current.paidUntil || until > current.paidUntil) ? until : current.paidUntil;
    await tx.update(schema.razorpaySubscription).set({ status: subscription.status, paidUntil, updatedAt: new Date() })
      .where(eq(schema.razorpaySubscription.siteId, site.id));
    // Access comes from completed paid cycles, including the remainder after cancellation.
    if (!site.paddleSubscriptionId && paidUntil) {
      await tx.update(schema.site).set({ plan: paidUntil > new Date() ? current.plan : "free", planUntil: paidUntil, updatedAt: new Date() })
        .where(eq(schema.site.id, site.id));
    }
  });
  return true;
}

export async function razorpayBinding(siteId: string) {
  const [row] = await getDb().select().from(schema.razorpaySubscription).where(eq(schema.razorpaySubscription.siteId, siteId));
  return row ?? null;
}

export async function cancelRazorpay(userId: string, siteId: string) {
  await getDb().transaction(async (tx) => {
    const [site] = await tx.select().from(schema.site).where(and(eq(schema.site.id, siteId), eq(schema.site.userId, userId))).for("update");
    if (!site) throw new Error("Website could not be found.");
    const [binding] = await tx.select().from(schema.razorpaySubscription).where(eq(schema.razorpaySubscription.siteId, siteId));
    if (!binding) throw new Error("Subscription could not be found.");
    const current = await razorpayClient().subscriptions.fetch(binding.subscriptionId);
    // Immediate cancellation stops future charges; paidUntil preserves the paid access period.
    if (!["cancelled", "completed", "expired"].includes(current.status)) await razorpayClient().subscriptions.cancel(binding.subscriptionId, false);
  });
  const binding = await razorpayBinding(siteId);
  if (binding) await reconcileRazorpay(binding.subscriptionId);
}

export async function assertNoRazorpayRenewal(siteId: string) {
  const binding = await razorpayBinding(siteId);
  if (!binding) return;
  const current = await razorpayClient().subscriptions.fetch(binding.subscriptionId);
  if (!["cancelled", "completed", "expired"].includes(current.status)) throw new Error("Cancel Razorpay billing from this website's plan page before deleting.");
}
