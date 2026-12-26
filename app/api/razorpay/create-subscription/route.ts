import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { razorpay, subscriptionsFor } from "@/lib/billing/config";
import { parseIntent } from "@/lib/billing/intent";
import { RazorpayError } from "@/lib/billing/razorpay-api";
import { renewals, startSubscription } from "@/lib/billing/subscriptions";
import { getOwnedSite } from "@/lib/sites/store";

export const dynamic = "force-dynamic";

/**
 * Step 1 of paying for a plan that renews by itself.
 * Body: { siteId, plan: "starter" | "pro", interval: "monthly" | "yearly" }.
 * Returns { subscription_id, key_id, starts_at } for checkout.js; starts_at
 * is when the first payment is taken, null when that is at once.
 */
export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Please sign in first." }, { status: 401 });
  if (!subscriptionsFor(user.email) || !razorpay.publicKeyId) return NextResponse.json({ error: "Subscriptions in rupees are not open yet." }, { status: 503 });

  const body = (await request.json().catch(() => null)) as { siteId?: unknown; plan?: unknown; interval?: unknown } | null;
  const intent = parseIntent(body?.plan, body?.interval);
  if (!intent || typeof body?.siteId !== "string" || (body.interval !== "monthly" && body.interval !== "yearly")) {
    return NextResponse.json({ error: "Choose a website, a plan and monthly or yearly." }, { status: 400 });
  }
  const site = await getOwnedSite(user.id, body.siteId);
  if (!site) return NextResponse.json({ error: "Website not found." }, { status: 404 });
  // A site paying through Paddle changes plan there, so it is never charged twice.
  if (site.paddleSubscriptionId) return NextResponse.json({ error: "This website already has a subscription. Change it from the plan page." }, { status: 409 });

  try {
    const now = (await renewals([site])).get(site.id);
    if (now && !now.failing && now.plan === intent.plan && now.interval === intent.interval) {
      return NextResponse.json({ error: "This website is already on this plan, and it renews by itself." }, { status: 409 });
    }
    const made = await startSubscription(site, user.id, intent);
    return NextResponse.json({ subscription_id: made.id, key_id: razorpay.publicKeyId, starts_at: made.startAt });
  } catch (error) {
    console.error("Razorpay create-subscription failed", error);
    if (error instanceof RazorpayError && error.auth) return NextResponse.json({ error: "Payment provider rejected our keys." }, { status: 401 });
    return NextResponse.json({ error: "Could not start the payment. Please try again." }, { status: 500 });
  }
}
