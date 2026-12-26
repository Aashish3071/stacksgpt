import "server-only";
import { randomBytes } from "node:crypto";
import { and, count, desc, eq, gt, inArray, isNull } from "drizzle-orm";
import { z } from "zod";
import { getDb, schema } from "@/lib/db";
import { activePlan } from "@/lib/plans";
import { env } from "@/lib/env";
import { reserveServiceCall } from "@/lib/usage";

/**
 * Enquiries visitors send from a published site's form. The owner reads
 * them in the Studio and, unless switched off, gets each one by email.
 */

export const EnquirySchema = z.object({
  name: z.string().trim().min(1).max(80),
  contact: z.string().trim().min(3).max(120),
  message: z.string().trim().min(1).max(2000),
});
export type EnquiryInput = z.infer<typeof EnquirySchema>;

/** One sender may send this many enquiries to one site in an hour. */
export const HOURLY_ENQUIRY_LIMIT = 5;

export type EnquiryRecord = { id: string; name: string; contact: string; message: string; read: boolean; createdAt: Date; status: string; note: string; source: string };

export async function recentEnquiries(siteId: string, ipHash: string): Promise<number> {
  const since = new Date(Date.now() - 60 * 60 * 1000);
  const [row] = await getDb()
    .select({ n: count() })
    .from(schema.enquiry)
    .where(and(eq(schema.enquiry.siteId, siteId), eq(schema.enquiry.ipHash, ipHash), gt(schema.enquiry.createdAt, since)));
  return row?.n ?? 0;
}

/** Saves an enquiry (or, with source "booking", the customer record a booking makes) and returns its id. */
export async function addEnquiry(siteId: string, input: EnquiryInput, ipHash: string, source: "contact" | "booking" = "contact"): Promise<string> {
  const id = `enq_${randomBytes(9).toString("base64url")}`;
  await getDb().insert(schema.enquiry).values({ id, siteId, ...input, ipHash, source });
  return id;
}

export async function listEnquiries(siteId: string, limit = 200): Promise<EnquiryRecord[]> {
  const rows = await getDb()
    .select()
    .from(schema.enquiry)
    .where(eq(schema.enquiry.siteId, siteId))
    .orderBy(desc(schema.enquiry.createdAt))
    .limit(limit);
  return rows.map((r) => ({ id: r.id, name: r.name, contact: r.contact, message: r.message, read: Boolean(r.readAt), createdAt: r.createdAt, status: r.status, note: r.note, source: r.source }));
}

/** Moves a lead along (new, contacted, quoted, won, lost) and/or saves the owner's private note. */
export async function updateLead(siteId: string, id: string, change: { status?: string; note?: string }): Promise<void> {
  const set: { status?: string; note?: string } = {};
  if (change.status !== undefined) set.status = change.status;
  if (change.note !== undefined) set.note = change.note.slice(0, 2000);
  if (!Object.keys(set).length) return;
  await getDb().update(schema.enquiry).set(set).where(and(eq(schema.enquiry.id, id), eq(schema.enquiry.siteId, siteId)));
}

/**
 * Deletes one customer record for good, with the booking it came from, when
 * the customer asks the business to erase their data (as the privacy policy
 * promises owners can). Only within the owner's own site.
 */
export async function deleteLead(siteId: string, id: string): Promise<void> {
  const db = getDb();
  await db.delete(schema.booking).where(and(eq(schema.booking.siteId, siteId), eq(schema.booking.leadId, id)));
  await db.delete(schema.enquiry).where(and(eq(schema.enquiry.id, id), eq(schema.enquiry.siteId, siteId)));
}

/** A customer the owner adds by hand (a phone call, a walk-in). Already read. */
export async function addManualLead(siteId: string, input: { name: string; contact: string; note: string }): Promise<string> {
  const id = `enq_${randomBytes(9).toString("base64url")}`;
  await getDb().insert(schema.enquiry).values({ id, siteId, name: input.name, contact: input.contact, message: input.note, note: "", ipHash: "manual", source: "manual", readAt: new Date() });
  return id;
}

export async function markEnquiriesRead(siteId: string): Promise<void> {
  await getDb()
    .update(schema.enquiry)
    .set({ readAt: new Date() })
    .where(and(eq(schema.enquiry.siteId, siteId), isNull(schema.enquiry.readAt)));
}

/** Unread enquiries per site, for the dashboard. */
export async function unreadCounts(siteIds: string[]): Promise<Map<string, number>> {
  const out = new Map<string, number>();
  if (!siteIds.length) return out;
  // The counts are extra: the dashboard must still load if they fail (for
  // example before the enquiry table's migration has run).
  try {
    const rows = await getDb()
      .select({ siteId: schema.enquiry.siteId, n: count() })
      .from(schema.enquiry)
      .where(and(inArray(schema.enquiry.siteId, siteIds), isNull(schema.enquiry.readAt)))
      .groupBy(schema.enquiry.siteId);
    for (const r of rows) out.set(r.siteId, r.n);
  } catch (error) {
    console.error("Could not count new enquiries:", error);
  }
  return out;
}

/**
 * The owner's account email, or null when they switched enquiry emails off
 * or the site's plan has no email alerts (Starter and Pro do).
 * The setting is read from the current site, not the published copy, so it
 * takes effect without publishing again.
 */
export async function alertEmail(siteId: string): Promise<string | null> {
  const [row] = await getDb()
    .select({ email: schema.user.email, content: schema.site.content, plan: schema.site.plan, planUntil: schema.site.planUntil, planInterval: schema.site.planInterval, domainUntil: schema.site.domainUntil, paddleSubscriptionId: schema.site.paddleSubscriptionId })
    .from(schema.site)
    .innerJoin(schema.user, eq(schema.user.id, schema.site.userId))
    .where(eq(schema.site.id, siteId))
    .limit(1);
  const alerts = (row?.content as { alerts?: { enquiryEmails?: boolean } } | undefined)?.alerts;
  if (!row || !activePlan(row).alerts) return null;
  return alerts?.enquiryEmails !== false ? row.email : null;
}

function esc(text: string): string {
  return text.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

/** Emails one enquiry to the owner. Logs instead when Resend is not set up. */
export async function sendEnquiryEmail(to: string, business: string, siteId: string, input: EnquiryInput, what = "enquiry"): Promise<void> {
  const link = `${env.appUrl}/studio/sites/${siteId}/${what === "booking" ? "bookings" : "enquiries"}`;
  const replyTo = z.email().safeParse(input.contact).success ? input.contact : undefined;
  const subject = `New ${what} for ${business} from ${input.name}`.slice(0, 150);
  const text = `${input.name} (${input.contact}) wrote:\n\n${input.message}\n\nSee all enquiries: ${link}\n\nTo stop these emails, switch them off on that page.`;
  const html = `<!doctype html><html><body style="margin:0;padding:32px 16px;background:#f7f6fa;font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;color:#262238">
<table role="presentation" width="100%" style="max-width:520px;margin:0 auto;background:#fff;border:1px solid #dedbe7;border-radius:12px"><tr><td style="padding:28px">
<p style="margin:0 0 16px;font-weight:700">StacksGPT</p>
<h1 style="margin:0 0 6px;font-size:20px">New ${esc(what)} for ${esc(business)}</h1>
<p style="margin:0 0 18px;color:#474257">From <b>${esc(input.name)}</b>, ${esc(input.contact)}</p>
<p style="margin:0 0 22px;padding:14px 16px;background:#f5f3fb;border-radius:8px;white-space:pre-wrap;line-height:1.5">${esc(input.message)}</p>
<a href="${esc(link)}" style="display:inline-block;padding:11px 20px;background:#5740b3;color:#fff;text-decoration:none;border-radius:8px;font-weight:600">See all enquiries</a>
<p style="margin:20px 0 0;font-size:12px;color:#666071">To stop these emails, switch them off on the enquiries page.</p>
</td></tr></table></body></html>`;
  if (!env.resendApiKey) {
    console.info(`[enquiry email for ${to}] ${subject}`);
    return;
  }
  if (!(await reserveServiceCall("notify_email"))) {
    console.error("Enquiry email not sent: today's cap on form emails is reached.");
    return;
  }
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { authorization: `Bearer ${env.resendApiKey}`, "content-type": "application/json" },
    body: JSON.stringify({ from: env.emailFrom, to: [to], subject, html, text, ...(replyTo ? { reply_to: replyTo } : {}) }),
    cache: "no-store",
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) console.error(`Enquiry email failed (${res.status}): ${(await res.text()).slice(0, 200)}`);
}

/**
 * Emails the customer that their booking is in. Sent only when the contact
 * they gave is an email address; words follow the website's language.
 * Never throws: a failed email must not undo a booking.
 */
export async function sendBookingConfirmation(to: string, business: string, line: string, note: string, phone?: string, language = "en"): Promise<void> {
  if (!z.email().safeParse(to).success) return;
  const subject = `${business}: ${line}`.slice(0, 150);
  const contact = phone ? `\n${phone}` : "";
  const text = `${line}\n\n${note}${contact}\n\n${business}`;
  const html = `<!doctype html><html lang="${esc(language)}"><body style="margin:0;padding:32px 16px;background:#f7f6fa;font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;color:#262238">
<table role="presentation" width="100%" style="max-width:520px;margin:0 auto;background:#fff;border:1px solid #dedbe7;border-radius:12px"><tr><td style="padding:28px">
<h1 style="margin:0 0 12px;font-size:20px;line-height:1.3">${esc(line)}</h1>
<p style="margin:0 0 16px;line-height:1.5;color:#474257">${esc(note)}</p>
${phone ? `<p style="margin:0 0 16px;font-weight:600">${esc(phone)}</p>` : ""}
<p style="margin:0;color:#666071">${esc(business)}</p>
</td></tr></table></body></html>`;
  if (!env.resendApiKey) {
    console.info(`[booking confirmation for ${to}] ${subject}`);
    return;
  }
  try {
    if (!(await reserveServiceCall("notify_email"))) {
      console.error("Booking confirmation not sent: today's cap on form emails is reached.");
      return;
    }
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { authorization: `Bearer ${env.resendApiKey}`, "content-type": "application/json" },
      body: JSON.stringify({ from: env.emailFrom, to: [to], subject, html, text }),
      cache: "no-store",
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) console.error(`Booking confirmation failed (${res.status}): ${(await res.text()).slice(0, 200)}`);
  } catch (error) {
    console.error("Booking confirmation failed:", error);
  }
}
