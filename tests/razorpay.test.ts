import { createHmac } from "node:crypto";
import { describe, expect, it } from "vitest";
import { carryRate, MIN_PAISE, orderAmount, paidUntil, receiptFor, verifyCheckoutSignature, verifyWebhookSignature } from "@/lib/billing/razorpay";

const secret = "rzp_test_secret";

describe("Razorpay amounts", () => {
  it("charges the INR price list in paise", () => {
    expect(orderAmount("starter", "monthly")).toBe(49_900);
    expect(orderAmount("starter", "yearly")).toBe(499_000);
    expect(orderAmount("pro", "monthly")).toBe(99_900);
    expect(orderAmount("pro", "yearly")).toBe(999_000);
    for (const plan of ["starter", "pro"] as const) for (const i of ["monthly", "yearly"] as const) expect(orderAmount(plan, i)).toBeGreaterThanOrEqual(MIN_PAISE);
  });
  it("keeps receipts within Razorpay's 40 characters", () => {
    expect(receiptFor("site_ZFf_98GFQ7nb_very_long_identifier").length).toBeLessThanOrEqual(40);
  });
});

describe("Razorpay checkout signature", () => {
  const sig = createHmac("sha256", secret).update("order_1|pay_1").digest("hex");
  it("accepts HMAC-SHA256(order_id|payment_id)", () => {
    expect(verifyCheckoutSignature("order_1", "pay_1", sig, secret)).toBe(true);
  });
  it("rejects a wrong order, payment, secret or missing signature", () => {
    expect(verifyCheckoutSignature("order_2", "pay_1", sig, secret)).toBe(false);
    expect(verifyCheckoutSignature("order_1", "pay_2", sig, secret)).toBe(false);
    expect(verifyCheckoutSignature("order_1", "pay_1", sig, "other")).toBe(false);
    expect(verifyCheckoutSignature("order_1", "pay_1", "", secret)).toBe(false);
    expect(verifyCheckoutSignature("order_1", "pay_1", "abc", secret)).toBe(false);
  });
});

describe("Razorpay webhook signature", () => {
  const body = '{"event":"payment.captured"}';
  const sig = createHmac("sha256", secret).update(body).digest("hex");
  it("accepts the raw body's HMAC and rejects changes", () => {
    expect(verifyWebhookSignature(body, sig, secret)).toBe(true);
    expect(verifyWebhookSignature(body + " ", sig, secret)).toBe(false);
    expect(verifyWebhookSignature(body, null, secret)).toBe(false);
  });
});

describe("paid time", () => {
  const now = new Date("2026-12-10T12:00:00Z");
  it("buys a month or a year from now", () => {
    expect(paidUntil("monthly", now).toISOString()).toBe("2027-01-10T12:00:00.000Z");
    expect(paidUntil("yearly", now).toISOString()).toBe("2027-12-10T12:00:00.000Z");
  });
  it("adds a renewal on to time already paid", () => {
    expect(paidUntil("monthly", now, new Date("2026-12-20T12:00:00Z")).toISOString()).toBe("2027-01-20T12:00:00.000Z");
  });
  it("ignores time that has already run out", () => {
    expect(paidUntil("monthly", now, new Date("2026-11-01T00:00:00Z")).toISOString()).toBe("2027-01-10T12:00:00.000Z");
  });
  it("converts time left when the plan changes, at the two prices", () => {
    // 20 days of Starter (₹499) become about 10 days of Pro (₹999).
    const until = paidUntil("monthly", now, new Date("2026-12-30T12:00:00Z"), carryRate("starter", "pro"));
    const days = (until.getTime() - paidUntil("monthly", now).getTime()) / 86400000;
    expect(days).toBeCloseTo(20 * (499 / 999), 3);
  });
});
