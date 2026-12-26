/**
 * Plans in India that renew by themselves. Razorpay is a stand-in, so
 * nothing is ever charged. The Postgres part needs OWNER_TEST_DATABASE_URL:
 * a migrated, throwaway database.
 */
import { createHmac, randomUUID } from "node:crypto";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { eq } from "drizzle-orm";
import { firstCharge, timeLeft, verifySubscriptionSignature } from "@/lib/billing/razorpay";

const url = process.env.OWNER_TEST_DATABASE_URL;
if (url) {
  Object.assign(process.env, { DATABASE_URL: url, RAZORPAY_KEY_ID: "rzp_test_x", RAZORPAY_KEY_SECRET: "key-secret", RAZORPAY_WEBHOOK_SECRET: "hook-secret", RAZORPAY_SUBSCRIPTIONS: "1" });
  delete process.env.RESEND_API_KEY;
}
const alertError = vi.hoisted(() => vi.fn(async () => undefined));
vi.mock("@/lib/monitoring/alert", () => ({ alertError }));
const me = vi.hoisted(() => ({ user: null as { id: string; email: string } | null }));
vi.mock("@/lib/auth", () => ({ getCurrentUser: async () => me.user, requireUser: async () => me.user }));

const DAY = 86_400_000;

describe("subscription rules", () => {
  it("checks payment_id|subscription_id, not the order way round", () => {
    const sign = (text: string) => createHmac("sha256", "s").update(text).digest("hex");
    expect(verifySubscriptionSignature("sub_1", "pay_1", sign("pay_1|sub_1"), "s")).toBe(true);
    expect(verifySubscriptionSignature("sub_1", "pay_1", sign("sub_1|pay_1"), "s")).toBe(false);
    expect(verifySubscriptionSignature("sub_2", "pay_1", sign("pay_1|sub_1"), "s")).toBe(false);
  });
  it("waits with the first charge until paid time is over, converted to the new plan", () => {
    const now = new Date("2026-12-26T00:00:00Z");
    const site = { plan: "starter", planUntil: new Date(now.getTime() + 20 * DAY) };
    expect(timeLeft(site, "starter", now)).toBe(20 * DAY);
    expect(timeLeft(site, "pro", now) / DAY).toBeCloseTo((20 * 499) / 999, 3);
    expect(firstCharge(20 * DAY, now)).toEqual(site.planUntil);
    expect(firstCharge(1 * DAY, now)).toBeNull();
    expect(timeLeft({ plan: "free", planUntil: null }, "pro", now)).toBe(0);
  });
});

describe.skipIf(!url)("subscriptions, in Postgres", () => {
  const user = { id: `o_${randomUUID()}`, email: `${randomUUID()}@example.com` };
  let db: ReturnType<typeof import("@/lib/db").getDb>;
  let schema: typeof import("@/lib/db").schema;
  let store: typeof import("@/lib/sites/store");
  let lib: typeof import("@/lib/billing/subscriptions");
  let calls: { method: string; path: string; body: Record<string, unknown> }[];
  /** What Razorpay answers. */
  let world: { cancel: number; state: Record<string, unknown>; payment: number };

  beforeAll(async () => {
    const mod = await import("@/lib/db");
    db = mod.getDb();
    schema = mod.schema;
    store = await import("@/lib/sites/store");
    lib = await import("@/lib/billing/subscriptions");
    await db.insert(schema.user).values({ id: user.id, name: "Asha", email: user.email });
    me.user = user;
  });
  afterAll(async () => {
    vi.unstubAllGlobals();
    await db.delete(schema.razorpaySubscription).where(eq(schema.razorpaySubscription.userId, user.id));
    await db.delete(schema.user).where(eq(schema.user.id, user.id));
  });
  beforeEach(() => {
    alertError.mockClear();
    calls = [];
    world = { cancel: 200, state: {}, payment: 49_900 };
    const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });
    vi.stubGlobal("fetch", vi.fn(async (input: string | URL, init?: RequestInit) => {
      const u = new URL(String(input));
      const method = init?.method ?? "GET";
      calls.push({ method, path: u.pathname, body: init?.body ? JSON.parse(String(init.body)) : {} });
      if (u.pathname === "/v1/plans") return method === "GET" ? json({ items: [] }) : json({ id: `plan_${randomUUID()}` });
      if (u.pathname === "/v1/subscriptions") return json({ id: `sub_${randomUUID()}`, status: "created" });
      if (u.pathname.endsWith("/cancel")) return world.cancel === 200 ? json({ status: "cancelled" }) : json({ error: { description: "down" } }, world.cancel);
      if (u.pathname.startsWith("/v1/subscriptions/")) return json({ id: u.pathname.split("/").pop(), status: "active", ...world.state });
      if (u.pathname.startsWith("/v1/payments/")) return json({ id: "pay_1", amount: world.payment, currency: "INR", status: "captured" });
      return json({}, 500);
    }));
  });

  async function newSite(plan = "free", days: number | null = null) {
    const { templateContent } = await import("@/lib/sites/categories");
    const id = `site_${randomUUID()}`;
    await db.insert(schema.site).values({ id, userId: user.id, placeId: "demo", category: "dentist", content: templateContent("dentist", { name: "Smile" }), plan, planUntil: days === null ? null : new Date(Date.now() + days * DAY) });
    return id;
  }
  const load = async (id: string) => (await store.getOwnedSite(user.id, id))!;
  const row = async (id: string) => (await lib.getSubscriptionRow(id))!;
  const days = (d: Date | null) => (d!.getTime() - Date.now()) / DAY;
  const post = (body: unknown, headers: Record<string, string> = {}) => new Request("https://x.test", { method: "POST", body: JSON.stringify(body), headers });

  async function start(siteId: string, plan: "starter" | "pro", interval: "monthly" | "yearly") {
    const { POST } = await import("@/app/api/razorpay/create-subscription/route");
    const res = await POST(post({ siteId, plan, interval }));
    return { status: res.status, ...((await res.json()) as { subscription_id: string; starts_at: string | null }) };
  }
  async function approve(id: string, signature?: string) {
    const { POST } = await import("@/app/api/razorpay/verify-subscription/route");
    return POST(post({ razorpay_subscription_id: id, razorpay_payment_id: "pay_1", razorpay_signature: signature ?? createHmac("sha256", "key-secret").update(`pay_1|${id}`).digest("hex") }));
  }
  async function hook(type: string, id: string, entity: Record<string, unknown> = {}, amount?: number) {
    const { POST } = await import("@/app/api/razorpay/webhook/route");
    const event = { event: `subscription.${type}`, payload: { subscription: { entity: { id, status: "active", ...entity } }, ...(amount ? { payment: { entity: { id: "pay_h", amount, currency: "INR" } } } : {}) } };
    const res = await POST(post(event, { "x-razorpay-signature": createHmac("sha256", "hook-secret").update(JSON.stringify(event)).digest("hex") }));
    expect(res.status).toBe(200);
  }
  const inDays = (n: number) => Math.floor((Date.now() + n * DAY) / 1000);

  it("charges at once, renews on each charge, and applies events once", async () => {
    const siteId = await newSite();
    const s = await start(siteId, "starter", "monthly");
    expect(s.starts_at).toBeNull();
    expect(calls.find((c) => c.path === "/v1/subscriptions")!.body).toMatchObject({ total_count: 120, quantity: 1 });
    expect(calls.find((c) => c.path === "/v1/plans" && c.method === "POST")!.body).toMatchObject({ period: "monthly", interval: 1, item: { amount: 49_900, currency: "INR" } });
    // Nothing changes before the payment, or with a wrong signature or amount.
    await hook("authenticated", s.subscription_id);
    expect((await approve(s.subscription_id, "bad")).status).toBe(400);
    world.payment = 500;
    expect((await approve(s.subscription_id)).status).toBe(500);
    expect((await load(siteId)).plan.id).toBe("free");

    world.payment = 49_900;
    expect((await approve(s.subscription_id)).status).toBe(200);
    expect(await load(siteId)).toMatchObject({ plan: { id: "starter" }, planInterval: "monthly", razorpaySubscriptionId: s.subscription_id });
    await hook("charged", s.subscription_id, { current_end: inDays(30), paid_count: 1 }, 49_900);
    expect(days((await load(siteId)).planUntil)).toBeLessThan(32);

    for (let i = 0; i < 2; i++) await hook("charged", s.subscription_id, { current_end: inDays(61), paid_count: 2 }, 49_900);
    expect(days((await load(siteId)).planUntil)).toBeCloseTo(61, 1);
    // An old event arriving late takes nothing away.
    await hook("charged", s.subscription_id, { current_end: inDays(30), paid_count: 1 }, 49_900);
    await hook("pending", s.subscription_id, { paid_count: 1 });
    expect(days((await load(siteId)).planUntil)).toBeCloseTo(61, 1);
    expect((await row(s.subscription_id)).status).toBe("active");
    // Same plan again is refused; a wrong amount is not applied.
    expect((await start(siteId, "starter", "monthly")).status).toBe(409);
    await hook("charged", s.subscription_id, { current_end: inDays(92), paid_count: 3 }, 100);
    expect(days((await load(siteId)).planUntil)).toBeCloseTo(61, 1);
  });

  it("works from the webhook alone when the tab closes", async () => {
    const siteId = await newSite();
    const s = await start(siteId, "pro", "yearly");
    await hook("charged", s.subscription_id, { current_end: inDays(365), paid_count: 1 }, 999_000);
    expect(await load(siteId)).toMatchObject({ plan: { id: "pro" }, planInterval: "yearly" });
    await approve(s.subscription_id);
    expect(days((await load(siteId)).planUntil)).toBeCloseTo(365, 1);
  });

  it("keeps a plan until its end when cancelled, and can be switched back on without paying twice", async () => {
    const siteId = await newSite();
    const s = await start(siteId, "starter", "monthly");
    await hook("charged", s.subscription_id, { current_end: inDays(30), paid_count: 1 }, 49_900);
    world.cancel = 500;
    await expect(lib.cancelRenewal(await load(siteId))).rejects.toThrow();
    expect((await load(siteId)).razorpaySubscriptionId).toBe(s.subscription_id);
    world.cancel = 200;
    expect(await lib.cancelRenewal(await load(siteId))).toBe(true);
    const site = await load(siteId);
    expect(site).toMatchObject({ plan: { id: "starter" }, razorpaySubscriptionId: null });
    expect(days(site.planUntil)).toBeCloseTo(30, 1);
    // Late events do not bring it back; a charge after cancelling is reported for a refund.
    await hook("authenticated", s.subscription_id);
    await hook("cancelled", s.subscription_id, { status: "cancelled" });
    expect((await load(siteId)).razorpaySubscriptionId).toBeNull();
    await hook("charged", s.subscription_id, { current_end: inDays(60), paid_count: 2 }, 49_900);
    expect(alertError).toHaveBeenLastCalledWith("payments", expect.stringContaining("after"), expect.stringContaining("pay_h"));

    const again = await start(siteId, "starter", "monthly");
    expect(days(new Date(again.starts_at!))).toBeCloseTo(30, 1);
    expect((await approve(again.subscription_id)).status).toBe(200);
    expect(days((await load(siteId)).planUntil)).toBeCloseTo(30, 1);
    expect((await load(siteId)).razorpaySubscriptionId).toBe(again.subscription_id);
  });

  it("switches plan with time converted, and stops the old subscription", async () => {
    const siteId = await newSite();
    const a = await start(siteId, "starter", "monthly");
    await hook("charged", a.subscription_id, { current_end: inDays(30), paid_count: 1 }, 49_900);
    const b = await start(siteId, "pro", "monthly");
    expect((await load(siteId)).plan.id).toBe("starter");
    calls = [];
    world.cancel = 500; // Razorpay is down: the daily job stops it later.
    await hook("authenticated", b.subscription_id);
    const site = await load(siteId);
    expect(site).toMatchObject({ plan: { id: "pro" }, razorpaySubscriptionId: b.subscription_id });
    expect(days(site.planUntil)).toBeCloseTo((30 * 499) / 999, 1);
    expect(calls.map((c) => c.path)).toContain(`/v1/subscriptions/${a.subscription_id}/cancel`);
    expect((await row(a.subscription_id)).status).toBe("ending");
    world.cancel = 200;
    await lib.settleSubscriptions();
    expect((await row(a.subscription_id)).status).toBe("ended");
    // The old one ending does not touch the new plan.
    await hook("cancelled", a.subscription_id, { status: "cancelled" });
    expect((await load(siteId)).razorpaySubscriptionId).toBe(b.subscription_id);
  });

  it("keeps the own domain of a paid year when going monthly, until the year ends", async () => {
    const siteId = await newSite();
    const a = await start(siteId, "starter", "yearly");
    await hook("charged", a.subscription_id, { current_end: inDays(365), paid_count: 1 }, 499_000);
    const b = await start(siteId, "starter", "monthly");
    await hook("authenticated", b.subscription_id);
    const site = await load(siteId);
    expect(site).toMatchObject({ planInterval: "monthly", plan: { id: "starter", customDomain: true } });
    expect(days(site.domainEnds)).toBeCloseTo(365, 1);
  });

  it("adds a last day of paid time on top when charging at once", async () => {
    const siteId = await newSite("starter", 1);
    const s = await start(siteId, "starter", "monthly");
    expect(s.starts_at).toBeNull();
    await hook("charged", s.subscription_id, { current_end: inDays(30), paid_count: 1 }, 49_900);
    expect(days((await load(siteId)).planUntil)).toBeCloseTo(31, 1);
    await hook("charged", s.subscription_id, { current_end: inDays(61), paid_count: 2 }, 49_900);
    expect(days((await load(siteId)).planUntil)).toBeCloseTo(62, 1);
  });

  it("emails once when a renewal fails, then falls back to Free after the grace days", async () => {
    const siteId = await newSite();
    const s = await start(siteId, "starter", "monthly");
    await hook("charged", s.subscription_id, { current_end: inDays(0), paid_count: 1 }, 49_900);
    const info = vi.spyOn(console, "info").mockImplementation(() => {});
    await hook("pending", s.subscription_id, { status: "pending", paid_count: 1 });
    await hook("pending", s.subscription_id, { status: "pending", paid_count: 1 });
    const { sendRenewalReminders } = await import("@/lib/billing/reminders-run");
    await sendRenewalReminders(20_000);
    expect(info.mock.calls.flat().filter((l) => String(l).includes(user.email))).toEqual([expect.stringContaining("did not go through")]);
    info.mockRestore();
    expect((await load(siteId)).plan.id).toBe("starter");
    await hook("halted", s.subscription_id, { status: "halted", paid_count: 1 });
    expect(await load(siteId)).toMatchObject({ plan: { id: "starter" }, razorpaySubscriptionId: null });
    expect((await row(s.subscription_id)).status).toBe("ended");
    const { activePlan } = await import("@/lib/plans");
    const [raw] = await db.select().from(schema.site).where(eq(schema.site.id, siteId));
    expect(activePlan(raw, new Date(Date.now() + 4 * DAY)).id).toBe("free");
  });

  it("finds a renewal whose webhook never came", async () => {
    const siteId = await newSite();
    const s = await start(siteId, "starter", "monthly");
    await hook("charged", s.subscription_id, { current_end: inDays(-1), paid_count: 1 }, 49_900);
    world.state = { paid_count: 2, current_end: inDays(29) };
    await lib.settleSubscriptions();
    expect(days((await load(siteId)).planUntil)).toBeCloseTo(29, 1);
  });

  it("switches a paid plan on when the signature does not match, by asking Razorpay", async () => {
    const siteId = await newSite();
    const s = await start(siteId, "starter", "monthly");
    // Not paid as far as Razorpay knows: nothing changes.
    world.state = { status: "created", paid_count: 0 };
    expect((await approve(s.subscription_id, "bad")).status).toBe(400);
    expect((await load(siteId)).plan.id).toBe("free");
    world.state = { paid_count: 1, current_end: inDays(30) };
    expect((await approve(s.subscription_id, "bad")).status).toBe(200);
    expect(await load(siteId)).toMatchObject({ plan: { id: "starter" }, razorpaySubscriptionId: s.subscription_id });
    expect(days((await load(siteId)).planUntil)).toBeCloseTo(30, 1);
    expect(alertError).toHaveBeenCalledWith("payments", expect.stringContaining("did not match"), expect.stringContaining(s.subscription_id));
  }, 15_000);

  it("switches on a payment nobody reported, when the owner opens the plan page or by the daily job", async () => {
    for (const look of [() => lib.catchUpSubscriptions(user.id), () => lib.settleSubscriptions()]) {
      const siteId = await newSite();
      const s = await start(siteId, "starter", "monthly");
      world.state = { status: "created", paid_count: 0 };
      await look();
      expect((await load(siteId)).plan.id).toBe("free");
      world.state = { paid_count: 1, current_end: inDays(30) };
      const first = await look();
      if (Array.isArray(first)) expect(first).toEqual([siteId]);
      await look();
      expect(await load(siteId)).toMatchObject({ plan: { id: "starter" }, razorpaySubscriptionId: s.subscription_id });
      expect(days((await load(siteId)).planUntil)).toBeCloseTo(30, 1);
    }
    // One that ran out unpaid is not asked about again.
    const s = await start(await newSite(), "pro", "monthly");
    world.state = { status: "expired", paid_count: 0 };
    await lib.catchUpSubscriptions(user.id);
    expect((await row(s.subscription_id)).status).toBe("ended");
  });

  it("blocks deleting an account while a plan renews", async () => {
    const { hasRenewingSubscription } = await import("@/lib/account");
    expect(await hasRenewingSubscription(user.id)).toBe(true);
    for (const site of await store.listSites(user.id)) await lib.cancelRenewal(site);
    expect(await hasRenewingSubscription(user.id)).toBe(false);
  });
});
