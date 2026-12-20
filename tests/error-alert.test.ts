import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/db", () => ({ getDb: () => { throw new Error("no db in tests"); } }));

describe("error alerts", async () => {
  const { errorAlertEmail, alertError } = await import("@/lib/monitoring/alert");
  const { providerRefused } = await import("@/lib/ai/freemodel");

  it("says what broke, where, and what it means", () => {
    const { subject, text } = errorAlertEmail("payments", new Error("Order not found"), "Razorpay webhook payment.captured pay_1");
    expect(subject).toBe("[StacksGPT] A payment step failed: Razorpay webhook payment.captured pay_1");
    expect(text).toContain("Error: Order not found");
    expect(text).toContain("Check the payment in Razorpay or Paddle");
  });

  it("keeps long errors short", () => {
    const { text } = errorAlertEmail("server", "x".repeat(5000), "route /studio");
    expect(text.length).toBeLessThan(1200);
  });

  it("alerts when the AI provider itself refuses, not for our own cap or bad replies", () => {
    expect(providerRefused({ ok: false, status: 402 })).toBe(true);
    expect(providerRefused({ ok: false, status: 503 })).toBe(true);
    expect(providerRefused({ ok: false, status: 404 })).toBe(true);
    expect(providerRefused({ ok: false, status: 429 })).toBe(false);
    expect(providerRefused({ ok: false, status: 400 })).toBe(false);
    expect(providerRefused({ ok: false })).toBe(false);
    expect(providerRefused({ ok: true, status: 200 })).toBe(false);
  });

  it("sends nothing outside production and never throws", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    await expect(alertError("ai", new Error("boom"), "test")).resolves.toBeUndefined();
    expect(fetchSpy).not.toHaveBeenCalled();
    fetchSpy.mockRestore();
  });
});
