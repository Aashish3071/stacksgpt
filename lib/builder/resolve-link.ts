/**
 * Turns whatever an owner pastes (a Google Maps / Business Profile share link,
 * a full Maps URL, a Google search URL, or plain text) into something the
 * Places API can look up: either a place id, or a text query with an optional
 * location bias. See docs/SITE_BUILDER_SPEC.md section 3.
 *
 * Only Google short-link hosts are ever fetched, one redirect hop at a time,
 * and every hop must stay on the allowlist (SSRF guard). Full Google URLs are
 * parsed locally without a network request.
 */

export type ResolvedQuery =
  | { kind: "placeId"; placeId: string }
  | { kind: "text"; text: string; bias?: { lat: number; lng: number } };

export class ResolveError extends Error {
  constructor(
    message: string,
    readonly code: "EMPTY" | "UNSUPPORTED_HOST" | "UNREADABLE_LINK" | "TOO_MANY_REDIRECTS" | "FETCH_FAILED",
  ) {
    super(message);
  }
}

/** Hosts that only redirect; we follow them without reading any body. */
const SHORT_LINK_HOSTS = new Set(["maps.app.goo.gl", "goo.gl", "g.page", "g.co"]);

/** Hosts whose URLs we parse locally and never fetch. */
const GOOGLE_HOST_RE =
  /^(?:www\.|maps\.)?google\.(?:com|co\.in|in|co\.uk|com\.au|ca|ae|com\.sg)$/;

const MAX_HOPS = 5;
const HOP_TIMEOUT_MS = 5000;
const MAX_TEXT_LENGTH = 200;

type FetchLike = (url: string, init: RequestInit) => Promise<Response>;

function isShortLinkHost(host: string) {
  return SHORT_LINK_HOSTS.has(host);
}

function isGoogleHost(host: string) {
  return GOOGLE_HOST_RE.test(host) || host === "consent.google.com";
}

function cleanText(value: string) {
  return value.replace(/\+/g, " ").replace(/\s+/g, " ").trim().slice(0, MAX_TEXT_LENGTH);
}

function safeDecode(value: string) {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

function parseCoords(lat: string, lng: string) {
  const la = Number(lat);
  const ln = Number(lng);
  if (!Number.isFinite(la) || !Number.isFinite(ln)) return undefined;
  if (Math.abs(la) > 90 || Math.abs(ln) > 180) return undefined;
  return { lat: la, lng: ln };
}

const PLACE_ID_RE = /^[A-Za-z0-9_-]{10,300}$/;

/**
 * Parses a full Google Maps or Google Search URL. Pure: no network.
 * Returns null when the URL holds nothing we can search with (e.g. `?cid=`).
 */
export function parseGoogleUrl(url: URL): ResolvedQuery | null {
  const host = url.hostname.toLowerCase();

  // EU-style consent interstitial wraps the real URL in `continue`.
  if (host === "consent.google.com") {
    const next = url.searchParams.get("continue");
    if (!next) return null;
    try {
      const inner = new URL(next);
      return isGoogleHost(inner.hostname.toLowerCase()) ? parseGoogleUrl(inner) : null;
    } catch {
      return null;
    }
  }

  const params = url.searchParams;

  const queryPlaceId = params.get("query_place_id");
  if (queryPlaceId && PLACE_ID_RE.test(queryPlaceId)) return { kind: "placeId", placeId: queryPlaceId };

  const q = params.get("q") ?? params.get("query");
  if (q?.startsWith("place_id:")) {
    const id = q.slice("place_id:".length);
    if (PLACE_ID_RE.test(id)) return { kind: "placeId", placeId: id };
  }

  const path = url.pathname;

  // /maps/place/<name>/@<lat>,<lng>,<zoom>z/data=...  or  /maps/search/<query>/@...
  const placeMatch = path.match(/\/maps\/(?:place|search)\/([^/]+)/);
  if (placeMatch) {
    const name = cleanText(safeDecode(placeMatch[1]));
    let bias: { lat: number; lng: number } | undefined;
    const at = path.match(/\/@(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/);
    if (at) bias = parseCoords(at[1], at[2]);
    // data=...!3d<lat>!4d<lng> is the place's own pin, more precise than the viewport.
    const pin = path.match(/!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)/);
    if (pin) bias = parseCoords(pin[1], pin[2]) ?? bias;
    if (name && !/^-?\d+(\.\d+)?,\s*-?\d+(\.\d+)?$/.test(name)) {
      return bias ? { kind: "text", text: name, bias } : { kind: "text", text: name };
    }
  }

  // /maps?q=<text>, /search?q=<text>
  if (q) {
    const text = cleanText(q);
    if (text && !/^-?\d+(\.\d+)?,\s*-?\d+(\.\d+)?$/.test(text)) return { kind: "text", text };
  }

  return null;
}

function toUrl(input: string): URL | null {
  const trimmed = input.trim();
  const candidate = /^[a-z][a-z0-9+.-]*:\/\//i.test(trimmed)
    ? trimmed
    : /^(?:www\.|maps\.)?(?:google\.|goo\.gl|maps\.app\.goo\.gl|g\.page|g\.co)/i.test(trimmed)
      ? `https://${trimmed}`
      : null;
  if (!candidate) return null;
  try {
    const url = new URL(candidate);
    return url.protocol === "https:" || url.protocol === "http:" ? url : null;
  } catch {
    return null;
  }
}

/**
 * Resolves pasted input. `fetchImpl` is injectable for tests.
 */
export async function resolveInput(input: string, fetchImpl: FetchLike = fetch): Promise<ResolvedQuery> {
  const trimmed = (input ?? "").trim();
  if (!trimmed) throw new ResolveError("Paste your Google Maps link or type your business name.", "EMPTY");

  let url = toUrl(trimmed);
  if (!url) {
    // Plain text such as "Smile Dental Kothrud Pune".
    return { kind: "text", text: cleanText(trimmed) };
  }

  for (let hop = 0; hop <= MAX_HOPS; hop++) {
    const host = url.hostname.toLowerCase();

    if (isGoogleHost(host)) {
      const parsed = parseGoogleUrl(url);
      if (parsed) return parsed;
      throw new ResolveError(
        "We couldn't read that link. Try typing your business name and city instead.",
        "UNREADABLE_LINK",
      );
    }

    if (!isShortLinkHost(host)) {
      throw new ResolveError("That doesn't look like a Google Maps link.", "UNSUPPORTED_HOST");
    }

    if (hop === MAX_HOPS) break;

    let res: Response;
    try {
      res = await fetchImpl(url.toString(), {
        method: "GET",
        redirect: "manual",
        signal: AbortSignal.timeout(HOP_TIMEOUT_MS),
        headers: { "user-agent": "Mozilla/5.0 (compatible; StacksGPTSites/1.0)" },
      });
    } catch {
      throw new ResolveError("We couldn't open that link. Please try again.", "FETCH_FAILED");
    }

    const location = res.headers.get("location");
    if (res.status < 300 || res.status >= 400 || !location) {
      throw new ResolveError(
        "We couldn't read that link. Try typing your business name and city instead.",
        "UNREADABLE_LINK",
      );
    }

    let next: URL;
    try {
      next = new URL(location, url);
    } catch {
      throw new ResolveError("We couldn't read that link.", "UNREADABLE_LINK");
    }
    if (next.protocol !== "https:" && next.protocol !== "http:") {
      throw new ResolveError("That doesn't look like a Google Maps link.", "UNSUPPORTED_HOST");
    }
    url = next;
  }

  throw new ResolveError("That link redirected too many times.", "TOO_MANY_REDIRECTS");
}
