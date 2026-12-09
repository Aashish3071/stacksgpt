import "server-only";
import { CONTACT_EMAIL } from "@/app/site";
import { env } from "@/lib/env";
import { reserveServiceCall } from "@/lib/usage";
import { supportEmail, type SupportRequest } from "./support-email";

export { supportEmail, type SupportRequest } from "./support-email";

/**
 * Sends a help request from the Studio to the support inbox, with the
 * owner's address as reply-to. Requests from Pro owners are marked
 * [Priority] so they are answered first. Without a Resend key (local
 * development) the request is logged instead.
 */
export async function sendSupportRequest(request: SupportRequest): Promise<boolean> {
  const { subject, text, html } = supportEmail(request);
  if (!env.resendApiKey) {
    if (env.isProduction) return false;
    console.info(`[help request] ${subject}\n${text}`);
    return true;
  }
  if (!(await reserveServiceCall("email"))) return false;
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { authorization: `Bearer ${env.resendApiKey}`, "content-type": "application/json" },
    body: JSON.stringify({ from: env.emailFrom, to: [CONTACT_EMAIL], reply_to: request.email, subject, html, text }),
    cache: "no-store",
    signal: AbortSignal.timeout(10_000),
  }).catch(() => null);
  if (!res?.ok) {
    console.error(`Help request email failed (${res?.status ?? "network"})`);
    return false;
  }
  return true;
}
