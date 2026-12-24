/**
 * Owners' own domains. Pure and edge-safe: used by the middleware, the
 * server and the editor.
 */

/** Hosts that belong to StacksGPT itself, never to a customer. */
export function isOwnHost(host: string): boolean {
  const h = host.toLowerCase().replace(/:\d+$/, "");
  const roots = [
    process.env.NEXT_PUBLIC_SITES_DOMAIN,
    hostOf(process.env.NEXT_PUBLIC_SITE_URL),
    hostOf(process.env.NEXT_PUBLIC_APP_URL),
    "stacksgpt.com",
  ]
    .filter((x): x is string => Boolean(x))
    .map((x) => x.toLowerCase().replace(/^www\./, ""));
  if (h === "localhost" || h.endsWith(".localhost") || /^\d+\.\d+\.\d+\.\d+$/.test(h) || h === "[::1]") return true;
  if (h.endsWith(".vercel.app")) return true;
  return roots.some((r) => h === r || h.endsWith(`.${r}`));
}

function hostOf(url: string | undefined): string | null {
  if (!url) return null;
  try {
    return new URL(url).hostname;
  } catch {
    return null;
  }
}

/** "müller.de" as DNS and browsers send it: "xn--mller-kva.de". Plain names are left alone. */
function toAscii(domain: string): string {
  if (!/[^\x00-\x7f]/.test(domain)) return domain;
  return hostOf(`http://${domain}`) ?? domain;
}

/**
 * Turns what the owner typed ("https://www.SmilePark.co.uk/") into a domain,
 * or returns a message saying what is wrong.
 */
export function normalizeDomain(input: string): { ok: true; domain: string } | { ok: false; message: string } {
  const typed = input
    .trim()
    .toLowerCase()
    .replace(/^[a-z]+:\/\//, "")
    .split(/[/?#]/)[0]
    .replace(/:\d+$/, "")
    .replace(/\.$/, "");
  const domain = toAscii(typed);
  if (!domain) return { ok: false, message: "Enter your domain, for example www.yourbusiness.com." };
  if (domain.length > 253 || !/^(?=.{1,253}$)([a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/.test(domain)) {
    return { ok: false, message: "That does not look like a domain. Enter it like www.yourbusiness.com." };
  }
  if (isOwnHost(domain)) return { ok: false, message: "Enter a domain you own, not a StacksGPT address." };
  return { ok: true, domain };
}

// Common two-part endings, so "smilepark.co.uk" counts as a root domain.
const TWO_PART = /\.(co|com|net|org|gov|edu|ac|or|ne|go|gen|ltd|plc|nom|biz|info)\.[a-z]{2}$/;

/** True for a root domain ("example.com"), false for a subdomain ("www.example.com"). */
export function isApex(domain: string): boolean {
  const labels = domain.split(".").length;
  return TWO_PART.test(domain) ? labels === 3 : labels === 2;
}

export type DnsRecord = { type: "A" | "CNAME" | "TXT"; name: string; value: string };

/** What the owner adds at their domain provider. */
export function dnsRecordsFor(domain: string): DnsRecord[] {
  if (isApex(domain)) return [{ type: "A", name: "@", value: "76.76.21.21" }];
  return [{ type: "CNAME", name: recordName(domain), value: "cname.vercel-dns.com" }];
}

/**
 * The name to type at the domain provider, which adds the root domain itself:
 * "_vercel.smilepark.com" is entered as "_vercel", the root as "@".
 */
export function recordName(host: string): string {
  return host.split(".").slice(0, TWO_PART.test(host) ? -3 : -2).join(".") || "@";
}

/**
 * The other address people type for the same website: smilepark.com for
 * www.smilepark.com and the other way round. Null for other subdomains.
 */
export function twinDomain(domain: string): string | null {
  if (isApex(domain)) return `www.${domain}`;
  const bare = domain.replace(/^www\./, "");
  return bare !== domain && isApex(bare) ? bare : null;
}
