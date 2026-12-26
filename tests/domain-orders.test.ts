/**
 * Buying a domain name, from payment to connection, refund and renewal.
 * Razorpay and Vercel are stand-ins, so nothing is ever bought or charged.
 * Needs OWNER_TEST_DATABASE_URL: a migrated, throwaway database.
 */
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { eq } from "drizzle-orm";

const url = process.env.OWNER_TEST_DATABASE_URL;
if (url) {
  Object.assign(process.env, { DATABASE_URL: url, RAZORPAY_KEY_ID: "rzp_test_x", RAZORPAY_KEY_SECRET: "x", VERCEL_API_TOKEN: "x", VERCEL_PROJECT_ID: "prj_x", VERCEL_TEAM_ID: "team_x" });
  delete process.env.RESEND_API_KEY;
}
vi.mock("@/lib/monitoring/alert", () => ({ alertError: vi.fn(async () => undefined) }));

const contact = { firstName: "Asha", lastName: "Rao", phone: "098765 43210", address1: "1 MG Road", city: "Pune", state: "Maharashtra", zip: "411001" };
const DAY = 86_400_000;

describe.skipIf(!url)("buying a domain name, in Postgres", () => {
  const user = { id: `o_${randomUUID()}`, email: `${randomUUID()}@example.com` };
  let db: ReturnType<typeof import("@/lib/db").getDb>;
  let schema: typeof import("@/lib/db").schema;
  let store: typeof import("@/lib/sites/store");
  let lib: typeof import("@/lib/domains/orders");

  /** The outside world, changed per test. */
  let world: { free: boolean; cost: number; buy: () => Response; order: string; refund: number; ours: number };
  let calls: { method: string; path: string; body: Record<string, unknown> }[];
  const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });
  const made = (part: string) => calls.filter((c) => c.path.includes(part));

  beforeAll(async () => {
    const mod = await import("@/lib/db");
    db = mod.getDb();
    schema = mod.schema;
    store = await import("@/lib/sites/store");
    lib = await import("@/lib/domains/orders");
    await db.insert(schema.user).values({ id: user.id, name: "Owner", email: user.email });
  });
  afterAll(async () => {
    vi.unstubAllGlobals();
    await db.delete(schema.domainOrder).where(eq(schema.domainOrder.userId, user.id));
    await db.delete(schema.user).where(eq(schema.user.id, user.id));
  });

  beforeEach(() => {
    calls = [];
    world = { free: true, cost: 11.9, buy: () => json({ orderId: "vo_1" }), order: "completed", refund: 200, ours: 404 };
    vi.stubGlobal("fetch", vi.fn(async (input: string | URL, init?: RequestInit) => {
      const u = new URL(String(input));
      const body = init?.body ? JSON.parse(String(init.body)) : {};
      calls.push({ method: init?.method ?? "GET", path: u.pathname, body });
      if (u.hostname === "api.razorpay.com") return u.pathname.endsWith("/refund") ? json(world.refund === 200 ? { id: "rfnd" } : { error: { description: "down" } }, world.refund) : json({ id: `order_${randomUUID()}`, amount: body.amount, currency: "INR" });
      if (u.pathname.endsWith("/tlds/supported")) return json(["com"]);
      if (u.pathname.endsWith("/domains/search")) return json({ results: body.domains.map((domain: string) => ({ domain, available: world.free, years: 1, price: world.cost, renewalPrice: world.cost })) });
      if (/\/(buy|renew)$/.test(u.pathname)) return world.buy();
      if (u.pathname.includes("/registrar/orders/")) return json({ status: world.order });
      if (u.pathname.endsWith("/price")) return json({ years: 1, purchasePrice: world.cost, renewalPrice: world.cost });
      if (u.pathname.endsWith("/auth-code")) return json({ authCode: "MOVE-ME" });
      if (u.pathname.startsWith("/v5/domains/")) return json({}, world.ours);
      if (u.hostname === "api.vercel.com") return json({ verified: true });
      return json({}, 500);
    }));
  });

  async function newSite(planInterval: "monthly" | "yearly" = "yearly") {
    const { templateContent } = await import("@/lib/sites/categories");
    const id = `site_${randomUUID()}`;
    await db.insert(schema.site).values({ id, userId: user.id, placeId: "demo", category: "dentist", content: templateContent("dentist", { name: "Smile" }), plan: "starter", planInterval, planUntil: new Date(Date.now() + 90 * DAY) });
    return (await store.getOwnedSite(user.id, id))!;
  }
  const row = async (id: string) => (await db.select().from(schema.domainOrder).where(eq(schema.domainOrder.id, id)))[0];
  /** Starts an order and has it paid, as Razorpay's signature check or webhook does. */
  async function paid(domain = `t${randomUUID().slice(0, 12)}.com`) {
    const site = await newSite();
    const started = await lib.startPurchase(site, user, domain, 1399, contact);
    if (!started.ok) throw new Error(started.error);
    await store.payRazorpayOrder(started.order.id, `pay_${started.order.id}`);
    return { site, domain, id: started.order.id, order: started.order };
  }
  /** As if the last touch was an hour and more ago. */
  const age = (id: string) => db.update(schema.domainOrder).set({ updatedAt: new Date(Date.now() - 2 * 3_600_000) }).where(eq(schema.domainOrder.id, id));

  it("charges the shown price, buys once, connects the website and forgets the address", async () => {
    const { site, domain, id, order } = await paid();
    expect(order.amount).toBe(139900);
    expect(made("/buy")).toHaveLength(0);
    // The browser and the webhook arrive together.
    await Promise.all([lib.fulfilDomainOrder(id), lib.fulfilDomainOrder(id)]);
    expect(made("/buy")).toHaveLength(1);
    expect(made("/buy")[0].body).toMatchObject({ autoRenew: false, years: 1, expectedPrice: 11.9, contactInformation: { phone: "+91.9876543210", country: "IN", email: user.email } });
    const done = await row(id);
    expect(done).toMatchObject({ status: "active", contact: null });
    expect(Math.round((done.expiresAt!.getTime() - Date.now()) / DAY)).toBeGreaterThanOrEqual(365);
    const after = (await store.getOwnedSite(user.id, site.id))!;
    expect(after).toMatchObject({ customDomain: `www.${domain}`, customDomainVerified: true });
    // The plan is untouched by a domain payment.
    expect(after.plan.id).toBe("starter");
    expect(made("/refund")).toHaveLength(0);
  });

  it("sells no name to a Starter site paid monthly", async () => {
    expect(await lib.startPurchase(await newSite("monthly"), user, "monthly.com", 1399, contact)).toMatchObject({ ok: false, status: 403 });
    expect(made("/v1/orders")).toHaveLength(0);
  });

  it("takes no payment for a taken name, a changed price or a bad address", async () => {
    const site = await newSite();
    world.free = false;
    expect(await lib.startPurchase(site, user, "gone.com", 1399, contact)).toMatchObject({ ok: false, status: 409 });
    world.free = true;
    world.cost = 20;
    expect(await lib.startPurchase(site, user, "dear.com", 1399, contact)).toMatchObject({ ok: false, price: 2399 });
    expect(await lib.startPurchase(site, user, "bad.com", 1399, { ...contact, zip: "12" })).toMatchObject({ ok: false, status: 400 });
    expect(made("/v1/orders")).toHaveLength(0);
  });

  it.each([
    ["the name was taken after paying", () => void (world.free = false), 0],
    ["the cost rose after paying", () => void (world.cost = 40), 0],
    ["Vercel refuses", () => void (world.buy = () => json({ code: "domain_not_available" }, 400)), 1],
    ["the registrar fails later", () => void (world.order = "failed"), 1],
  ])("refunds everything when %s", async (_why, change, buys) => {
    const { id, site } = await paid();
    change();
    await lib.fulfilDomainOrder(id);
    expect(made("/buy")).toHaveLength(buys);
    expect(made("/refund")).toEqual([expect.objectContaining({ path: `/v1/payments/pay_${id}/refund`, body: { amount: 139900 } })]);
    expect((await row(id)).status).toBe("refunded");
    expect((await store.getOwnedSite(user.id, site.id))!.customDomain).toBeNull();
  });

  it("tries a refund again when Razorpay is down", async () => {
    const { id, site } = await paid();
    world.free = false;
    world.refund = 500;
    await lib.fulfilDomainOrder(id);
    expect((await row(id)).status).toBe("refund_due");
    world.refund = 200;
    await age(id);
    await lib.settleDomainOrders({ siteId: site.id });
    expect((await row(id)).status).toBe("refunded");
  });

  it("does not refund while the name may have been bought, and finds out later", async () => {
    world.buy = () => json({}, 502);
    const { id, site } = await paid();
    await lib.fulfilDomainOrder(id);
    expect((await row(id)).status).toBe("buying");
    expect(made("/refund")).toHaveLength(0);
    world.ours = 200;
    await age(id);
    await lib.settleDomainOrders({ siteId: site.id });
    expect((await row(id)).status).toBe("active");
    expect(made("/buy")).toHaveLength(1);

    const other = await paid();
    await lib.fulfilDomainOrder(other.id);
    world.ours = 404;
    await age(other.id);
    await lib.settleDomainOrders({ siteId: other.site.id });
    expect((await row(other.id)).status).toBe("refunded");
  });

  it("sells one name to one customer when two pay for it", async () => {
    const domain = `t${randomUUID().slice(0, 12)}.com`;
    const [a, b] = [await paid(domain), await paid(domain).catch(() => null)];
    // The second cannot even start once the first has paid.
    expect(b).toBeNull();
    await lib.fulfilDomainOrder(a.id);
    expect((await row(a.id)).status).toBe("active");

    // Both had the payment window open: one gets the name, the other the money.
    const both = `t${randomUUID().slice(0, 12)}.com`;
    const ids: string[] = [];
    for (const site of [await newSite(), await newSite()]) {
      const started = await lib.startPurchase(site, user, both, 1399, contact);
      if (started.ok) ids.push(started.order.id);
    }
    for (const id of ids) await store.payRazorpayOrder(id, `pay_${id}`);
    calls = [];
    await Promise.all(ids.map((id) => lib.fulfilDomainOrder(id)));
    expect((await Promise.all(ids.map(row))).map((o) => o.status).sort()).toEqual(["active", "refunded"]);
    expect(made("/buy")).toHaveLength(1);
    expect(made("/refund")).toHaveLength(1);
  });

  it("forgets the address of a checkout nobody finished", async () => {
    const started = await lib.startPurchase(await newSite(), user, `t${randomUUID().slice(0, 12)}.com`, 1399, contact);
    if (!started.ok) throw new Error(started.error);
    await db.update(schema.domainOrder).set({ createdAt: new Date(Date.now() - 4 * DAY) }).where(eq(schema.domainOrder.id, started.order.id));
    await lib.settleDomainOrders();
    expect((await row(started.order.id)).contact).toBeNull();
  });

  it("reminds before the end, renews only after payment, and adds the year on", async () => {
    const { id, site, domain } = await paid();
    await lib.fulfilDomainOrder(id);
    const fresh = (await store.getOwnedSite(user.id, site.id))!;
    expect(await lib.startRenewal(fresh, user, domain, 1699)).toMatchObject({ ok: false, status: 409 });
    const ends = new Date(Date.now() + 20 * DAY);
    await db.update(schema.domainOrder).set({ expiresAt: ends }).where(eq(schema.domainOrder.id, id));
    expect((await lib.boughtNames(user.id, site.id))[0]).toMatchObject({ domain, state: "active", renewal: { rupees: 1699, years: 1 } });

    const started = await lib.startRenewal(fresh, user, domain, 1699);
    if (!started.ok) throw new Error(started.error);
    expect(made("/renew")).toHaveLength(0);
    await store.payRazorpayOrder(started.order.id, "pay_renew");
    await lib.fulfilDomainOrder(started.order.id);
    expect(made("/renew")).toHaveLength(1);
    expect(Math.round(((await row(id)).expiresAt!.getTime() - ends.getTime()) / DAY)).toBeGreaterThanOrEqual(365);
  });

  it("gives the transfer code to the customer who bought the name, on any plan, and to nobody else", async () => {
    const { id, site, domain } = await paid();
    await lib.fulfilDomainOrder(id);
    await db.update(schema.site).set({ plan: "free", planUntil: null }).where(eq(schema.site.id, site.id));
    expect(await lib.moveOutCode(user.id, domain)).toEqual({ code: "MOVE-ME" });
    expect(await lib.moveOutCode("someone-else", domain)).toBeNull();
  });
});
