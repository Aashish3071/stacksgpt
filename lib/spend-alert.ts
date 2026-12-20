import "server-only";
import { sql } from "drizzle-orm";
import { CONTACT_EMAIL } from "@/app/site";
import { getDb } from "@/lib/db";
import { serviceUsage } from "@/lib/db/schema";
import { env } from "@/lib/env";

/**
 * Emails the StacksGPT team when a paid service (AI, pictures, Google
 * Places…) passes a share of its daily cap, and again when the cap is hit
 * and that service stops for everyone until midnight UTC. So an ad campaign
 * that brings in many guests never runs up costs, or stops builds, unseen.
 *
 * Each alert is sent at most once a day per service across all server
 * instances: the instance that claims the day's `alert…` row in
 * service_usage sends it.
 */

/** Share of a daily cap (in percent) that sends the early warning. STACKS_SPEND_ALERT_PERCENT, default 80. */
export function alertPercent(): number {
  const value = Number(process.env.STACKS_SPEND_ALERT_PERCENT);
  return Number.isFinite(value) && value > 0 && value <= 100 ? value : 80;
}

/** Which alert, if any, `used` calls out of `limit` call for. */
export function alertLevel(used: number, limit: number, percent = alertPercent()): "warn" | "cap" | null {
  if (!Number.isFinite(limit) || limit < 1) return null;
  if (used >= limit) return "cap";
  if (used >= (limit * percent) / 100) return "warn";
  return null;
}

/** Claims today's alert for `key`. True for exactly one caller a day. */
export async function claim(key: string): Promise<boolean> {
  const day = sql<string>`(now() AT TIME ZONE 'UTC')::date`;
  const rows = await getDb()
    .insert(serviceUsage)
    .values({ service: key, day, used: 1 })
    .onConflictDoUpdate({ target: serviceUsage.service, set: { day, used: 1 }, setWhere: sql`${serviceUsage.day} < ${day}` })
    .returning({ service: serviceUsage.service });
  return rows.length > 0;
}

export async function checkSpend(service: string, used: number, limit: number): Promise<void> {
  const level = alertLevel(used, limit);
  if (!level) return;
  // A cap that was hit also passed the warning; one email says both.
  if (!(await claim(`alert-${level}:${service}`).catch(() => false))) return;
  if (level === "cap") await claim(`alert-warn:${service}`).catch(() => false);
  const subject =
    level === "cap"
      ? `[StacksGPT] Daily ${service} cap reached (${used}/${limit}): it is off until midnight UTC`
      : `[StacksGPT] ${service} at ${Math.round((used / limit) * 100)}% of today's cap (${used}/${limit})`;
  const text = [
    subject.replace("[StacksGPT] ", ""),
    "",
    level === "cap"
      ? `New ${service} calls are refused for everyone until 00:00 UTC. To raise the cap, set STACKS_DAILY_${service.toUpperCase()}_LIMIT in Vercel and redeploy.`
      : `If this is expected (an ad campaign), raise STACKS_DAILY_${service.toUpperCase()}_LIMIT in Vercel before it is reached. At the cap, the service stops for everyone until 00:00 UTC.`,
  ].join("\n");
  const to = process.env.STACKS_ALERT_EMAIL || CONTACT_EMAIL;
  if (!env.resendApiKey) {
    console.warn(`[spend alert] ${subject}`);
    return;
  }
  // Sent directly, not through the email cap: an alert about the caps must not be stopped by one.
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { authorization: `Bearer ${env.resendApiKey}`, "content-type": "application/json" },
    body: JSON.stringify({ from: env.emailFrom, to: [to], subject, text }),
    cache: "no-store",
    signal: AbortSignal.timeout(10_000),
  }).catch(() => null);
  if (!res?.ok) console.error(`Spend alert email failed (${res?.status ?? "network"})`);
}
