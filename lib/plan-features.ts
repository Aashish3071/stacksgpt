import type { Builder } from "@/lib/i18n/builder";
import { planFor, PLANS, type Plan, type PlanId } from "@/lib/plans";

export type FeatureKey = keyof Builder["plan"]["features"];

/** What a plan includes, in the order the pricing page lists it. */
export function planFeatures(plan: Plan): [FeatureKey, boolean][] {
  return [
    ["pages", true],
    ["address", true],
    ["noBadge", !plan.badge],
    ["domain", plan.customDomain],
    ["whatsapp", plan.whatsappButton],
    [({ once: "seoOnce", monthly: "seoMonthly", weekly: "seoWeekly" } as const)[plan.seoCheck], true],
    ["alerts", plan.alerts],
    ["stats", plan.stats],
    ["bookings", plan.bookings],
    ["crm", plan.crm],
    ["weekly", plan.weeklyEmail],
    ["language", plan.languages >= 2],
    ["priority", plan.prioritySupport],
  ];
}

/** What a paid plan adds to Free, for the welcome after buying it. */
export function unlockedFeatures(plan: Plan): FeatureKey[] {
  const free = new Set(planFeatures(PLANS.free).flatMap(([key, on]) => (on ? [key] : [])));
  return planFeatures(plan).flatMap(([key, on]) => (on && !free.has(key) ? [key] : []));
}

/** Rows that compare paid plans at one billing: whatever at least one paid plan adds to Free, read from PLANS. */
export function compareRows(interval: "monthly" | "yearly"): { key: FeatureKey; in: Record<Exclude<PlanId, "free">, boolean> }[] {
  const on = (plan: Plan) => new Set(planFeatures(plan).filter(([, yes]) => yes).map(([key]) => key));
  const free = on(PLANS.free);
  const starter = on(planFor("starter", interval));
  const pro = on(planFor("pro", interval));
  // Pro's weekly SEO check covers Starter's monthly one.
  if (PLANS.pro.seoCheck === "weekly") pro.add("seoMonthly");
  const keys = [...new Set([...starter, ...pro])].filter((key) => !free.has(key));
  return keys
    .map((key) => ({ key, in: { starter: starter.has(key), pro: pro.has(key) } }))
    // What both plans have comes first, then what only Pro adds.
    .sort((a, b) => Number(b.in.starter) - Number(a.in.starter));
}
