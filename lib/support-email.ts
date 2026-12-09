/** The email a help request becomes. Pure, so it can be tested. */

export type SupportRequest = {
  email: string;
  name: string;
  /** Plan name of the owner's best plan (Free, Starter or Pro). */
  planName: string;
  priority: boolean;
  topic: string;
  message: string;
  /** The website the request is about, if the owner picked one. */
  site?: { id: string; address: string | null; planName: string } | null;
  appUrl: string;
};

function esc(text: string): string {
  return text.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

export function supportEmail(r: SupportRequest): { subject: string; text: string; html: string } {
  const who = r.name || r.email;
  const subject = `${r.priority ? "[Priority] " : ""}Help: ${r.topic} (${r.planName}) from ${who}`.replace(/[\r\n]+/g, " ").slice(0, 150);
  const lines = [
    `From: ${who} <${r.email}>`,
    `Plan: ${r.planName}${r.priority ? " (priority support)" : ""}`,
    `Topic: ${r.topic}`,
    r.site ? `Website: ${r.site.address ?? "not published"} (${r.site.planName}) ${r.appUrl}/studio/sites/${r.site.id}` : "Website: none picked",
  ];
  const text = `${lines.join("\n")}\n\n${r.message}\n\nReply to this email to answer ${who}.`;
  const html = `<!doctype html><html><body style="margin:0;padding:24px 16px;font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;color:#262238">
${r.priority ? '<p style="margin:0 0 12px;display:inline-block;padding:4px 10px;background:#5740b3;color:#fff;border-radius:6px;font-weight:700;font-size:13px">Priority support (Pro)</p>' : ""}
<p style="margin:0 0 14px;line-height:1.6;color:#474257">${lines.map(esc).join("<br>")}</p>
<p style="margin:0;padding:14px 16px;background:#f5f3fb;border-radius:8px;white-space:pre-wrap;line-height:1.5">${esc(r.message)}</p>
</body></html>`;
  return { subject, text, html };
}
