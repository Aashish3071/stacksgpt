/**
 * Turns whatever an owner pastes (a Google Maps share link, a full Maps URL,
 * a Google search link, or just "Clinic name, City") into something the
 * Places API can look up.
 *
 * Only Google hosts are ever fetched, and only to follow short-link
 * redirects: every hop is checked against the allowlist, so a pasted link
 * cannot make the server request arbitrary URLs.
 */

export type ResolvedInput =
  | { kind: "place"; placeId: string }
  | { kind: "query"; query: string; near?: { lat: number; lng: number } }
  | { kind: "error"; message: string };

const SHORT_LINK_HOSTS = new Set(["maps.app.goo.gl", "goo.gl", "g.co", "share.google"]);
const GOOGLE_HOST = /^(?:[a-z0-9-]+\.)*google\.(?:com|co\.in|[a-z]{2,3}|com?\.[a-z]{2})$/;

export function isAllowedHost(host: string): boolean {
  const h = host.toLowerCase();
  return SHORT_LINK_HOSTS.has(h) || GOOGLE_HOST.test(h);
}

const MAX_INPUT = 2000;
const MAX_HOPS = 5;
const HOP_TIMEOUT_MS = 5000;

function looksLikeUrl(input: string): boolean {
  return /^https?:\/\//i.test(input) || /^[a-z0-9.-]+\.[a-z]{2,}\/\S*/i.test(input);
}

function toUrl(input: string): URL | null {
  try {
    return new URL(/^https?:\/\//i.test(input) ? input : `https://${input}`);
  } catch {
    return null;
  }
}

function clean(text: string): string {
  return text.replace(/\+/g, " ").replace(/\s+/g, " ").trim();
}

function safeDecode(text: string): string {
  try {
    return decodeURIComponent(text);
  } catch {
    return text;
  }
}

/** Reads a place ID or a search out of a full Google URL. Pure, no network. */
export function extractFromUrl(url: URL): ResolvedInput | null {
  const params = url.searchParams;

  // Consent interstitials wrap the real URL in `continue`.
  if (url.hostname.startsWith("consent.") && params.get("continue")) {
    const inner = toUrl(params.get("continue")!);
    return inner && isAllowedHost(inner.hostname) ? extractFromUrl(inner) : null;
  }

  for (const key of ["query_place_id", "place_id"]) {
    const value = params.get(key);
    if (value && /^[A-Za-z0-9_-]{10,}$/.test(value)) return { kind: "place", placeId: value };
  }

  const q = params.get("q") ?? params.get("query");
  if (q?.startsWith("place_id:")) {
    const id = q.slice("place_id:".length);
    if (/^[A-Za-z0-9_-]{10,}$/.test(id)) return { kind: "place", placeId: id };
  }

  const path = url.pathname;
  const at = path.match(/@(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/);
  const near = at ? { lat: Number(at[1]), lng: Number(at[2]) } : undefined;

  const place = path.match(/\/maps\/place\/([^/]+)/);
  if (place) {
    const name = clean(safeDecode(place[1]));
    if (name && !/^@/.test(name)) return { kind: "query", query: name, near };
  }

  const search = path.match(/\/maps\/search\/([^/]+)/);
  if (search) {
    const text = clean(safeDecode(search[1]));
    if (text && !/^-?\d+(\.\d+)?,-?\d+/.test(text)) return { kind: "query", query: text, near };
  }

  if (q && !q.startsWith("place_id:")) {
    const text = clean(q);
    if (text) return { kind: "query", query: text, near };
  }

  return null;
}

/** Follows short-link redirects, refusing any hop that leaves Google. */
async function followShortLink(start: URL): Promise<URL | null> {
  let current = start;
  for (let hop = 0; hop < MAX_HOPS; hop++) {
    if (!SHORT_LINK_HOSTS.has(current.hostname.toLowerCase())) return current;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), HOP_TIMEOUT_MS);
    try {
      const res = await fetch(current, {
        method: "GET",
        redirect: "manual",
        signal: controller.signal,
        headers: { "user-agent": "Mozilla/5.0 (compatible; StacksGPT link check)" },
        cache: "no-store",
      });
      const location = res.headers.get("location");
      // Drain so the connection can be reused.
      await res.body?.cancel().catch(() => {});
      if (!location || res.status < 300 || res.status >= 400) return null;
      const next = new URL(location, current);
      if (next.protocol !== "https:" || !isAllowedHost(next.hostname)) return null;
      current = next;
    } catch {
      return null;
    } finally {
      clearTimeout(timer);
    }
  }
  return SHORT_LINK_HOSTS.has(current.hostname.toLowerCase()) ? null : current;
}

const NOT_GOOGLE =
  "That link is not from Google Maps. Open your business on Google Maps, tap Share, and copy the link.";
const UNREADABLE =
  "We could not read that link. Try typing your business name and city instead, for example \"Smile Park Dental, London\".";

/**
 * `readWebsite`, when given, handles links to the owner's own website (any
 * host that is not Google): it returns a Places search for the business
 * behind it. Without it such links are refused.
 */
export async function resolveInput(
  raw: string,
  readWebsite?: (url: string) => Promise<string | null>,
): Promise<ResolvedInput> {
  const input = raw.trim().slice(0, MAX_INPUT);
  if (!input) return { kind: "error", message: "Paste your Google Maps link or type your business name." };

  if (/^[a-z][a-z0-9+.-]*:\/\//i.test(input) && !/^https?:\/\//i.test(input)) {
    return { kind: "error", message: NOT_GOOGLE };
  }

  if (!looksLikeUrl(input)) {
    if (input.length < 3) return { kind: "error", message: "Please type a little more of your business name." };
    return { kind: "query", query: clean(input).slice(0, 200) };
  }

  const url = toUrl(input);
  if (!url || !/^https?:$/.test(url.protocol)) return { kind: "error", message: UNREADABLE };
  if (!isAllowedHost(url.hostname)) {
    if (!readWebsite) return { kind: "error", message: NOT_GOOGLE };
    const query = await readWebsite(url.href);
    return query ? { kind: "query", query: clean(query).slice(0, 200) } : { kind: "error", message: UNREADABLE };
  }

  url.protocol = "https:";
  const target = SHORT_LINK_HOSTS.has(url.hostname.toLowerCase()) ? await followShortLink(url) : url;
  if (!target) return { kind: "error", message: UNREADABLE };

  return extractFromUrl(target) ?? { kind: "error", message: UNREADABLE };
}
