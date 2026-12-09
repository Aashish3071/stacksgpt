import type { PlanId } from "@/lib/plans";
import type { PriceMap } from "./events";

function read(name: string): string | undefined {
  const v = process.env[name]?.trim();
  return v ? v : undefined;
}

export type Interval = "monthly" | "yearly";
export type PaidPlan = Exclude<PlanId, "free">;

/**
 * Paddle settings. Use a sandbox account (NEXT_PUBLIC_PADDLE_ENV=sandbox,
 * test_ client token) until the live account is approved, then swap the
 * values for live ones; no code change is needed.
 */
export const paddle = {
  environment: read("NEXT_PUBLIC_PADDLE_ENV") === "production" ? ("production" as const) : ("sandbox" as const),
  clientToken: read("NEXT_PUBLIC_PADDLE_CLIENT_TOKEN"),
  apiKey: read("PADDLE_API_KEY"),
  webhookSecret: read("PADDLE_WEBHOOK_SECRET"),
  /**
   * Discounts for the founding offer (50% off the first year), set up in Paddle.
   * Two, because a discount's recurring limit counts billing periods: 12 for
   * monthly prices, 1 for yearly ones (12 would mean 12 years).
   */
  foundingDiscountIds: {
    monthly: read("PADDLE_FOUNDING_DISCOUNT_ID"),
    yearly: read("PADDLE_FOUNDING_DISCOUNT_ID_YEARLY"),
  } satisfies Record<Interval, string | undefined>,
  prices: {
    starter: { monthly: read("PADDLE_PRICE_STARTER_MONTHLY"), yearly: read("PADDLE_PRICE_STARTER_YEARLY") },
    pro: { monthly: read("PADDLE_PRICE_PRO_MONTHLY"), yearly: read("PADDLE_PRICE_PRO_YEARLY") },
  } satisfies Record<PaidPlan, Record<Interval, string | undefined>>,
};

export const apiBase = paddle.environment === "production" ? "https://api.paddle.com" : "https://sandbox-api.paddle.com";

/** Checkout shows only when the client token and all four prices are set. */
export const checkoutEnabled = Boolean(
  paddle.clientToken && paddle.prices.starter.monthly && paddle.prices.starter.yearly && paddle.prices.pro.monthly && paddle.prices.pro.yearly,
);

/** Paddle price id to plan, for webhooks. */
export function priceMap(): PriceMap {
  const out: PriceMap = {};
  for (const plan of ["starter", "pro"] as const) {
    for (const interval of ["monthly", "yearly"] as const) {
      const id = paddle.prices[plan][interval];
      if (id) out[id] = plan;
    }
  }
  return out;
}

/** Where Paddle lists the addresses its webhooks come from. */
export const ipsUrl = `${apiBase}/ips`;
