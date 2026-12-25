/**
 * Web addresses for published sites: {slug}.stacksgpt.com. Shared by the
 * server, the editor and the middleware, so no server-only imports here.
 */

/**
 * Set by the middleware when a published site is served on its own address
 * ({slug}.stacksgpt.com or the owner's domain), so links between its pages
 * are /services rather than /s/{slug}/services. Only changes links.
 */
export const OWN_ADDRESS_HEADER = "x-sg-own-address";

/** Root domain for published sites, e.g. "stacksgpt.com". Unset locally. */
export const SITES_DOMAIN = process.env.NEXT_PUBLIC_SITES_DOMAIN?.trim().toLowerCase() || null;

const RESERVED = new Set([
  "app", "www", "api", "admin", "studio", "dashboard", "mail", "email", "smtp", "ftp", "ns1", "ns2",
  "help", "support", "blog", "docs", "status", "login", "signin", "signup", "account", "billing",
  "static", "assets", "cdn", "img", "images", "dev", "staging", "test", "demo", "preview", "stacksgpt",
]);

export const SLUG_MIN = 3;
export const SLUG_MAX = 40;

/** A suggested address from the business name: "Smile Studio Dental" → "smile-studio-dental". */
export function slugify(name: string): string {
  return name
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, SLUG_MAX)
    .replace(/-+$/, "");
}

/** Returns a message for the owner if the address cannot be used, else null. */
export function slugProblem(slug: string): string | null {
  if (slug.length < SLUG_MIN) return `Use at least ${SLUG_MIN} letters or numbers.`;
  if (slug.length > SLUG_MAX) return `Use at most ${SLUG_MAX} characters.`;
  if (!/^[a-z0-9-]+$/.test(slug)) return "Use only small letters, numbers and hyphens (-).";
  if (slug.startsWith("-") || slug.endsWith("-") || slug.includes("--")) return "Hyphens can only go between words.";
  if (RESERVED.has(slug)) return "That address is reserved. Please choose another.";
  return null;
}

/** The live address of a published site. Locally, a path on the app host. */
export function siteAddress(slug: string, appUrl = process.env.NEXT_PUBLIC_APP_URL ?? ""): string {
  if (SITES_DOMAIN) return `https://${slug}.${SITES_DOMAIN}`;
  return `${appUrl.replace(/\/+$/, "")}/s/${slug}`;
}

const MAIN_SITE = (process.env.NEXT_PUBLIC_SITE_URL || "https://stacksgpt.com").replace(/\/+$/, "");

/**
 * The footer badge's "Make your site" link: the StacksGPT home page, tagged so
 * analytics show which customer site the visitor came from.
 */
export function makeYoursUrl(slug?: string): string {
  const query = new URLSearchParams({ utm_source: "customer_site", utm_medium: "badge", utm_campaign: "make_your_site" });
  if (slug) query.set("utm_content", slug);
  return `${MAIN_SITE}/?${query}`;
}

/** The address as shown to people, without https://. */
export function siteAddressLabel(slug: string): string {
  return siteAddress(slug).replace(/^https?:\/\//, "");
}

/** If this host is a published site's subdomain, returns its slug. */
export function slugFromHost(host: string): string | null {
  const h = host.toLowerCase().replace(/:\d+$/, "");
  let sub: string | null = null;
  if (SITES_DOMAIN && h.endsWith(`.${SITES_DOMAIN}`)) sub = h.slice(0, -(SITES_DOMAIN.length + 1));
  // Local testing: smile-studio.localhost:3000
  else if (h.endsWith(".localhost")) sub = h.slice(0, -".localhost".length);
  if (!sub || sub.includes(".")) return null;
  return slugProblem(sub) ? null : sub;
}
