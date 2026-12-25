import "server-only";
import { and, desc, eq, inArray, isNotNull, sql } from "drizzle-orm";
import type { CurrentUser } from "@/lib/auth";
import { getDb, schema } from "@/lib/db";
import { twinDomain } from "@/lib/domains/names";
import { env } from "@/lib/env";
import { siteAddress } from "./address";
import type { SiteAddress } from "./site-address";

/**
 * Taking a website offline after a report, and putting it back. For the
 * people who run StacksGPT only (ADMIN_EMAILS), at /studio/reports.
 *
 * A suspended site keeps everything, including its published copy, but
 * nothing public reads it: not its StacksGPT address, its own domain, the
 * directory, the sitemaps or its forms. See `suspended` in store.ts.
 */

/** Only confirmed accounts listed in ADMIN_EMAILS. An empty list means nobody. */
export function isAdmin(user: Pick<CurrentUser, "email" | "emailVerified" | "isAnonymous">): boolean {
  if (user.isAnonymous || (env.isProduction && !user.emailVerified)) return false;
  return env.adminEmails.includes(user.email.toLowerCase());
}

const columns = {
  id: schema.site.id,
  slug: schema.site.slug,
  customDomain: schema.site.customDomain,
  published: sql<boolean>`${schema.site.publishedContent} is not null`,
  suspendedAt: schema.site.suspendedAt,
  suspendedReason: schema.site.suspendedReason,
  plan: schema.site.plan,
  ownerEmail: schema.user.email,
};

export type AdminSite = {
  id: string;
  slug: string | null;
  customDomain: string | null;
  published: boolean;
  suspendedAt: Date | null;
  suspendedReason: string | null;
  plan: string;
  ownerEmail: string;
};

const sites = () => getDb().select(columns).from(schema.site).innerJoin(schema.user, eq(schema.user.id, schema.site.userId));

export async function siteByAddress(address: SiteAddress): Promise<AdminSite | null> {
  const where =
    "slug" in address
      ? eq(schema.site.slug, address.slug)
      : // www. and the bare domain are one website. Only a confirmed domain is
        // really this site's: anyone can type someone else's into the form.
        and(
          inArray(schema.site.customDomain, [address.domain, twinDomain(address.domain)].filter((d): d is string => Boolean(d))),
          isNotNull(schema.site.customDomainVerifiedAt),
        );
  const [row] = await sites().where(where).limit(1);
  return row ?? null;
}

/** Takes a site offline at once and closes its open reports. False when there is no such site. */
export async function suspendSite(siteId: string, reason: string): Promise<boolean> {
  return getDb().transaction(async (tx) => {
    const [row] = await tx
      .update(schema.site)
      .set({ suspendedAt: new Date(), suspendedReason: reason.trim().slice(0, 500) || null })
      .where(eq(schema.site.id, siteId))
      .returning({ slug: schema.site.slug });
    if (!row) return false;
    if (row.slug) {
      await tx
        .update(schema.siteReport)
        .set({ status: "actioned" })
        .where(and(eq(schema.siteReport.slug, row.slug), eq(schema.siteReport.status, "open")));
    }
    return true;
  });
}

/** Puts a suspended site back exactly as it was. */
export async function restoreSite(siteId: string): Promise<void> {
  await getDb().update(schema.site).set({ suspendedAt: null, suspendedReason: null }).where(eq(schema.site.id, siteId));
}

export async function dismissReport(reportId: string): Promise<void> {
  await getDb()
    .update(schema.siteReport)
    .set({ status: "dismissed" })
    .where(and(eq(schema.siteReport.id, reportId), eq(schema.siteReport.status, "open")));
}

export async function suspendedSites(): Promise<AdminSite[]> {
  return sites().where(isNotNull(schema.site.suspendedAt)).orderBy(desc(schema.site.suspendedAt)).limit(200);
}

export type OpenReport = { id: string; slug: string; reason: string; details: string; email: string | null; createdAt: Date; site: AdminSite | null };

/** Reports nobody has dealt with yet, newest first, each with the site it is about. */
export async function openReports(limit = 100): Promise<OpenReport[]> {
  const reports = await getDb()
    .select()
    .from(schema.siteReport)
    .where(eq(schema.siteReport.status, "open"))
    .orderBy(desc(schema.siteReport.createdAt))
    .limit(limit);
  const slugs = [...new Set(reports.map((r) => r.slug))];
  const found = slugs.length ? await sites().where(inArray(schema.site.slug, slugs)) : [];
  const bySlug = new Map(found.map((s) => [s.slug, s]));
  return reports.map((r) => ({ id: r.id, slug: r.slug, reason: r.reason, details: r.details, email: r.email, createdAt: r.createdAt, site: bySlug.get(r.slug) ?? null }));
}

/** Where the site is seen by visitors. */
export function adminSiteUrl(site: Pick<AdminSite, "slug">): string | null {
  return site.slug ? siteAddress(site.slug) : null;
}
