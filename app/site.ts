export const SITE_NAME = "StacksGPT";

// 54 characters: under Google's ~60-character title cut-off.
export const SEO_TITLE = "StacksGPT | Websites from Your Google Business Profile";

// 110 to 160 characters, so the full snippet shows in search results.
export const SEO_DESCRIPTION =
  "StacksGPT turns your Google Business Profile into a fast, professional website for your clinic, practice or studio, without agency costs. Edit it yourself.";

export function siteUrl(path = "") {
  const base = (process.env.NEXT_PUBLIC_SITE_URL || "https://stacksgpt.com").replace(/\/+$/, "");
  return `${base}${path}`;
}
