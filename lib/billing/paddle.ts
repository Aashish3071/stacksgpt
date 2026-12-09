import "server-only";
import { apiBase, paddle, type Interval, type PaidPlan } from "./config";
import type { SubscriptionData } from "./events";

async function call<T>(method: string, path: string, body?: unknown): Promise<T> {
  if (!paddle.apiKey) throw new Error("PADDLE_API_KEY is not set.");
  const res = await fetch(`${apiBase}${path}`, {
    method,
    headers: { authorization: `Bearer ${paddle.apiKey}`, "content-type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
    cache: "no-store",
    signal: AbortSignal.timeout(15_000),
  });
  const json = (await res.json().catch(() => null)) as { data?: T; error?: { detail?: string } } | null;
  if (!res.ok || !json?.data) throw new Error(`Paddle ${method} ${path} failed (${res.status}): ${json?.error?.detail ?? ""}`.slice(0, 300));
  return json.data;
}

/** Moves an existing subscription to another plan or billing interval, charging the difference now. */
export async function changeSubscription(subscriptionId: string, plan: PaidPlan, interval: Interval): Promise<void> {
  const priceId = paddle.prices[plan][interval];
  if (!priceId) throw new Error(`No Paddle price for ${plan} ${interval}.`);
  await call("PATCH", `/subscriptions/${encodeURIComponent(subscriptionId)}`, {
    items: [{ price_id: priceId, quantity: 1 }],
    proration_billing_mode: "prorated_immediately",
  });
}

/** A link to Paddle's customer portal: invoices, payment method, cancel. */
export async function portalUrl(customerId: string, subscriptionId: string | null): Promise<string> {
  const data = await call<{ urls: { general: { overview: string }; subscriptions?: { id: string; cancel_subscription: string; update_subscription_payment_method: string }[] } }>(
    "POST",
    `/customers/${encodeURIComponent(customerId)}/portal-sessions`,
    subscriptionId ? { subscription_ids: [subscriptionId] } : {},
  );
  return data.urls.general.overview;
}

/** The subscription as Paddle has it now: status and any scheduled cancellation. */
export async function getSubscription(subscriptionId: string): Promise<SubscriptionData> {
  return call<SubscriptionData>("GET", `/subscriptions/${encodeURIComponent(subscriptionId)}`);
}
