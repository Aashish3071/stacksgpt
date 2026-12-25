import "server-only";
import { and, eq, gte, inArray, isNotNull, isNull, sql } from "drizzle-orm";
import { getDb, schema } from "@/lib/db";

/**
 * Privacy-friendly counters for published sites: one row per site per UTC
 * day, holding only totals. Nothing identifies a visitor.
 */

export const STAT_EVENTS = ["view", "call", "directions", "whatsapp", "email", "dir_view"] as const;
export type StatEvent = (typeof STAT_EVENTS)[number];

const COLUMN = {
  view: "views",
  call: "calls",
  directions: "directions",
  whatsapp: "whatsapp",
  email: "emails",
  dir_view: "dirViews",
} as const satisfies Record<StatEvent, keyof typeof schema.siteStat.$inferSelect>;

export type Totals = { views: number; calls: number; directions: number; whatsapp: number; emails: number; dirViews: number };
export const EMPTY_TOTALS: Totals = { views: 0, calls: 0, directions: 0, whatsapp: 0, emails: 0, dirViews: 0 };

/** Crawlers, link previews and monitors are not visitors. */
export function isBot(userAgent: string | null): boolean {
  return !userAgent || /bot|crawl|spider|slurp|preview|facebookexternalhit|embedly|whatsapp|telegram|discord|skype|curl|wget|python|headless|lighthouse|monitor|uptime/i.test(userAgent);
}

export function today(): string {
  return new Date().toISOString().slice(0, 10);
}

/** Adds one to today's count. Returns false if the site is not published. */
export async function recordEvent(slug: string, event: StatEvent): Promise<boolean> {
  const db = getDb();
  const [site] = await db
    .select({ id: schema.site.id })
    .from(schema.site)
    .where(and(eq(schema.site.slug, slug), isNotNull(schema.site.publishedContent), isNull(schema.site.suspendedAt)))
    .limit(1);
  if (!site) return false;
  const column = COLUMN[event];
  const target = schema.siteStat[column];
  await db
    .insert(schema.siteStat)
    .values({ siteId: site.id, day: today(), [column]: 1 })
    .onConflictDoUpdate({
      target: [schema.siteStat.siteId, schema.siteStat.day],
      set: { [column]: sql`${target} + 1` },
    });
  return true;
}

/** Totals over the last `days` days (today included), per site. */
export async function totalsFor(siteIds: string[], days = 30): Promise<Map<string, Totals>> {
  const out = new Map<string, Totals>();
  if (siteIds.length === 0) return out;
  const since = new Date(Date.now() - (days - 1) * 86400000).toISOString().slice(0, 10);
  const rows = await getDb()
    .select({
      siteId: schema.siteStat.siteId,
      views: sql<number>`sum(${schema.siteStat.views})::int`,
      calls: sql<number>`sum(${schema.siteStat.calls})::int`,
      directions: sql<number>`sum(${schema.siteStat.directions})::int`,
      whatsapp: sql<number>`sum(${schema.siteStat.whatsapp})::int`,
      emails: sql<number>`sum(${schema.siteStat.emails})::int`,
      dirViews: sql<number>`sum(${schema.siteStat.dirViews})::int`,
    })
    .from(schema.siteStat)
    .where(and(inArray(schema.siteStat.siteId, siteIds), gte(schema.siteStat.day, since)))
    .groupBy(schema.siteStat.siteId);
  for (const r of rows)
    out.set(r.siteId, { views: r.views, calls: r.calls, directions: r.directions, whatsapp: r.whatsapp, emails: r.emails, dirViews: r.dirViews });
  return out;
}

export type Day = Totals & { day: string };

/** One entry per day for the last `days` days (oldest first), with empty days filled in. */
export function fillDays(rows: Day[], days: number, end = today()): Day[] {
  const byDay = new Map(rows.map((r) => [r.day, r]));
  const last = Date.parse(`${end}T00:00:00Z`);
  const out: Day[] = [];
  for (let i = days - 1; i >= 0; i--) {
    const day = new Date(last - i * 86400000).toISOString().slice(0, 10);
    out.push(byDay.get(day) ?? { day, ...EMPTY_TOTALS });
  }
  return out;
}

/** Adds up a run of days. */
export function sumDays(days: Day[]): Totals {
  const out = { ...EMPTY_TOTALS };
  for (const d of days) for (const k of Object.keys(out) as (keyof Totals)[]) out[k] += d[k];
  return out;
}

/** Daily counts for one site over the last `days` days (today included), oldest first. */
export async function dailyFor(siteId: string, days = 30): Promise<Day[]> {
  const since = new Date(Date.now() - (days - 1) * 86400000).toISOString().slice(0, 10);
  const rows = await getDb()
    .select({
      day: schema.siteStat.day,
      views: schema.siteStat.views,
      calls: schema.siteStat.calls,
      directions: schema.siteStat.directions,
      whatsapp: schema.siteStat.whatsapp,
      emails: schema.siteStat.emails,
      dirViews: schema.siteStat.dirViews,
    })
    .from(schema.siteStat)
    .where(and(eq(schema.siteStat.siteId, siteId), gte(schema.siteStat.day, since)));
  return fillDays(rows.map((r) => ({ ...r, day: String(r.day) })), days);
}
