import "server-only";
import { randomBytes } from "node:crypto";
import { and, count, desc, eq, gt } from "drizzle-orm";
import { getDb, schema } from "@/lib/db";
import { SiteContentSchema, type CategoryId, type SiteContent } from "./content";

export type SiteRecord = {
  id: string;
  placeId: string;
  category: CategoryId;
  status: string;
  content: SiteContent;
  createdAt: Date;
  updatedAt: Date;
};

function toRecord(row: typeof schema.site.$inferSelect): SiteRecord {
  return {
    id: row.id,
    placeId: row.placeId,
    category: row.category as CategoryId,
    status: row.status,
    content: SiteContentSchema.parse(row.content),
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

export function newSiteId(): string {
  return `site_${randomBytes(9).toString("base64url")}`;
}

export async function listSites(userId: string): Promise<SiteRecord[]> {
  const rows = await getDb()
    .select()
    .from(schema.site)
    .where(eq(schema.site.userId, userId))
    .orderBy(desc(schema.site.updatedAt));
  return rows.map(toRecord);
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
  await getDb().delete(schema.site).where(and(eq(schema.site.id, id), eq(schema.site.userId, userId)));
}

/** Sites created by this user in the last 24 hours, for the daily limit. */
export async function sitesCreatedToday(userId: string): Promise<number> {
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const [row] = await getDb()
    .select({ n: count() })
    .from(schema.site)
    .where(and(eq(schema.site.userId, userId), gt(schema.site.createdAt, since)));
  return row?.n ?? 0;
}
