import "server-only";
import { PLANS } from "@/lib/plans";
import { razorpay, razorpayApiBase } from "./config";
import type { Interval, PaidPlan } from "./intent";
import { chargeCount, orderAmount } from "./razorpay";

export type RazorpayOrder = { id: string; amount: number; currency: string; status: string; receipt?: string | null };

export class RazorpayError extends Error {
  /** 401 when Razorpay refused our keys, 500 for anything else. */
  readonly auth: boolean;
  constructor(message: string, auth: boolean) {
    super(message);
    this.auth = auth;
  }
}

async function call<T>(method: string, path: string, body?: unknown): Promise<T> {
  if (!razorpay.keyId || !razorpay.keySecret) throw new RazorpayError("RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET are not set.", true);
  const auth = Buffer.from(`${razorpay.keyId}:${razorpay.keySecret}`, "utf8").toString("base64");
  const res = await fetch(`${razorpayApiBase}${path}`, {
    method,
    headers: { authorization: `Basic ${auth}`, "content-type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
    cache: "no-store",
    signal: AbortSignal.timeout(15_000),
  });
  const json = (await res.json().catch(() => null)) as (T & { error?: { description?: string; code?: string } }) | null;
  if (!res.ok || !json) {
    throw new RazorpayError(`Razorpay ${method} ${path} failed (${res.status}): ${json?.error?.description ?? ""}`.slice(0, 300), res.status === 401);
  }
  return json;
}

/** Creates the order the checkout is opened with. `notes` come back on the payment and the webhook. */
export async function createOrder(input: { amount: number; receipt: string; notes: Record<string, string> }): Promise<RazorpayOrder> {
  return call<RazorpayOrder>("POST", "/orders", {
    amount: input.amount,
    currency: "INR",
    receipt: input.receipt,
    notes: input.notes,
    payment_capture: 1,
  });
}


/** Gives the whole payment back. A payment already given back counts as done. */
export async function refundPayment(paymentId: string, amount: number): Promise<void> {
  try {
    await call("POST", `/payments/${encodeURIComponent(paymentId)}/refund`, { amount });
  } catch (error) {
    if (error instanceof RazorpayError && /fully refunded/i.test(error.message)) return;
    throw error;
  }
}

/* ---------- Subscriptions ---------- */

export type RazorpaySubscriptionEntity = {
  id: string;
  status: string;
  /** Unix seconds. */
  current_end?: number | null;
  paid_count?: number;
};

type RazorpayPlan = { id: string; period: string; interval: number; item: { amount: number; currency: string }; notes?: Record<string, string> | unknown[] };

const planIds = new Map<string, string>();

/**
 * The Razorpay plan for this price, made the first time it is needed. Found
 * again by its note, which has the amount in it: a new price in lib/plans.ts
 * gets a new Razorpay plan, and existing subscriptions keep the old one.
 */
async function planIdFor(plan: PaidPlan, interval: Interval): Promise<string> {
  const amount = orderAmount(plan, interval);
  const key = `${plan}_${interval}_${amount}`;
  const known = planIds.get(key);
  if (known) return known;
  const period = interval;
  const { items } = await call<{ items: RazorpayPlan[] }>("GET", "/plans?count=100");
  const found = items.find(
    (p) => (p.notes as Record<string, string> | undefined)?.stacksgpt === key && p.item.amount === amount && p.item.currency === "INR" && p.period === period && p.interval === 1,
  );
  const id =
    found?.id ??
    (
      await call<RazorpayPlan>("POST", "/plans", {
        period,
        interval: 1,
        item: { name: `StacksGPT ${PLANS[plan].name} (${interval})`, amount, currency: "INR" },
        notes: { stacksgpt: key },
      })
    ).id;
  planIds.set(key, id);
  return id;
}

/** Starts a subscription the owner then approves in checkout, within the hour. */
export async function createSubscription(input: { plan: PaidPlan; interval: Interval; startAt: Date | null; notes: Record<string, string> }): Promise<RazorpaySubscriptionEntity> {
  return call<RazorpaySubscriptionEntity>("POST", "/subscriptions", {
    plan_id: await planIdFor(input.plan, input.interval),
    total_count: chargeCount(input.interval),
    quantity: 1,
    customer_notify: true,
    expire_by: Math.floor(Date.now() / 1000) + 3600,
    ...(input.startAt ? { start_at: Math.floor(input.startAt.getTime() / 1000) } : {}),
    notes: input.notes,
  });
}

export async function getSubscription(id: string): Promise<RazorpaySubscriptionEntity> {
  return call<RazorpaySubscriptionEntity>("GET", `/subscriptions/${encodeURIComponent(id)}`);
}

/** Stops a subscription at once, so it never charges again. One that is over already counts as stopped. */
export async function stopSubscription(id: string): Promise<void> {
  try {
    await call("POST", `/subscriptions/${encodeURIComponent(id)}/cancel`, { cancel_at_cycle_end: false });
  } catch (error) {
    const now = await getSubscription(id).catch(() => null);
    if (now && ["cancelled", "completed", "expired"].includes(now.status)) return;
    throw error;
  }
}

export async function getPayment(id: string): Promise<{ id: string; amount: number; currency: string; status: string }> {
  return call("GET", `/payments/${encodeURIComponent(id)}`);
}
