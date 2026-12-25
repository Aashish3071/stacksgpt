import { normalizeDomain } from "@/lib/domains/names";
import { SITES_DOMAIN } from "./address";

/** How a person points at a website: by its StacksGPT address or its own domain. */
export type SiteAddress = { slug: string } | { domain: string };

const SLUG = /^[a-z0-9-]{1,63}$/;

/**
 * Reads what someone typed or pasted into a website: "smile-park",
 * "https://smile-park.stacksgpt.com/services", its directory page, or the
 * business's own domain. Null when it is none of these.
 */
export function parseSiteAddress(input: string): SiteAddress | null {
  const text = input.trim().toLowerCase().replace(/^[a-z]+:\/\//, "");
  // A directory page (/de/directory/b/{slug}), or /s/{slug} on a preview or local copy.
  const onPath = text.match(/^[^/]*(?:\/[a-z]{2})?\/(?:directory\/b|s)\/([a-z0-9-]{1,63})(?:[/?#]|$)/);
  if (onPath) return { slug: onPath[1] };
  const host = text.split(/[/?#]/)[0].replace(/:\d+$/, "").replace(/\.$/, "");
  if (SLUG.test(host)) return { slug: host };
  for (const root of [SITES_DOMAIN, "stacksgpt.com"]) {
    if (!root || !host.endsWith(`.${root}`)) continue;
    const sub = host.slice(0, -(root.length + 1)).replace(/^www\./, "");
    return SLUG.test(sub) && sub !== "www" ? { slug: sub } : null;
  }
  const own = normalizeDomain(host);
  return own.ok ? { domain: own.domain } : null;
}
