import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { razorpay, razorpayFor } from "@/lib/billing/config";
import { parseIntent } from "@/lib/billing/intent";
import { MIN_PAISE, orderAmount, receiptFor } from "@/lib/billing/razorpay";
import { createOrder, RazorpayError } from "@/lib/billing/razorpay-api";
import { getOwnedSite, recordRazorpayOrder } from "@/lib/sites/store";

export const dynamic = "force-dynamic";

/**
 * Step 1 of Razorpay checkout: makes an order for one website's plan.
 * Body: { siteId, plan: "starter" | "pro", interval: "monthly" | "yearly" }.
 * The amount comes from the INR price list here, never from the browser.
 * Returns { order_id, amount, currency, key_id } for checkout.js.
 */
export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Please sign in first." }, { status: 401 });
  if (!razorpayFor(user.email) || !razorpay.publicKeyId) return NextResponse.json({ error: "Payments in rupees are not open yet." }, { status: 503 });

  const body = (await request.json().catch(() => null)) as { siteId?: unknown; plan?: unknown; interval?: unknown } | null;
  const intent = parseIntent(body?.plan, body?.interval);
  if (!intent || typeof body?.siteId !== "string" || (body.interval !== undefined && body.interval !== "monthly" && body.interval !== "yearly")) {
    return NextResponse.json({ error: "Choose a website, a plan and monthly or yearly." }, { status: 400 });
  }
  const site = await getOwnedSite(user.id, body.siteId);
  if (!site) return NextResponse.json({ error: "Website not found." }, { status: 404 });
  // A site paying through Paddle changes plan there, so it is never charged twice.
  if (site.paddleSubscriptionId) return NextResponse.json({ error: "This website already has a subscription. Change it from the plan page." }, { status: 409 });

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
