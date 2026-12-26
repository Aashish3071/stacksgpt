/**
 * Razorpay Standard Checkout, as pure functions so they can be tested:
 * what a plan costs in paise, the signature checks, and how long a payment
 * pays for.
 *
 * India is the one market Paddle does not serve well, so Indian visitors pay
 * in rupees through Razorpay. Plans renew by themselves through Razorpay
 * Subscriptions once those are switched on (lib/billing/subscriptions.ts).
 * Razorpay orders are one-off payments: credit packs, domain names, and
 * plans until then, where each payment buys one month or one year.
 */
import { createHmac, timingSafeEqual } from "node:crypto";
import { creditPack, PRICES } from "@/lib/plans";
import type { Interval, PaidPlan } from "./intent";

/** Razorpay refuses anything smaller. */
export const MIN_PAISE = 100;

/** What a plan costs in paise (Razorpay's smallest unit), from the INR price list. */
export function orderAmount(plan: PaidPlan, interval: Interval): number {
  return PRICES[plan].INR[interval] * 100;
}

/** What a credit pack costs in paise, or null when there is no such pack in rupees. */
export function packAmount(credits: unknown): number | null {
  const rupees = creditPack(credits)?.price.INR;
  return rupees ? rupees * 100 : null;
}

function equals(a: string, b: string): boolean {
  const x = Buffer.from(a, "utf8");
  const y = Buffer.from(b, "utf8");
  return x.length === y.length && timingSafeEqual(x, y);
}

/**
 * The signature Razorpay's checkout hands back: HMAC-SHA256 of
 * `${order_id}|${payment_id}` with the key secret.
 */
export function verifyCheckoutSignature(orderId: string, paymentId: string, signature: string | null | undefined, secret: string): boolean {
  if (!orderId || !paymentId || !signature || !secret) return false;
  return equals(createHmac("sha256", secret).update(`${orderId}|${paymentId}`, "utf8").digest("hex"), signature.trim());
}

/** Webhook signature: HMAC-SHA256 of the raw body with the webhook secret. */
export function verifyWebhookSignature(rawBody: string, signature: string | null | undefined, secret: string): boolean {
  if (!signature || !secret) return false;
  return equals(createHmac("sha256", secret).update(rawBody, "utf8").digest("hex"), signature.trim());
}

/**
 * How long a payment pays for, counted from `from`: a month or a year.
 * Paid time the site still has is kept, so a renewal adds on. When the plan
 * changes, that time is converted at the two plans' prices (`carry`, e.g.
 * 499/999 when Starter time becomes Pro time), so switching plans neither
 * loses nor gains money's worth.
 */
export function paidUntil(interval: Interval, from: Date, current?: Date | null, carry = 1): Date {
  const left = current ? Math.max(0, current.getTime() - from.getTime()) : 0;
  const end = new Date(from.getTime() + Math.round(left * carry));
  if (interval === "yearly") end.setUTCFullYear(end.getUTCFullYear() + 1);
  else end.setUTCMonth(end.getUTCMonth() + 1);
  return end;
}

/** The rate at which time left on one plan turns into time on another (see paidUntil). */
export function carryRate(from: PaidPlan, to: PaidPlan): number {
  return PRICES[from].INR.monthly / PRICES[to].INR.monthly;
}

/** Receipt shown on the Razorpay payment: short, and tied to the site. */
export function receiptFor(siteId: string, now = new Date()): string {
  return `sg_${siteId.slice(-12)}_${now.getTime().toString(36)}`.slice(0, 40);
}

/* ---------- Subscriptions ---------- */

const DAY = 86_400_000;

/**
 * The signature checkout hands back for a subscription: HMAC-SHA256 of
 * `${payment_id}|${subscription_id}` (the other way round from orders).
 */
export function verifySubscriptionSignature(subscriptionId: string, paymentId: string, signature: string | null | undefined, secret: string): boolean {
  if (!subscriptionId || !paymentId || !signature || !secret) return false;
  return equals(createHmac("sha256", secret).update(`${paymentId}|${subscriptionId}`, "utf8").digest("hex"), signature.trim());
}

/** Paid time a site has left, converted to the plan it moves to (see carryRate), in milliseconds. */
export function timeLeft(site: { plan?: string | null; planUntil?: Date | null }, to: PaidPlan, now: Date): number {
  if ((site.plan !== "starter" && site.plan !== "pro") || !site.planUntil) return 0;
  return Math.max(0, Math.round((site.planUntil.getTime() - now.getTime()) * carryRate(site.plan, to)));
}

/**
 * When a new subscription takes its first payment: once the time already
 * paid for is over, or at once (null) when under two days are left. Banks
 * must announce a UPI or card charge a day ahead, so nothing sooner works.
 */
export function firstCharge(left: number, now: Date): Date | null {
  return left >= 2 * DAY ? new Date(now.getTime() + left) : null;
}

/** Charges a subscription is made for: ten years' worth, since Razorpay needs an end. */
export function chargeCount(interval: Interval): number {
  return interval === "yearly" ? 10 : 120;
}
