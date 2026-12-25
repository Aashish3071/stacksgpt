import "server-only";
import { CONTACT_EMAIL } from "@/app/site";
import { env } from "@/lib/env";
import { reserveServiceCall } from "@/lib/usage";
import { siteAddress } from "./address";
import { REPORT_REASONS, type ReportInput } from "./reports";

/** The email that tells us about a new report. Plain text: it carries a stranger's words. Exported for tests. */
export function reportEmail(report: ReportInput, known: boolean): { subject: string; text: string } {
  return {
    subject: `Website reported: ${report.slug}`,
    text: [
      `Website: ${known ? siteAddress(report.slug) : `${report.slug} (no website has this address)`}`,
      `Reason: ${REPORT_REASONS[report.reason]}`,
      `From: ${report.email || "no email address given"}`,
      "",
      report.details || "No details given.",
      "",
      "See all reports, or take the website offline:",
      `${env.appUrl}/reports`,
      ...(report.email ? ["", "Reply to this email to answer the person who sent it."] : []),
    ].join("\n"),
  };
}

/** Emails a new report to the contact address. Logs instead when Resend is not set up. Throws when it could not be sent. */
export async function sendReportEmail(report: ReportInput, site: { slug: string | null } | null): Promise<void> {
  const { subject, text } = reportEmail(report, Boolean(site));
  if (!env.resendApiKey) {
    if (env.isProduction) throw new Error("RESEND_API_KEY is not set.");
    console.info(`[report email] ${subject}\n${text}`);
    return;
  }
  // Visitors set these off, so they count with the other form emails, not the sign-in ones.
  if (!(await reserveServiceCall("notify_email"))) throw new Error("Today's cap on form emails is reached.");
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { authorization: `Bearer ${env.resendApiKey}`, "content-type": "application/json" },
    body: JSON.stringify({ from: env.emailFrom, to: [CONTACT_EMAIL], subject, text, ...(report.email ? { reply_to: report.email } : {}) }),
    cache: "no-store",
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) throw new Error(`Email provider returned ${res.status}.`);
}
