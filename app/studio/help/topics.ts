import { PLANS, type Plan } from "@/lib/plans";

export const HELP_TOPICS = ["design", "publishing", "billing", "other"] as const;
export type HelpTopic = (typeof HELP_TOPICS)[number];

/** The owner's best plan across their websites: Pro if any website is on Pro. */
export function bestPlan(plans: Plan[]): Plan {
  if (plans.some((p) => p.id === "pro")) return PLANS.pro;
  if (plans.some((p) => p.id === "starter")) return PLANS.starter;
  return PLANS.free;
}
