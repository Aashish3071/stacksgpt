import { createHmac } from "node:crypto";
import { describe, expect, it } from "vitest";
import { validRazorpaySignature } from "@/lib/billing/razorpay-signature";
import { razorpayEnabled } from "@/lib/billing/razorpay";
import { vi, afterEach } from "vitest";

afterEach(() => vi.unstubAllEnvs());

describe("Razorpay payment signatures", () => {
  const secret = "test-secret";
  const message = "pay_123|sub_456";
  const signature = createHmac("sha256", secret).update(message).digest("hex");
  it("accepts the documented subscription signature order", () => {
    expect(validRazorpaySignature(message, signature, secret)).toBe(true);
    expect(validRazorpaySignature("sub_456|pay_123", signature, secret)).toBe(false);
  });
  it("rejects tampering, another subscription, empty and malformed signatures", () => {
    expect(validRazorpaySignature("pay_123|sub_other", signature, secret)).toBe(false);
    expect(validRazorpaySignature(message, signature, "wrong")).toBe(false);
    for (const invalid of ["", "0", "z".repeat(64), "a".repeat(62)]) {
      expect(validRazorpaySignature(message, invalid, secret)).toBe(false);
    }
  });
  it("verifies exact webhook bytes without accepting modified whitespace", () => {
    const body = '{"event":"subscription.charged"}';
    const signed = createHmac("sha256", secret).update(body).digest("hex");
    expect(validRazorpaySignature(body, signed, secret)).toBe(true);
    expect(validRazorpaySignature(body + " ", signed, secret)).toBe(false);
  });
});

describe("Razorpay rollout gate", () => {
  it("requires a webhook and all plans and respects tester restrictions", () => {
    vi.stubEnv("RAZORPAY_KEY_ID", "test");
    vi.stubEnv("RAZORPAY_KEY_SECRET", "secret");
    vi.stubEnv("RAZORPAY_WEBHOOK_SECRET", "");
    for (const p of ["STARTER_MONTHLY", "STARTER_YEARLY", "PRO_MONTHLY", "PRO_YEARLY"]) vi.stubEnv("RAZORPAY_PLAN_" + p, "plan_test");
    expect(razorpayEnabled("owner@example.com")).toBe(false);
    vi.stubEnv("RAZORPAY_WEBHOOK_SECRET", "webhook-secret");
    vi.stubEnv("RAZORPAY_CHECKOUT_TESTERS", "owner@example.com");
    expect(razorpayEnabled("OWNER@example.com")).toBe(true);
    expect(razorpayEnabled("other@example.com")).toBe(false);
  });
});
