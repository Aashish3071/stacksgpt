"use server";

import { requireUser } from "@/lib/auth";
import { captureStudio } from "@/lib/posthog-server";
import { paddle } from "@/lib/billing/config";
import { changeSubscription, portalUrl } from "@/lib/billing/paddle";
import { cancelRenewal } from "@/lib/billing/subscriptions";
import { getOwnedSite } from "@/lib/sites/store";

export type BillingResult = { ok: true; url?: string } | { ok: false };

/** Moves this site's Paddle subscription to another plan or interval. The webhook then updates the plan. */
export async function changePlanAction(siteId: string, plan: string, interval: string): Promise<BillingResult> {
  const user = await requireUser();
  const site = await getOwnedSite(user.id, String(siteId));
  if (!site?.paddleSubscriptionId) return { ok: false };
  if ((plan !== "starter" && plan !== "pro") || (interval !== "monthly" && interval !== "yearly")) return { ok: false };
  try {
    await changeSubscription(site.paddleSubscriptionId, plan, interval);
    await captureStudio("plan_changed", user, { site_id: site.id, from_plan: site.plan.id, plan, interval });
    return { ok: true };
  } catch (error) {
    console.error("changePlanAction", error);
    return { ok: false };
  }
}

/** A one-time link to Paddle's portal for invoices, card details and cancelling. */
export async function billingPortalAction(siteId: string): Promise<BillingResult> {
  const user = await requireUser();
  const site = await getOwnedSite(user.id, String(siteId));
  if (!site?.paddleCustomerId || !paddle.apiKey) return { ok: false };
  try {
    return { ok: true, url: await portalUrl(site.paddleCustomerId, site.paddleSubscriptionId) };
  } catch (error) {
    console.error("billingPortalAction", error);
    return { ok: false };
  }
}

/** Stops this site's Razorpay subscription. The plan stays until the paid time ends. */
export async function cancelRenewalAction(siteId: string): Promise<BillingResult> {
  const user = await requireUser();
  const site = await getOwnedSite(user.id, String(siteId));
  if (!site) return { ok: false };
  try {
    if (!(await cancelRenewal(site))) return { ok: false };
    await captureStudio("plan_cancelled", user, { site_id: site.id, plan: site.plan.id, gateway: "razorpay" });
    return { ok: true };
  } catch (error) {
    console.error("cancelRenewalAction", error);
    return { ok: false };
  }
}
