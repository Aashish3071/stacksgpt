import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { checkoutEnabled, checkoutFor, checkoutTesting, paddle } from "@/lib/billing/config";

export const dynamic = "force-dynamic";

const NAMES = [
  "NEXT_PUBLIC_PADDLE_ENV",
  "NEXT_PUBLIC_PADDLE_CLIENT_TOKEN",
  "PADDLE_API_KEY",
  "PADDLE_WEBHOOK_SECRET",
  "PADDLE_PRICE_STARTER_MONTHLY",
  "PADDLE_PRICE_STARTER_YEARLY",
  "PADDLE_PRICE_PRO_MONTHLY",
  "PADDLE_PRICE_PRO_YEARLY",
  "PADDLE_FOUNDING_DISCOUNT_ID",
  "PADDLE_FOUNDING_DISCOUNT_ID_YEARLY",
  "PADDLE_CHECKOUT_TESTERS",
] as const;

/**
 * Billing setup check for the signed-in owner: which Paddle settings this
 * deployment sees (set or missing, never their values) and whether checkout
 * would show for this account. For debugging the go-live; safe to keep.
 */
export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  const set = Object.fromEntries(NAMES.map((n) => [n, Boolean(process.env[n]?.trim())]));
  return NextResponse.json({
    environment: paddle.environment,
    clientTokenKind: paddle.clientToken?.split("_")[0] ?? null,
    set,
    checkoutEnabled,
    testersMode: checkoutTesting,
    signedInAs: user.email,
    checkoutForYou: checkoutFor(user.email),
  }, { headers: { "Cache-Control": "no-store" } });
}
