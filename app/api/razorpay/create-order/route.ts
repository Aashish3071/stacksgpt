import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { domainSalesFor, razorpay, razorpayFor } from "@/lib/billing/config";
import { parseIntent } from "@/lib/billing/intent";
import { MIN_PAISE, orderAmount, packAmount, receiptFor } from "@/lib/billing/razorpay";
import { createOrder, RazorpayError } from "@/lib/billing/razorpay-api";
import { startPurchase, startRenewal } from "@/lib/domains/orders";
import { CREDIT_PACKS_ON } from "@/lib/plans";
import { getOwnedSite, recordRazorpayOrder } from "@/lib/sites/store";

export const dynamic = "force-dynamic";

/**
 * Step 1 of Razorpay checkout: makes an order for one website's plan.
 * Body: { siteId, plan: "starter" | "pro", interval: "monthly" | "yearly" },
 * or { siteId, pack: 20 | 60 } for a credit pack (lib/plans.ts CREDIT_PACKS).
 * or { siteId, domain, price, contact } to buy a domain name (lib/domains/orders.ts),
 * and { siteId, domain, price, renew: true } to renew one. `price` is only what
 * the customer was shown, to tell them if it changed.
 * The amount comes from the INR price list here, never from the browser.
 * Returns { order_id, amount, currency, key_id } for checkout.js.
 */
export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Please sign in first." }, { status: 401 });
  if (!razorpayFor(user.email) || !razorpay.publicKeyId) return NextResponse.json({ error: "Payments in rupees are not open yet." }, { status: 503 });

  const body = (await request.json().catch(() => null)) as { siteId?: unknown; plan?: unknown; interval?: unknown; pack?: unknown; domain?: unknown; price?: unknown; contact?: unknown; renew?: unknown } | null;
  if (body?.pack !== undefined) return packOrder(user.id, body.siteId, body.pack);
  if (body?.domain !== undefined) return domainOrder(user, body);
  const intent = parseIntent(body?.plan, body?.interval);
  if (!intent || typeof body?.siteId !== "string" || (body.interval !== undefined && body.interval !== "monthly" && body.interval !== "yearly")) {
    return NextResponse.json({ error: "Choose a website, a plan and monthly or yearly." }, { status: 400 });
  }
  const site = await getOwnedSite(user.id, body.siteId);
  if (!site) return NextResponse.json({ error: "Website not found." }, { status: 404 });
  // A site with a subscription changes plan there, so it is never charged twice.
  if (site.paddleSubscriptionId || site.razorpaySubscriptionId) return NextResponse.json({ error: "This website already has a subscription. Change it from the plan page." }, { status: 409 });

  const amount = orderAmount(intent.plan, intent.interval);
  if (!Number.isInteger(amount) || amount < MIN_PAISE) return NextResponse.json({ error: "Amount must be at least ₹1." }, { status: 400 });

  try {
    const order = await createOrder({
      amount,
      receipt: receiptFor(site.id),
      notes: { siteId: site.id, userId: user.id, plan: intent.plan, interval: intent.interval },
    });
    await recordRazorpayOrder({ id: order.id, siteId: site.id, userId: user.id, plan: intent.plan, interval: intent.interval, amount: order.amount });
    return NextResponse.json({ order_id: order.id, amount: order.amount, currency: order.currency, key_id: razorpay.publicKeyId });
  } catch (error) {
    console.error("Razorpay create-order failed", error);
    if (error instanceof RazorpayError && error.auth) return NextResponse.json({ error: "Payment provider rejected our keys." }, { status: 401 });
    return NextResponse.json({ error: "Could not start the payment. Please try again." }, { status: 500 });
  }
}

/** A domain name, or its next year. */
async function domainOrder(user: { id: string; email: string }, body: { siteId?: unknown; domain?: unknown; price?: unknown; contact?: unknown; renew?: unknown }) {
  // Names already bought can be renewed even when we stop selling new ones.
  if (body.renew === true ? !razorpayFor(user.email) : !domainSalesFor(user.email)) return NextResponse.json({ error: "Domain names are not on sale yet." }, { status: 503 });
  const domain = typeof body.domain === "string" ? body.domain.toLowerCase() : "";
  if (typeof body.siteId !== "string" || !/^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.[a-z]{2,20}$/.test(domain)) return NextResponse.json({ error: "Choose a website and a name." }, { status: 400 });
  const site = await getOwnedSite(user.id, body.siteId);
  if (!site) return NextResponse.json({ error: "Website not found." }, { status: 404 });
  try {
    const started = body.renew === true ? await startRenewal(site, user, domain, Number(body.price)) : await startPurchase(site, user, domain, Number(body.price), body.contact);
    if (!started.ok) return NextResponse.json({ error: started.error, price: started.price }, { status: started.status });
    return NextResponse.json({ order_id: started.order.id, amount: started.order.amount, currency: started.order.currency, key_id: razorpay.publicKeyId });
  } catch (error) {
    console.error("Razorpay create-order (domain) failed", error);
    return NextResponse.json({ error: "Could not start the payment. Please try again." }, { status: 500 });
  }
}

/** A credit pack: a one-off payment that adds AI credits and leaves the plan as it is. */
async function packOrder(userId: string, siteId: unknown, pack: unknown) {
  const amount = packAmount(pack);
  if (!CREDIT_PACKS_ON || amount === null || typeof pack !== "number") return NextResponse.json({ error: "This credit pack is not available." }, { status: 400 });
  if (typeof siteId !== "string") return NextResponse.json({ error: "Choose a website." }, { status: 400 });
  const site = await getOwnedSite(userId, siteId);
  if (!site) return NextResponse.json({ error: "Website not found." }, { status: 404 });
  if (!Number.isInteger(amount) || amount < MIN_PAISE) return NextResponse.json({ error: "Amount must be at least ₹1." }, { status: 400 });
  try {
    const order = await createOrder({
      amount,
      receipt: receiptFor(site.id),
      notes: { siteId: site.id, userId, credits: String(pack) },
    });
    await recordRazorpayOrder({ id: order.id, siteId: site.id, userId, plan: "credits", interval: "once", amount: order.amount, credits: pack });
    return NextResponse.json({ order_id: order.id, amount: order.amount, currency: order.currency, key_id: razorpay.publicKeyId });
  } catch (error) {
    console.error("Razorpay create-order (credit pack) failed", error);
    if (error instanceof RazorpayError && error.auth) return NextResponse.json({ error: "Payment provider rejected our keys." }, { status: 401 });
    return NextResponse.json({ error: "Could not start the payment. Please try again." }, { status: 500 });
  }
}
