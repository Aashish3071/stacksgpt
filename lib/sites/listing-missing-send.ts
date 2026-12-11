import "server-only";
import { env } from "@/lib/env";
import { reserveServiceCall } from "@/lib/usage";
import { listingMissingEmail } from "./listing-missing";
import { markListingFound, markListingMissing } from "./store";

/** Runs after the response: notes a missing listing and tells the owner once. */
export async function noteListingMissing(siteId: string, fallback: boolean): Promise<void> {
  const owner = await markListingMissing(siteId);
  if (!owner) return;
  const mail = listingMissingEmail({ business: owner.name, studioUrl: `${env.appUrl}/studio/sites/${siteId}/home`, fallback });
  if (!env.resendApiKey) {
    console.info(`[listing missing for ${owner.email}] ${mail.subject}`);
    return;
  }
  if (!(await reserveServiceCall("email"))) {
    console.error(`Listing-missing email to site ${siteId} skipped: email cap reached.`);
    return;
  }
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { authorization: `Bearer ${env.resendApiKey}`, "content-type": "application/json" },
    body: JSON.stringify({ from: env.emailFrom, to: [owner.email], subject: mail.subject, html: mail.html, text: mail.text }),
    cache: "no-store",
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) console.error(`Listing-missing email to site ${siteId} failed with ${res.status}.`);
}

export async function noteListingFound(siteId: string): Promise<void> {
  await markListingFound(siteId);
}
