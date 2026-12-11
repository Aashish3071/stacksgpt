import { NextResponse } from "next/server";
import { razorpay } from "@/lib/billing/config";
import { verifyWebhookSignature } from "@/lib/billing/razorpay";
import { captureForUser } from "@/lib/posthog-server";
import { logEvent } from "@/lib/posthog-logs";
import { failRazorpayOrder, getRazorpayOrder, payRazorpayOrder } from "@/lib/sites/store";

export const dynamic = "force-dynamic";

type PaymentEntity = { id?: string; order_id?: string | null; amount?: number; currency?: string; status?: string };

/**
 * Razorpay webhook, the backup to the browser's verify call (a closed tab or
 * lost connection after paying). Subscribe it to payment.captured,
 * order.paid and payment.failed, with RAZORPAY_WEBHOOK_SECRET as its secret.
 * Razorpay retries anything that is not a 2xx, so only real failures return 5xx.
 */
export async function POST(request: Request) {
  if (!razorpay.webhookSecret) return NextResponse.json({ error: "not configured" }, { status: 503 });
  const raw = await request.text();
  if (!verifyWebhookSignature(raw, request.headers.get("x-razorpay-signature"), razorpay.webhookSecret)) {
    return NextResponse.json({ error: "bad signature" }, { status: 400 });
  }
  let event: { event?: string; payload?: { payment?: { entity?: PaymentEntity } } };
  try {
    event = JSON.parse(raw);
  } catch {
    return NextResponse.json({ error: "bad json" }, { status: 400 });
  }
  const payment = event.payload?.payment?.entity;
  const type = event.event ?? "";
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
      return NextResponse.json({ ok: true, ignored: true });
    }
    const paid = await payRazorpayOrder(order.id, payment.id);
    if (paid.applied) {
      logEvent("Razorpay payment applied from webhook", { route: "/api/razorpay/webhook", webhook_event: type, site_id: order.siteId, plan: order.plan, interval: order.interval });
      await captureForUser({ id: order.userId }, "payment_confirmed", {
        gateway: "razorpay",
        source: "webhook",
        site_id: order.siteId,
        plan: order.plan,
        interval: order.interval,
        credits: order.credits ?? undefined,
        amount: order.amount,
        currency: order.currency,
      });
    }
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error(`Razorpay webhook ${type} ${payment.id} failed`, error);
    logEvent("Razorpay webhook failed", { route: "/api/razorpay/webhook", webhook_event: type }, "error");
    return NextResponse.json({ error: "failed" }, { status: 500 });
  }
}
