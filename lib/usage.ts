import "server-only";
import { sql } from "drizzle-orm";
import { getDb } from "@/lib/db";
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
  // Emails to owners and their customers that visitors can set off (enquiry
  // alerts, booking confirmations). Counted apart from "email" so a flood of
  // form posts can never use up the sign-in and password emails.
  notify_email: 1_000,
};

export type Service = keyof typeof defaults;

/**
 * Daily caps on paid services, counted in the service_usage table.
 *
 * The cap is hard: calls are taken from the day's total in Postgres before
 * they are made, by one conditional UPDATE that adds to the total only up to
 * the limit and reports how many calls it granted. So all server instances
 * together never pass the cap.
 *
 * To keep requests fast (waiting on the database for every call jammed the
 * connection pool once), each instance takes a small block of calls at a time
 * (`blockSize`: about 1% of the cap, 1 to 25) and hands them out from memory.
 * Calls an instance took but did not use count as used, so on a busy day a
 * service can stop a few calls before its cap, never after it.
 *
 * If the database cannot be reached, an instance tries 3 times with growing
 * pauses and then refuses the call: a broken database never lifts the caps.
 */

type Tally = {
  day: string;
  /** Calls this instance took from the day's total and has not used yet. */
  left: number;
  /** One reservation at a time per service; other callers wait for it. */
  taking: Promise<void> | null;
  /**
   * Until when calls are refused without asking the database again: a minute
   * once the cap is reached, 30 seconds after the database failed 3 times.
   * Keeps a flood of refused calls from hammering the database.
   */
  quietUntil: number;
};

const tallies = new Map<Service, Tally>();
const TRIES = 3;
const PAUSES_MS = [100, 400];
const TRY_TIMEOUT_MS = 3_000;
const CAPPED_QUIET_MS = 60_000;
const FAILED_QUIET_MS = 30_000;

export function limitOf(service: Service): number {
  const value = process.env[`STACKS_DAILY_${service.toUpperCase()}_LIMIT`];
  return value === undefined ? defaults[service] : Number(value);
}

/** Calls taken at once: about 1% of the cap, between 1 and 25. */
export function blockSize(limit: number): number {
  return Math.max(1, Math.min(25, Math.ceil(limit / 100)));
}

function today(): string {
  return new Date().toISOString().slice(0, 10);
}

function tallyOf(service: Service): Tally {
  const day = today();
  let tally = tallies.get(service);
  if (!tally || tally.day !== day) {
    tally = { day, left: 0, taking: null, quietUntil: 0 };
    tallies.set(service, tally);
  }
  return tally;
}

/**
 * Takes up to `block` calls from the day's total, never past `limit`.
 * Returns how many were granted (0 once the cap is reached) and the new total.
 */
export async function takeBlock(service: Service | `quota:${string}`, block: number, limit: number): Promise<{ granted: number; used: number }> {
  const day = sql`(now() AT TIME ZONE 'UTC')::date`;
  const db = getDb();
  for (let attempt = 0; attempt < 2; attempt++) {
    // Locks the row, works out the grant and writes it, in one statement.
    const rows = (await db.execute(sql`
      UPDATE service_usage AS su
      SET day = ${day}, used = cur.base + cur.grant
      FROM (
        SELECT service,
          CASE WHEN day < ${day} THEN 0 ELSE used END AS base,
          GREATEST(0, LEAST(${block}::int, ${limit}::int - CASE WHEN day < ${day} THEN 0 ELSE used END)) AS grant
        FROM service_usage WHERE service = ${service} FOR UPDATE
      ) AS cur
      WHERE su.service = cur.service AND cur.grant > 0
      RETURNING cur.grant AS granted, su.used AS used
    `)) as unknown as { granted: number | string; used: number | string }[];
    if (rows[0]) return { granted: Number(rows[0].granted), used: Number(rows[0].used) };
    if (attempt) break;
    // Nothing granted: the cap is reached, or this service has no row yet.
    // Make sure the row exists (another instance may have just made it) and try once more.
    await db.execute(sql`
      INSERT INTO service_usage (service, day, used) VALUES (${service}, ${day}, 0)
      ON CONFLICT (service) DO NOTHING
    `);
  }
  return { granted: 0, used: limit };
}

function withTimeout<T>(promise: Promise<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("Service usage counter timed out")), TRY_TIMEOUT_MS);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error) => {
        clearTimeout(timer);
        reject(error);
      },
    );
  });
}

const pause = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Refills this instance's calls: at most 3 tries, then nothing. */
async function refill(service: Service, tally: Tally, limit: number): Promise<void> {
  for (let attempt = 0; attempt < TRIES; attempt++) {
    if (attempt) await pause(PAUSES_MS[attempt - 1]);
    try {
      const { granted, used } = await withTimeout(takeBlock(service, blockSize(limit), limit));
      if (tally.day === today()) tally.left += granted;
      if (!granted) tally.quietUntil = Date.now() + CAPPED_QUIET_MS;
      // Warn the team before a cap stops a service for everyone.
      if (granted) void checkSpend(service, used, limit).catch(() => undefined);
      return;
    } catch {
      console.error("Service usage counter unavailable", service, `try ${attempt + 1} of ${TRIES}`);
    }
  }
  tally.quietUntil = Date.now() + FAILED_QUIET_MS;
}

/** Reserves one provider attempt before dispatch, including retries. False means don't call. */
export async function reserveServiceCall(service: Service): Promise<boolean> {
  const limit = limitOf(service);
  if (!Number.isSafeInteger(limit) || limit < 1) return false;
  const tally = tallyOf(service);
  // Up to two refills: another caller may use up the block this one waited for.
  for (let round = 0; round < 3; round++) {
    if (tally.left > 0) {
      tally.left--;
      return true;
    }
    if (round === 2 || Date.now() < tally.quietUntil) break;
    tally.taking ??= refill(service, tally, limit).finally(() => {
      tally.taking = null;
    });
    await tally.taking;
  }
  return false;
}

/**
 * One person's own daily allowance of something (e.g. business look-ups),
 * shared by every server instance. `key` names the person and the thing.
 * True while today's count is under `limit`; each true uses one.
 * Refuses when the counter cannot be reached, like the service caps.
 */
export async function takeDailyQuota(key: string, limit: number): Promise<boolean> {
  try {
    const { granted } = await withTimeout(takeBlock(`quota:${key.slice(0, 120)}`, 1, limit));
    return granted > 0;
  } catch {
    console.error("Daily quota counter unavailable", key.split(":")[0]);
    return false;
  }
}

/** For tests: forgets this instance's blocks. */
export function resetServiceUsage(): void {
  tallies.clear();
}
