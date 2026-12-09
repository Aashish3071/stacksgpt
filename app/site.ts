export const SITE_NAME = "StacksGPT";

// 54 characters: under Google's ~60-character title cut-off.
export const SEO_TITLE = "StacksGPT | Websites from Your Google Business Profile";

// 110 to 160 characters, so the full snippet shows in search results.
export const SEO_DESCRIPTION =
  "Build a website from your Google Maps listing. Bring over your photos, hours and reviews, ask for changes in your own words, and publish when you’re ready.";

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
