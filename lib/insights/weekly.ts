import { sumDays, type Day, type Totals } from "@/lib/sites/stats";

/** What changed for one site over the last week, for the Monday email. */
export type Week = { views: number; calls: number; directions: number; whatsapp: number; emails: number; dirViews: number; enquiries: number; bookings: number };
export type WeekSummary = { current: Week; previous: Week };

/**
 * Splits 15 days of stats (oldest first, today last) into the last seven
 * complete days and the seven before them. Today is left out: it is not over.
 */
export function splitWeeks(days: Day[]): { current: Totals; previous: Totals } {
  const done = days.slice(0, -1).slice(-14);
  return { current: sumDays(done.slice(-7)), previous: sumDays(done.slice(0, -7)) };
}

/** Percent change, or null when there is nothing to compare with. */
export function change(now: number, before: number): number | null {
  if (before <= 0) return null;
  return Math.round(((now - before) / before) * 100);
}

/** Whether the week had anything worth an email. */
export function hasActivity(week: Week): boolean {
  return week.views + week.calls + week.whatsapp + week.directions + week.emails + week.enquiries + week.bookings > 0;
}

const LINES: [keyof Week, string][] = [
  ["views", "Visits to your website"],
  ["calls", "Taps on Call"],
  ["whatsapp", "Taps on WhatsApp"],
  ["directions", "Taps on Directions"],
  ["enquiries", "New enquiries"],
  ["bookings", "New bookings"],
  ["dirViews", "Views in the directory"],
];

function esc(text: string): string {
  return text.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

function trend(now: number, before: number): string {
  const c = change(now, before);
  if (c === null) return now > 0 ? "new" : "";
  return `${c > 0 ? "+" : ""}${c}%`;
}

/** The weekly summary email. Exported for tests. */
export function weeklyEmail(business: string, summary: WeekSummary, links: { studio: string; stats: string }) {
  const rows = LINES.filter(([k]) => summary.current[k] > 0 || summary.previous[k] > 0);
  const subject = `Your week at ${business}: ${summary.current.views} visits, ${summary.current.enquiries + summary.current.bookings} new customers`.slice(0, 150);
  const text = [`Your last 7 days at ${business}`, "", ...rows.map(([k, label]) => `${label}: ${summary.current[k]} ${trend(summary.current[k], summary.previous[k]) && `(${trend(summary.current[k], summary.previous[k])} on the week before)`}`.trim()), "", `Details: ${links.stats}`, `Your customers: ${links.studio}`, "", "To stop this email, switch it off on the Visitors page."].join("\n");
  const html = `<!doctype html><html><body style="margin:0;padding:32px 16px;background:#f7f6fa;font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;color:#262238">
<table role="presentation" width="100%" style="max-width:520px;margin:0 auto;background:#fff;border:1px solid #dedbe7;border-radius:12px"><tr><td style="padding:28px">
<p style="margin:0 0 16px;font-weight:700">StacksGPT</p>
<h1 style="margin:0 0 4px;font-size:20px">Your week at ${esc(business)}</h1>
<p style="margin:0 0 18px;color:#666071">The last 7 days, compared with the 7 before.</p>
<table role="presentation" width="100%" style="border-collapse:collapse">${rows
    .map(([k, label]) => `<tr><td style="padding:9px 0;border-top:1px solid #eeecf3">${esc(label)}</td><td style="padding:9px 0;border-top:1px solid #eeecf3;text-align:right"><b>${summary.current[k]}</b> <span style="color:#666071;font-size:13px">${esc(trend(summary.current[k], summary.previous[k]))}</span></td></tr>`)
    .join("")}</table>
<p style="margin:22px 0 0"><a href="${esc(links.stats)}" style="display:inline-block;padding:11px 20px;background:#5740b3;color:#fff;text-decoration:none;border-radius:8px;font-weight:600">See details</a></p>
<p style="margin:20px 0 0;font-size:12px;color:#666071">To stop this email, switch it off on the Visitors page.</p>
</td></tr></table></body></html>`;
  return { subject, html, text };
}
