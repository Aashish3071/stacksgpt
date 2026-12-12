export const SITE_NAME = "StacksGPT";

// 51 characters: under Google's ~60-character title cut-off. Same as the
// English landing page (lib/i18n/messages/en.ts), so pages without their
// own title don't fall back to an older promise.
export const SEO_TITLE = "StacksGPT | Get Found on Google, Get More Customers";

// 110 to 160 characters, so the full snippet shows in search results.
export const SEO_DESCRIPTION =
  "Get found on Google and get more customers. StacksGPT builds your website from your Google listing, sets up the SEO for you, and it’s free to publish.";

export function siteUrl(path = "") {
  const base = (process.env.NEXT_PUBLIC_SITE_URL || "https://stacksgpt.com").replace(/\/+$/, "");
  return `${base}${path}`;
}

/**
 * Where people can write to us (privacy requests, questions about reports).
 * Set NEXT_PUBLIC_CONTACT_EMAIL to an inbox someone reads.
 */
export const CONTACT_EMAIL = process.env.NEXT_PUBLIC_CONTACT_EMAIL || "support@stacksgpt.com";

/**
 * The legal name of the business that sells StacksGPT, shown in the terms,
 * privacy and refund pages. Paddle's domain review wants the registered
 * company name (or the sole trader's own name), not only the brand. Set
 * NEXT_PUBLIC_LEGAL_NAME once it is known.
 */
export const LEGAL_NAME = process.env.NEXT_PUBLIC_LEGAL_NAME || "StacksGPT";

/**
 * The business's postal address, shown with LEGAL_NAME on the terms,
 * privacy and refund pages. Payment providers and consumer law expect it.
 * Set NEXT_PUBLIC_LEGAL_ADDRESS (one line) once it is known; until then the
 * pages leave the address out.
 */
export const LEGAL_ADDRESS = process.env.NEXT_PUBLIC_LEGAL_ADDRESS?.trim() || "";

