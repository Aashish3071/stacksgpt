import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  user: vi.fn(), site: vi.fn(), enabled: vi.fn(), binding: vi.fn(), reconcile: vi.fn(),
  create: vi.fn(), quote: vi.fn(), cancel: vi.fn(), client: vi.fn(),
}));
vi.mock("@/lib/auth", () => ({ getCurrentUser: mocks.user }));
vi.mock("@/lib/sites/store", () => ({ getOwnedSite: mocks.site }));
vi.mock("@/lib/billing/razorpay", () => ({
  razorpayEnabled: mocks.enabled, razorpayBinding: mocks.binding, reconcileRazorpay: mocks.reconcile,
  createRazorpaySubscription: mocks.create, razorpayQuote: mocks.quote, cancelRazorpay: mocks.cancel, razorpayClient: mocks.client,
}));
import { POST } from "@/app/api/razorpay/route";

function request(body: unknown, origin = "https://app.stacksgpt.com") {
  return new Request("https://app.stacksgpt.com/api/razorpay", {
    method: "POST", headers: { origin, "content-type": "application/json" }, body: JSON.stringify(body),
  });
}
beforeEach(() => {
  vi.resetAllMocks();
  mocks.user.mockResolvedValue({ id: "user_a", email: "owner@example.com" });
  mocks.site.mockResolvedValue({ id: "site_a" });
  mocks.enabled.mockReturnValue(true);
  mocks.binding.mockResolvedValue({ subscriptionId: "sub_owned" });
});
describe("Razorpay checkout boundaries", () => {
  it("rejects another origin before reading a session", async () => {
    expect((await POST(request({ action: "create", siteId: "site_a" }, "https://other.example"))).status).toBe(403);
    expect(mocks.user).not.toHaveBeenCalled();
  });
  it("requires sign-in", async () => {
    mocks.user.mockResolvedValue(null);
    expect((await POST(request({ action: "create", siteId: "site_a" }))).status).toBe(401);
    expect(mocks.create).not.toHaveBeenCalled();
  });
  it("requires site ownership", async () => {
    mocks.site.mockResolvedValue(null);
    expect((await POST(request({ action: "create", siteId: "site_b", plan: "pro", interval: "monthly" }))).status).toBe(404);
    expect(mocks.create).not.toHaveBeenCalled();
  });
  it("rejects missing verification fields and another subscription without activation", async () => {
    expect((await POST(request({ action: "verify", siteId: "site_a" }))).status).toBe(400);
    expect((await POST(request({ action: "verify", siteId: "site_a", razorpay_payment_id: "pay_123",
      razorpay_subscription_id: "sub_other", razorpay_signature: "a".repeat(64) }))).status).toBe(400);
    expect(mocks.reconcile).not.toHaveBeenCalled();
    expect(mocks.client).not.toHaveBeenCalled();
  });
  it("uses the server price function rather than a client amount", async () => {
    mocks.create.mockResolvedValue({ amount: 1500, currency: "USD", subscription_id: "sub_owned" });
    const response = await POST(request({ action: "create", siteId: "site_a", plan: "starter", interval: "monthly", amount: 100 }));
    expect(response.status).toBe(200);
    expect(mocks.create).toHaveBeenCalledWith("user_a", "site_a", "starter", "monthly");
    expect((await response.json()).amount).toBe(1500);
  });
});
