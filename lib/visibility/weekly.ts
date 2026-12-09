import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { and, count, eq, gte, isNotNull, lt } from "drizzle-orm";
import { getDb, schema } from "@/lib/db";
import { env } from "@/lib/env";
import { getPlace } from "@/lib/places/client";
import { activePlan } from "@/lib/plans";
import { SiteContentSchema } from "@/lib/sites/content";
import { siteLanguage } from "@/lib/sites/languages";
import { dailyFor, sumDays } from "@/lib/sites/stats";
import { reserveServiceCall } from "@/lib/usage";
import { weeklyDue } from "./core";
import { latestDone } from "./run";
import { weeklyEmail } from "./weekly-email";

/** Signs the one-click "stop these emails" link for a site. */
export function unsubscribeSig(siteId: string): string {
  return createHmac("sha256", env.authSecret ?? "dev-only-weekly-key").update(`weekly.${siteId}`).digest("base64url").slice(0, 32);
}

export function verifyUnsubscribe(siteId: string, sig: string): boolean {
  if (env.isProduction && !env.authSecret) return false;
  const want = Buffer.from(unsubscribeSig(siteId));
  const got = Buffer.from(sig);
  return want.length === got.length && timingSafeEqual(want, got);
}

export function unsubscribeUrl(siteId: string): string {
  return `${env.appUrl}/api/weekly-report/unsubscribe?site=${encodeURIComponent(siteId)}&sig=${unsubscribeSig(siteId)}`;
}

/** Turns the weekly email off for a site (from the email's link). */
export async function stopWeeklyReport(siteId: string): Promise<boolean> {
  const db = getDb();
  const [row] = await db.select({ content: schema.site.content }).from(schema.site).where(eq(schema.site.id, siteId)).limit(1);
  if (!row) return false;
  const content = SiteContentSchema.parse(row.content);
  await db
    .update(schema.site)
    .set({ content: { ...content, alerts: { ...content.alerts, weeklyReport: false } } })
    .where(eq(schema.site.id, siteId));
  return true;
}

/** Published Pro sites whose weekly email is due and switched on. */
export async function sitesDueWeekly(limit: number, now = new Date()) {
  const rows = await getDb()
    .select({
      id: schema.site.id,
      plan: schema.site.plan,
      planUntil: schema.site.planUntil,
      content: schema.site.content,
      placeId: schema.site.placeId,
      weeklyReportAt: schema.site.weeklyReportAt,
      email: schema.user.email,
    })
    .from(schema.site)
    .innerJoin(schema.user, eq(schema.user.id, schema.site.userId))
    .where(and(isNotNull(schema.site.publishedAt), eq(schema.site.plan, "pro")));
  return rows
    .filter((r) => activePlan(r, now).weeklyReport)
    .filter((r) => (r.content as { alerts?: { weeklyReport?: boolean } }).alerts?.weeklyReport !== false)
    .filter((r) => weeklyDue(r.weeklyReportAt, now))
    .sort((a, b) => (a.weeklyReportAt?.getTime() ?? 0) - (b.weeklyReportAt?.getTime() ?? 0))
    .slice(0, limit);
}

async function enquiriesBetween(siteId: string, from: Date, to: Date): Promise<number> {
  const [row] = await getDb()
    .select({ n: count() })
    .from(schema.enquiry)
    .where(and(eq(schema.enquiry.siteId, siteId), gte(schema.enquiry.createdAt, from), lt(schema.enquiry.createdAt, to)));
  return row?.n ?? 0;
}

type Due = Awaited<ReturnType<typeof sitesDueWeekly>>[number];

/** Builds and sends one site's weekly email, then marks it sent. Returns false when it was not sent. */
export async function sendWeeklyReport(site: Due, now = new Date()): Promise<boolean> {
  const content = SiteContentSchema.parse(site.content);
  const place = await getPlace(site.placeId, siteLanguage(content)).catch(() => null);
  const business = content.label || place?.name || "your website";
  const days = await dailyFor(site.id, 14);
  const weekAgo = new Date(now.getTime() - 7 * 86_400_000);
  const twoWeeksAgo = new Date(now.getTime() - 14 * 86_400_000);
  const [enquiries, previousEnquiries, latest] = await Promise.all([
    enquiriesBetween(site.id, weekAgo, now),
    enquiriesBetween(site.id, twoWeeksAgo, weekAgo),
    latestDone([site.id]),
  ]);
  const report = latest.get(site.id);
  const base = `${env.appUrl}/studio/sites/${site.id}`;
  const mail = weeklyEmail({
    business: place?.name ?? business,
    week: sumDays(days.slice(7)),
    previous: sumDays(days.slice(0, 7)),
    enquiries,
    previousEnquiries,
    visibility: report ? { mentioned: report.mentioned, total: report.total, answers: report.answers, moves: report.moves, at: report.createdAt } : null,
    links: { studio: env.appUrl + "/studio", enquiries: `${base}/enquiries`, visibility: `${base}/visibility`, unsubscribe: unsubscribeUrl(site.id) },
  });
  if (!env.resendApiKey) {
    if (env.isProduction) return false;
    console.info(`[weekly report for ${site.email}] ${mail.subject}`);
  } else {
    if (!(await reserveServiceCall("email"))) return false;
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { authorization: `Bearer ${env.resendApiKey}`, "content-type": "application/json" },
      body: JSON.stringify({
        from: env.emailFrom,
        to: [site.email],
        subject: mail.subject,
        html: mail.html,
        text: mail.text,
        headers: { "List-Unsubscribe": `<${unsubscribeUrl(site.id)}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" },
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(15_000),
    });
    if (!res.ok) {
      console.error(`Weekly report email failed (${res.status}): ${(await res.text()).slice(0, 200)}`);
      return false;
    }
  }
  await getDb().update(schema.site).set({ weeklyReportAt: now }).where(eq(schema.site.id, site.id));
  return true;
}
