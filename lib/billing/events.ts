/**
 * Paddle Billing webhooks, as pure functions so they can be tested:
 * checking the Paddle-Signature header and turning a subscription event
 * into the plan a site should be on.
 */
import { createHmac, timingSafeEqual } from "node:crypto";
import type { PlanId } from "@/lib/plans";
import type { Interval } from "./intent";

/** Paddle signs `${ts}:${rawBody}` with HMAC-SHA256 (hex). Rejects old timestamps to stop replays. */
export function verifySignature(header: string | null, rawBody: string, secret: string, now = Date.now(), toleranceSeconds = 60): boolean {
  if (!header || !secret) return false;
  let ts = "";
  const sigs: string[] = [];
  for (const part of header.split(";")) {
    const [k, v] = part.split("=", 2).map((x) => x?.trim() ?? "");
    if (k === "ts") ts = v;
    else if (k === "h1" && v) sigs.push(v);
  }
  if (!/^\d+$/.test(ts) || sigs.length === 0) return false;
  if (Math.abs(now / 1000 - Number(ts)) > toleranceSeconds) return false;
  const expected = Buffer.from(createHmac("sha256", secret).update(`${ts}:${rawBody}`, "utf8").digest("hex"), "utf8");
  return sigs.some((sig) => {
    const given = Buffer.from(sig, "utf8");
    return given.length === expected.length && timingSafeEqual(given, expected);
  });
}

export type PriceMap = Partial<Record<string, Exclude<PlanId, "free">>>;

/** Days a plan keeps working after a billing period ends, while Paddle retries a payment or a webhook is late. */
export const GRACE_DAYS = 3;

export type SubscriptionData = {
  id: string;
  status: string;
  customer_id?: string | null;
  custom_data?: Record<string, unknown> | null;
  items?: { price?: { id?: string } | null; price_id?: string }[];
  billing_cycle?: { interval: string; frequency: number } | null;
  current_billing_period?: { starts_at: string; ends_at: string } | null;
  scheduled_change?: { action: string; effective_at: string } | null;
  canceled_at?: string | null;
};

export type PlanUpdate = {
  siteId: string | null;
  subscriptionId: string;
  customerId: string | null;
  plan: PlanId;
  planUntil: Date | null;
  /** How the subscription is billed; null when the site drops to Free. */
  planInterval: Interval | null;
};

/** The paid plan a subscription's items buy, the highest if there are several. */
export function planFromItems(items: SubscriptionData["items"], prices: PriceMap): Exclude<PlanId, "free"> | null {
  let best: Exclude<PlanId, "free"> | null = null;
  for (const item of items ?? []) {
    const id = item.price?.id ?? item.price_id;
    const plan = id ? prices[id] : undefined;
    if (plan === "pro") return "pro";
    if (plan === "starter") best = "starter";
  }
  return best;
}

/**
 * What a subscription event means for the site. A live subscription keeps
 * the plan until the end of the paid period plus a few days' grace (the next
 * renewal event moves it on). A cancelled one keeps it until the period it
 * paid for ends; with no period left it drops to Free at once.
 */
export function planUpdate(data: SubscriptionData, prices: PriceMap, now = new Date()): PlanUpdate | null {
  const siteId = typeof data.custom_data?.siteId === "string" ? data.custom_data.siteId : null;
  const plan = planFromItems(data.items, prices);
  const base = { siteId, subscriptionId: data.id, customerId: data.customer_id ?? null };
  const periodEnd = data.current_billing_period?.ends_at ? new Date(data.current_billing_period.ends_at) : null;
  const withGrace = (d: Date) => new Date(d.getTime() + GRACE_DAYS * 86400000);

  const planInterval: Interval = data.billing_cycle?.interval === "year" ? "yearly" : "monthly";

  if (!plan) return null;
  switch (data.status) {
    case "active":
    case "trialing":
    case "past_due":
      return { ...base, plan, planUntil: periodEnd ? withGrace(periodEnd) : null, planInterval };
    case "canceled":
    case "paused":
      if (periodEnd && periodEnd.getTime() > now.getTime()) return { ...base, plan, planUntil: periodEnd, planInterval };
      return { ...base, plan: "free", planUntil: null, planInterval: null };
    default:
      return null;
  }
}

/**
 * Whether Paddle will charge this subscription again. A cancelled one, or one
 * set to cancel at the end of its period, will not; anything else (active,
 * trialing, past due, paused) still can. Used before deleting a website, so
 * nobody keeps paying for a site that is gone.
 */
export function subscriptionRenews(data: Pick<SubscriptionData, "status" | "scheduled_change">): boolean {
  if (data.status === "canceled") return false;
  if (data.scheduled_change?.action === "cancel") return false;
  return true;
}
