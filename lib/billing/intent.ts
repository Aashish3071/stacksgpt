/**
 * A plan chosen on the pricing page, carried through sign-in, the website
 * picker and (for a new owner) building the first website, until the
 * checkout opens. Pure, so pages and client components can share it.
 */

export type PaidPlan = "starter" | "pro";
export type Interval = "monthly" | "yearly";
export type PlanIntent = { plan: PaidPlan; interval: Interval };

/** localStorage key that remembers the intent while a new owner builds their first website. */
export const INTENT_KEY = "sg_plan_intent";

/** Reads ?plan=&interval= (or a stored value); null when the plan is not a paid one. */
export function parseIntent(plan: unknown, interval?: unknown): PlanIntent | null {
  const p = typeof plan === "string" ? plan.toLowerCase() : "";
  if (p !== "starter" && p !== "pro") return null;
  // Monthly unless yearly is asked for, matching the pricing page, which opens on monthly.
  const i = typeof interval === "string" && interval.toLowerCase() === "yearly" ? "yearly" : "monthly";
  return { plan: p, interval: i };
}

export function intentQuery(intent: PlanIntent): string {
  return `plan=${intent.plan}&interval=${intent.interval}`;
}

/** Where the pricing page's buttons go: the picker, behind sign-in. */
export function upgradePath(intent: PlanIntent): string {
  return `/studio/upgrade?${intentQuery(intent)}`;
}

/**
 * The plan choice on the website's plan page, with this plan picked: what
 * every upgrade button in the Studio opens, so owners see what each plan
 * includes before any payment window.
 */
export function choosePath(siteId: string, intent: PlanIntent): string {
  return `/studio/sites/${siteId}/plan?${intentQuery(intent)}`;
}

/** The same page with the payment opened at once: only for a plan already chosen on the pricing page, next to its features. */
export function checkoutPath(siteId: string, intent: PlanIntent): string {
  return `${choosePath(siteId, intent)}&checkout=1`;
}

/** This page's address without checkout=1, so a reload or Back does not open the payment again. Browser only. */
export function withoutCheckout(): string {
  const url = new URL(window.location.href);
  url.searchParams.delete("checkout");
  return url.pathname + url.search;
}

export function encodeIntent(intent: PlanIntent): string {
  return JSON.stringify({ ...intent, at: Date.now() });
}

/** A stored intent, if it is under a day old. */
export function decodeIntent(raw: string | null, now = Date.now()): PlanIntent | null {
  if (!raw) return null;
  try {
    const v = JSON.parse(raw) as { plan?: unknown; interval?: unknown; at?: unknown };
    if (typeof v.at !== "number" || now - v.at > 24 * 3600 * 1000 || v.at > now + 60_000) return null;
    return parseIntent(v.plan, v.interval);
  } catch {
    return null;
  }
}
