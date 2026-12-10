import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { getOwnedSite } from "@/lib/sites/store";
import { cancelRazorpay, createRazorpaySubscription, razorpayBinding, razorpayClient, razorpayEnabled, razorpayQuote, reconcileRazorpay } from "@/lib/billing/razorpay";
import { validRazorpaySignature } from "@/lib/billing/razorpay-signature";

export const runtime = "nodejs";
const Input = z.object({
  action: z.enum(["quote", "create", "verify", "cancel", "refresh"]),
  siteId: z.string().min(1).max(100),
  plan: z.enum(["starter", "pro"]).optional(),
  interval: z.enum(["monthly", "yearly"]).optional(),
  razorpay_payment_id: z.string().regex(/^pay_[a-zA-Z0-9]+$/).optional(),
  razorpay_subscription_id: z.string().regex(/^sub_[a-zA-Z0-9]+$/).optional(),
  razorpay_signature: z.string().regex(/^[a-fA-F0-9]{64}$/).optional(),
});

export async function POST(request: Request) {
  if (request.headers.get("origin") !== new URL(request.url).origin) return NextResponse.json({ error: "Invalid origin." }, { status: 403 });
  const user = await getCurrentUser();
  if (!user || user.isAnonymous) return NextResponse.json({ error: "Sign in to pay." }, { status: 401 });
  const text = await request.text();
  if (text.length > 4096) return NextResponse.json({ error: "Request too large." }, { status: 413 });
  let input;
  try { input = Input.safeParse(JSON.parse(text)); } catch { return NextResponse.json({ error: "Invalid JSON." }, { status: 400 }); }
  if (!input.success) return NextResponse.json({ error: "Missing or invalid payment details." }, { status: 400 });
  const body = input.data;
  const site = await getOwnedSite(user.id, body.siteId);
  if (!site) return NextResponse.json({ error: "Website not found." }, { status: 404 });
  if (!razorpayEnabled(user.email)) return NextResponse.json({ error: "Razorpay checkout is unavailable." }, { status: 503 });
  try {
    if (body.action === "quote" || body.action === "create") {
      if (!body.plan || !body.interval) return NextResponse.json({ error: "Choose a plan and billing period." }, { status: 400 });
      const result = body.action === "quote"
        ? await razorpayQuote(body.plan, body.interval)
        : await createRazorpaySubscription(user.id, site.id, body.plan, body.interval);
      return NextResponse.json(result, { headers: { "cache-control": "no-store" } });
    }
    const binding = await razorpayBinding(site.id);
    if (!binding) return NextResponse.json({ error: "Subscription not found." }, { status: 404 });
    if (body.action === "cancel") {
      await cancelRazorpay(user.id, site.id);
      return NextResponse.json({ ok: true });
    }
    if (body.action === "verify") {
      if (!body.razorpay_payment_id || !body.razorpay_subscription_id || !body.razorpay_signature ||
          body.razorpay_subscription_id !== binding.subscriptionId ||
          !validRazorpaySignature(body.razorpay_payment_id + "|" + binding.subscriptionId, body.razorpay_signature, process.env.RAZORPAY_KEY_SECRET!)) {
        return NextResponse.json({ error: "Payment signature does not match." }, { status: 400 });
      }
      const payment = await razorpayClient().payments.fetch(body.razorpay_payment_id);
      if (payment.currency !== binding.currency || Number(payment.amount) !== binding.amount || payment.status !== "captured" || !payment.invoice_id) {
        return NextResponse.json({ error: "Payment confirmation is pending. Refresh payment status shortly." }, { status: 409 });
      }
      const invoice = await razorpayClient().invoices.fetch(payment.invoice_id);
      const linked = z.object({ subscription_id: z.string() }).safeParse(invoice);
      if (!linked.success || linked.data.subscription_id !== binding.subscriptionId) return NextResponse.json({ error: "Payment belongs to another subscription." }, { status: 400 });
    }
    await reconcileRazorpay(binding.subscriptionId);
    return NextResponse.json({ ok: true });
  } catch {
    console.error("Razorpay operation failed", body.action);
    return NextResponse.json({ error: "Payment service could not complete this request. Please try again." }, { status: 500 });
  }
}
