import { createHmac } from "node:crypto";
import { describe, expect, it } from "vitest";
import { GRACE_DAYS, planUpdate, subscriptionRenews, verifySignature } from "@/lib/billing/events";

const secret = "pdl_ntfset_test";
const sign = (ts: number, body: string) => `ts=${ts};h1=${createHmac("sha256", secret).update(`${ts}:${body}`).digest("hex")}`;

describe("Paddle signature", () => {
  const body = '{"event_type":"subscription.created"}';
  const now = 1_765_000_000_000;
  const ts = now / 1000;

  it("accepts a correct, fresh signature", () => {
    expect(verifySignature(sign(ts, body), body, secret, now)).toBe(true);
  });
  it("rejects a changed body, wrong secret, old timestamp or missing header", () => {
    expect(verifySignature(sign(ts, body), body + " ", secret, now)).toBe(false);
    expect(verifySignature(sign(ts, body), body, "other", now)).toBe(false);
    expect(verifySignature(sign(ts - 3600, body), body, secret, now)).toBe(false);
    expect(verifySignature(null, body, secret, now)).toBe(false);
    expect(verifySignature("ts=abc;h1=00", body, secret, now)).toBe(false);
  });
  it("accepts any h1 during secret rotation", () => {
    const header = `ts=${ts};h1=deadbeef;${sign(ts, body).split(";")[1]}`;
    expect(verifySignature(header, body, secret, now)).toBe(true);
  });
});

describe("subscription events", () => {
  const prices = { pri_s: "starter" as const, pri_p: "pro" as const };
  const now = new Date("2026-12-09T00:00:00Z");
  const period = { starts_at: "2026-12-01T00:00:00Z", ends_at: "2027-01-01T00:00:00Z" };
  const base = { id: "sub_1", customer_id: "ctm_1", custom_data: { siteId: "site_a" }, items: [{ price: { id: "pri_p" } }], current_billing_period: period };

  it("puts an active subscription on its plan until the period end plus grace", () => {
    const u = planUpdate({ ...base, status: "active" }, prices, now)!;
    expect(u).toMatchObject({ siteId: "site_a", plan: "pro", subscriptionId: "sub_1", customerId: "ctm_1" });
    expect(u.planUntil!.getTime()).toBe(new Date(period.ends_at).getTime() + GRACE_DAYS * 86400000);
  });
  it("remembers whether the subscription is paid monthly or yearly", () => {
    const cycle = (interval: string) => planUpdate({ ...base, status: "active", billing_cycle: { interval, frequency: 1 } }, prices, now)!.planInterval;
    expect(cycle("year")).toBe("yearly");
    expect(cycle("month")).toBe("monthly");
    expect(planUpdate({ ...base, status: "canceled", current_billing_period: null }, prices, now)!.planInterval).toBeNull();
  });
  it("keeps a cancelled plan until the paid period ends, then Free", () => {
    expect(planUpdate({ ...base, status: "canceled" }, prices, now)).toMatchObject({ plan: "pro", planUntil: new Date(period.ends_at) });
    expect(planUpdate({ ...base, status: "canceled", current_billing_period: null }, prices, now)).toMatchObject({ plan: "free", planUntil: null });
  });
  it("ignores unknown prices and statuses", () => {
    expect(planUpdate({ ...base, status: "active", items: [{ price: { id: "pri_x" } }] }, prices, now)).toBeNull();
    expect(planUpdate({ ...base, status: "weird" }, prices, now)).toBeNull();
  });
});

describe("deleting a site with a subscription", () => {
  it("is blocked while Paddle can still charge", () => {
    for (const status of ["active", "trialing", "past_due", "paused"]) expect(subscriptionRenews({ status })).toBe(true);
    expect(subscriptionRenews({ status: "active", scheduled_change: { action: "pause", effective_at: "2027-01-01T00:00:00Z" } })).toBe(true);
  });
  it("is allowed once cancelled or set to cancel", () => {
    expect(subscriptionRenews({ status: "canceled" })).toBe(false);
    expect(subscriptionRenews({ status: "active", scheduled_change: { action: "cancel", effective_at: "2027-01-01T00:00:00Z" } })).toBe(false);
  });
});
