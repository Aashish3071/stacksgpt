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
  /** Connect the owner's own domain. Starter has it only when paid yearly (planFor). */
  customDomain: boolean;
  /** Show "Made with StacksGPT" in the footer. */
  badge: boolean;
  /** Languages one site can be shown in (its main language included). */
  languages: number;
  /** Email the owner each new enquiry. */
  alerts: boolean;
  /** The visitor stats page (visits and taps per day). */
  stats: boolean;
  /** The Monday summary email (visits, taps and new customers of the last week). */
  weeklyEmail: boolean;
  /** Help requests are answered first. */
  prioritySupport: boolean;
  /** Floating WhatsApp button on every page of the published site (the call button is free). */
  whatsappButton: boolean;
  /** Pages are designed and edited by the premium AI model (FREEMODEL_PREMIUM_*), when it is set. */
  premiumModel: boolean;
  /** Online bookings: customers pick a time; each booking becomes a customer record. */
  bookings: boolean;
  /** Customer records beyond the free enquiries inbox (notes, status, history). */
  crm: boolean;
  /** The AI SEO check of the live site: one free check, then monthly, Pro also weekly with a report. */
  seoCheck: "once" | "monthly" | "weekly";
};

export const PLANS: Record<PlanId, Plan> = {
  free: { id: "free", name: "Free", editsPerMonth: 10, customDomain: false, badge: true, languages: 1, alerts: false, stats: false, weeklyEmail: false, prioritySupport: false, whatsappButton: false, premiumModel: false, bookings: false, crm: false, seoCheck: "once" },
  starter: { id: "starter", name: "Starter", editsPerMonth: 50, customDomain: false, badge: false, languages: 1, alerts: true, stats: true, weeklyEmail: false, prioritySupport: false, whatsappButton: true, premiumModel: false, bookings: false, crm: false, seoCheck: "monthly" },
  pro: { id: "pro", name: "Pro", editsPerMonth: 150, customDomain: true, badge: false, languages: 2, alerts: true, stats: true, weeklyEmail: true, prioritySupport: true, whatsappButton: true, premiumModel: true, bookings: true, crm: true, seoCheck: "weekly" },
};

/**
 * Starter as it was sold until late December 2026, with bookings, customer
 * records and the Monday email, which are Pro features now. A site that was
 * already on Starter keeps them until the time it had paid for ends
 * (site.legacy_until, filled in by migration 0022).
 */
const LEGACY_STARTER: Plan = { ...PLANS.starter, weeklyEmail: true, bookings: true, crm: true };

/**
 * What a plan includes at the billing it is bought with. Own domains come
 * with Pro and with every yearly plan (owner's choice, 2026-12-26), so
 * Starter has them only when paid yearly.
 */
export function planFor(id: PlanId, interval: string | null | undefined): Plan {
  return id === "starter" && interval === "yearly" ? { ...PLANS.starter, customDomain: true } : PLANS[id];
}

export const CURRENCIES = ["USD", "EUR", "GBP", "INR", "AED"] as const;
export type Currency = (typeof CURRENCIES)[number];

/** Whole units per month, and per year (two months free). */
export const PRICES: Record<Exclude<PlanId, "free">, Record<Currency, { monthly: number; yearly: number }>> = {
  starter: { USD: { monthly: 15, yearly: 150 }, EUR: { monthly: 15, yearly: 150 }, GBP: { monthly: 13, yearly: 130 }, INR: { monthly: 499, yearly: 4990 }, AED: { monthly: 49, yearly: 490 } },
  pro: { USD: { monthly: 29, yearly: 290 }, EUR: { monthly: 29, yearly: 290 }, GBP: { monthly: 25, yearly: 250 }, INR: { monthly: 999, yearly: 9990 }, AED: { monthly: 99, yearly: 990 } },
};

/**
 * Paddle cannot charge in dirhams, so UAE prices are charged in US dollars
 * at the fixed peg (1 USD = 3.6725 AED). The live Paddle prices need a
 * United Arab Emirates (AE) override with exactly these dollar amounts
 * before PADDLE_AED_PRICING is turned on (lib/billing/config.ts).
 */
export const AED_PER_USD = 3.6725;
export function aedInUsd(aed: number): number {
  return Math.round((aed / AED_PER_USD) * 100) / 100;
}

/**
 * Credit packs, for when a site's AI credits run out before they refill
 * (owner's choice, 2026-12-11: 20 for ₹99, 60 for ₹249). Bought on the
 * credits-used-up card through Razorpay (one-off payments), so priced in
 * rupees only and shown only to owners who pay in rupees. Pack credits are
 * kept per site (site.credit_balance), used only after the plan's own
 * credits for the period, and do not expire. CREDIT_PACKS_ON false shows
 * them as "coming soon" again.
 */
export const CREDIT_PACKS: readonly { credits: number; price: Partial<Record<Currency, number>> }[] = [
  { credits: 20, price: { INR: 99 } },
  { credits: 60, price: { INR: 249 } },
];
export const CREDIT_PACKS_ON = true;

/** The pack that adds `credits`, if there is one. */
export function creditPack(credits: unknown): (typeof CREDIT_PACKS)[number] | null {
  return CREDIT_PACKS.find((p) => p.credits === credits) ?? null;
}

/**
 * How many pack credits a change in credit use takes (positive) or gives
 * back (negative). `used` counts every credit used in the period, from the
 * plan and from packs alike; only use past the plan's `limit` comes out of
 * packs. So a message that takes the owner from 9 to 12 of 10 takes 2 pack
 * credits, and handing back 3 of those 12 gives the 2 back to the pack.
 */
export function packShare(used: number, limit: number, delta: number): number {
  const over = (n: number) => Math.max(0, n - limit);
  return over(Math.max(0, used + delta)) - over(used);
}

/** Founding offer: 50% off the first year for the first paying businesses. */
export const FOUNDING_SPOTS = 10;
export const FOUNDING_DISCOUNT = 0.5;

export function isPlan(value: unknown): value is PlanId {
  return typeof value === "string" && (PLAN_IDS as readonly string[]).includes(value);
}

/**
 * Days a plan paid by a one-off payment (Razorpay in India) keeps working
 * after its paid time ends, so the owner can renew without their own domain
 * or paid features stopping. Paddle plans already carry the same 3 days in
 * plan_until (lib/billing/events.ts).
 */
export const RENEWAL_GRACE_DAYS = 3;
const DAY_MS = 86_400_000;

/**
 * The plan a site is on now: a paid plan past its end date counts as Free.
 * Pass `paddleSubscriptionId` (null when there is none) to give one-off
 * payments their grace days; without it no grace is added. `planInterval` and
 * `domainUntil` are required: they decide whether Starter has an own domain.
 */
export function activePlan(
  site: { plan?: string | null; planUntil?: Date | null; planInterval: string | null; domainUntil: Date | null; paddleSubscriptionId?: string | null; legacyUntil?: Date | null },
  now = new Date(),
): Plan {
  const id = isPlan(site.plan) ? site.plan : "free";
  if (id !== "free" && site.planUntil) {
    const grace = "paddleSubscriptionId" in site && !site.paddleSubscriptionId ? RENEWAL_GRACE_DAYS * DAY_MS : 0;
    if (site.planUntil.getTime() + grace < now.getTime()) return PLANS.free;
  }
  if (id !== "starter") return PLANS[id];
  const plan = site.legacyUntil && site.legacyUntil.getTime() > now.getTime() ? LEGACY_STARTER : PLANS.starter;
  const domain = planFor(id, site.planInterval).customDomain || domainEnds(site, now) !== null;
  return domain ? { ...plan, customDomain: true } : plan;
}

/**
 * Until when a Starter site paid monthly may still use an own domain, or null
 * when no such end applies. Starter included one until 26 December 2026, so
 * sites on it then keep it for the time they had paid for (site.domain_until,
 * filled in by migration 0025); so does paid yearly time a month is added to.
 */
export function domainEnds(site: { plan?: string | null; planInterval: string | null; domainUntil: Date | null }, now = new Date()): Date | null {
  if (site.plan !== "starter" || site.planInterval === "yearly") return null;
  return site.domainUntil && site.domainUntil.getTime() > now.getTime() ? site.domainUntil : null;
}

/** True while a one-off plan's paid time is over but its grace days are not. */
export function inGrace(site: { plan?: string | null; planUntil?: Date | null; paddleSubscriptionId?: string | null }, now = new Date()): boolean {
  return Boolean(site.planUntil && !site.paddleSubscriptionId && isPlan(site.plan) && site.plan !== "free" &&
    site.planUntil.getTime() < now.getTime() && site.planUntil.getTime() + RENEWAL_GRACE_DAYS * DAY_MS >= now.getTime());
}

const EURO_COUNTRIES = new Set([
  "AT", "BE", "CY", "DE", "EE", "ES", "FI", "FR", "GR", "HR", "IE", "IT", "LT", "LU", "LV", "MT", "NL", "PT", "SI", "SK",
]);

/** Prices are shown in the visitor's currency: by country, else by page language. */
export function currencyFor(country: string | null | undefined, locale: string): Currency {
  const c = (country ?? "").toUpperCase();
  if (c === "IN") return "INR";
  if (c === "AE") return "AED";
  if (c === "GB" || c === "GG" || c === "JE" || c === "IM") return "GBP";
  if (EURO_COUNTRIES.has(c)) return "EUR";
  if (c) return "USD";
  return locale === "en" ? "USD" : "EUR";
}

/** Start of the current calendar month (UTC), when monthly edit counts reset. */
export function monthStart(now = new Date()): Date {
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
}

/* ---------- AI credits ---------- */

/** Free sites: credits in the first week after the site is made, then each week after. */
export const FREE_FIRST_WEEK_CREDITS = 10;
export const FREE_WEEKLY_CREDITS = 5;
const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

/**
 * The stretch of time a site's AI credits are counted in. Paid plans get
 * their monthly credits each calendar month (UTC). Free sites get
 * FREE_FIRST_WEEK_CREDITS in their first week and FREE_WEEKLY_CREDITS each
 * week after, counted from when the site was made. Unused credits do not
 * carry over. `key` names the period in content.pageEdits.
 */
export type CreditPeriod = { key: string; start: Date; resets: Date; limit: number };

export function creditPeriod(plan: Plan, createdAt: Date, now = new Date()): CreditPeriod {
  if (plan.id !== "free") {
    const start = monthStart(now);
    return {
      key: now.toISOString().slice(0, 7),
      start,
      resets: new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + 1, 1)),
      limit: plan.editsPerMonth,
    };
  }
  const week = Math.max(0, Math.floor((now.getTime() - createdAt.getTime()) / WEEK_MS));
  const start = new Date(createdAt.getTime() + week * WEEK_MS);
  return {
    key: `w${week}`,
    start,
    resets: new Date(start.getTime() + WEEK_MS),
    limit: week === 0 ? FREE_FIRST_WEEK_CREDITS : FREE_WEEKLY_CREDITS,
  };
}
