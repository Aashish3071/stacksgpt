import "server-only";
import { randomBytes } from "node:crypto";
import { and, count, desc, eq, gt, inArray, isNull } from "drizzle-orm";
import { z } from "zod";
import { getDb, schema } from "@/lib/db";
import { activePlan } from "@/lib/plans";
import { env } from "@/lib/env";
import { isLeadStatus, LEAD_SOURCES, type LeadSource, type LeadStatus } from "@/lib/tools/leads";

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

export type EnquiryRecord = {
  id: string;
  name: string;
  contact: string;
  message: string;
  read: boolean;
  createdAt: Date;
  /** Lead tracking (lib/tools/leads.ts). */
  status: LeadStatus;
  note: string;
  source: LeadSource;
  formId: string | null;
  fields: { label: string; value: string }[] | null;
};

export type LeadExtras = { source?: LeadSource; formId?: string; fields?: { label: string; value: string }[] };

export async function recentEnquiries(siteId: string, ipHash: string): Promise<number> {
  const since = new Date(Date.now() - 60 * 60 * 1000);
  const [row] = await getDb()
    .select({ n: count() })
    .from(schema.enquiry)
    .where(and(eq(schema.enquiry.siteId, siteId), eq(schema.enquiry.ipHash, ipHash), gt(schema.enquiry.createdAt, since)));
  return row?.n ?? 0;
}

/** Saves a lead and returns its id. */
export async function addEnquiry(siteId: string, input: EnquiryInput, ipHash: string, extras: LeadExtras = {}): Promise<string> {
  const id = `enq_${randomBytes(9).toString("base64url")}`;
  await getDb()
    .insert(schema.enquiry)
    .values({ id, siteId, ...input, ipHash, source: extras.source ?? "contact", formId: extras.formId ?? null, fields: extras.fields ?? null });
  return id;
}

function toLead(r: typeof schema.enquiry.$inferSelect): EnquiryRecord {
  return {
    id: r.id,
    name: r.name,
    contact: r.contact,
    message: r.message,
    read: Boolean(r.readAt),
    createdAt: r.createdAt,
    status: isLeadStatus(r.status) ? r.status : "new",
    note: r.note,
    source: (LEAD_SOURCES as readonly string[]).includes(r.source) ? (r.source as LeadSource) : "contact",
    formId: r.formId,
    fields: Array.isArray(r.fields) ? (r.fields as { label: string; value: string }[]) : null,
  };
}

export async function listEnquiries(siteId: string, limit = 200): Promise<EnquiryRecord[]> {
  const rows = await getDb()
    .select()
    .from(schema.enquiry)
    .where(eq(schema.enquiry.siteId, siteId))
    .orderBy(desc(schema.enquiry.createdAt))
    .limit(limit);
  return rows.map(toLead);
}

/** Moves a lead along, or changes the owner's note on it. */
export async function updateLead(siteId: string, id: string, change: { status?: LeadStatus; note?: string }): Promise<boolean> {
  const set: Partial<typeof schema.enquiry.$inferInsert> = { updatedAt: new Date() };
  if (change.status) set.status = change.status;
  if (change.note !== undefined) set.note = change.note.slice(0, 2000);
  const rows = await getDb()
    .update(schema.enquiry)
    .set(set)
    .where(and(eq(schema.enquiry.siteId, siteId), eq(schema.enquiry.id, id)))
    .returning({ id: schema.enquiry.id });
  return rows.length > 0;
}

export async function getLead(siteId: string, id: string): Promise<EnquiryRecord | null> {
  const [row] = await getDb()
    .select()
    .from(schema.enquiry)
    .where(and(eq(schema.enquiry.siteId, siteId), eq(schema.enquiry.id, id)))
    .limit(1);
  return row ? toLead(row) : null;
}

export async function deleteLead(siteId: string, id: string): Promise<void> {
  await getDb().delete(schema.enquiry).where(and(eq(schema.enquiry.siteId, siteId), eq(schema.enquiry.id, id)));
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
    .select({ email: schema.user.email, content: schema.site.content, plan: schema.site.plan, planUntil: schema.site.planUntil })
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
  const link = `${env.appUrl}/studio/sites/${siteId}/enquiries`;
  const replyTo = z.email().safeParse(input.contact).success ? input.contact : undefined;
  const subject = `New ${what} for ${business} from ${input.name}`.slice(0, 150);
  const text = `${input.name} (${input.contact}) wrote:\n\n${input.message}\n\nSee all leads: ${link}\n\nTo stop these emails, switch them off on that page.`;
  const html = `<!doctype html><html><body style="margin:0;padding:32px 16px;background:#f7f6fa;font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;color:#262238">
<table role="presentation" width="100%" style="max-width:520px;margin:0 auto;background:#fff;border:1px solid #dedbe7;border-radius:12px"><tr><td style="padding:28px">
<p style="margin:0 0 16px;font-weight:700">StacksGPT</p>
<h1 style="margin:0 0 6px;font-size:20px">New ${esc(what)} for ${esc(business)}</h1>
<p style="margin:0 0 18px;color:#474257">From <b>${esc(input.name)}</b>, ${esc(input.contact)}</p>
<p style="margin:0 0 22px;padding:14px 16px;background:#f5f3fb;border-radius:8px;white-space:pre-wrap;line-height:1.5">${esc(input.message)}</p>
<a href="${esc(link)}" style="display:inline-block;padding:11px 20px;background:#5740b3;color:#fff;text-decoration:none;border-radius:8px;font-weight:600">See all leads</a>
<p style="margin:20px 0 0;font-size:12px;color:#666071">To stop these emails, switch them off on the enquiries page.</p>
</td></tr></table></body></html>`;
  if (!env.resendApiKey) {
    console.info(`[enquiry email for ${to}] ${subject}`);
    return;
  }
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { authorization: `Bearer ${env.resendApiKey}`, "content-type": "application/json" },
    body: JSON.stringify({ from: env.emailFrom, to: [to], subject, html, text, ...(replyTo ? { reply_to: replyTo } : {}) }),
    cache: "no-store",
  });
  if (!res.ok) console.error(`Enquiry email failed (${res.status}): ${(await res.text()).slice(0, 200)}`);
}
