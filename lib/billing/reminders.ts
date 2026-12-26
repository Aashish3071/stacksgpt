/**
 * Reminders for rupee plans that will not renew: bought with a one-off
 * payment, or with a subscription that has been cancelled. The owner is
 * emailed 7 days before the paid time ends, the day before, and once it has
 * ended (while the grace days still keep everything working).
 *
 * The emails are in English, like the weekly summary: owners' language is not
 * stored, and rupee payments are only offered in India.
 */

import { PLANS, RENEWAL_GRACE_DAYS, type PlanId } from "@/lib/plans";

const DAY = 86_400_000;

export type ReminderStage = "7d" | "1d" | "ended";

/** Which reminder is due for a plan ending at `until`, or null when none is. */
export function reminderStage(until: Date, now: Date): ReminderStage | null {
  const left = until.getTime() - now.getTime();
  if (left > 7 * DAY) return null;
  if (left > DAY) return "7d";
  if (left > 0) return "1d";
  if (-left <= RENEWAL_GRACE_DAYS * DAY) return "ended";
  return null;
}

export function escape(text: string): string {
  return text.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

/** Dates as owners in India read them: "18 December 2026". */
export function day(date: Date): string {
  return new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Kolkata" }).format(date);
}

function layout(heading: string, intro: string, button: string, url: string): string {
  return `<!doctype html><html lang="en"><body style="margin:0;padding:32px 16px;background:#f7f6fa;font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;color:#262238">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0"><tr><td align="center">
<table role="presentation" width="100%" style="max-width:480px;background:#ffffff;border:1px solid #dedbe7;border-radius:12px" cellspacing="0" cellpadding="0"><tr><td style="padding:32px 28px">
<p style="margin:0 0 20px;font-weight:700;font-size:16px">StacksGPT</p>
<h1 style="margin:0 0 12px;font-size:22px;line-height:1.3">${escape(heading)}</h1>
<p style="margin:0 0 24px;font-size:15px;line-height:1.5;color:#474257">${escape(intro)}</p>
<a href="${escape(url)}" style="display:inline-block;padding:12px 22px;background:#5740b3;color:#ffffff;text-decoration:none;border-radius:8px;font-weight:600;font-size:15px">${escape(button)}</a>
<p style="margin:24px 0 0;font-size:13px;line-height:1.5;color:#666071">You get this email because you paid for this website’s plan in rupees.</p>
</td></tr></table></td></tr></table></body></html>`;
}

/** The reminder email, as subject, HTML and plain text. Exported for tests. */
export function reminderEmail(input: {
  stage: ReminderStage;
  plan: Exclude<PlanId, "free">;
  until: Date;
  business: string;
  ownDomain: string | null;
  /** Another month of this plan would not keep the own domain; a year, or Pro, would. */
  domainNeedsYear?: boolean;
  renewUrl: string;
}) {
  const plan = PLANS[input.plan].name;
  const graceEnd = new Date(input.until.getTime() + RENEWAL_GRACE_DAYS * DAY);
  const subject =
    input.stage === "7d"
      ? `Your StacksGPT ${plan} plan ends on ${day(input.until)}`
      : input.stage === "1d"
        ? `Your StacksGPT ${plan} plan ends tomorrow`
        : `Your StacksGPT ${plan} plan has ended: renew by ${day(graceEnd)}`;
  const heading =
    input.stage === "ended"
      ? `The ${plan} plan for ${input.business} has ended`
      : `The ${plan} plan for ${input.business} ends on ${day(input.until)}`;
  const lost = [
    input.ownDomain ? `your website stops showing at ${input.ownDomain} (it stays live on its StacksGPT address)` : null,
    "the “Made with StacksGPT” badge comes back",
    "the WhatsApp button and online bookings switch off",
  ].filter(Boolean) as string[];
  const domainNote = input.ownDomain && input.domainNeedsYear ? ` To keep ${input.ownDomain}, renew for a year or choose Pro: Starter paid monthly no longer includes your own domain.` : "";
  const intro =
    input.stage === "ended"
      ? `This plan is not set to renew. Everything keeps working until ${day(graceEnd)}. Renew before then to keep it that way.${domainNote} After that, ${lost.join(", ")}.`
      : `This plan is not set to renew. Renew before it ends to keep everything as it is.${domainNote} If it ends, you have until ${day(graceEnd)} to renew. After that, ${lost.join(", ")}.`;
  const button = `Renew ${plan}`;
  const html = layout(heading, intro, button, input.renewUrl);
  const text = `${heading}\n\n${intro}\n\n${button}: ${input.renewUrl}\n`;
  return { subject, html, text };
}

/** Sent once when a subscription's renewal payment did not go through. */
export function paymentFailedEmail(input: { plan: Exclude<PlanId, "free">; rupees: number; until: Date; business: string; planUrl: string }) {
  const plan = PLANS[input.plan].name;
  const graceEnd = day(new Date(input.until.getTime() + RENEWAL_GRACE_DAYS * DAY));
  const price = `₹${new Intl.NumberFormat("en-IN").format(input.rupees)}`;
  const subject = `Your StacksGPT ${plan} payment did not go through`;
  const heading = `We could not renew the ${plan} plan for ${input.business}`;
  const intro = `The payment of ${price} did not go through. Razorpay will try again, so please check that your card or account can pay it. Everything keeps working until ${graceEnd}. If it is not paid by then, your website moves to the Free plan. You can also pay another way from your plan page.`;
  const button = "Open your plan page";
  return { subject, html: layout(heading, intro, button, input.planUrl), text: `${heading}\n\n${intro}\n\n${button}: ${input.planUrl}\n` };
}
