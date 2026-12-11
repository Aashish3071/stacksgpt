import "server-only";
import { randomBytes } from "node:crypto";
import { and, asc, desc, eq, gt, lt, ne } from "drizzle-orm";
import { getDb, schema } from "@/lib/db";
import { BookingSetupSchema, type BookingSetup, type Busy } from "./booking";

/** Database access for online bookings. */

const newId = (prefix: string, bytes = 9) => `${prefix}_${randomBytes(bytes).toString("base64url")}`;

/* ---------- Settings ---------- */

export async function getBookingSetup(siteId: string): Promise<BookingSetup | null> {
  const [row] = await getDb().select().from(schema.siteTools).where(eq(schema.siteTools.siteId, siteId)).limit(1);
  const parsed = BookingSetupSchema.safeParse(row?.booking);
  return parsed.success ? parsed.data : null;
}

export async function saveBookingSetup(siteId: string, booking: BookingSetup): Promise<void> {
  await getDb()
    .insert(schema.siteTools)
    .values({ siteId, booking })
    .onConflictDoUpdate({ target: schema.siteTools.siteId, set: { booking, updatedAt: new Date() } });
}

/* ---------- Bookings ---------- */

export type BookingRecord = {
  id: string;
  service: string;
  startsAt: Date;
  endsAt: Date;
  name: string;
  contact: string;
  note: string;
  status: "confirmed" | "cancelled";
  leadId: string | null;
};

function toBooking(r: typeof schema.booking.$inferSelect): BookingRecord {
  return { ...r, status: r.status === "cancelled" ? "cancelled" : "confirmed" };
}

/** Confirmed bookings that overlap the period. */
export async function busyBetween(siteId: string, from: Date, to: Date): Promise<Busy[]> {
  return getDb()
    .select({ startsAt: schema.booking.startsAt, endsAt: schema.booking.endsAt })
    .from(schema.booking)
    .where(and(eq(schema.booking.siteId, siteId), eq(schema.booking.status, "confirmed"), lt(schema.booking.startsAt, to), gt(schema.booking.endsAt, from)));
}

/** Bookings from a moment on (upcoming), soonest first. */
export async function listBookings(siteId: string, from: Date, limit = 200): Promise<BookingRecord[]> {
  const rows = await getDb()
    .select()
    .from(schema.booking)
    .where(and(eq(schema.booking.siteId, siteId), gt(schema.booking.endsAt, from)))
    .orderBy(asc(schema.booking.startsAt))
    .limit(limit);
  return rows.map(toBooking);
}

export async function pastBookings(siteId: string, before: Date, limit = 50): Promise<BookingRecord[]> {
  const rows = await getDb()
    .select()
    .from(schema.booking)
    .where(and(eq(schema.booking.siteId, siteId), lt(schema.booking.endsAt, before)))
    .orderBy(desc(schema.booking.startsAt))
    .limit(limit);
  return rows.map(toBooking);
}

/**
 * Books a time, or returns "taken" when it overlaps a confirmed booking.
 * The unique index on (site, start) stops two requests racing for the
 * same start; the overlap check covers the rest.
 */
export async function createBooking(
  siteId: string,
  input: { service: string; startsAt: Date; endsAt: Date; name: string; contact: string; note: string; ipHash: string },
): Promise<{ ok: true; id: string } | { ok: false; reason: "taken" }> {
  const busy = await busyBetween(siteId, input.startsAt, input.endsAt);
  if (busy.length) return { ok: false, reason: "taken" };
  const id = newId("bkg");
  try {
    await getDb().insert(schema.booking).values({ id, siteId, ...input });
  } catch (error) {
    if (String((error as { code?: string }).code) === "23505") return { ok: false, reason: "taken" };
    throw error;
  }
  return { ok: true, id };
}

export async function linkBookingLead(id: string, leadId: string): Promise<void> {
  await getDb().update(schema.booking).set({ leadId }).where(eq(schema.booking.id, id));
}

export async function cancelBooking(siteId: string, id: string): Promise<boolean> {
  const rows = await getDb()
    .update(schema.booking)
    .set({ status: "cancelled" })
    .where(and(eq(schema.booking.siteId, siteId), eq(schema.booking.id, id), ne(schema.booking.status, "cancelled")))
    .returning({ id: schema.booking.id });
  return rows.length > 0;
}

