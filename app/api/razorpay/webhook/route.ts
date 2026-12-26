import { after, NextResponse } from "next/server";
import { razorpay } from "@/lib/billing/config";
import { verifyWebhookSignature } from "@/lib/billing/razorpay";
import type { RazorpaySubscriptionEntity } from "@/lib/billing/razorpay-api";
import { applySubscriptionEvent } from "@/lib/billing/subscriptions";
import { fulfilDomainOrder } from "@/lib/domains/orders";
import { failRazorpayOrder, getRazorpayOrder, payRazorpayOrder } from "@/lib/sites/store";
import { alertError } from "@/lib/monitoring/alert";

export const dynamic = "force-dynamic";
/** Buying a domain name goes on after the answer. */
export const maxDuration = 120;

type PaymentEntity = { id?: string; order_id?: string | null; amount?: number; currency?: string; status?: string };

/**
 * Razorpay webhook, the backup to the browser's verify call (a closed tab or
 * lost connection after paying). Subscribe it to payment.captured,
 * order.paid and payment.failed, with RAZORPAY_WEBHOOK_SECRET as its secret.
 * Plans that renew also need the subscription.* events: they are what moves
 * a plan on at each renewal (lib/billing/subscriptions.ts).
 * Razorpay retries anything that is not a 2xx, so only real failures return 5xx.
 */
export async function POST(request: Request) {
  if (!razorpay.webhookSecret) return NextResponse.json({ error: "not configured" }, { status: 503 });
  const raw = await request.text();
  if (!verifyWebhookSignature(raw, request.headers.get("x-razorpay-signature"), razorpay.webhookSecret)) {
    console.warn("Razorpay webhook: bad signature. RAZORPAY_WEBHOOK_SECRET must be the secret set on the webhook in the Razorpay dashboard.");
    return NextResponse.json({ error: "bad signature" }, { status: 400 });
  }
  let event: { event?: string; payload?: { payment?: { entity?: PaymentEntity }; subscription?: { entity?: RazorpaySubscriptionEntity } } };
  try {
    event = JSON.parse(raw);
  } catch {
    return NextResponse.json({ error: "bad json" }, { status: 400 });
  }
  const payment = event.payload?.payment?.entity;
  const type = event.event ?? "";
  const subscription = event.payload?.subscription?.entity;
  if (type.startsWith("subscription.") && subscription?.id) {
    try {
      const ours = await applySubscriptionEvent(type, subscription, payment);
      return NextResponse.json(ours ? { ok: true } : { ok: true, ignored: true });
    } catch (error) {
      console.error(`Razorpay webhook ${type} ${subscription.id} failed`, error);
      await alertError("payments", error, `Razorpay webhook ${type} ${subscription.id}`);
      return NextResponse.json({ error: "failed" }, { status: 500 });
    }
  }
  if (!payment?.id || !payment.order_id || !["payment.captured", "order.paid", "payment.failed"].includes(type)) {
    return NextResponse.json({ ok: true, ignored: true });
  }
  try {
    const order = await getRazorpayOrder(payment.order_id);
    // Orders made outside StacksGPT (payment links, the dashboard) are not ours to apply.
    if (!order) return NextResponse.json({ ok: true, ignored: true });
    if (type === "payment.failed") {
      await failRazorpayOrder(order.id, payment.id);
      return NextResponse.json({ ok: true });
    }
    if (payment.amount !== order.amount || (payment.currency ?? "INR") !== order.currency) {
      console.error(`Razorpay ${type} ${payment.id}: paid ${payment.amount} ${payment.currency}, order ${order.id} is ${order.amount} ${order.currency}.`);
      await alertError("payments", `Paid ${payment.amount} ${payment.currency ?? "INR"}, order is ${order.amount} ${order.currency}`, `Razorpay ${type} ${payment.id}: amount does not match, not applied`);
      return NextResponse.json({ ok: true, ignored: true });
    }
    const paymentId = payment.id;
    await payRazorpayOrder(order.id, paymentId);
    if (order.plan === "domain") after(() => fulfilDomainOrder(order.id).catch((e) => alertError("domains", e, `Domain order ${order.id}`)));
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error(`Razorpay webhook ${type} ${payment.id} failed`, error);
    await alertError("payments", error, `Razorpay webhook ${type} ${payment.id}`);
    return NextResponse.json({ error: "failed" }, { status: 500 });
  }
}
