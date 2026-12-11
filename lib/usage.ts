import "server-only";
import { sql } from "drizzle-orm";
import { after } from "next/server";
import { getDb } from "@/lib/db";
import { serviceUsage } from "@/lib/db/schema";
import { checkSpend } from "@/lib/spend-alert";

const defaults = {
  ai: 300,
  images: 100,
  website_fetch: 500,
  places_search: 500,
  places_details: 2_000,
  places_photo: 5_000,
  email: 300,
  // Ownership codes by text or call (Twilio Verify, paid per code).
  phone_verify: 100,
  upload: 300,
  // Google results for the SEO check (Serper.dev, paid per search).
  serp: 1_000,
  // Domain name look-ups (Vercel registrar search; free, capped against misuse).
  domain_search: 2_000,
};

type Service = keyof typeof defaults;

/**
 * Daily caps on paid services, counted in the service_usage table.
 *
 * No request waits for the database: each server instance decides from the
 * last total the database reported plus the calls it has made since, and
 * writes its new calls in the background after the response. (Waiting on the
 * database per call jammed the connection pool and stalled every AI, image
 * and photo request.) Instances can overshoot a cap by the calls they make
 * between two writes, a few at most. If the counter cannot be written for
 * five minutes, calls stop, so a broken database never lifts the caps.
 */

type Tally = {
  day: string;
  /** The day's total across all instances, as the database last reported it. */
  known: number;
  /** Calls made here and not yet written. */
  pending: number;
  /** Calls being written right now. */
  writing: number;
  busy: boolean;
  /** When writes started failing, if they are failing. */
  failingSince: number | null;
};

const FAIL_CLOSED_AFTER_MS = 5 * 60_000;
const tallies = new Map<Service, Tally>();

function limitOf(service: Service): number {
  const value = process.env[`STACKS_DAILY_${service.toUpperCase()}_LIMIT`];
  return value === undefined ? defaults[service] : Number(value);
}

function today(): string {
  return new Date().toISOString().slice(0, 10);
}

function tallyOf(service: Service): Tally {
  const day = today();
  let tally = tallies.get(service);
  if (!tally || tally.day !== day) {
    tally = { day, known: 0, pending: 0, writing: 0, busy: false, failingSince: tally?.failingSince ?? null };
    tallies.set(service, tally);
  }
  return tally;
}

/** Writes this instance's new calls and learns the day's total. */
async function flush(service: Service, probe = false): Promise<void> {
  const tally = tallyOf(service);
  if (tally.busy || (!tally.pending && !probe)) return;
  tally.busy = true;
  const count = tally.pending;
  tally.pending = 0;
  tally.writing = count;
  const day = sql<string>`(now() AT TIME ZONE 'UTC')::date`;
  try {
    const rows = await getDb()
      .insert(serviceUsage)
      .values({ service, day, used: count })
      .onConflictDoUpdate({
        target: serviceUsage.service,
        set: {
          day,
          used: sql`CASE WHEN ${serviceUsage.day} < ${day} THEN ${count} ELSE ${serviceUsage.used} + ${count} END`,
        },
      })
      .returning({ used: serviceUsage.used });
    tally.known = Math.max(tally.known, rows[0]?.used ?? 0);
    tally.failingSince = null;
    // Warn the team before a cap stops a service for everyone.
    if (count > 0) await checkSpend(service, tally.known, limitOf(service)).catch(() => undefined);
  } catch {
    // Keep the calls to write next time.
    tally.pending += count;
    tally.failingSince ??= Date.now();
    console.error("Service usage counter unavailable", service);
  } finally {
    tally.writing = 0;
    tally.busy = false;
  }
  if (tally.pending) await flush(service);
}

function flushLater(service: Service, probe = false): void {
  try {
    // After the response, so the request never waits; Vercel keeps the function alive for it.
    after(() => flush(service, probe));
  } catch {
    // Outside a request (scripts, tests): write now, without waiting.
    void flush(service, probe);
  }
}

/** Reserve one provider attempt before dispatch, including retries. */
export async function reserveServiceCall(service: Service): Promise<boolean> {
  const limit = limitOf(service);
  if (!Number.isSafeInteger(limit) || limit < 1) return false;
  const tally = tallyOf(service);
  if (tally.failingSince !== null && Date.now() - tally.failingSince > FAIL_CLOSED_AFTER_MS) {
    // Try again in the background, so the counter comes back by itself.
    flushLater(service, true);
    return false;
  }
  if (tally.known + tally.writing + tally.pending >= limit) return false;
  tally.pending++;
  flushLater(service);
  return true;
}

/** For tests: writes everything still pending. */
export async function flushServiceUsage(): Promise<void> {
  await Promise.all([...tallies.keys()].map((s) => flush(s)));
}
