/**
 * Whether a name is free under an extension Vercel does not sell (.in,
 * .co.uk, .de…). Vercel's search answers "not available" for all of those,
 * so they are asked about at the registry itself: RDAP answers 200 for a
 * registered name and 404 for a free one. Registries without RDAP are only
 * checked for name servers, which can prove a name taken but never free.
 */

/** RDAP servers from IANA's list (data.iana.org/rdap/dns.json), by last label. */
const RDAP: Record<string, string> = {
  in: "https://rdap.nixiregistry.in/rdap/",
  uk: "https://rdap.nominet.uk/uk/",
  fr: "https://rdap.nic.fr/",
  nl: "https://rdap.sidn.nl/",
  pl: "https://rdap.dns.pl/",
  au: "https://rdap.cctld.au/rdap/",
};

export type NameState = "free" | "taken" | "unknown";

export async function registryState(domain: string): Promise<NameState> {
  const base = RDAP[domain.slice(domain.lastIndexOf(".") + 1)];
  if (base) {
    try {
      const res = await fetch(`${base}domain/${encodeURIComponent(domain)}`, {
        headers: { accept: "application/rdap+json" },
        signal: AbortSignal.timeout(6000),
        cache: "no-store",
      });
      if (res.status === 200) return "taken";
      if (res.status === 404) return "free";
      console.error(`Registry look-up for .${domain.split(".").pop()} answered ${res.status}`);
    } catch (error) {
      console.error("Registry look-up failed:", error);
    }
  }
  try {
    const { resolveNs } = await import("node:dns/promises");
    return (await resolveNs(domain)).length ? "taken" : "unknown";
  } catch {
    return "unknown";
  }
}
