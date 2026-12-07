import "server-only";
import { env } from "@/lib/env";
import type { UiLocale } from "@/lib/i18n/locales";
import { MESSAGES } from "@/lib/i18n/messages";

function escape(text: string): string {
  return text.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

/** The sign-in email, as HTML and plain text. Exported for tests. */
export function signInEmail(url: string, locale: UiLocale) {
  const t = MESSAGES[locale].signInEmail;
  const html = `<!doctype html><html lang="${locale}"><body style="margin:0;padding:32px 16px;background:#f7f6fa;font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;color:#262238">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0"><tr><td align="center">
<table role="presentation" width="100%" style="max-width:480px;background:#ffffff;border:1px solid #dedbe7;border-radius:12px" cellspacing="0" cellpadding="0"><tr><td style="padding:32px 28px">
<p style="margin:0 0 20px;font-weight:700;font-size:16px">StacksGPT</p>
<h1 style="margin:0 0 12px;font-size:22px;line-height:1.3">${escape(t.heading)}</h1>
<p style="margin:0 0 24px;font-size:15px;line-height:1.5;color:#474257">${escape(t.intro)}</p>
<a href="${escape(url)}" style="display:inline-block;padding:12px 22px;background:#5740b3;color:#ffffff;text-decoration:none;border-radius:8px;font-weight:600;font-size:15px">${escape(t.button)}</a>
<p style="margin:24px 0 0;font-size:13px;line-height:1.5;color:#666071">${escape(t.ignore)}</p>
</td></tr></table></td></tr></table></body></html>`;
  const text = `${t.heading}\n\n${t.intro}\n\n${url}\n\n${t.ignore}\n`;
  return { subject: t.subject, html, text };
}

/** Sends the one-time sign-in link. Without a Resend key (development only) the link is logged. */
export async function sendSignInEmail(to: string, url: string, locale: UiLocale): Promise<void> {
  const { subject, html, text } = signInEmail(url, locale);
  if (!env.resendApiKey) {
    if (env.isProduction) throw new Error("RESEND_API_KEY is not set.");
    console.info(`[sign-in link for ${to}] ${url}`);
    return;
  }
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { authorization: `Bearer ${env.resendApiKey}`, "content-type": "application/json" },
    body: JSON.stringify({ from: env.emailFrom, to: [to], subject, html, text }),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Resend failed with ${res.status}: ${(await res.text()).slice(0, 300)}`);
}
