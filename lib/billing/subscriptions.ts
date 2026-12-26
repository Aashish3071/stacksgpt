import "server-only";
import { and, eq, gt, inArray, isNotNull, lt } from "drizzle-orm";
import { getDb, schema } from "@/lib/db";
import { env } from "@/lib/env";
import { alertError } from "@/lib/monitoring/alert";
import type { SiteRecord } from "@/lib/sites/store";
import type { Interval, PaidPlan, PlanIntent } from "./intent";
import { firstCharge, orderAmount, paidUntil as periodEnd, timeLeft } from "./razorpay";
import { createSubscription, getSubscription, stopSubscription, type RazorpaySubscriptionEntity } from "./razorpay-api";
import { paymentFailedEmail } from "./reminders";
import { send } from "./reminders-run";

/**
 * Plans in India that renew by themselves, through Razorpay Subscriptions.
 *
 * plan_until stays the one truth about what is paid: each charge moves it to
 * the end of the period that was paid, and the plan ends by itself (plus the
 * grace days) when no charge follows. So cancelling stops the subscription at
 * Razorpay at once and leaves plan_until alone: the owner keeps what they
 * paid for.
 *
 * Changing plan or billing period is always a new subscription, because
 * Razorpay cannot change one paid by UPI. Its first charge waits until the
 * time already paid for (converted to the new plan) is over, and the old one
 * is stopped once the new one is approved.
 */

type Row = typeof schema.razorpaySubscription.$inferSelect;
const subs = schema.razorpaySubscription;
const DAY = 86_400_000;

const asPlan = (row: Row): PaidPlan => (row.plan === "pro" ? "pro" : "starter");
const asInterval = (row: Row): Interval => (row.interval === "yearly" ? "yearly" : "monthly");

export async function getSubscriptionRow(id: string): Promise<Row | null> {
  const [row] = await getDb().select().from(subs).where(eq(subs.id, id)).limit(1);
  return row ?? null;
}

export type Renewal = { plan: PaidPlan; interval: Interval; rupees: number; next: Date | null; failing: boolean };

/** What renews each of these sites, by site id. */
export async function renewals(sites: Pick<SiteRecord, "id" | "razorpaySubscriptionId">[]): Promise<Map<string, Renewal>> {
  const ids = sites.map((s) => s.razorpaySubscriptionId).filter((id): id is string => Boolean(id));
  if (!ids.length) return new Map();
  const rows = await getDb().select().from(subs).where(inArray(subs.id, ids));
  const byId = new Map(rows.map((r) => [r.id, r]));
  return new Map(
    sites.flatMap((s) => {
      const row = s.razorpaySubscriptionId ? byId.get(s.razorpaySubscriptionId) : undefined;
      return row ? [[s.id, { plan: asPlan(row), interval: asInterval(row), rupees: row.amount / 100, next: row.paidUntil, failing: row.status === "pending" }] as const] : [];
    }),
  );
}

/** Makes the subscription checkout opens with. Nothing changes on the site until the owner approves it. */
export async function startSubscription(site: SiteRecord, userId: string, intent: PlanIntent, now = new Date()): Promise<{ id: string; startAt: Date | null }> {
  const { plan, interval } = intent;
  const startAt = firstCharge(timeLeft({ plan: site.plan.id, planUntil: site.planUntil }, plan, now), now);
  const made = await createSubscription({ plan, interval, startAt, notes: { siteId: site.id, plan, interval } });
  await getDb().insert(subs).values({ id: made.id, siteId: site.id, userId, plan, interval, amount: orderAmount(plan, interval), startAt });
  return { id: made.id, startAt };
}

/** Stops a subscription at Razorpay. If that fails it stays "ending" and the daily job tries again. */
async function stop(id: string): Promise<void> {
  try {
    await stopSubscription(id);
    await getDb().update(subs).set({ status: "ended" }).where(eq(subs.id, id));
  } catch (error) {
    await alertError("payments", error, `Razorpay subscription ${id} could not be stopped yet and may still charge`);
  }
}

/** A charge we should not keep, or cannot place: it needs a person. */
async function needsRefund(row: Row, paymentId: string | undefined, why: string) {
  await alertError("payments", why, `Razorpay subscription ${row.id}, payment ${paymentId ?? "unknown"}: refund it in the Razorpay dashboard`);
}

/**
 * Puts an approved subscription on its site: at its first payment
 * (`paidTo` is the end of that period), or, when the first charge is still
 * to come, on approval. Later calls for the same subscription only move the
 * paid time on. The browser's verify call and the webhook both end up here,
 * in either order.
 */
export async function activate(id: string, paid: { to: Date; count: number; paymentId?: string } | null, now = new Date()): Promise<void> {
  const done = await getDb().transaction(async (tx) => {
    const [row] = await tx.select().from(subs).where(eq(subs.id, id)).for("update");
    if (!row) return null;
    const [site] = row.siteId ? await tx.select().from(schema.site).where(eq(schema.site.id, row.siteId)).for("update") : [];

    if (!row.attachedAt) {
      const to = paid?.to ?? row.startAt;
      if (!to) return null;
      if (!site) {
        await tx.update(subs).set({ status: "ending", attachedAt: now }).where(eq(subs.id, id));
        return { row, stop: id, refund: paid ? "Paid for a website that has been deleted" : null };
      }
      // Paid time the site has that the first charge does not wait for.
      const covered = paid ? 0 : to.getTime() - now.getTime();
      const bonus = Math.max(0, Math.round((timeLeft(site, asPlan(row), now) - covered) / 1000));
      const old = site.razorpaySubscriptionId && site.razorpaySubscriptionId !== id ? site.razorpaySubscriptionId : null;
      if (old) await tx.update(subs).set({ status: "ending" }).where(eq(subs.id, old));
      await tx.update(subs).set({ status: "active", attachedAt: now, paidUntil: to, bonusSeconds: bonus, paidCount: paid?.count ?? 0 }).where(eq(subs.id, id));
      // Going from a paid year to monthly Starter: the own domain that came with the year stays until the year ends.
      const yearLeft = row.plan === "starter" && row.interval !== "yearly" && site.plan === "starter" && site.planInterval === "yearly" && site.planUntil && site.planUntil > now;
      await tx
        .update(schema.site)
        .set({ plan: row.plan, planInterval: row.interval, planUntil: new Date(to.getTime() + bonus * 1000), razorpaySubscriptionId: id, billingEventAt: now, ...(yearLeft ? { domainUntil: site.planUntil } : {}) })
        .where(eq(schema.site.id, site.id));
      return { row, stop: old, refund: null };
    }

    if (!paid || (row.paidUntil && paid.to <= row.paidUntil)) {
      // Seen before. A count from the webhook still replaces verify's.
      if (paid) await tx.update(subs).set({ paidCount: Math.max(row.paidCount, paid.count) }).where(eq(subs.id, id));
      return null;
    }
    // The two ways of counting the first period can differ by hours: not a new charge.
    const news = paid.count > row.paidCount;
    await tx.update(subs).set({ paidUntil: paid.to, paidCount: Math.max(row.paidCount, paid.count), ...(row.status === "pending" ? { status: "active" } : {}) }).where(eq(subs.id, id));
    if (site?.razorpaySubscriptionId === id) {
      await tx.update(schema.site).set({ planUntil: new Date(paid.to.getTime() + row.bonusSeconds * 1000), billingEventAt: now }).where(eq(schema.site.id, site.id));
      return null;
    }
    return news ? { row, stop: null, refund: "Charged after the subscription was cancelled or replaced" } : null;
  });
  if (done?.stop) await stop(done.stop);
  if (done?.refund) await needsRefund(done.row, paid?.paymentId, done.refund);
}

/**
 * Asks Razorpay itself about a subscription that is not on its site yet, and
 * puts it there when it has been paid (or approved, when the first charge
 * comes later). Our own signed-in call to Razorpay is the proof, so this
 * needs neither the browser's signature nor the webhook. Returns whether the
 * subscription is on its site.
 */
export async function confirmSubscription(id: string, now = new Date()): Promise<boolean> {
  const row = await getSubscriptionRow(id);
  if (!row) return false;
  if (row.attachedAt || row.status !== "created") return Boolean(row.attachedAt);
  const entity = await getSubscription(id);
  const count = entity.paid_count ?? 0;
  if (["cancelled", "completed", "expired"].includes(entity.status)) {
    await getDb().update(subs).set({ status: "ended" }).where(and(eq(subs.id, id), eq(subs.status, "created")));
    if (count > 0) await alertError("payments", `Paid, but ${entity.status} before the plan was switched on`, `Razorpay subscription ${id}: check whether to refund it`);
    return false;
  }
  if (count > 0) await applySubscriptionEvent("subscription.charged", entity, undefined, now);
  else if (row.startAt && ["authenticated", "active"].includes(entity.status)) await activate(id, null, now);
  else return false;
  return Boolean((await getSubscriptionRow(id))?.attachedAt);
}

/**
 * Before the plan pages load: switches on what this owner has paid for but
 * neither the browser nor the webhook has reported. Only looks at checkouts
 * of the last two days that are still open, and never holds the page up for
 * long; the daily job looks further back. Returns the websites it switched on.
 */
export async function catchUpSubscriptions(userId: string, now = new Date()): Promise<string[]> {
  const look = async () => {
    const open = await getDb()
      .select({ id: subs.id, siteId: subs.siteId })
      .from(subs)
      .where(and(eq(subs.userId, userId), eq(subs.status, "created"), gt(subs.createdAt, new Date(now.getTime() - 2 * DAY))))
      .limit(5);
    const on = await Promise.all(open.map((row) => confirmSubscription(row.id, now)));
    return open.flatMap((row, i) => (on[i] && row.siteId ? [row.siteId] : []));
  };
  return Promise.race([
    look().catch((error: unknown) => {
      console.warn("Could not check open Razorpay subscriptions", error);
      return [];
    }),
    new Promise<string[]>((resolve) => setTimeout(() => resolve([]), 5_000)),
  ]);
}

/** Takes a subscription off its site. The paid time stays. */
async function detach(id: string, status: "ending" | "ended"): Promise<void> {
  await getDb().transaction(async (tx) => {
    await tx.update(subs).set({ status }).where(eq(subs.id, id));
    await tx.update(schema.site).set({ razorpaySubscriptionId: null }).where(eq(schema.site.razorpaySubscriptionId, id));
  });
}

/** The owner's own cancel button. Throws when Razorpay did not confirm it, so nobody is told it worked when it did not. */
export async function cancelRenewal(site: SiteRecord): Promise<boolean> {
  if (!site.razorpaySubscriptionId) return false;
  await stopSubscription(site.razorpaySubscriptionId);
  await detach(site.razorpaySubscriptionId, "ended");
  return true;
}

type Payment = { id?: string; amount?: number; currency?: string };

/** Applies a subscription.* webhook. Events may come late, twice or out of order. Returns false when it is not one of ours. */
export async function applySubscriptionEvent(type: string, entity: RazorpaySubscriptionEntity, payment?: Payment, now = new Date()): Promise<boolean> {
  const row = await getSubscriptionRow(entity.id);
  if (!row) return false;
  const count = entity.paid_count ?? 0;
  switch (type) {
    case "subscription.authenticated":
      // Approved with nothing charged yet. One charged at once waits for its charge.
      if (row.startAt && row.status === "created") await activate(row.id, null, now);
      return true;
    case "subscription.charged": {
      if (payment && (payment.amount !== row.amount || (payment.currency ?? "INR") !== "INR")) {
        await alertError("payments", `Paid ${payment.amount} ${payment.currency}, the plan is ${row.amount} INR`, `Razorpay subscription ${row.id}, payment ${payment.id}: amount does not match, not applied`);
        return true;
      }
      const to = entity.current_end ? new Date(entity.current_end * 1000) : periodEnd(asInterval(row), now);
      await activate(row.id, { to, count: Math.max(1, count), paymentId: payment?.id }, now);
      return true;
    }
    case "subscription.pending":
      // A late one, from before a charge that has since gone through, says nothing new.
      if (count < row.paidCount || !["active", "pending"].includes(row.status)) return true;
      await getDb().update(subs).set({ status: "pending" }).where(eq(subs.id, row.id));
      await tellPaymentFailed(row);
      return true;
    case "subscription.halted":
      if (count < row.paidCount || !["active", "pending"].includes(row.status)) return true;
      // Razorpay has given up. Stop it for good: paying again starts a new one.
      await detach(row.id, "ending");
      await stop(row.id);
      return true;
    case "subscription.cancelled":
    case "subscription.completed":
    case "subscription.expired":
      await detach(row.id, "ended");
      return true;
    default:
      return true;
  }
}

/** Tells the owner a renewal did not go through, once per period. */
async function tellPaymentFailed(row: Row): Promise<void> {
  const db = getDb();
  const [site] = await db
    .select({ id: schema.site.id, slug: schema.site.slug, content: schema.site.content, planUntil: schema.site.planUntil, email: schema.user.email })
    .from(schema.site)
    .innerJoin(schema.user, eq(schema.user.id, schema.site.userId))
    .where(eq(schema.site.razorpaySubscriptionId, row.id))
    .limit(1);
  if (!site?.planUntil) return;
  const claim = { siteId: site.id, planUntil: site.planUntil, stage: "failed" };
  const claimed = await db.insert(schema.planReminder).values(claim).onConflictDoNothing().returning({ siteId: schema.planReminder.siteId });
  if (!claimed.length) return;
  const mail = paymentFailedEmail({
    plan: asPlan(row),
    rupees: row.amount / 100,
    until: site.planUntil,
    business: (site.content as { label?: string } | null)?.label || site.slug || "your website",
    planUrl: `${env.appUrl}/studio/sites/${site.id}/plan`,
  });
  // Razorpay sends "pending" again with every retry, so a mail that did not go out gets another chance.
  if (!(await send(site.email, mail).catch(() => false))) {
    await db
      .delete(schema.planReminder)
      .where(and(eq(schema.planReminder.siteId, claim.siteId), eq(schema.planReminder.planUntil, claim.planUntil), eq(schema.planReminder.stage, claim.stage)));
  }
}

/**
 * Daily: stops subscriptions Razorpay could not stop earlier, and asks
 * Razorpay about any whose paid time is over or that were never confirmed,
 * in case a webhook was missed.
 * The grace days cover the wait. Returns how many it looked at.
 */
export async function settleSubscriptions(now = new Date()): Promise<number> {
  const db = getDb();
  const ending = await db.select().from(subs).where(eq(subs.status, "ending"));
  for (const row of ending) await stop(row.id);
  const overdue = await db
    .select()
    .from(subs)
    .where(and(inArray(subs.status, ["active", "pending"]), isNotNull(subs.paidUntil), lt(subs.paidUntil, now), gt(subs.paidUntil, new Date(now.getTime() - 30 * DAY))));
  for (const row of overdue) {
    try {
      const entity = await getSubscription(row.id);
      const type =
        entity.status === "active" && (entity.paid_count ?? 0) > row.paidCount
          ? "subscription.charged"
          : ["pending", "halted", "cancelled", "completed", "expired"].includes(entity.status)
            ? `subscription.${entity.status}`
            : null;
      if (type) await applySubscriptionEvent(type, entity, undefined, now);
    } catch (error) {
      await alertError("payments", error, `Razorpay subscription ${row.id}: could not check its renewal`);
    }
  }
  const open = await db.select({ id: subs.id }).from(subs).where(and(eq(subs.status, "created"), gt(subs.createdAt, new Date(now.getTime() - 14 * DAY))));
  for (const { id } of open) {
    await confirmSubscription(id, now).catch((error: unknown) => alertError("payments", error, `Razorpay subscription ${id}: could not check whether it was paid`));
  }
  return ending.length + overdue.length + open.length;
}
