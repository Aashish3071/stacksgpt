import "server-only";
import { sql } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { serviceUsage } from "@/lib/db/schema";

const defaults = {
  ai: 300,
  images: 100,
  website_fetch: 500,
  places_search: 500,
  places_details: 2_000,
  places_photo: 5_000,
  email: 300,
  upload: 300,
};

type Service = keyof typeof defaults;

/**
 * Busy services take calls from the database in blocks, so one page with
 * many photos does not open a database query per photo (which exhausted
 * the connection pool and left photo requests hanging until the time limit).
 */
const BLOCK: Partial<Record<Service, number>> = { places_photo: 25, places_details: 5 };

/** A database answer slower than this counts as "no", so a request never hangs on the counter. */
const DB_WAIT_MS = 8_000;

const local = new Map<Service, { day: string; left: number }>();
const pending = new Map<Service, Promise<boolean>>();

function limitOf(service: Service): number {
  const value = process.env[`STACKS_DAILY_${service.toUpperCase()}_LIMIT`];
  return value === undefined ? defaults[service] : Number(value);
}

async function reserveInDb(service: Service, count: number, limit: number): Promise<boolean> {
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
        setWhere: sql`${serviceUsage.day} < ${day} OR (${serviceUsage.day} = ${day} AND ${serviceUsage.used} + ${count} <= ${limit})`,
      })
      .returning({ service: serviceUsage.service });
    return rows.length === 1;
  } catch {
    // A missing migration or unavailable database must never bypass a cap.
    console.error("Service usage counter unavailable", service);
    return false;
  }
}

function withTimeout(promise: Promise<boolean>, ms: number, service: Service): Promise<boolean> {
  return Promise.race([
    promise,
    new Promise<boolean>((resolve) =>
      setTimeout(() => {
        console.error("Service usage counter too slow", service);
        resolve(false);
      }, ms),
    ),
  ]);
}

/** Reserve one provider attempt before dispatch, including retries. */
export async function reserveServiceCall(service: Service): Promise<boolean> {
  const limit = limitOf(service);
  if (!Number.isSafeInteger(limit) || limit < 1) return false;
  const block = Math.min(BLOCK[service] ?? 1, limit);
  if (block === 1) return withTimeout(reserveInDb(service, 1, limit), DB_WAIT_MS, service);

  const today = new Date().toISOString().slice(0, 10);
  for (let tries = 0; tries < 3; tries++) {
    const held = local.get(service);
    if (held && held.day === today && held.left > 0) {
      held.left--;
      return true;
    }
    // One block request at a time per service; others wait for it.
    let request = pending.get(service);
    if (!request) {
      request = withTimeout(reserveInDb(service, block, limit), DB_WAIT_MS, service)
        .then(async (ok) => {
          // Near the cap a whole block may not fit: fall back to single calls.
          if (!ok) return false;
          local.set(service, { day: today, left: block });
          return true;
        })
        .finally(() => pending.delete(service));
      pending.set(service, request);
    }
    if (!(await request)) {
      return withTimeout(reserveInDb(service, 1, limit), DB_WAIT_MS, service);
    }
  }
  return false;
}
