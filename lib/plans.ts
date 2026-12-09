/**
 * Plans and what each one includes. Client-safe: the pricing page, the
 * editor and the server checks all read from here.
 *
 * Plans are per website. Every site starts on Free, which can publish on a
 * {slug}.stacksgpt.com address with the "Made with StacksGPT" badge.
 */

export const PLAN_IDS = ["free", "starter", "pro"] as const;
export type PlanId = (typeof PLAN_IDS)[number];

export type Plan = {
  id: PlanId;
  name: string;
  /** AI edits (chat messages to the AI) per calendar month, per site. */
  editsPerMonth: number;
  /** Connect the owner's own domain. */
  customDomain: boolean;
  /** Show "Made with StacksGPT" in the footer. */
  badge: boolean;
  /** Languages one site can be shown in (its main language included). */
  languages: number;
  /** Email the owner each new enquiry. */
  alerts: boolean;
  /** The visitor stats page (visits and taps per day). */
  stats: boolean;
  /** Help requests are answered first. */
  prioritySupport: boolean;
  /**
   * SEO pages the AI writes for the site: one page per service (up to
   * MAX_SERVICE_PAGES). Every plan, Free included, gets the SEO basics
   * (titles, descriptions, schema, sitemap, Google profile check).
   */
  servicePages: boolean;
  /** Pages for nearby towns or neighbourhoods the business serves. */
  areaPages: number;
};

/** The most service pages one site can have (one per service on the site). */
export const MAX_SERVICE_PAGES = 12;

export const PLANS: Record<PlanId, Plan> = {
  free: { id: "free", name: "Free", editsPerMonth: 10, customDomain: false, badge: true, languages: 1, alerts: false, stats: false, prioritySupport: false, servicePages: false, areaPages: 0 },
  starter: { id: "starter", name: "Starter", editsPerMonth: 30, customDomain: true, badge: false, languages: 1, alerts: true, stats: true, prioritySupport: false, servicePages: true, areaPages: 3 },
  pro: { id: "pro", name: "Pro", editsPerMonth: 150, customDomain: true, badge: false, languages: 2, alerts: true, stats: true, prioritySupport: true, servicePages: true, areaPages: 10 },
};

export const CURRENCIES = ["USD", "EUR", "GBP"] as const;
export type Currency = (typeof CURRENCIES)[number];

/** Whole units per month, and per year (two months free). */
export const PRICES: Record<Exclude<PlanId, "free">, Record<Currency, { monthly: number; yearly: number }>> = {
  starter: { USD: { monthly: 15, yearly: 150 }, EUR: { monthly: 15, yearly: 150 }, GBP: { monthly: 13, yearly: 130 } },
  pro: { USD: { monthly: 29, yearly: 290 }, EUR: { monthly: 29, yearly: 290 }, GBP: { monthly: 25, yearly: 250 } },
};

/** Founding offer: 50% off the first year for the first paying businesses. */
export const FOUNDING_SPOTS = 10;
export const FOUNDING_DISCOUNT = 0.5;

export function isPlan(value: unknown): value is PlanId {
  return typeof value === "string" && (PLAN_IDS as readonly string[]).includes(value);
}

/** The plan a site is on now: a paid plan past its end date counts as Free. */
export function activePlan(site: { plan?: string | null; planUntil?: Date | null }, now = new Date()): Plan {
  const id = isPlan(site.plan) ? site.plan : "free";
  if (id !== "free" && site.planUntil && site.planUntil.getTime() < now.getTime()) return PLANS.free;
  return PLANS[id];
}

const EURO_COUNTRIES = new Set([
  "AT", "BE", "CY", "DE", "EE", "ES", "FI", "FR", "GR", "HR", "IE", "IT", "LT", "LU", "LV", "MT", "NL", "PT", "SI", "SK",
]);

/** Prices are shown in the visitor's currency: by country, else by page language. */
export function currencyFor(country: string | null | undefined, locale: string): Currency {
  const c = (country ?? "").toUpperCase();
  if (c === "GB" || c === "GG" || c === "JE" || c === "IM") return "GBP";
  if (EURO_COUNTRIES.has(c)) return "EUR";
  if (c) return "USD";
  return locale === "en" ? "USD" : "EUR";
}

/** Start of the current calendar month (UTC), when monthly edit counts reset. */
export function monthStart(now = new Date()): Date {
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
}
