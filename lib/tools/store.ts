import "server-only";
import { randomBytes } from "node:crypto";
import { and, asc, desc, eq, gt, lt, max, ne } from "drizzle-orm";
import { getDb, schema } from "@/lib/db";
import { BookingSetupSchema, type BookingSetup, type Busy } from "./booking";
import { DocInputSchema, InvoicingSchema, ItemSchema, type DocInput, type DocItem, type DocKind, type DocStatus, type Invoicing } from "./docs";
import { FormFieldSchema, type FormDef, type FormInput } from "./forms";

/** Database access for forms, bookings, quotes and invoices. */

const newId = (prefix: string, bytes = 9) => `${prefix}_${randomBytes(bytes).toString("base64url")}`;

/* ---------- Settings ---------- */

export type ToolSettings = { booking: BookingSetup | null; invoicing: Invoicing | null };

export async function getTools(siteId: string): Promise<ToolSettings> {
  const [row] = await getDb().select().from(schema.siteTools).where(eq(schema.siteTools.siteId, siteId)).limit(1);
  const booking = BookingSetupSchema.safeParse(row?.booking);
  const invoicing = InvoicingSchema.safeParse(row?.invoicing);
  return { booking: booking.success ? booking.data : null, invoicing: invoicing.success ? invoicing.data : null };
}

export async function saveTools(siteId: string, change: Partial<ToolSettings>): Promise<void> {
  const set = { ...change, updatedAt: new Date() };
  await getDb()
    .insert(schema.siteTools)
    .values({ siteId, booking: change.booking ?? null, invoicing: change.invoicing ?? null })
    .onConflictDoUpdate({ target: schema.siteTools.siteId, set });
}

/* ---------- Forms ---------- */

function toForm(r: typeof schema.siteForm.$inferSelect): FormDef {
  const fields = FormFieldSchema.array().safeParse(r.fields);
  return { id: r.id, name: r.name, intro: r.intro, button: r.button, fields: fields.success ? fields.data : [] };
}

export async function listForms(siteId: string): Promise<FormDef[]> {
  const rows = await getDb().select().from(schema.siteForm).where(eq(schema.siteForm.siteId, siteId)).orderBy(asc(schema.siteForm.createdAt));
  return rows.map(toForm);
}

export async function getForm(siteId: string, id: string): Promise<FormDef | null> {
  const [row] = await getDb()
    .select()
    .from(schema.siteForm)
    .where(and(eq(schema.siteForm.siteId, siteId), eq(schema.siteForm.id, id)))
    .limit(1);
  return row ? toForm(row) : null;
}

export const MAX_FORMS = 50;

export async function createForm(siteId: string, input: FormInput): Promise<string> {
  const id = newId("frm", 8);
  await getDb().insert(schema.siteForm).values({ id, siteId, ...input });
  return id;
}

export async function updateForm(siteId: string, id: string, input: FormInput): Promise<boolean> {
  const rows = await getDb()
    .update(schema.siteForm)
    .set({ ...input, updatedAt: new Date() })
    .where(and(eq(schema.siteForm.siteId, siteId), eq(schema.siteForm.id, id)))
    .returning({ id: schema.siteForm.id });
  return rows.length > 0;
}

export async function deleteForm(siteId: string, id: string): Promise<void> {
  await getDb().delete(schema.siteForm).where(and(eq(schema.siteForm.siteId, siteId), eq(schema.siteForm.id, id)));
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

/* ---------- Quotes and invoices ---------- */

export type DocRecord = {
  id: string;
  siteId: string;
  kind: DocKind;
  number: number;
  status: DocStatus;
  token: string;
  customerName: string;
  customerEmail: string;
  customerAddress: string;
  items: DocItem[];
  taxBp: number;
  currency: string;
  notes: string;
  issuedOn: string;
  dueOn: string | null;
  leadId: string | null;
  fromId: string | null;
  sentAt: Date | null;
  answeredAt: Date | null;
  paidAt: Date | null;
  createdAt: Date;
};

function toDoc(r: typeof schema.businessDoc.$inferSelect): DocRecord {
  const items = ItemSchema.array().safeParse(r.items);
  return {
    ...r,
    kind: r.kind === "invoice" ? "invoice" : "quote",
    status: r.status as DocStatus,
    items: items.success ? items.data : [],
  };
}

export async function listDocs(siteId: string, limit = 300): Promise<DocRecord[]> {
  const rows = await getDb().select().from(schema.businessDoc).where(eq(schema.businessDoc.siteId, siteId)).orderBy(desc(schema.businessDoc.createdAt)).limit(limit);
  return rows.map(toDoc);
}

export async function getDoc(siteId: string, id: string): Promise<DocRecord | null> {
  const [row] = await getDb()
    .select()
    .from(schema.businessDoc)
    .where(and(eq(schema.businessDoc.siteId, siteId), eq(schema.businessDoc.id, id)))
    .limit(1);
  return row ? toDoc(row) : null;
}

/** The customer's view: by the secret token in their link. Drafts are not shown. */
export async function getDocByToken(token: string): Promise<DocRecord | null> {
  if (!/^[A-Za-z0-9_-]{20,40}$/.test(token)) return null;
  const [row] = await getDb().select().from(schema.businessDoc).where(eq(schema.businessDoc.token, token)).limit(1);
  return row && row.status !== "draft" ? toDoc(row) : null;
}

const fromInput = (input: DocInput) => ({
  customerName: input.customerName,
  customerEmail: input.customerEmail,
  customerAddress: input.customerAddress,
  items: input.items,
  taxBp: input.taxBp,
  currency: input.currency,
  notes: input.notes,
  issuedOn: input.issuedOn,
  dueOn: input.dueOn || null,
});

/** Saves a new draft with the next number for its kind. */
export async function createDoc(siteId: string, raw: DocInput, fromId?: string): Promise<string> {
  const input = DocInputSchema.parse(raw);
  const db = getDb();
  for (let attempt = 0; attempt < 4; attempt++) {
    const [row] = await db
      .select({ n: max(schema.businessDoc.number) })
      .from(schema.businessDoc)
      .where(and(eq(schema.businessDoc.siteId, siteId), eq(schema.businessDoc.kind, input.kind)));
    const id = newId("doc");
    try {
      await db.insert(schema.businessDoc).values({
        id,
        siteId,
        kind: input.kind,
        number: (row?.n ?? 0) + 1,
        token: randomBytes(18).toString("base64url"),
        leadId: input.leadId ?? null,
        fromId: fromId ?? null,
        ...fromInput(input),
      });
      return id;
    } catch (error) {
      // Two drafts made at the same moment: take the next number.
      if (String((error as { code?: string }).code) !== "23505") throw error;
    }
  }
  throw new Error("Could not number the document");
}

export async function updateDoc(siteId: string, id: string, raw: DocInput): Promise<boolean> {
  const input = DocInputSchema.parse(raw);
  const rows = await getDb()
    .update(schema.businessDoc)
    .set({ ...fromInput(input), updatedAt: new Date() })
    .where(and(eq(schema.businessDoc.siteId, siteId), eq(schema.businessDoc.id, id)))
    .returning({ id: schema.businessDoc.id });
  return rows.length > 0;
}

export async function setDocStatus(siteId: string, id: string, status: DocStatus): Promise<boolean> {
  const now = new Date();
  const extra =
    status === "sent" ? { sentAt: now } : status === "accepted" || status === "declined" ? { answeredAt: now } : status === "paid" ? { paidAt: now } : {};
  const rows = await getDb()
    .update(schema.businessDoc)
    .set({ status, updatedAt: now, ...extra })
    .where(and(eq(schema.businessDoc.siteId, siteId), eq(schema.businessDoc.id, id)))
    .returning({ id: schema.businessDoc.id });
  return rows.length > 0;
}

/** The customer accepts or declines a quote from their link. Only once, and only while it is open. */
export async function answerQuote(token: string, answer: "accepted" | "declined"): Promise<DocRecord | null> {
  const rows = await getDb()
    .update(schema.businessDoc)
    .set({ status: answer, answeredAt: new Date(), updatedAt: new Date() })
    .where(and(eq(schema.businessDoc.token, token), eq(schema.businessDoc.kind, "quote"), eq(schema.businessDoc.status, "sent")))
    .returning();
  return rows[0] ? toDoc(rows[0]) : null;
}

export async function deleteDoc(siteId: string, id: string): Promise<void> {
  await getDb()
    .delete(schema.businessDoc)
    .where(and(eq(schema.businessDoc.siteId, siteId), eq(schema.businessDoc.id, id), eq(schema.businessDoc.status, "draft")));
}
