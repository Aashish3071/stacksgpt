import "server-only";
import { randomBytes } from "node:crypto";
import { and, desc, eq, inArray, isNotNull, isNull, ne } from "drizzle-orm";
import { getDb, schema } from "@/lib/db";
import type { Issue, PageFacts, Ranking, SiteFacts } from "./core";
import type { Review } from "./review";

/** Database access for the SEO check. */

export type SeoResult = {
  language: string;
  pages: PageFacts[];
  site: SiteFacts;
  issues: Issue[];
  rankings: Ranking[] | null;
  review: Review | null;
};

export type SeoReport = { id: string; trigger: string; score: number; url: string; searches: string[]; result: SeoResult; createdAt: Date };

const toReport = (r: typeof schema.seoReport.$inferSelect): SeoReport => ({
  id: r.id,
  trigger: r.trigger,
  score: r.score,
  url: r.url,
  searches: r.searches as string[],
  result: r.result as SeoResult,
  createdAt: r.createdAt,
});

export async function getSeoSearches(siteId: string): Promise<string[] | null> {
  const [row] = await getDb().select({ s: schema.siteTools.seoSearches }).from(schema.siteTools).where(eq(schema.siteTools.siteId, siteId)).limit(1);
  return Array.isArray(row?.s) ? (row.s as unknown[]).filter((x): x is string => typeof x === "string") : null;
}

export async function saveSeoSearches(siteId: string, searches: string[]): Promise<void> {
  await getDb()
    .insert(schema.siteTools)
    .values({ siteId, seoSearches: searches })
    .onConflictDoUpdate({ target: schema.siteTools.siteId, set: { seoSearches: searches, updatedAt: new Date() } });
}

export async function addSeoReport(siteId: string, input: { trigger: "owner" | "schedule"; score: number; url: string; searches: string[]; result: SeoResult }): Promise<string> {
  const id = `seo_${randomBytes(9).toString("base64url")}`;
  await getDb().insert(schema.seoReport).values({ id, siteId, ...input });
  return id;
}

/** The latest reports, newest first. */
export async function listSeoReports(siteId: string, limit = 12): Promise<SeoReport[]> {
  const rows = await getDb().select().from(schema.seoReport).where(eq(schema.seoReport.siteId, siteId)).orderBy(desc(schema.seoReport.createdAt)).limit(limit);
  return rows.map(toReport);
}

/** When each site was last checked, for the scheduled re-checks. */
export async function lastChecks(siteIds: string[]): Promise<Map<string, Date>> {
  const out = new Map<string, Date>();
  if (!siteIds.length) return out;
  const rows = await getDb()
    .selectDistinctOn([schema.seoReport.siteId], { siteId: schema.seoReport.siteId, at: schema.seoReport.createdAt })
    .from(schema.seoReport)
    .where(inArray(schema.seoReport.siteId, siteIds))
    .orderBy(schema.seoReport.siteId, desc(schema.seoReport.createdAt));
  for (const r of rows) out.set(r.siteId, r.at);
  return out;
}

/** Published sites on a paid plan: the ones with scheduled re-checks. */
export async function paidPublishedSiteIds(): Promise<string[]> {
  const rows = await getDb()
    .select({ id: schema.site.id })
    .from(schema.site)
    .where(and(isNotNull(schema.site.publishedContent), isNull(schema.site.suspendedAt), ne(schema.site.plan, "free")));
  return rows.map((r) => r.id);
}
