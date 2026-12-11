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

/** The website's plan page, which opens the checkout for this intent. */
export function checkoutPath(siteId: string, intent: PlanIntent): string {
  return `/studio/sites/${siteId}/plan?${intentQuery(intent)}&checkout=1`;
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
