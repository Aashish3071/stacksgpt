import "server-only";
import { randomBytes } from "node:crypto";
import { and, eq } from "drizzle-orm";
import { parsePhoneNumberFromString } from "libphonenumber-js/min";
import { getDb, schema } from "@/lib/db";
import { isOwnPlaceId, OWN_PREFIX, type OwnBusiness } from "./own-shared";
import type { Place } from "./types";

export { isOwnPlaceId } from "./own-shared";

/** A described business as the same Place shape a Google listing has (no reviews or Google photos). */
export function ownToPlace(row: typeof schema.ownBusiness.$inferSelect): Place {
  const country = row.country ?? undefined;
  const parsed = row.phone ? parsePhoneNumberFromString(row.phone.replace(/^00/, "+"), country?.toUpperCase() as never) : undefined;
  const hours = Array.isArray(row.hours) ? (row.hours as unknown[]).filter((l): l is string => typeof l === "string") : [];
  const website = row.website ? (/^https?:\/\//i.test(row.website) ? row.website : `https://${row.website}`) : undefined;
  return {
    id: row.id,
    name: row.name,
    address: [row.address, row.city].filter(Boolean).join(", "),
    area: row.city ?? undefined,
    city: row.city ?? undefined,
    country,
    phone: row.phone ?? undefined,
    internationalPhone: parsed?.isPossible() ? parsed.number : undefined,
    website,
    primaryTypeLabel: row.typeLabel ?? undefined,
    types: [],
    summary: row.summary ?? undefined,
    hours: hours.length ? { lines: hours } : undefined,
    reviews: [],
    photos: [],
  };
}

export async function getOwnPlace(placeId: string): Promise<Place | null> {
  if (!isOwnPlaceId(placeId)) return null;
  const [row] = await getDb().select().from(schema.ownBusiness).where(eq(schema.ownBusiness.id, placeId)).limit(1);
  return row ? ownToPlace(row) : null;
}

export async function createOwnBusiness(userId: string, input: OwnBusiness): Promise<string> {
  const id = `${OWN_PREFIX}${randomBytes(12).toString("base64url")}`;
  await getDb()
    .insert(schema.ownBusiness)
    .values({ id, userId, ...input, hours: input.hours });
  return id;
}

/** Updates a described business. Only its owner can. */
export async function updateOwnBusiness(userId: string, id: string, input: OwnBusiness): Promise<boolean> {
  const rows = await getDb()
    .update(schema.ownBusiness)
    .set({ ...input, typeLabel: input.typeLabel ?? null, address: input.address ?? null, phone: input.phone ?? null, website: input.website ?? null, summary: input.summary ?? null, hours: input.hours, updatedAt: new Date() })
    .where(and(eq(schema.ownBusiness.id, id), eq(schema.ownBusiness.userId, userId)))
    .returning({ id: schema.ownBusiness.id });
  return rows.length > 0;
}

/** The form's current values, for the details page. */
export async function getOwnBusinessFor(userId: string, id: string): Promise<typeof schema.ownBusiness.$inferSelect | null> {
  const [row] = await getDb()
    .select()
    .from(schema.ownBusiness)
    .where(and(eq(schema.ownBusiness.id, id), eq(schema.ownBusiness.userId, userId)))
    .limit(1);
  return row ?? null;
}

/** A guest's described businesses move with their sites when they sign up. */
export async function moveOwnBusinesses(fromUserId: string, toUserId: string): Promise<void> {
  await getDb().update(schema.ownBusiness).set({ userId: toUserId }).where(eq(schema.ownBusiness.userId, fromUserId));
}
