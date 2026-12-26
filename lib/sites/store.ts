import "server-only";
import { randomBytes } from "node:crypto";
import { and, count, desc, eq, gt, inArray, isNotNull, isNull, ne, sql } from "drizzle-orm";
import { getDb, schema } from "@/lib/db";
import { activePlan, domainEnds, creditPeriod, monthStart, type CreditPeriod, type Plan, type PlanId } from "@/lib/plans";
import { carryRate, paidUntil } from "@/lib/billing/razorpay";
import { readDetails, type BusinessDetails } from "@/lib/places/details";
import { extraEdits, SiteContentSchema, type CategoryId, type SiteContent } from "./content";
import { deleteSitesFilesLater } from "@/lib/blob-cleanup";

export type Published = { content: SiteContent; category: CategoryId; at: Date };

export type SiteRecord = {
  id: string;
  placeId: string;
  category: CategoryId;
  status: string;
  content: SiteContent;
  slug: string | null;
  /** The live version; null when not published, and while StacksGPT has the site suspended. */
  published: Published | null;
  /** True while StacksGPT has taken the site offline (lib/sites/takedown.ts). */
  suspended: boolean;
  customDomain: string | null;
  customDomainVerified: boolean;
  /** The plan in force now (an expired paid plan counts as Free). */
  plan: Plan;
  /** When a paid plan ends, if it has an end date. */
  planUntil: Date | null;
  /** How the current plan was paid, when we know. */
  planInterval: "monthly" | "yearly" | null;
  /** When a Starter site paid monthly stops having an own domain (domainEnds); null when no such end applies. */
  domainEnds: Date | null;
  /** The Paddle subscription paying for the plan, if any. */
  paddleSubscriptionId: string | null;
  paddleCustomerId: string | null;
  /** The Razorpay subscription renewing the plan (lib/billing/subscriptions.ts), if any. */
  razorpaySubscriptionId: string | null;
  /** AI credits bought in packs and not used yet (see CREDIT_PACKS). */
  creditBalance: number;
  /** The business's basic facts saved at publish (lib/places/details.ts), shown when Google fails. */
  details: BusinessDetails | null;
  /** When Google first said the listing no longer exists, or null. */
  listingMissingAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
};

function toRecord(row: typeof schema.site.$inferSelect): SiteRecord {
  const published =
    row.publishedContent && row.publishedAt && !row.suspendedAt
      ? {
          content: SiteContentSchema.parse(row.publishedContent),
          category: (row.publishedCategory ?? row.category) as CategoryId,
          at: row.publishedAt,
        }
      : null;
  return {
    id: row.id,
    placeId: row.placeId,
    category: row.category as CategoryId,
    status: row.status,
    content: SiteContentSchema.parse(row.content),
    slug: row.slug,
    published,
    suspended: Boolean(row.suspendedAt),
    customDomain: row.customDomain,
    customDomainVerified: Boolean(row.customDomainVerifiedAt),
    plan: activePlan(row),
    planUntil: row.planUntil,
    planInterval: row.planInterval === "yearly" || row.planInterval === "monthly" ? row.planInterval : null,
    domainEnds: domainEnds(row),
    paddleSubscriptionId: row.paddleSubscriptionId,
    paddleCustomerId: row.paddleCustomerId,
    razorpaySubscriptionId: row.razorpaySubscriptionId,
    creditBalance: row.creditBalance ?? 0,
    details: readDetails(row.details),
    listingMissingAt: row.listingMissingAt ?? null,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

export function newSiteId(): string {
  return `site_${randomBytes(9).toString("base64url")}`;
}

/** Test sites from the model lab are kept out of the dashboard and the daily limit. */
const notLab = sql`${schema.site.content}->'lab' is null`;
const onlyLab = sql`${schema.site.content}->'lab' is not null`;

export async function listSites(userId: string): Promise<SiteRecord[]> {
  const rows = await getDb()
    .select()
    .from(schema.site)
    .where(and(eq(schema.site.userId, userId), notLab))
    .orderBy(desc(schema.site.updatedAt));
  return rows.map(toRecord);
}

/** The model lab's test sites, oldest first. */
export async function listLabSites(userId: string): Promise<SiteRecord[]> {
  const rows = await getDb()
    .select()
    .from(schema.site)
    .where(and(eq(schema.site.userId, userId), onlyLab))
    .orderBy(schema.site.createdAt);
  return rows.map(toRecord);
}

/** A site by id, whoever owns it: for scheduled jobs only, never for a request from a person. */
export async function getSiteForJob(id: string): Promise<SiteRecord | null> {
  const [row] = await getDb().select().from(schema.site).where(eq(schema.site.id, id)).limit(1);
  return row ? toRecord(row) : null;
}

/** Only returns the site if it belongs to this user. */
export async function getOwnedSite(userId: string, id: string): Promise<SiteRecord | null> {
  const [row] = await getDb()
    .select()
    .from(schema.site)
    .where(and(eq(schema.site.id, id), eq(schema.site.userId, userId)))
    .limit(1);
  return row ? toRecord(row) : null;
}

export async function insertSite(input: {
  userId: string;
  placeId: string;
  category: CategoryId;
  content: SiteContent;
}): Promise<string> {
  const id = newSiteId();
  await getDb().insert(schema.site).values({ id, ...input, content: SiteContentSchema.parse(input.content) });
  return id;
}

export async function updateSiteContent(
  userId: string,
  id: string,
  content: SiteContent,
  category?: CategoryId,
): Promise<boolean> {
  const result = await getDb()
    .update(schema.site)
    .set({ content, updatedAt: new Date(), ...(category ? { category } : {}) })
    .where(and(eq(schema.site.id, id), eq(schema.site.userId, userId)))
    .returning({ id: schema.site.id });
  return result.length > 0;
}

export async function deleteSite(userId: string, id: string): Promise<void> {
  const gone = await getDb()
    .delete(schema.site)
    .where(and(eq(schema.site.id, id), eq(schema.site.userId, userId)))
    .returning({ id: schema.site.id });
  // Its photos, documents and AI pictures go too, after the response.
  deleteSitesFilesLater(gone.map((s) => s.id));
}

/**
 * Sets or clears the owner's private Studio name for a site. Only that key of
 * the content changes, and the "edited" time is left alone: it is not an edit
 * of the website.
 */
export async function renameSite(userId: string, id: string, label: string | null): Promise<boolean> {
  const content = label
    ? sql`jsonb_set(${schema.site.content}, '{label}', to_jsonb(${label}::text))`
    : sql`${schema.site.content} - 'label'`;
  const result = await getDb()
    .update(schema.site)
    .set({ content })
    .where(and(eq(schema.site.id, id), eq(schema.site.userId, userId)))
    .returning({ id: schema.site.id });
  return result.length > 0;
}

/** Sites created by this user in the last 24 hours, for the daily limit. */
export async function sitesCreatedToday(userId: string): Promise<number> {
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const [row] = await getDb()
    .select({ n: count() })
    .from(schema.site)
    .where(and(eq(schema.site.userId, userId), gt(schema.site.createdAt, since), notLab));
  return row?.n ?? 0;
}

/* ---------- Publishing ---------- */

export type PublishResult = { ok: true; slug: string; at: Date } | { ok: false; reason: "taken" | "missing" | "suspended" };

function isUniqueViolation(error: unknown): boolean {
  const e = error as { code?: string; cause?: { code?: string } };
  return e?.code === "23505" || e?.cause?.code === "23505";
}

/** Copies the current draft to the live site, claiming the address. */
export async function publishSite(userId: string, id: string, slug: string): Promise<PublishResult> {
  const db = getDb();
  const [row] = await db
    .select()
    .from(schema.site)
    .where(and(eq(schema.site.id, id), eq(schema.site.userId, userId)))
    .limit(1);
  if (!row) return { ok: false, reason: "missing" };

  const at = new Date();
  try {
    // Checked in the update itself, so a site suspended a moment ago cannot slip through.
    const done = await db
      .update(schema.site)
      .set({ slug, publishedContent: row.content, publishedCategory: row.category, publishedAt: at, status: "published" })
      .where(and(eq(schema.site.id, id), eq(schema.site.userId, userId), isNull(schema.site.suspendedAt)))
      .returning({ id: schema.site.id });
    if (!done.length) return { ok: false, reason: "suspended" };
  } catch (error) {
    if (isUniqueViolation(error)) return { ok: false, reason: "taken" };
    throw error;
  }
  return { ok: true, slug, at };
}

/** Takes the live site offline. The address stays reserved for this site. */
export async function unpublishSite(userId: string, id: string): Promise<void> {
  await getDb()
    .update(schema.site)
    .set({ publishedContent: null, publishedCategory: null, publishedAt: null, status: "draft" })
    .where(and(eq(schema.site.id, id), eq(schema.site.userId, userId)));
}

export async function slugTaken(slug: string, exceptSiteId?: string): Promise<boolean> {
  const [row] = await getDb().select({ id: schema.site.id }).from(schema.site).where(eq(schema.site.slug, slug)).limit(1);
  return Boolean(row && row.id !== exceptSiteId);
}

/** The live version of a site, for the public page. */
export type PublishedSite = {
  id: string;
  placeId: string;
  slug: string;
  published: Published;
  domain: string | null;
  plan: Plan;
  details: BusinessDetails | null;
  listingMissingAt: Date | null;
};

/** A published site by its StacksGPT address, or by its verified own domain. */
export async function getPublishedSite(key: { slug: string } | { domain: string }): Promise<PublishedSite | null> {
  const where =
    "slug" in key
      ? eq(schema.site.slug, key.slug)
      : and(eq(schema.site.customDomain, key.domain), isNotNull(schema.site.customDomainVerifiedAt));
  const [row] = await getDb()
    .select()
    .from(schema.site)
    .where(and(where, isNotNull(schema.site.publishedContent), isNull(schema.site.suspendedAt)))
    .limit(1);
  if (!row) return null;
  const record = toRecord(row);
  if (!record.published || !record.slug) return null;
  if ("domain" in key && !record.plan.customDomain) return null;
  return {
    id: record.id,
    placeId: record.placeId,
    slug: record.slug,
    published: record.published,
    // A lapsed plan keeps the site live on its StacksGPT address, but not on the owner's domain.
    domain: record.customDomainVerified && record.plan.customDomain ? record.customDomain : null,
    plan: record.plan,
    details: record.details,
    listingMissingAt: record.listingMissingAt,
  };
}

/* ---------- The business's own details, for when Google fails ---------- */

/** Saves the basic facts the owner confirmed by publishing. */
export async function saveSiteDetails(siteId: string, details: BusinessDetails): Promise<void> {
  await getDb().update(schema.site).set({ details }).where(eq(schema.site.id, siteId));
}

/**
 * Notes that Google says the listing is gone. Returns the owner's email the
 * first time only, so they are told once; null when it was already noted.
 */
export async function markListingMissing(siteId: string): Promise<{ email: string; name: string; slug: string | null } | null> {
  const db = getDb();
  const [row] = await db
    .update(schema.site)
    .set({ listingMissingAt: new Date() })
    .where(and(eq(schema.site.id, siteId), isNull(schema.site.listingMissingAt)))
    .returning({ userId: schema.site.userId, slug: schema.site.slug, content: schema.site.content, details: schema.site.details });
  if (!row) return null;
  const [owner] = await db.select({ email: schema.user.email }).from(schema.user).where(eq(schema.user.id, row.userId)).limit(1);
  if (!owner) return null;
  const label = (row.content as { label?: unknown } | null)?.label;
  const name = readDetails(row.details)?.name || (typeof label === "string" && label) || "your business";
  return { email: owner.email, name, slug: row.slug };
}

/** Clears the note once Google finds the listing again. */
export async function markListingFound(siteId: string): Promise<void> {
  await getDb().update(schema.site).set({ listingMissingAt: null }).where(and(eq(schema.site.id, siteId), isNotNull(schema.site.listingMissingAt)));
}

/* ---------- Owners' own domains ---------- */

/** Whether another website uses any of these domains. */
export async function domainTaken(domains: string[], exceptSiteId: string): Promise<boolean> {
  const [row] = await getDb()
    .select({ id: schema.site.id })
    .from(schema.site)
    .where(and(inArray(schema.site.customDomain, domains), ne(schema.site.id, exceptSiteId)))
    .limit(1);
  return Boolean(row);
}

export async function setCustomDomain(userId: string, siteId: string, domain: string | null): Promise<void> {
  await getDb()
    .update(schema.site)
    .set({ customDomain: domain, customDomainVerifiedAt: null })
    .where(and(eq(schema.site.id, siteId), eq(schema.site.userId, userId)));
}

export async function markDomainVerified(userId: string, siteId: string, verified: boolean): Promise<void> {
  await getDb()
    .update(schema.site)
    .set({ customDomainVerifiedAt: verified ? new Date() : null })
    .where(and(eq(schema.site.id, siteId), eq(schema.site.userId, userId)));
}

/** A published site on a paid plan whose own domain has not been confirmed yet. */
export async function pendingDomainSite(domain: string): Promise<{ id: string; userId: string } | null> {
  const [row] = await getDb()
    .select()
    .from(schema.site)
    .where(and(eq(schema.site.customDomain, domain), isNull(schema.site.customDomainVerifiedAt), isNotNull(schema.site.publishedContent), isNull(schema.site.suspendedAt)))
    .limit(1);
  return row && activePlan(row).customDomain ? { id: row.id, userId: row.userId } : null;
}

/** Domains of an owner's sites, so they can be released when the account goes. */
export async function domainsOf(userId: string, siteId?: string): Promise<string[]> {
  const rows = await getDb()
    .select({ domain: schema.site.customDomain })
    .from(schema.site)
    .where(siteId ? and(eq(schema.site.userId, userId), eq(schema.site.id, siteId)) : eq(schema.site.userId, userId));
  return rows.map((r) => r.domain).filter((d): d is string => Boolean(d));
}

/* ---------- Chat with the AI editor ---------- */

export type MessageRecord = {
  id: string;
  role: "user" | "assistant";
  text: string;
  changed: string[];
  canUndo: boolean;
  createdAt: string;
};

function newMessageId(): string {
  return `msg_${randomBytes(9).toString("base64url")}`;
}

function toMessage(row: typeof schema.siteMessage.$inferSelect): MessageRecord {
  return {
    id: row.id,
    role: row.role === "user" ? "user" : "assistant",
    text: row.text,
    changed: Array.isArray(row.changed) ? (row.changed as string[]) : [],
    canUndo: row.contentBefore != null,
    createdAt: row.createdAt.toISOString(),
  };
}

/** Messages in order, oldest first. Callers must check the site belongs to the user. */
export async function listMessages(siteId: string, limit = 200): Promise<MessageRecord[]> {
  const rows = await getDb()
    .select()
    .from(schema.siteMessage)
    .where(eq(schema.siteMessage.siteId, siteId))
    .orderBy(desc(schema.siteMessage.createdAt))
    .limit(limit);
  return rows.reverse().map(toMessage);
}

export async function addMessages(
  siteId: string,
  messages: { role: "user" | "assistant"; text: string; changed?: string[]; contentBefore?: SiteContent | null }[],
): Promise<MessageRecord[]> {
  const base = Date.now();
  const rows = messages.map((m, i) => ({
    id: newMessageId(),
    siteId,
    role: m.role,
    text: m.text,
    changed: m.changed?.length ? m.changed : null,
    contentBefore: m.contentBefore ?? null,
    // Distinct timestamps keep the order stable.
    createdAt: new Date(base + i),
  }));
  const inserted = await getDb().insert(schema.siteMessage).values(rows).returning();
  return inserted.sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime()).map(toMessage);
}

export async function getMessageSnapshot(siteId: string, messageId: string): Promise<SiteContent | null> {
  const [row] = await getDb()
    .select({ contentBefore: schema.siteMessage.contentBefore })
    .from(schema.siteMessage)
    .where(and(eq(schema.siteMessage.id, messageId), eq(schema.siteMessage.siteId, siteId)))
    .limit(1);
  const parsed = SiteContentSchema.safeParse(row?.contentBefore);
  return parsed.success ? parsed.data : null;
}

/**
 * The site as it was right after an AI change (Lovable-style "restore this
 * version"). That is the snapshot the next change took before it ran. Null
 * when the message is the newest change, or is not a change of this site.
 */
export async function getVersionAfter(siteId: string, messageId: string): Promise<SiteContent | null> {
  const db = getDb();
  const [row] = await db
    .select({ createdAt: schema.siteMessage.createdAt, contentBefore: schema.siteMessage.contentBefore })
    .from(schema.siteMessage)
    .where(and(eq(schema.siteMessage.id, messageId), eq(schema.siteMessage.siteId, siteId)))
    .limit(1);
  if (!row || row.contentBefore == null) return null;
  const [next] = await db
    .select({ contentBefore: schema.siteMessage.contentBefore })
    .from(schema.siteMessage)
    .where(and(eq(schema.siteMessage.siteId, siteId), gt(schema.siteMessage.createdAt, row.createdAt), isNotNull(schema.siteMessage.contentBefore)))
    .orderBy(schema.siteMessage.createdAt)
    .limit(1);
  const parsed = SiteContentSchema.safeParse(next?.contentBefore);
  return parsed.success ? parsed.data : null;
}

/** Owner messages to the AI in the last 24 hours, across all their sites. */
export async function chatMessagesToday(userId: string): Promise<number> {
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const [row] = await getDb()
    .select({ n: count() })
    .from(schema.siteMessage)
    .innerJoin(schema.site, eq(schema.site.id, schema.siteMessage.siteId))
    .where(and(eq(schema.site.userId, userId), eq(schema.siteMessage.role, "user"), gt(schema.siteMessage.createdAt, since)));
  return row?.n ?? 0;
}

/** Owner messages to the AI on one site since the start of this month. */
export async function editsThisMonth(siteId: string, since: Date = monthStart()): Promise<number> {
  const [row] = await getDb()
    .select({ n: count() })
    .from(schema.siteMessage)
    .where(and(eq(schema.siteMessage.siteId, siteId), eq(schema.siteMessage.role, "user"), gt(schema.siteMessage.createdAt, since)));
  return row?.n ?? 0;
}

/**
 * AI credits a site has used in its current credit period (messages to the
 * AI plus extra pages a message changed), and the period itself.
 */
export async function creditsUsed(site: Pick<SiteRecord, "id" | "plan" | "createdAt" | "content">, now = new Date()): Promise<{ used: number; period: CreditPeriod }> {
  const period = creditPeriod(site.plan, site.createdAt, now);
  const used = (await editsThisMonth(site.id, period.start)) + extraEdits(site.content, period.key);
  return { used, period };
}

/**
 * Takes pack credits from a site (positive `n`) or gives them back
 * (negative). The balance never goes below zero. See packShare in
 * lib/plans.ts for how many a change in credit use takes.
 */
export async function spendPackCredits(siteId: string, n: number): Promise<void> {
  if (!n) return;
  await getDb()
    .update(schema.site)
    .set({ creditBalance: sql`greatest(0, ${schema.site.creditBalance} - ${Math.trunc(n)})` })
    .where(eq(schema.site.id, siteId));
}

/** AI credits used per site in each one's current period, for the dashboard. */
export async function creditsUsedFor(sites: Pick<SiteRecord, "id" | "plan" | "createdAt" | "content">[]): Promise<Map<string, { used: number; period: CreditPeriod }>> {
  const now = new Date();
  const out = new Map<string, { used: number; period: CreditPeriod }>();
  await Promise.all(sites.map(async (s) => out.set(s.id, await creditsUsed(s, now))));
  return out;
}

/**
 * Applies a Paddle subscription event to the site it pays for. Events can
 * arrive late or out of order: one older than the last applied is skipped,
 * and an ending subscription never downgrades a site that has since moved to
 * another subscription. Returns false when no site matched.
 */
export async function applyPlanUpdate(
  update: { siteId: string | null; subscriptionId: string; customerId: string | null; plan: PlanId; planUntil: Date | null; planInterval: "monthly" | "yearly" | null },
  occurredAt: Date,
): Promise<boolean> {
  const db = getDb();
  const [row] = await db
    .select({ id: schema.site.id, sub: schema.site.paddleSubscriptionId, at: schema.site.billingEventAt })
    .from(schema.site)
    .where(update.siteId ? eq(schema.site.id, update.siteId) : eq(schema.site.paddleSubscriptionId, update.subscriptionId))
    .limit(1);
  if (!row) return false;
  const sameSub = !row.sub || row.sub === update.subscriptionId;
  if (sameSub && row.at && row.at.getTime() > occurredAt.getTime()) return true;
  if (!sameSub && update.plan === "free") return true;
  if (!sameSub && row.at && row.at.getTime() > occurredAt.getTime()) return true;
  await db
    .update(schema.site)
    .set({
      plan: update.plan,
      planUntil: update.planUntil,
      planInterval: update.planInterval,
      paddleSubscriptionId: update.plan === "free" ? null : update.subscriptionId,
      paddleCustomerId: update.customerId ?? undefined,
      billingEventAt: occurredAt,
    })
    .where(eq(schema.site.id, row.id));
  return true;
}

/** Sites on a paid plan, for the founding offer's spots left. */
export async function paidSiteCount(): Promise<number> {
  const [row] = await getDb().select({ n: count() }).from(schema.site).where(ne(schema.site.plan, "free"));
  return row?.n ?? 0;
}

/* ---------- Razorpay (India): one-off payments for a plan ---------- */

export type RazorpayOrderRow = typeof schema.razorpayOrder.$inferSelect;

/** Remembers an order we just made with Razorpay, with the plan and amount it buys. */
export async function recordRazorpayOrder(input: {
  id: string;
  siteId: string;
  userId: string;
  plan: Exclude<PlanId, "free"> | "credits" | "domain";
  interval: "monthly" | "yearly" | "once";
  amount: number;
  /** For a credit pack: the credits it adds. */
  credits?: number;
}): Promise<void> {
  await getDb().insert(schema.razorpayOrder).values(input);
}

export async function getRazorpayOrder(id: string): Promise<RazorpayOrderRow | null> {
  const [row] = await getDb().select().from(schema.razorpayOrder).where(eq(schema.razorpayOrder.id, id)).limit(1);
  return row ?? null;
}

/**
 * Marks a verified payment as paid and puts the site on the plan it bought
 * (or, for a credit pack, adds the pack's credits to the site),
 * for the month or year it paid for. Paid time it already has is kept, so a
 * renewal adds on; time on the other plan is converted at the two prices.
 * Plans without an end date (a Paddle subscription, or set by hand) carry
 * nothing over. Returns "applied" the first time only: the browser's
 * verify call and Razorpay's webhook both end up here, and whichever comes
 * second must not extend the plan again.
 */
export async function payRazorpayOrder(orderId: string, paymentId: string, now = new Date()): Promise<{ applied: boolean; order: RazorpayOrderRow | null }> {
  // One transaction: if the plan or credits cannot be saved, the order stays
  // open and the webhook's retry applies it. Otherwise it would be marked
  // paid with nothing given for it.
  const applied = await getDb().transaction(async (tx) => {
    const [order] = await tx
      .update(schema.razorpayOrder)
      .set({ status: "paid", paymentId, paidAt: now })
      .where(and(eq(schema.razorpayOrder.id, orderId), ne(schema.razorpayOrder.status, "paid")))
      .returning();
    if (!order) return null;
    // A domain name: lib/domains/orders.ts buys it next.
    if (order.plan === "domain") {
      await tx.update(schema.domainOrder).set({ status: "paid", paymentId, updatedAt: now }).where(and(eq(schema.domainOrder.id, order.id), eq(schema.domainOrder.status, "created")));
      return { applied: true, order };
    }
    // A credit pack adds its credits and leaves the plan as it is.
    if (order.credits) {
      await tx
        .update(schema.site)
        .set({ creditBalance: sql`${schema.site.creditBalance} + ${order.credits}` })
        .where(eq(schema.site.id, order.siteId));
      return { applied: true, order };
    }
    const [site] = await tx.select({ plan: schema.site.plan, planUntil: schema.site.planUntil, planInterval: schema.site.planInterval }).from(schema.site).where(eq(schema.site.id, order.siteId)).limit(1);
    if (!site) return { applied: false, order };
    const bought = order.plan === "pro" ? "pro" : "starter";
    const had = site.plan === "pro" || site.plan === "starter" ? site.plan : null;
    // A month added to a paid year: the own domain that came with the year stays until the year ends.
    const yearLeft = bought === "starter" && order.interval !== "yearly" && had === "starter" && site.planInterval === "yearly" && site.planUntil && site.planUntil > now;
    await tx
      .update(schema.site)
      .set({
        ...(yearLeft ? { domainUntil: site.planUntil } : {}),
        plan: bought,
        planUntil: paidUntil(order.interval === "yearly" ? "yearly" : "monthly", now, had ? site.planUntil : null, had ? carryRate(had, bought) : 1),
        planInterval: order.interval === "yearly" ? "yearly" : "monthly",
        billingEventAt: now,
      })
      .where(eq(schema.site.id, order.siteId));
    return { applied: true, order };
  });
  return applied ?? { applied: false, order: await getRazorpayOrder(orderId) };
}

/** A payment Razorpay could not take: the order is closed so it is not mistaken for pending. */
export async function failRazorpayOrder(orderId: string, paymentId: string | null): Promise<void> {
  await getDb()
    .update(schema.razorpayOrder)
    .set({ status: "failed", paymentId: paymentId ?? undefined })
    .where(and(eq(schema.razorpayOrder.id, orderId), ne(schema.razorpayOrder.status, "paid")));
}
