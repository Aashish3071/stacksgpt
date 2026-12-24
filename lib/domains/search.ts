import { registryState, type NameState } from "./registry";

/**
 * Finding a domain name: the names to try for a business, and a look-up of
 * which are free and what they cost, through Vercel's registrar search
 * (read-only, no purchase, needs no sign-in). Prices are USD registration
 * and renewal prices at Vercel; other providers differ. Extensions Vercel
 * does not sell are checked at their registry (registry.ts), without a price.
 */

const API = "https://api.vercel.com/v1/registrar";

/** Extensions to try, by the business's country (ISO code, lower case); .com always first. */
const TLDS: Record<string, string[]> = {
  in: ["com", "in", "co.in", "net"],
  ae: ["com", "ae", "co.ae", "net"],
  gb: ["co.uk", "com", "uk", "net"],
  us: ["com", "net", "co", "us"],
  ca: ["com", "ca", "net"],
  au: ["com.au", "com", "net"],
  de: ["de", "com", "net"],
  fr: ["fr", "com", "net"],
  es: ["es", "com", "net"],
  it: ["it", "com", "net"],
  nl: ["nl", "com", "net"],
  pt: ["pt", "com", "net"],
  pl: ["pl", "com.pl", "com"],
};

const plain = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/['’]/g, "");

/** The words of a name, without what Google listings often add after "|", "(" or a dash. */
const words = (s: string) =>
  plain(s.split(/[|(,–—]|\s-\s/)[0])
    .split(/[^a-z0-9]+/)
    .filter(Boolean);

/** Words run together, the way people type an address: "Smile Park Dental" is smileparkdental. */
const joined = (list: string[]) => list.join("").slice(0, 50);

/** Tried for the main name too, after the country's own. */
const MORE_TLDS = ["co", "org", "shop", "store", "online", "ai"];

const typedName = (query: string) => query.trim().toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/^https?:\/\//, "").replace(/^www\./, "").split("/")[0];

/** The one name the owner asked for: the full domain they typed, or their words with the first extension. Null when nothing usable was typed. */
export function askedDomain(query: string, country: string | undefined): string | null {
  const typed = typedName(query);
  return typed ? (candidateDomains(query, {}, country, 1)[0] ?? null) : null;
}

/**
 * Up to `limit` names to check: what the owner typed (as a name, or as a
 * full domain), the business name, its first two words, and the business
 * name with its town. Words are run together, never joined by hyphens.
 */
export function candidateDomains(query: string, business: { name?: string; city?: string }, country: string | undefined, limit = 40): string[] {
  const typed = typedName(query);
  const local = TLDS[(country ?? "").toLowerCase()] ?? ["com", "net", "co"];
  // An extension the owner typed is tried for the other names as well.
  const own = typed.includes(".") ? typed.slice(typed.indexOf(".") + 1) : "";
  const tlds = own && !local.includes(own) ? [own, ...local] : local;
  const out: string[] = [];
  const add = (d: string) => {
    if (/^[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)+$/.test(d) && !out.includes(d)) out.push(d);
  };
  // A full domain typed in: that one first.
  if (typed.includes(".")) add(typed);
  const name = words(business.name ?? "");
  const asked = typed.includes(".") ? words(typed.split(".")[0]) : words(query);
  const bases = [
    // Hyphens only when the owner typed them themselves.
    /^[a-z0-9]+(-[a-z0-9]+)+$/.test(typed) ? typed.slice(0, 50) : "",
    joined(asked),
    joined(name),
    // A shorter name, and one with the town.
    asked.length > 2 ? joined(asked.slice(0, 2)) : name.length > 2 ? joined(name.slice(0, 2)) : "",
    name.length && business.city ? joined([...name, ...words(business.city)]) : "",
  ];
  const usable = [...new Set(bases)].filter((base) => base.length >= 2);
  usable.forEach((base, i) => {
    for (const tld of i === 0 ? [...tlds, ...MORE_TLDS] : tlds) add(`${base}.${tld}`);
  });
  return out.slice(0, limit);
}

/** `price` is for `years` years, the shortest term the extension allows (.ai: 2). No price: Vercel does not sell it. */
export type DomainOffer = { domain: string; state: NameState; price?: number; renewalPrice?: number; years: number; premium: boolean };

type Row = { domain?: string; available?: boolean; years?: number | string; price?: number | string; renewalPrice?: number | string; premium?: boolean };

const num = (v: unknown) => (v === undefined || v === null || v === "" || !Number.isFinite(Number(v)) ? undefined : Number(v));

/** Sold elsewhere only, as of December 2026. Used when Vercel's own list cannot be read. */
const NOT_AT_VERCEL = ["in", "co.in", "ae", "co.ae", "uk", "co.uk", "com.au", "de", "fr", "es", "it", "nl", "pt", "pl", "com.pl"];

/** Whether Vercel sells names under this extension. */
async function vercelSells(): Promise<(tld: string) => boolean> {
  try {
    const res = await fetch(`${API}/tlds/supported`, { signal: AbortSignal.timeout(5000), next: { revalidate: 86400 } });
    const list: unknown = res.ok ? await res.json() : null;
    if (Array.isArray(list) && list.includes("com")) return (tld) => list.includes(tld);
  } catch (error) {
    console.error("Vercel's list of extensions could not be read:", error);
  }
  return (tld) => !NOT_AT_VERCEL.includes(tld);
}

/** Which of the names are free, with prices, in the order given. Null when the look-up fails. */
export async function searchDomains(domains: string[]): Promise<DomainOffer[] | null> {
  if (!domains.length) return [];
  const sells = await vercelSells();
  const here = domains.filter((d) => sells(d.slice(d.indexOf(".") + 1)));
  const [rows, others] = await Promise.all([
    here.length ? vercelSearch(here) : [],
    Promise.all(domains.filter((d) => !here.includes(d)).map(async (domain): Promise<DomainOffer> => ({ domain, state: await registryState(domain), years: 1, premium: false }))),
  ]);
  if (!rows) return null;
  const all = new Map([...rows, ...others].map((o) => [o.domain, o]));
  return domains.map((d) => all.get(d)).filter((o): o is DomainOffer => Boolean(o));
}

async function vercelSearch(domains: string[]): Promise<DomainOffer[] | null> {
  try {
    const res = await fetch(`${API}/domains/search`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ domains: domains.slice(0, 200) }),
      signal: AbortSignal.timeout(15000),
      cache: "no-store",
    });
    if (!res.ok) {
      console.error(`Domain search failed (${res.status})`);
      return null;
    }
    const data = (await res.json()) as { results?: Row[] };
    return (data.results ?? [])
      .filter((r): r is Row & { domain: string } => typeof r.domain === "string")
      .map((r) => ({
        domain: r.domain,
        state: r.available === true || String(r.available) === "true" ? "free" : "taken",
        price: num(r.price),
        renewalPrice: num(r.renewalPrice),
        years: Math.max(1, num(r.years) ?? 1),
        premium: Boolean(r.premium),
      }));
  } catch (error) {
    console.error("Domain search failed:", error);
    return null;
  }
}
