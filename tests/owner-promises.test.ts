/**
 * Database behaviour behind promises made to owners: the sign-up credits,
 * the Monday email and rupee payments. Runs only when
 * OWNER_TEST_DATABASE_URL points at a migrated, throwaway database.
 */
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { eq, sql } from "drizzle-orm";
import { hasEnquiryForm } from "@/lib/sites/pages";
import { ownCountries } from "@/lib/places/own-shared";

const url = process.env.OWNER_TEST_DATABASE_URL;
if (url) {
  process.env.DATABASE_URL = url;
  delete process.env.RESEND_API_KEY;
}

describe("enquiry form on any page", () => {
  it("finds a form that is only on the Contact page", () => {
    const code = { html: "<main></main>", css: "", fonts: [], pages: [{ id: "contact" as const, html: "<main><sg-enquiry></sg-enquiry></main>" }] };
    expect(hasEnquiryForm(code)).toBe(true);
    expect(hasEnquiryForm({ ...code, pages: [] })).toBe(false);
    expect(hasEnquiryForm(undefined)).toBe(false);
  });
});

describe("restoring an earlier design", () => {
  it("keeps the second language, email settings and WhatsApp number of today", async () => {
    const { templateContent } = await import("@/lib/sites/categories");
    const { restoreDesign } = await import("@/lib/sites/content");
    const old = { ...templateContent("dentist", { name: "Smile" }), code: { html: "old", css: "", fonts: [] } };
    const second = { language: "es" as const, pages: [] };
    const now = { ...old, code: { ...old.code, html: "new" }, contact: { ...old.contact, whatsapp: "+91 98765 43210" }, alerts: { enquiryEmails: false }, second };
    const back = restoreDesign(old, now);
    expect(back.code?.html).toBe("old");
    expect(back).toMatchObject({ second, alerts: { enquiryEmails: false }, contact: { whatsapp: "+91 98765 43210" } });
  });
});

describe("country list", () => {
  it("puts the launch markets first and names every country once", () => {
    const list = ownCountries("en");
    expect(list.slice(0, 2)).toEqual([{ code: "in", name: "India" }, { code: "ae", name: "United Arab Emirates" }]);
    expect(new Set(list.map((c) => c.code)).size).toBe(list.length);
  });
});

describe.skipIf(!url)("promises to owners, in Postgres", () => {
  const guest = `g_${randomUUID()}`;
  const owner = `o_${randomUUID()}`;
  const siteId = `site_${randomUUID()}`;
  let db: ReturnType<typeof import("@/lib/db").getDb>;
  let schema: typeof import("@/lib/db").schema;
  let store: typeof import("@/lib/sites/store");

  beforeAll(async () => {
    const mod = await import("@/lib/db");
    db = mod.getDb();
    schema = mod.schema;
    store = await import("@/lib/sites/store");
    const { templateContent } = await import("@/lib/sites/categories");
    const content = templateContent("dentist", { name: "Smile Park Dental" });
    const hourAgo = new Date(Date.now() - 3_600_000);
    await db.insert(schema.user).values([
      { id: guest, name: "Guest", email: `${guest}@example.com`, isAnonymous: true },
      { id: owner, name: "Owner", email: `${owner}@example.com` },
    ]);
    await db.insert(schema.site).values({ id: siteId, userId: guest, placeId: "demo", category: "dentist", content: { ...content, pageEdits: { month: "w0", n: 2 } }, createdAt: hourAgo });
    await db.insert(schema.siteMessage).values([1, 2, 3].map((n) => ({ id: `m_${randomUUID()}`, siteId, role: "user" as const, text: `change ${n}`, createdAt: new Date(hourAgo.getTime() + n * 1000) })));
  });

  afterAll(async () => {
    await db.delete(schema.user).where(eq(schema.user.id, owner));
    await db.delete(schema.user).where(eq(schema.user.id, guest));
  });

  it("gives the full 10 credits at sign-up, whatever the preview used", async () => {
    const { claimGuestSites } = await import("@/lib/guests");
    expect(await claimGuestSites(guest, owner)).toBe(1);
    const site = (await store.getOwnedSite(owner, siteId))!;
    const { used, period } = await store.creditsUsed(site);
    expect([used, period.limit]).toEqual([0, 10]);
  });

  it("keeps an order open when the plan could not be saved, so a retry applies it", async () => {
    const orderId = `order_${randomUUID()}`;
    await store.recordRazorpayOrder({ id: orderId, siteId, userId: owner, plan: "starter", interval: "monthly", amount: 49900 });
    await expect(store.payRazorpayOrder(orderId, "pay_1", new Date(NaN))).rejects.toThrow();
    expect((await store.getRazorpayOrder(orderId))?.status).not.toBe("paid");
    expect((await store.payRazorpayOrder(orderId, "pay_1")).applied).toBe(true);
    expect((await store.payRazorpayOrder(orderId, "pay_1")).applied).toBe(false);
    expect((await store.getOwnedSite(owner, siteId))?.plan.id).toBe("starter");
    expect((await store.getOwnedSite(owner, siteId))?.planInterval).toBe("monthly");
  });

  it("remembers a yearly payment", async () => {
    const orderId = `order_${randomUUID()}`;
    await store.recordRazorpayOrder({ id: orderId, siteId, userId: owner, plan: "pro", interval: "yearly", amount: 999000 });
    await store.payRazorpayOrder(orderId, "pay_2");
    expect(await store.getOwnedSite(owner, siteId)).toMatchObject({ planInterval: "yearly" });
  });

  it("keeps the own domain of a paid Starter year when a month is added", async () => {
    const end = new Date(Date.now() + 200 * 86_400_000);
    await db.update(schema.site).set({ plan: "starter", planInterval: "yearly", planUntil: end }).where(eq(schema.site.id, siteId));
    expect((await store.getOwnedSite(owner, siteId))?.plan.customDomain).toBe(true);
    const orderId = `order_${randomUUID()}`;
    await store.recordRazorpayOrder({ id: orderId, siteId, userId: owner, plan: "starter", interval: "monthly", amount: 49900 });
    await store.payRazorpayOrder(orderId, "pay_3");
    const site = (await store.getOwnedSite(owner, siteId))!;
    expect(site).toMatchObject({ planInterval: "monthly", domainEnds: end });
    expect(site.plan.customDomain).toBe(true);
    // Once that year is over, the added month has no own domain.
    await db.update(schema.site).set({ domainUntil: new Date(Date.now() - 1000) }).where(eq(schema.site.id, siteId));
    expect((await store.getOwnedSite(owner, siteId))?.plan.customDomain).toBe(false);
    await db.update(schema.site).set({ plan: "pro", planInterval: "yearly", domainUntil: null }).where(eq(schema.site.id, siteId));
  });

  it("sends the Monday summary to a Pro owner with an enquiry, and not to Starter", async () => {
    await db.insert(schema.enquiry).values({ id: `e_${randomUUID()}`, siteId, name: "Asha", contact: "asha@example.com", message: "Hello", ipHash: "x" });
    await db.update(schema.site).set({ publishedContent: sql`${schema.site.content}` }).where(eq(schema.site.id, siteId));
    const info = vi.spyOn(console, "info").mockImplementation(() => {});
    const { sendWeeklySummaries } = await import("@/lib/insights/run");
    await db.update(schema.site).set({ plan: "starter" }).where(eq(schema.site.id, siteId));
    await sendWeeklySummaries(20_000);
    expect(info.mock.calls.flat().join("\n")).not.toContain(`[weekly email for ${owner}@example.com]`);
    await db.update(schema.site).set({ plan: "pro" }).where(eq(schema.site.id, siteId));
    await sendWeeklySummaries(20_000);
    expect(info.mock.calls.flat().join("\n")).toContain(`[weekly email for ${owner}@example.com]`);
    info.mockRestore();
  });
});
