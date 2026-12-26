import { currencyFor, type Currency, type PlanId } from "@/lib/plans";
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

/**
 * Test mode before opening to customers: when PADDLE_CHECKOUT_TESTERS lists
 * emails (comma-separated), only those accounts see checkout, the founding
 * discount is not pre-applied (so a test code can be entered) and the
 * pricing page keeps its "coming soon" wording. Empty: checkout for everyone.
 */
const testers = (read("PADDLE_CHECKOUT_TESTERS") ?? "").split(",").map((e) => e.trim().toLowerCase()).filter(Boolean);
export const checkoutTesting = testers.length > 0;
/** Checkout is open to every visitor (pricing page). */
export const checkoutOpen = checkoutEnabled && !checkoutTesting;
/** Whether this signed-in account may use checkout. */
export function checkoutFor(email: string | null | undefined): boolean {
  if (!checkoutEnabled) return false;
  return !checkoutTesting || testers.includes((email ?? "").toLowerCase());
}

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

/* ---------- Razorpay (India) ---------- */

/**
 * Razorpay Standard Checkout, for visitors in India, who pay in rupees.
 * Test keys (rzp_test_…) and live keys (rzp_live_…) work the same way; the
 * key id is given to the browser, the secret never leaves the server.
 */
export const razorpay = {
  keyId: read("RAZORPAY_KEY_ID"),
  keySecret: read("RAZORPAY_KEY_SECRET"),
  /**
   * Secret of the Razorpay webhook (Dashboard → Settings → Webhooks), which
   * confirms payments even if the browser closes before verifying. Optional.
   */
  webhookSecret: read("RAZORPAY_WEBHOOK_SECRET"),
  /** The key id the browser uses. NEXT_PUBLIC_RAZORPAY_KEY_ID is optional: the server passes it down. */
  publicKeyId: read("NEXT_PUBLIC_RAZORPAY_KEY_ID") ?? read("RAZORPAY_KEY_ID"),
};

export const razorpayApiBase = "https://api.razorpay.com/v1";

/** Both Razorpay keys are set. */
export const razorpayEnabled = Boolean(razorpay.keyId && razorpay.keySecret);

/**
 * Test before opening rupee checkout to India: when RAZORPAY_CHECKOUT_TESTERS
 * lists emails, only those accounts pay in rupees; everyone else in India
 * keeps Paddle's dollar prices. Test keys (rzp_test_…) on the production
 * site are always limited to testers, since a test payment takes no money
 * but would still upgrade a real website.
 */
const rupeeTesters = (read("RAZORPAY_CHECKOUT_TESTERS") ?? "").split(",").map((e) => e.trim().toLowerCase()).filter(Boolean);
const testKeyInProduction = Boolean(razorpay.keyId?.startsWith("rzp_test_")) && process.env.VERCEL_ENV === "production";
/** Rupee checkout is open to every visitor in India. */
export const razorpayOpen = razorpayEnabled && rupeeTesters.length === 0 && !testKeyInProduction;
/** Whether this account may pay in rupees. */
export function razorpayFor(email: string | null | undefined): boolean {
  if (!razorpayEnabled) return false;
  return razorpayOpen || rupeeTesters.includes((email ?? "").toLowerCase());
}

/**
 * Plans that renew by themselves (Razorpay Subscriptions). Off until
 * RAZORPAY_SUBSCRIPTIONS=1, because Subscriptions must first be switched on
 * in the Razorpay account and its webhook must send the subscription events;
 * until then each payment buys one month or year. With
 * RAZORPAY_SUBSCRIPTION_TESTERS (comma-separated emails) only those accounts
 * get them.
 */
const subscriptionsOn = read("RAZORPAY_SUBSCRIPTIONS") === "1";
const subscriptionTesters = (read("RAZORPAY_SUBSCRIPTION_TESTERS") ?? "").split(",").map((e) => e.trim().toLowerCase()).filter(Boolean);
/** Every customer in India gets them: what the terms and refund policy describe. */
export const subscriptionsOpen = subscriptionsOn && subscriptionTesters.length === 0;
export function subscriptionsFor(email: string | null | undefined): boolean {
  if (!subscriptionsOn || !razorpayFor(email)) return false;
  return subscriptionsOpen || subscriptionTesters.includes((email ?? "").toLowerCase());
}

/**
 * Selling domain names (lib/domains/orders.ts). Off until DOMAIN_SALES=1,
 * because every sale charges the Vercel account's card. With
 * DOMAIN_SALES_TESTERS (comma-separated emails) only those accounts see it.
 */
const domainSalesOn = read("DOMAIN_SALES") === "1";
const domainTesters = (read("DOMAIN_SALES_TESTERS") ?? "").split(",").map((e) => e.trim().toLowerCase()).filter(Boolean);
export function domainSalesFor(email: string | null | undefined): boolean {
  if (!domainSalesOn || !razorpayFor(email)) return false;
  return domainTesters.length === 0 || domainTesters.includes((email ?? "").toLowerCase());
}

export type Gateway = "paddle" | "razorpay";

/** UAE visitors see dirham prices once the live Paddle prices have their AE dollar overrides (see aedInUsd in lib/plans.ts). */
export const aedPricing = read("PADDLE_AED_PRICING") === "1";

/**
 * Which gateway and currency a visitor gets: India pays in rupees through
 * Razorpay, everyone else through Paddle. Where rupee checkout is not open
 * (not set up, or testers only), Indian visitors get Paddle's dollar prices,
 * so no one is shown a price we cannot charge.
 */
export function gatewayFor(country: string | null | undefined, locale: string, email?: string | null): { gateway: Gateway; currency: Currency } {
  const currency = currencyFor(country, locale);
  if (currency === "AED") return { gateway: "paddle", currency: aedPricing ? "AED" : "USD" };
  if (currency !== "INR") return { gateway: "paddle", currency };
  return razorpayFor(email) ? { gateway: "razorpay", currency } : { gateway: "paddle", currency: "USD" };
}
