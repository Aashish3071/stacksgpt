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
   * The AI visibility check (lib/visibility): what ChatGPT and Google's AI
   * answer when people ask for a business like this one. "once": one check
   * the owner runs themselves; "monthly": checked again every month.
   */
  visibility: "once" | "monthly";
  /** Days after a check before the owner may run another one themselves; null: only the monthly check. */
  visibilityRecheckDays: number | null;
  /** The weekly email report: visitors, enquiries and AI visibility. */
  weeklyReport: boolean;
};

export const PLANS: Record<PlanId, Plan> = {
  free: { id: "free", name: "Free", editsPerMonth: 10, customDomain: false, badge: true, languages: 1, alerts: false, stats: false, prioritySupport: false, visibility: "once", visibilityRecheckDays: null, weeklyReport: false },
  starter: { id: "starter", name: "Starter", editsPerMonth: 30, customDomain: true, badge: false, languages: 1, alerts: true, stats: true, prioritySupport: false, visibility: "monthly", visibilityRecheckDays: null, weeklyReport: false },
  pro: { id: "pro", name: "Pro", editsPerMonth: 150, customDomain: true, badge: false, languages: 2, alerts: true, stats: true, prioritySupport: true, visibility: "monthly", visibilityRecheckDays: 7, weeklyReport: true },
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
