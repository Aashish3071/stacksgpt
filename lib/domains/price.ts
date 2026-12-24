/**
 * What a domain name costs the customer in rupees when they buy it through
 * us. Pure, so the promise "never sold at a loss" can be tested.
 *
 * We pay Vercel in dollars. The worst case on top of its price: 18% GST on
 * the bill, 3.5% card conversion, and Razorpay's 2% plus GST on what the
 * customer pays. The first year adds 25% to our cost (or the worst case, if
 * that is more), later years 50%, rounded up to the next price ending in 99.
 */

/** Rupees per dollar, December 2026. The day's rate is used instead when it is higher. */
export const USD_INR = 92.8;

const FIRST_YEAR = 1.25;
const RENEWAL = 1.5;
const RAZORPAY_KEEPS = 0.0236;
const ON_TOP = 1.18 * 1.035;

/** Everyday extensions that need no extra papers. Others are bought at a provider. */
const SELLABLE = ["com", "net", "org", "co", "shop", "store", "online", "site", "ai", "io", "app", "dev", "info", "biz", "xyz"];

/** Above this many dollars a name is left to a provider, so one order can never cost us much. */
export const MAX_COST_USD = 250;

export function sellable(offer: { domain: string; price?: number; renewalPrice?: number; premium: boolean }): boolean {
  const [name, ...rest] = offer.domain.split(".");
  return Boolean(name) && SELLABLE.includes(rest.join(".")) && !offer.premium && offer.price !== undefined && offer.price > 0 && offer.price <= MAX_COST_USD && offer.renewalPrice !== undefined;
}

/** The least we can charge, in rupees, without losing money in the worst case. */
export function breakEven(costUsd: number, rate: number): number {
  return (costUsd * rate * ON_TOP) / (1 - RAZORPAY_KEEPS);
}

/** Whole rupees, ending in 99. `costUsd` covers the whole term. */
export function customerPrice(costUsd: number, rate: number, when: "first" | "renewal"): number {
  const wanted = Math.max(costUsd * rate * (when === "first" ? FIRST_YEAR : RENEWAL), breakEven(costUsd, rate));
  return Math.max(0, Math.ceil((wanted - 99) / 100)) * 100 + 99;
}

/** The two prices shown for a name, or null when we do not sell it. */
export function rupeePrices(offer: { domain: string; price?: number; renewalPrice?: number; premium: boolean }, rate: number): { first: number; renewal: number } | null {
  if (!sellable(offer)) return null;
  return { first: customerPrice(offer.price!, rate, "first"), renewal: customerPrice(offer.renewalPrice!, rate, "renewal") };
}
