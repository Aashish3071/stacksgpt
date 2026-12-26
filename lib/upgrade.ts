import type { Plan, PlanId } from "@/lib/plans";

/**
 * The one upgrade nudge an owner sees on "My business": the next plan, and
 * a reason taken from their own numbers rather than a generic sales line.
 * Pure, so the rules are tested in tests/upgrade.test.ts.
 *
 * Free sites are offered Starter, except for an own domain, which every Pro
 * plan has but Starter only when paid yearly; Starter sites are offered Pro when
 * enquiries pile up, because online bookings answer that.
 */

export type UpgradeReason =
  | { kind: "credits"; to: Exclude<PlanId, "free">; used: number; limit: number; nextLimit: number; resets: Date }
  | { kind: "enquiries"; to: "starter"; n: number }
  | { kind: "visits"; to: "starter"; n: number }
  | { kind: "domain"; to: "pro"; address: string }
  | { kind: "bookings"; to: "pro"; n: number };

export type UpgradeFacts = {
  plan: Plan;
  published: boolean;
  /** e.g. "smile-park-dental.stacksgpt.com"; null when not published. */
  address: string | null;
  /** Site visits in the last 7 days (counted on every plan, shown only on paid ones). */
  weekViews: number;
  unread: number;
  credits: { used: number; limit: number; resets: Date };
  nextLimit: (to: Exclude<PlanId, "free">) => number;
};

/** Visits a week before "N people visited your website" is worth saying. */
export const VISITS_WORTH_SAYING = 3;

/** Unread enquiries on Starter before online booking is worth suggesting. */
export const ENQUIRIES_WORTH_BOOKING = 3;

export function upgradeReason(f: UpgradeFacts): UpgradeReason | null {
  const to = f.plan.id === "free" ? "starter" : f.plan.id === "starter" ? "pro" : null;
  if (!to) return null;
  // Out of credits is the most urgent: the owner cannot change their site.
  if (f.credits.used >= f.credits.limit) {
    return { kind: "credits", to, used: f.credits.used, limit: f.credits.limit, nextLimit: f.nextLimit(to), resets: f.credits.resets };
  }
  if (!f.published) return null;
  if (f.plan.id === "starter") return !f.plan.bookings && f.unread >= ENQUIRIES_WORTH_BOOKING ? { kind: "bookings", to: "pro", n: f.unread } : null;
  if (f.unread > 0 && !f.plan.alerts) return { kind: "enquiries", to: "starter", n: f.unread };
  if (f.weekViews >= VISITS_WORTH_SAYING && !f.plan.stats) return { kind: "visits", to: "starter", n: f.weekViews };
  if (f.address && !f.plan.customDomain) return { kind: "domain", to: "pro", address: f.address };
  return null;
}
