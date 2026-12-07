"use server";

import { headers } from "next/headers";
import { addReport, DAILY_REPORT_LIMIT, hashIp, ReportSchema, reportsToday } from "@/lib/sites/reports";

export type ReportState = { ok: boolean; message: string } | null;

export async function reportAction(_prev: ReportState, form: FormData): Promise<ReportState> {
  // Bots fill in every field; people never see this one.
  if (String(form.get("website") ?? "")) return { ok: true, message: "Thank you. We will look into it." };

  const parsed = ReportSchema.safeParse({
    slug: String(form.get("slug") ?? "")
      .replace(/^https?:\/\//, "")
      .split(/[./]/)[0],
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
  return { ok: true, message: "Thank you. We have received your report and will look into it." };
}
