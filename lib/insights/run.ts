import "server-only";
import { and, eq, gte, isNotNull, isNull, lt, ne, sql } from "drizzle-orm";
import { getDb, schema } from "@/lib/db";
import { env } from "@/lib/env";
import { activePlan } from "@/lib/plans";
import { dailyFor } from "@/lib/sites/stats";
import { hasActivity, splitWeeks, weeklyEmail, type Week } from "./weekly";

/** Published sites whose plan has the Monday email and whose owner has not switched the Monday email off. */
async function recipients() {
  const rows = await getDb()
    .select({ id: schema.site.id, slug: schema.site.slug, plan: schema.site.plan, planUntil: schema.site.planUntil, planInterval: schema.site.planInterval, domainUntil: schema.site.domainUntil, paddleSubscriptionId: schema.site.paddleSubscriptionId, legacyUntil: schema.site.legacyUntil, content: schema.site.content, email: schema.user.email })
    .from(schema.site)
    .innerJoin(schema.user, eq(schema.user.id, schema.site.userId))
    .where(and(isNotNull(schema.site.publishedContent), isNull(schema.site.suspendedAt), ne(schema.site.plan, "free")));
  return rows.filter((r) => activePlan(r).weeklyEmail && (r.content as { alerts?: { weeklyEmail?: boolean } } | null)?.alerts?.weeklyEmail !== false);
}

async function send(to: string, mail: { subject: string; html: string; text: string }) {
  if (!env.resendApiKey) {
    console.info(`[weekly email for ${to}] ${mail.subject}`);
    return;
  }
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { authorization: `Bearer ${env.resendApiKey}`, "content-type": "application/json" },
    body: JSON.stringify({ from: env.emailFrom, to: [to], ...mail }),
    cache: "no-store",
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) console.error(`Weekly email failed (${res.status}): ${(await res.text()).slice(0, 200)}`);
}

/** Sends the Monday summary to every owner due one. Returns how many went out. */
export async function sendWeeklySummaries(budgetMs: number): Promise<number> {
  const started = Date.now();
  let sent = 0;
  for (const r of await recipients()) {
    if (Date.now() - started > budgetMs) break;
    try {
      const { current, previous } = splitWeeks(await dailyFor(r.id, 15));
      const day = 86400000;
      const [now14, now7] = [new Date(Date.now() - 14 * day), new Date(Date.now() - 7 * day)];
      // Enquiries and bookings come from the enquiry table, so split the two weeks by date.
      const week = async (from: Date, to: Date) => {
        const rows = await getDb()
          .select({ source: schema.enquiry.source, n: sql<number>`count(*)::int` })
          .from(schema.enquiry)
          .where(and(eq(schema.enquiry.siteId, r.id), gte(schema.enquiry.createdAt, from), lt(schema.enquiry.createdAt, to)))
          .groupBy(schema.enquiry.source);
        return { enquiries: rows.filter((x) => x.source !== "booking").reduce((a, x) => a + x.n, 0), bookings: rows.filter((x) => x.source === "booking").reduce((a, x) => a + x.n, 0) };
      };
      const now = new Date();
      const cur: Week = { ...current, ...(await week(now7, now)) };
      const prev: Week = { ...previous, ...(await week(now14, now7)) };
      if (!hasActivity(cur) && !hasActivity(prev)) continue;
      const mail = weeklyEmail((r.content as { label?: string } | null)?.label || r.slug || "your business", { current: cur, previous: prev }, { studio: `${env.appUrl}/studio/sites/${r.id}/enquiries`, stats: `${env.appUrl}/studio/sites/${r.id}/stats` });
      await send(r.email, mail);
      sent++;
    } catch (error) {
      console.error(`Weekly summary failed for ${r.id}:`, error);
    }
  }
  return sent;
}
