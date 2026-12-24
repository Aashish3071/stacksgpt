/**
 * Finding a domain name: the names to try for a business, and a look-up of
 * which are free and what they cost, through Vercel's registrar search
 * (read-only, no purchase, needs no sign-in). Prices are USD registration
 * and renewal prices at Vercel; other providers differ.
 */

const API = "https://api.vercel.com/v1/registrar/domains/search";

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

/**
 * Up to `limit` names to check: what the owner typed (as a name, or as a
 * full domain), the business name, its first two words, and the business
 * name with its town. Words are run together, never joined by hyphens.
 */
export function candidateDomains(query: string, business: { name?: string; city?: string }, country: string | undefined, limit = 24): string[] {
  const tlds = TLDS[(country ?? "").toLowerCase()] ?? ["com", "net", "co"];
  const typed = query.trim().toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/^https?:\/\//, "").replace(/^www\./, "").split("/")[0];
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
  for (const base of bases) if (base.length >= 2) for (const tld of tlds) add(`${base}.${tld}`);
  return out.slice(0, limit);
}

export type DomainOffer = { domain: string; available: boolean; price?: number; renewalPrice?: number; premium?: boolean };

type Row = { domain?: string; available?: boolean; price?: number | string; renewalPrice?: number | string; premium?: boolean };

const num = (v: unknown) => (v === undefined || v === null || v === "" || !Number.isFinite(Number(v)) ? undefined : Number(v));

/** Which of the names are free, with prices, in the order given. Null when the look-up fails. */
export async function searchDomains(domains: string[]): Promise<DomainOffer[] | null> {
  if (!domains.length) return [];
  try {
    const res = await fetch(API, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ domains: domains.slice(0, 50) }),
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
      .map((r) => ({ domain: r.domain, available: r.available === true || String(r.available) === "true", price: num(r.price), renewalPrice: num(r.renewalPrice), premium: Boolean(r.premium) }));
  } catch (error) {
    console.error("Domain search failed:", error);
    return null;
  }
}
