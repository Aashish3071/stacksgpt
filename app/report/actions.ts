"use server";

import { headers } from "next/headers";
import { alertError } from "@/lib/monitoring/alert";
import { parseSiteAddress } from "@/lib/sites/site-address";
import { sendReportEmail } from "@/lib/sites/report-email";
import { siteByAddress } from "@/lib/sites/takedown";
import { addReport, DAILY_REPORT_LIMIT, hashIp, ReportSchema, reportsToday } from "@/lib/sites/reports";

export type ReportState = { ok: boolean; message: string } | null;

export async function reportAction(_prev: ReportState, form: FormData): Promise<ReportState> {
  // Bots fill in every field; people never see this one.
  if (String(form.get("website") ?? "")) return { ok: true, message: "Thank you. We will look into it." };

  // A StacksGPT address, a directory page or the business's own domain.
  const typed = parseSiteAddress(String(form.get("slug") ?? ""));
  const site = typed ? await siteByAddress(typed) : null;
  const parsed = ReportSchema.safeParse({
    slug: site?.slug ?? (typed && "slug" in typed ? typed.slug : ""),
    reason: form.get("reason") ?? undefined,
    details: String(form.get("details") ?? ""),
    email: String(form.get("email") ?? "").trim(),
  });
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0].message };

  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0].trim() || h.get("x-real-ip") || "unknown";
  const ipHash = hashIp(ip);
  if ((await reportsToday(ipHash)) >= DAILY_REPORT_LIMIT) {
    return { ok: false, message: "You have sent several reports today. Please write to us by email instead." };
  }
  await addReport(parsed.data, ipHash);
  // The report is saved either way; the email only makes sure it is seen soon.
  await sendReportEmail(parsed.data, site).catch(async (e) => {
    console.error("Report email failed:", e);
    await alertError("server", e, `Email about a report on ${parsed.data.slug}. The report is saved: see /studio/reports`);
  });
  return { ok: true, message: "Thank you. We have received your report and will look into it." };
}
