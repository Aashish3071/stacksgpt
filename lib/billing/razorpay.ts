/**
 * Razorpay Standard Checkout, as pure functions so they can be tested:
 * what a plan costs in paise, the signature checks, and how long a payment
 * pays for.
 *
 * India is the one market Paddle does not serve well, so Indian visitors pay
 * in rupees through Razorpay. Razorpay orders are one-off payments, not
 * subscriptions: each payment buys one month or one year, and nothing is
 * charged again on its own.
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
