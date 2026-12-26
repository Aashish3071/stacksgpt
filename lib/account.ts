import "server-only";
import { and, eq, inArray, isNotNull, or } from "drizzle-orm";
import { getDb, schema } from "@/lib/db";
import { deleteSitesFilesLater } from "@/lib/blob-cleanup";
import { removeDomain } from "@/lib/domains/vercel";
import { domainsOf } from "@/lib/sites/store";
import { paddle } from "@/lib/billing/config";
import { subscriptionRenews } from "@/lib/billing/events";
import { getSubscription } from "@/lib/billing/paddle";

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

  // Everything else held for the owner's websites: their customers (enquiries,
  // notes and bookings), directory listings, booking setup, SEO reports and
  // the businesses they described themselves.
  const inSites = ids.length ? inArray(schema.enquiry.siteId, ids) : undefined;
  const customers = inSites
    ? await db
        .select({ siteId: schema.enquiry.siteId, name: schema.enquiry.name, contact: schema.enquiry.contact, message: schema.enquiry.message, status: schema.enquiry.status, note: schema.enquiry.note, source: schema.enquiry.source, receivedAt: schema.enquiry.createdAt })
        .from(schema.enquiry)
        .where(inSites)
    : [];
  const bookings = ids.length
    ? await db
        .select({ siteId: schema.booking.siteId, service: schema.booking.service, startsAt: schema.booking.startsAt, endsAt: schema.booking.endsAt, name: schema.booking.name, contact: schema.booking.contact, note: schema.booking.note, status: schema.booking.status })
        .from(schema.booking)
        .where(inArray(schema.booking.siteId, ids))
    : [];
  const listings = ids.length
    ? await db
        .select({ siteId: schema.directoryListing.siteId, listed: schema.directoryListing.listed, name: schema.directoryListing.name, country: schema.directoryListing.country, city: schema.directoryListing.city, area: schema.directoryListing.area, summary: schema.directoryListing.summary })
        .from(schema.directoryListing)
        .where(inArray(schema.directoryListing.siteId, ids))
    : [];
  const tools = ids.length
    ? await db.select({ siteId: schema.siteTools.siteId, booking: schema.siteTools.booking, seoSearches: schema.siteTools.seoSearches }).from(schema.siteTools).where(inArray(schema.siteTools.siteId, ids))
    : [];
  const seoReports = ids.length
    ? await db
        .select({ siteId: schema.seoReport.siteId, score: schema.seoReport.score, url: schema.seoReport.url, searches: schema.seoReport.searches, result: schema.seoReport.result, createdAt: schema.seoReport.createdAt })
        .from(schema.seoReport)
        .where(inArray(schema.seoReport.siteId, ids))
    : [];
  const ownBusinesses = await db
    .select({ name: schema.ownBusiness.name, typeLabel: schema.ownBusiness.typeLabel, address: schema.ownBusiness.address, city: schema.ownBusiness.city, country: schema.ownBusiness.country, phone: schema.ownBusiness.phone, website: schema.ownBusiness.website, summary: schema.ownBusiness.summary, hours: schema.ownBusiness.hours })
    .from(schema.ownBusiness)
    .where(eq(schema.ownBusiness.userId, userId));
  const forSite = <T extends { siteId: string }>(rows: T[], id: string) => rows.filter((r) => r.siteId === id).map(({ siteId: _siteId, ...r }) => r);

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
      customers: forSite(customers, s.id),
      bookings: forSite(bookings, s.id),
      directoryListing: forSite(listings, s.id)[0] ?? null,
      bookingAndSeoSetup: forSite(tools, s.id)[0] ?? null,
      seoReports: forSite(seoReports, s.id),
    })),
    describedBusinesses: ownBusinesses,
  };
}

export async function renameUser(userId: string, name: string): Promise<void> {
  await getDb().update(schema.user).set({ name, updatedAt: new Date() }).where(eq(schema.user.id, userId));
}

/**
 * True when one of the owner's websites has a subscription that will
 * charge again (or that cannot be checked right now). Deleting the account
 * then would leave the owner paying for websites that are gone, so it is
 * refused until they cancel, as deleting one website already is.
 */
export async function hasRenewingSubscription(userId: string): Promise<boolean> {
  const rows = await getDb()
    .select({ sub: schema.site.paddleSubscriptionId, rupee: schema.site.razorpaySubscriptionId })
    .from(schema.site)
    .where(and(eq(schema.site.userId, userId), or(isNotNull(schema.site.paddleSubscriptionId), isNotNull(schema.site.razorpaySubscriptionId))));
  for (const { sub, rupee } of rows) {
    if (rupee) return true;
    if (!sub) continue;
    if (!paddle.apiKey) return true;
    try {
      if (subscriptionRenews(await getSubscription(sub))) return true;
    } catch (error) {
      console.error("hasRenewingSubscription", error);
      return true;
    }
  }
  return false;
}

/**
 * Deletes the owner and, through the database's cascades, their sign-in
 * records, sessions, websites (published ones go offline at once) and chat
 * history. Their stored files are deleted right after.
 */
export async function deleteAccount(userId: string): Promise<void> {
  // Release owners' own domains so they can be used elsewhere.
  for (const domain of await domainsOf(userId)) await removeDomain(domain).catch(() => {});
  const sites = await getDb().select({ id: schema.site.id }).from(schema.site).where(eq(schema.site.userId, userId));
  await getDb().delete(schema.user).where(eq(schema.user.id, userId));
  // The sites' stored files (photos, documents, AI pictures) go after the response.
  deleteSitesFilesLater(sites.map((s) => s.id));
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
