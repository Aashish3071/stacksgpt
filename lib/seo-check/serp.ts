import "server-only";
import { aiFake, env } from "@/lib/env";
import { reserveServiceCall } from "@/lib/usage";
import { rankingFor, type Ranking, type SerpEntry } from "./core";

/**
 * Where the business shows on Google for its customers' searches: the web
 * results and the Maps results, read through Serper.dev (SERPER_API_KEY).
 * Two calls per search. Without a key, there are no positions and the
 * check is the website audit alone.
 */

export const serpEnabled = () => aiFake || Boolean(env.serperApiKey);

type SerperOrganic = { title?: string; link?: string; position?: number };
type SerperPlace = { title?: string; website?: string; position?: number; rating?: number; ratingCount?: number };

async function serper(path: "search" | "places", body: Record<string, unknown>): Promise<Record<string, unknown> | null> {
  if (!env.serperApiKey || !(await reserveServiceCall("serp"))) return null;
  try {
    const res = await fetch(`https://google.serper.dev/${path}`, {
      method: "POST",
      headers: { "x-api-key": env.serperApiKey, "content-type": "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(15000),
      cache: "no-store",
    });
    if (!res.ok) {
      console.error(`Serper ${path} failed (${res.status})`);
      return null;
    }
    return (await res.json()) as Record<string, unknown>;
  } catch (error) {
    console.error(`Serper ${path} failed:`, error);
    return null;
  }
}

/** A made-up result list for development (AI_FAKE=1): the business is third on Maps, not in the web results. */
function fake(q: string, name: string): { web: SerpEntry[]; maps: SerpEntry[] } {
  const others = ["Riverside Family Dental", "Bright Smile Clinic", "City Dental Care", "Parkview Dentists"];
  return {
    web: others.map((title, i) => ({ position: i + 1, title: `${title} | ${q}`, link: `https://example-${i}.com/` })),
    maps: [
      { position: 1, title: others[0], rating: 4.8, reviews: 412 },
      { position: 2, title: others[1], rating: 4.6, reviews: 230 },
      { position: 3, title: name, rating: 4.9, reviews: 186 },
      { position: 4, title: others[2], rating: 4.4, reviews: 98 },
    ],
  };
}

/** Searches looked up at the same time. */
const AT_ONCE = 4;

/** Positions for each search, in order. `country` is the listing's country (ISO code), `language` the site's. */
export async function rankings(searches: string[], us: { hosts: string[]; name: string }, country: string | undefined, language: string): Promise<Ranking[] | null> {
  if (!serpEnabled()) return null;
  const gl = (country ?? "us").toLowerCase();
  const one = async (q: string): Promise<Ranking | null> => {
    if (aiFake) {
      const f = fake(q, us.name);
      return rankingFor(q, f.web, f.maps, us);
    }
    const [web, maps] = await Promise.all([serper("search", { q, gl, hl: language, num: 20 }), serper("places", { q, gl, hl: language })]);
    if (!web && !maps) return null;
    const webList: SerpEntry[] = ((web?.organic as SerperOrganic[] | undefined) ?? [])
      .filter((e) => e.title && e.link)
      .map((e, i) => ({ position: e.position ?? i + 1, title: e.title!.slice(0, 120), link: e.link }));
    const mapList: SerpEntry[] = ((maps?.places as SerperPlace[] | undefined) ?? [])
      .filter((e) => e.title)
      .slice(0, 20)
      .map((e, i) => ({ position: e.position ?? i + 1, title: e.title!.slice(0, 120), link: e.website, rating: e.rating, reviews: e.ratingCount }));
    return rankingFor(q, webList, mapList, us);
  };
  const out: Ranking[] = [];
  for (let i = 0; i < searches.length; i += AT_ONCE) {
    const batch = await Promise.all(searches.slice(i, i + AT_ONCE).map(one));
    out.push(...batch.filter((r): r is Ranking => r !== null));
    // Serper is failing or our daily cap is reached: keep what we have.
    if (batch.includes(null)) break;
  }
  return out.length ? out : null;
}
