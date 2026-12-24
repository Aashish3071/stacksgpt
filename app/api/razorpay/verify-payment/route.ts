import { after, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { razorpay } from "@/lib/billing/config";
import { verifyCheckoutSignature } from "@/lib/billing/razorpay";
import { fulfilDomainOrder } from "@/lib/domains/orders";
import { captureStudio } from "@/lib/posthog-server";
import { getRazorpayOrder, payRazorpayOrder } from "@/lib/sites/store";
import { alertError } from "@/lib/monitoring/alert";

export const dynamic = "force-dynamic";
/** Buying a domain name goes on after the answer. */
export const maxDuration = 120;

/**
 * Step 3 of Razorpay checkout: the browser sends what checkout.js handed it.
 * Body: { razorpay_order_id, razorpay_payment_id, razorpay_signature }.
 * The plan changes only when HMAC-SHA256(order_id|payment_id, key secret)
 * matches the signature. Safe to call twice: the plan is extended once.
 */
export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const orderId = typeof body?.razorpay_order_id === "string" ? body.razorpay_order_id.trim() : "";
  const paymentId = typeof body?.razorpay_payment_id === "string" ? body.razorpay_payment_id.trim() : "";
  const signature = typeof body?.razorpay_signature === "string" ? body.razorpay_signature.trim() : "";
  if (!orderId || !paymentId || !signature) return NextResponse.json({ ok: false, error: "Missing payment details." }, { status: 400 });

  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ ok: false, error: "Please sign in first." }, { status: 401 });
  if (!razorpay.keySecret) return NextResponse.json({ ok: false, error: "Payments in rupees are not set up." }, { status: 503 });

  if (!verifyCheckoutSignature(orderId, paymentId, signature, razorpay.keySecret)) {
    console.warn(`Razorpay verify: bad signature for ${orderId} / ${paymentId}`);
    return NextResponse.json({ ok: false, error: "This payment could not be verified." }, { status: 400 });
  }

  const order = await getRazorpayOrder(orderId);
  if (!order || order.userId !== user.id) return NextResponse.json({ ok: false, error: "Payment not found." }, { status: 404 });

  try {
    await payRazorpayOrder(orderId, paymentId);
    if (order.plan === "domain") after(() => fulfilDomainOrder(orderId).catch((e) => alertError("domains", e, `Domain order ${orderId}`)));
    await captureStudio("payment_completed", user, {
      site_id: order.siteId,
      gateway: "razorpay",
      kind: order.plan === "domain" ? "domain" : order.credits ? "credit_pack" : "plan",
      plan: order.plan ?? null,
      credits: order.credits ?? null,
    });
    return NextResponse.json({ ok: true, siteId: order.siteId, plan: order.plan, credits: order.credits ?? undefined });
  } catch (error) {
    console.error(`Razorpay verify ${orderId} failed`, error);
    await alertError("payments", error, `Razorpay payment check for order ${orderId}`);
    return NextResponse.json({ ok: false, error: "Your payment went through but your plan did not update yet. It will update within a few minutes." }, { status: 500 });
  }
}
