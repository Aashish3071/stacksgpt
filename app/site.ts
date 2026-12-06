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
