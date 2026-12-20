import "server-only";
import { CONTACT_EMAIL } from "@/app/site";
import { env } from "@/lib/env";
import { sendToSentry } from "@/lib/monitoring/sentry";
import { claim } from "@/lib/spend-alert";

/**
 * Error alerts. When something breaks that owners or their customers feel
 * (a payment not applied, the AI refusing every design, an enquiry email not
 * sent, a page crashing), the StacksGPT team gets an email, so it is found
 * before an owner writes in.
 *
 * - One email per kind of problem per day (midnight UTC), across all server
 *   instances, so a broken provider cannot flood the inbox. The email says
 *   where to look for the rest.
 * - Sent only from production, to STACKS_ALERT_EMAIL (default: the contact
 *   address), through Resend, the same way as the spend alerts.
 * - Every occurrence also goes to Sentry when SENTRY_DSN is set.
 *
 * Never throws: reporting must not break the request it reports on.
 */

export type AlertKind = "payments" | "ai" | "builds" | "owner-emails" | "server" | "domains" | "scheduled";

const WHAT: Record<AlertKind, { title: string; impact: string }> = {
  payments: {
    title: "A payment step failed",
    impact: "A payment may have been taken without the plan or credits being applied. Check the payment in Razorpay or Paddle and the site's plan.",
  },
  ai: {
    title: "The AI service is refusing requests",
    impact: "Owners cannot get AI designs or edits until this is fixed. Check the FreeModel account (balance, key, model id) and FREEMODEL_MODEL in Vercel.",
  },
  builds: {
    title: "A website build failed",
    impact: "An owner's website was not built or changed as asked.",
  },
  "owner-emails": {
    title: "An email to an owner was not sent",
    impact: "An owner may have missed an enquiry, booking or reminder. Check Resend (key, domain, sending limits).",
  },
  server: {
    title: "A page or action crashed",
    impact: "Someone saw an error page or a failed action.",
  },
  domains: {
    title: "Connecting an owner's domain failed",
    impact: "An owner could not connect their own domain. Check the Vercel API token.",
  },
  scheduled: {
    title: "A scheduled job failed",
    impact: "A daily or weekly job (renewal reminders, SEO checks, insights) did not finish for everyone.",
  },
};

/** The email for one alert. Exported for tests. */
export function errorAlertEmail(kind: AlertKind, error: unknown, where: string): { subject: string; text: string } {
  const { title, impact } = WHAT[kind];
  const message = (error instanceof Error ? error.message : typeof error === "string" ? error : "Unknown error").slice(0, 500);
  return {
    subject: `[StacksGPT] ${title}: ${where}`.slice(0, 180),
    text: [
      `${title}.`,
      "",
      `Where: ${where}`,
      `Error: ${message}`,
      "",
      impact,
      "",
      "This is the first time today (UTC). Further failures of this kind today are not emailed: see Vercel → Logs, and Sentry if SENTRY_DSN is set.",
    ].join("\n"),
  };
}

export async function alertError(kind: AlertKind, error: unknown, where: string, options: { sentry?: boolean } = {}): Promise<void> {
  try {
    if (options.sentry !== false) {
      await sendToSentry(process.env.SENTRY_DSN, error, {
        platform: "node",
        environment: process.env.VERCEL_ENV ?? process.env.NODE_ENV,
        release: process.env.VERCEL_GIT_COMMIT_SHA,
        tags: { alert: kind, where: where.slice(0, 200) },
      });
    }
    if (process.env.VERCEL_ENV !== "production" || !env.resendApiKey) return;
    if (!(await claim(`error-alert:${kind}`).catch(() => false))) return;
    const { subject, text } = errorAlertEmail(kind, error, where);
    const to = process.env.STACKS_ALERT_EMAIL || CONTACT_EMAIL;
    // Sent directly, not through the email cap: an alert must not be stopped by it.
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { authorization: `Bearer ${env.resendApiKey}`, "content-type": "application/json" },
      body: JSON.stringify({ from: env.emailFrom, to: [to], subject, text }),
      cache: "no-store",
      signal: AbortSignal.timeout(10_000),
    }).catch(() => null);
    if (!res?.ok) console.error(`Error alert email failed (${res?.status ?? "network"})`);
  } catch {
    // Never let an alert break the request.
  }
}
