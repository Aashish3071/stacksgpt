import type { Plan, PlanId } from "@/lib/plans";

/**
 * The one upgrade nudge an owner sees on "My business": the next plan, and
 * a reason taken from their own numbers rather than a generic sales line.
 * Pure, so the rules are tested in tests/upgrade.test.ts.
 *
 * Only features that work today are offered as reasons (email alerts,
 * visitor stats, own domain, more AI credits). Paid features that are not
 * built yet (WhatsApp button, bookings, CRM, SEO check) are left out until
 * they ship, so no one pays for something they cannot use.
 */

export type UpgradeReason =
  | { kind: "credits"; to: Exclude<PlanId, "free">; used: number; limit: number; nextLimit: number; resets: Date }
  | { kind: "enquiries"; to: "starter"; n: number }
  | { kind: "visits"; to: "starter"; n: number }
  | { kind: "domain"; to: "starter"; address: string };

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

export function upgradeReason(f: UpgradeFacts): UpgradeReason | null {
  const to = f.plan.id === "free" ? "starter" : f.plan.id === "starter" ? "pro" : null;
  if (!to) return null;
  // Out of credits is the most urgent: the owner cannot change their site.
  if (f.credits.used >= f.credits.limit) {
    return { kind: "credits", to, used: f.credits.used, limit: f.credits.limit, nextLimit: f.nextLimit(to), resets: f.credits.resets };
  }
  if (f.plan.id !== "free" || !f.published) return null;
  if (f.unread > 0 && !f.plan.alerts) return { kind: "enquiries", to: "starter", n: f.unread };
  if (f.weekViews >= VISITS_WORTH_SAYING && !f.plan.stats) return { kind: "visits", to: "starter", n: f.weekViews };
  if (f.address && !f.plan.customDomain) return { kind: "domain", to: "starter", address: f.address };
  return null;
}
