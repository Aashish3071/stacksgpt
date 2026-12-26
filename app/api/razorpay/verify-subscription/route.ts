import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { razorpay } from "@/lib/billing/config";
import { paidUntil, verifySubscriptionSignature } from "@/lib/billing/razorpay";
import { getPayment } from "@/lib/billing/razorpay-api";
import { activate, confirmSubscription, getSubscriptionRow } from "@/lib/billing/subscriptions";
import { alertError } from "@/lib/monitoring/alert";
import { captureStudio } from "@/lib/posthog-server";

export const dynamic = "force-dynamic";

/**
 * After the owner approves a subscription in checkout, the browser sends what
 * checkout.js handed it: { razorpay_subscription_id, razorpay_payment_id,
 * razorpay_signature }. The plan changes when the signature matches and, for
 * one that is charged at once, the payment is for the full price. When the
 * signature does not match, Razorpay itself is asked whether this
 * subscription is paid, so nobody pays and stays on the old plan. The webhook
 * does the same if the tab closes, and either may come first.
 */
export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const read = (key: string) => (typeof body?.[key] === "string" ? (body[key] as string).trim() : "");
  const id = read("razorpay_subscription_id");
  const paymentId = read("razorpay_payment_id");
  const signature = read("razorpay_signature");
  if (!id || !paymentId || !signature) return NextResponse.json({ ok: false, error: "Missing payment details." }, { status: 400 });

  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ ok: false, error: "Please sign in first." }, { status: 401 });
  if (!razorpay.keySecret) return NextResponse.json({ ok: false, error: "Payments in rupees are not set up." }, { status: 503 });
  const row = await getSubscriptionRow(id);
  if (!row || row.userId !== user.id) return NextResponse.json({ ok: false, error: "Payment not found." }, { status: 404 });

  try {
    if (!verifySubscriptionSignature(id, paymentId, signature, razorpay.keySecret)) {
      const swapped = verifySubscriptionSignature(paymentId, id, signature, razorpay.keySecret);
      console.warn(`Razorpay verify: bad signature for ${id} / ${paymentId}${swapped ? " (matches with the ids the other way round)" : ""}, asking Razorpay`);
      // Razorpay may count the payment a few seconds after checkout closes.
      let on = await confirmSubscription(id);
      for (let i = 0; !on && i < 3; i++) {
        await new Promise((resolve) => setTimeout(resolve, 1_500));
        on = await confirmSubscription(id);
      }
      if (!on) {
        return NextResponse.json({ ok: false, error: "We could not confirm this payment yet. If money was taken, your plan updates within a few minutes: open this page again to check." }, { status: 400 });
      }
      await alertError("payments", "The signature from checkout did not match, but Razorpay confirms the payment, so the plan was switched on. Check RAZORPAY_KEY_SECRET.", `Razorpay subscription ${id}`);
    } else if (row.startAt) {
      // Approved now, first charge later: the payment here is Razorpay's small check, which it gives back.
      await activate(id, null);
    } else {
      const payment = await getPayment(paymentId);
      if (payment.amount !== row.amount || payment.currency !== "INR" || (payment.status !== "captured" && payment.status !== "authorized")) {
        throw new Error(`Payment ${paymentId} is ${payment.amount} ${payment.currency}, ${payment.status}; the plan is ${row.amount} INR`);
      }
      await activate(id, { to: paidUntil(row.interval === "yearly" ? "yearly" : "monthly", new Date()), count: 1, paymentId });
    }
    await captureStudio("payment_completed", user, { site_id: row.siteId, gateway: "razorpay", kind: "plan", plan: row.plan, interval: row.interval, autopay: true, charged_now: !row.startAt });
    return NextResponse.json({ ok: true, siteId: row.siteId, plan: row.plan });
  } catch (error) {
    console.error(`Razorpay verify ${id} failed`, error);
    await alertError("payments", error, `Razorpay subscription check for ${id}`);
    return NextResponse.json({ ok: false, error: "Your payment went through but your plan did not update yet. It will update within a few minutes." }, { status: 500 });
  }
}
