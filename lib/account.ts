import "server-only";
import { and, eq, inArray, isNotNull } from "drizzle-orm";
import { getDb, schema } from "@/lib/db";
import { removeDomain } from "@/lib/domains/vercel";
import { domainsOf } from "@/lib/sites/store";
import { assertNoRazorpayRenewal } from "@/lib/billing/razorpay";
import { getSubscription } from "@/lib/billing/paddle";
import { subscriptionRenews } from "@/lib/billing/events";

export async function assertAccountBillingStopped(userId: string): Promise<void> {
  const sites = await getDb().select().from(schema.site).where(eq(schema.site.userId, userId));
  for (const site of sites) {
    await assertNoRazorpayRenewal(site.id);
    if (site.paddleSubscriptionId && subscriptionRenews(await getSubscription(site.paddleSubscriptionId))) {
      throw new Error("Stop subscription renewals in Plan and billing before deleting your account.");
    }
  }
}

/**
 * Everything we hold about an owner, for "Download my data", and deleting
 * it all. Google listing details are never stored, so they are not here;
 * each site's place ID is.
 */
export async function exportAccount(userId: string) {
  const db = getDb();
  const [profile] = await db
    .select({ name: schema.user.name, email: schema.user.email, image: schema.user.image, createdAt: schema.user.createdAt })
    .from(schema.user)
    .where(eq(schema.user.id, userId));
  const sites = await db.select().from(schema.site).where(eq(schema.site.userId, userId));
  const ids = sites.map((s) => s.id);
  const messages = ids.length
    ? await db
        .select({ siteId: schema.siteMessage.siteId, role: schema.siteMessage.role, text: schema.siteMessage.text, createdAt: schema.siteMessage.createdAt })
        .from(schema.siteMessage)
        .where(inArray(schema.siteMessage.siteId, ids))
        .orderBy(schema.siteMessage.createdAt)
    : [];
  const sessions = await db
    .select({ createdAt: schema.session.createdAt, expiresAt: schema.session.expiresAt, ipAddress: schema.session.ipAddress, userAgent: schema.session.userAgent })
    .from(schema.session)
    .where(eq(schema.session.userId, userId));
  const accounts = await db
    .select({ provider: schema.account.providerId, createdAt: schema.account.createdAt })
    .from(schema.account)
    .where(eq(schema.account.userId, userId));

  return {
    exportedAt: new Date().toISOString(),
    profile,
    signIn: accounts,
    sessions,
    websites: sites.map((s) => ({
      id: s.id,
      googlePlaceId: s.placeId,
      category: s.category,
      content: s.content,
      address: s.slug,
      published: s.publishedContent ? { content: s.publishedContent, category: s.publishedCategory, at: s.publishedAt } : null,
      createdAt: s.createdAt,
      updatedAt: s.updatedAt,
      chat: messages.filter((m) => m.siteId === s.id).map(({ siteId: _siteId, ...m }) => m),
    })),
  };
}

export async function renameUser(userId: string, name: string): Promise<void> {
  await getDb().update(schema.user).set({ name, updatedAt: new Date() }).where(eq(schema.user.id, userId));
}

/**
 * Deletes the owner and, through the database's cascades, their sign-in
 * records, sessions, websites (published ones go offline at once) and chat
 * history.
 */
export async function deleteAccount(userId: string): Promise<void> {
  await assertAccountBillingStopped(userId);
  // Release owners' own domains so they can be used elsewhere.
  for (const domain of await domainsOf(userId)) await removeDomain(domain).catch(() => {});
  await getDb().delete(schema.user).where(eq(schema.user.id, userId));
}

/** Whether the owner has set a password (an email-and-password account). */
export async function hasPassword(userId: string): Promise<boolean> {
  const rows = await getDb()
    .select({ id: schema.account.id })
    .from(schema.account)
    .where(and(eq(schema.account.userId, userId), eq(schema.account.providerId, "credential"), isNotNull(schema.account.password)))
    .limit(1);
  return rows.length > 0;
}

/** The ways an owner can sign in, for Account settings. */
export async function signInMethods(userId: string): Promise<{ google: boolean; password: boolean }> {
  const rows = await getDb()
    .select({ provider: schema.account.providerId, password: schema.account.password })
    .from(schema.account)
    .where(eq(schema.account.userId, userId));
  return {
    google: rows.some((r) => r.provider === "google"),
    password: rows.some((r) => r.provider === "credential" && Boolean(r.password)),
  };
}
