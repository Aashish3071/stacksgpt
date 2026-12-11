/**
 * The email an owner gets when Google says their site's listing no longer
 * exists. The site keeps showing the details saved when they published, so
 * nothing is down, but reviews, rating and photos from Google are gone until
 * the listing is back or the site is moved to another listing.
 *
 * English, like the other service emails sent outside a sign-in: owners'
 * language is not stored.
 */

function escape(text: string): string {
  return text.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

/** Exported for tests. */
export function listingMissingEmail(input: { business: string; studioUrl: string; fallback: boolean }) {
  const subject = `${input.business}: your Google listing could not be found`;
  const status = input.fallback
    ? "Your website is still online. It shows the name, address, phone and opening hours you saved when you published, without Google reviews, rating or photos."
    : "Your website is showing a short break page until the listing is back, because no business details were saved with it yet. Publishing it again saves them.";
  const steps = [
    "Check your listing on Google Business Profile (business.google.com). It may have been removed, merged with another listing or marked as closed.",
    "When the listing is back, your website shows it again by itself within a day.",
    "If the business has a new listing, reply to this email and we will move your website to it.",
  ];
  const text = [
    `Google says the listing behind the website for ${input.business} no longer exists.`,
    "",
    status,
    "",
    ...steps.map((s) => `- ${s}`),
    "",
    `Open your website in the Studio: ${input.studioUrl}`,
    "",
    "StacksGPT",
  ].join("\n");
  const html = `<!doctype html><html lang="en"><body style="margin:0;padding:32px 16px;background:#f7f6fa;font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;color:#262238">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0"><tr><td align="center">
<table role="presentation" width="100%" style="max-width:520px;background:#ffffff;border:1px solid #dedbe7;border-radius:12px" cellspacing="0" cellpadding="0"><tr><td style="padding:32px 28px">
<p style="margin:0 0 20px;font-weight:700;font-size:16px">StacksGPT</p>
<h1 style="margin:0 0 12px;font-size:21px;line-height:1.3">Your Google listing could not be found</h1>
<p style="margin:0 0 12px;font-size:15px;line-height:1.5;color:#474257">Google says the listing behind the website for ${escape(input.business)} no longer exists.</p>
<p style="margin:0 0 12px;font-size:15px;line-height:1.5;color:#474257">${escape(status)}</p>
<ul style="margin:0 0 24px;padding-left:20px;font-size:15px;line-height:1.5;color:#474257">${steps.map((s) => `<li>${escape(s)}</li>`).join("")}</ul>
<a href="${escape(input.studioUrl)}" style="display:inline-block;padding:12px 22px;background:#5740b3;color:#ffffff;text-decoration:none;border-radius:8px;font-weight:600;font-size:15px">Open the Studio</a>
</td></tr></table></td></tr></table></body></html>`;
  return { subject, html, text };
}
