/**
 * The weekly email report for Pro sites: last week's visitors and taps,
 * new enquiries, and what the AI services said at the last check. Pure, so
 * it can be tested; lib/visibility/weekly.ts collects the numbers and sends it.
 */
import type { Totals } from "@/lib/sites/stats";
import { ENGINE_NAMES, topCompetitors, type NextMove, type VisibilityAnswer } from "./core";

export type WeeklyData = {
  business: string;
  week: Totals;
  previous: Totals;
  enquiries: number;
  previousEnquiries: number;
  visibility: { mentioned: number; total: number; answers: VisibilityAnswer[]; moves: NextMove[]; at: Date } | null;
  links: { studio: string; enquiries: string; visibility: string; unsubscribe: string };
};

function esc(text: string): string {
  return text.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

/** "+12 on last week", "3 fewer than last week", "same as last week". */
export function change(now: number, before: number): string {
  if (now === before) return "same as last week";
  const diff = Math.abs(now - before);
  return now > before ? `${diff} more than last week` : `${diff} fewer than last week`;
}

const ROWS: [keyof Totals, string][] = [
  ["views", "Visits to your website"],
  ["calls", "Taps to call you"],
  ["directions", "Taps for directions"],
  ["whatsapp", "Taps to WhatsApp you"],
  ["emails", "Taps to email you"],
];

export function weeklyEmail(d: WeeklyData): { subject: string; html: string; text: string } {
  const subject = `${d.business}: your week (${d.week.views} visits, ${d.enquiries} ${d.enquiries === 1 ? "enquiry" : "enquiries"})`.slice(0, 150);
  const rows: [string, number, number][] = [
    ...ROWS.filter(([k]) => k === "views" || d.week[k] > 0 || d.previous[k] > 0).map(([k, label]) => [label, d.week[k], d.previous[k]] as [string, number, number]),
    ["New enquiries", d.enquiries, d.previousEnquiries],
  ];
  const v = d.visibility;
  const rivals = v ? topCompetitors(v.answers, 3) : [];
  const engines = v ? [...new Set(v.answers.filter((a) => a.answer).map((a) => ENGINE_NAMES[a.engine]))].join(" and ") : "";
  const move = v?.moves[0];

  const textParts = [
    `Your week at ${d.business}`,
    "",
    ...rows.map(([label, now, before]) => `${label}: ${now} (${change(now, before)})`),
    "",
  ];
  if (v) {
    textParts.push(
      `AI visibility: ${engines} named you in ${v.mentioned} of ${v.total} answers at the last check.`,
      ...(rivals.length ? [`Named instead: ${rivals.map((r) => r.name).join(", ")}.`] : []),
      ...(move ? [`Your next move: ${move.title}. ${move.why}`] : []),
      `See the answers word for word: ${d.links.visibility}`,
      "",
    );
  }
  textParts.push(`Open your Studio: ${d.links.studio}`, "", `Stop these weekly emails: ${d.links.unsubscribe}`);

  const cell = "padding:10px 0;border-bottom:1px solid #eeecf3;font-size:14px";
  const html = `<!doctype html><html><body style="margin:0;padding:32px 16px;background:#f7f6fa;font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;color:#262238">
<table role="presentation" width="100%" style="max-width:540px;margin:0 auto;background:#fff;border:1px solid #dedbe7;border-radius:12px"><tr><td style="padding:28px">
<p style="margin:0 0 16px;font-weight:700">StacksGPT</p>
<h1 style="margin:0 0 6px;font-size:20px">Your week at ${esc(d.business)}</h1>
<p style="margin:0 0 18px;color:#474257;font-size:14px">The last 7 days, next to the 7 days before.</p>
<table role="presentation" width="100%" cellspacing="0" cellpadding="0">
${rows
  .map(
    ([label, now, before]) =>
      `<tr><td style="${cell}">${esc(label)}</td><td style="${cell};text-align:right"><b style="font-size:16px">${now}</b><br><span style="font-size:12px;color:#666071">${esc(change(now, before))}</span></td></tr>`,
  )
  .join("\n")}
</table>
${
  v
    ? `<h2 style="margin:26px 0 8px;font-size:16px">What AI says about you</h2>
<p style="margin:0 0 10px;font-size:14px;line-height:1.5;color:#474257">At the last check, ${esc(engines)} named you in <b>${v.mentioned} of ${v.total}</b> answers.${
        rivals.length ? ` Named instead: ${rivals.map((r) => `<b>${esc(r.name)}</b>`).join(", ")}.` : ""
      }</p>
${move ? `<p style="margin:0 0 14px;padding:12px 14px;background:#f5f3fb;border-radius:8px;font-size:14px;line-height:1.5"><b>Your next move: ${esc(move.title)}</b><br>${esc(move.why)}</p>` : ""}
<a href="${esc(d.links.visibility)}" style="color:#5740b3;font-weight:600;font-size:14px">See the answers word for word</a>`
    : ""
}
<p style="margin:24px 0 0"><a href="${esc(d.links.studio)}" style="display:inline-block;padding:11px 20px;background:#5740b3;color:#fff;text-decoration:none;border-radius:8px;font-weight:600">Open your Studio</a></p>
<p style="margin:22px 0 0;font-size:12px;color:#666071">You get this every week with the Pro plan. <a href="${esc(d.links.unsubscribe)}" style="color:#666071">Stop these emails</a>.</p>
</td></tr></table></body></html>`;
  return { subject, html, text: textParts.join("\n") };
}
