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

/** Reserve one provider attempt before dispatch, including retries. */
export async function reserveServiceCall(service: Service): Promise<boolean> {
  const value = process.env[`STACKS_DAILY_${service.toUpperCase()}_LIMIT`];
  const limit = value === undefined ? defaults[service] : Number(value);
  if (!Number.isSafeInteger(limit) || limit < 1) return false;

  const day = sql<string>`(now() AT TIME ZONE 'UTC')::date`;
  try {
    const rows = await getDb()
      .insert(serviceUsage)
      .values({ service, day, used: 1 })
      .onConflictDoUpdate({
        target: serviceUsage.service,
        set: {
          day,
          used: sql`CASE WHEN ${serviceUsage.day} < ${day} THEN 1 ELSE ${serviceUsage.used} + 1 END`,
        },
        setWhere: sql`${serviceUsage.day} < ${day} OR (${serviceUsage.day} = ${day} AND ${serviceUsage.used} < ${limit})`,
      })
      .returning({ service: serviceUsage.service });
    return rows.length === 1;
  } catch {
    // A missing migration or unavailable database must never bypass a cap.
    console.error("Service usage counter unavailable", service);
    return false;
  }
}
