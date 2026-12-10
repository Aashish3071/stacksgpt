import { NextResponse } from "next/server";
import { reconcileRazorpay } from "@/lib/billing/razorpay";
import { validRazorpaySignature } from "@/lib/billing/razorpay-signature";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!secret) return NextResponse.json({ error: "Not configured." }, { status: 503 });
  const raw = await request.text();
  if (raw.length > 262144) return NextResponse.json({ error: "Too large." }, { status: 413 });
  if (!validRazorpaySignature(raw, request.headers.get("x-razorpay-signature") ?? "", secret)) {
    return NextResponse.json({ error: "Invalid signature." }, { status: 401 });
  }
  try {
    const event = JSON.parse(raw);
    const id = event.payload?.subscription?.entity?.id;
    if (!event.event?.startsWith("subscription.") || typeof id !== "string" || !/^sub_[a-zA-Z0-9]+$/.test(id)) {
      return NextResponse.json({ ok: true, ignored: true });
    }
    // The server binding selects the site. Browser-supplied notes cannot grant access.
    await reconcileRazorpay(id);
    return NextResponse.json({ ok: true });
  } catch {
    console.error("Razorpay webhook reconciliation failed");
    return NextResponse.json({ error: "Please retry." }, { status: 500 });
  }
}
