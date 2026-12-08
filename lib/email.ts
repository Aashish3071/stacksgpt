import "server-only";
import { env } from "@/lib/env";
import { reserveServiceCall } from "@/lib/usage";
import type { UiLocale } from "@/lib/i18n/locales";
import { MESSAGES } from "@/lib/i18n/messages";

function escape(text: string): string {
  return text.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

type EmailKind = "signInEmail" | "resetEmail" | "verifyEmail";

/** The sign-in email, as HTML and plain text. Exported for tests. */
export function signInEmail(url: string, locale: UiLocale) {
  return buildEmail("signInEmail", url, locale);
}

/** The email with a link to choose a new password. */
export function resetEmail(url: string, locale: UiLocale) {
  return buildEmail("resetEmail", url, locale);
}

/** The email that confirms a new account's address. */
export function verifyEmail(url: string, locale: UiLocale) {
  return buildEmail("verifyEmail", url, locale);
}

function buildEmail(kind: EmailKind, url: string, locale: UiLocale) {
  const t = MESSAGES[locale][kind];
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
  await send(to, url, signInEmail(url, locale), "sign-in link");
}

/** Sends the link to choose a new password. */
export async function sendResetEmail(to: string, url: string, locale: UiLocale): Promise<void> {
  await send(to, url, resetEmail(url, locale), "password link");
}

/** Sends the link that confirms a new account's email address. */
export async function sendVerifyEmail(to: string, url: string, locale: UiLocale): Promise<void> {
  await send(to, url, verifyEmail(url, locale), "confirm link");
}

async function send(to: string, url: string, { subject, html, text }: { subject: string; html: string; text: string }, label: string) {
  if (!env.resendApiKey) {
    if (env.isProduction) throw new Error("RESEND_API_KEY is not set.");
    console.info(`[${label} for ${to}] ${url}`);
    return;
  }
  if (!(await reserveServiceCall("email"))) throw new Error("Email temporarily unavailable.");
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { authorization: `Bearer ${env.resendApiKey}`, "content-type": "application/json" },
    body: JSON.stringify({ from: env.emailFrom, to: [to], subject, html, text }),
    cache: "no-store",
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) throw new Error(`Email provider returned ${res.status}.`);
}
