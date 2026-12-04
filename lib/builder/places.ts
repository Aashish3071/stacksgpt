/**
 * Google Places API (New) client for previews. Server-only.
 * See docs/SITE_BUILDER_SPEC.md section 4.1.
 *
 * Storage rule: only place ids are persisted (BuilderCache / BuilderPreview).
 * Details are fetched live with a short revalidate window and never written
 * to our database for unclaimed previews.
 */
import type { DayHours } from "./schema";

// Overridable for staging and local end-to-end tests against a stub server.
const API = (process.env.GOOGLE_PLACES_API_BASE || "https://places.googleapis.com/v1").replace(/\/+$/, "");

// Field masks decide which SKU Google bills. Keep the search mask minimal.
const SEARCH_MASK = [
  "places.id",
  "places.displayName",
  "places.formattedAddress",
  "places.primaryType",
  "places.primaryTypeDisplayName",
  "places.rating",
  "places.userRatingCount",
  "places.businessStatus",
].join(",");

const DETAILS_MASK = [
  "id",
  "displayName",
  "primaryType",
  "primaryTypeDisplayName",
  "types",
  "formattedAddress",
  "addressComponents",
  "location",
  "googleMapsUri",
  "nationalPhoneNumber",
  "internationalPhoneNumber",
  "websiteUri",
  "regularOpeningHours",
  "businessStatus",
  "rating",
  "userRatingCount",
  "reviews",
  "photos",
  "editorialSummary",
].join(",");

const DETAILS_REVALIDATE_SECONDS = 600;

export class PlacesError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
  }
}

function key() {
  const k = process.env.GOOGLE_PLACES_API_KEY;
  if (!k) throw new PlacesError("GOOGLE_PLACES_API_KEY is not configured.", 500);
  return k;
}

export type PlaceCandidate = {
  placeId: string;
  name: string;
  address?: string;
  primaryType?: string;
  typeLabel?: string;
  rating?: number;
  ratingCount?: number;
  businessStatus?: string;
};

export type PlacePhoto = {
  name: string;
  width?: number;
  height?: number;
  attributions: { displayName?: string; uri?: string }[];
};

export type PlaceReview = {
  author?: string;
  authorUri?: string;
  rating?: number;
  text?: string;
  relativeTime?: string;
};

export type PlaceDetails = {
  placeId: string;
  name: string;
  primaryType?: string;
  typeLabel?: string;
  types: string[];
  address?: string;
  locality?: string;
  location?: { lat: number; lng: number };
  mapsUrl?: string;
  phone?: string;
  internationalPhone?: string;
  website?: string;
  hours?: DayHours[];
  businessStatus?: string;
  rating?: number;
  ratingCount?: number;
  reviews: PlaceReview[];
  photos: PlacePhoto[];
  summary?: string;
};

type Raw = any;

const pad = (n: number) => String(n).padStart(2, "0");

/** Converts Places `regularOpeningHours.periods` into per-day ranges. */
export function normaliseHours(periods: Raw[] | undefined): DayHours[] | undefined {
  if (!Array.isArray(periods) || periods.length === 0) return undefined;
  // Open 24 hours: a single period with an open time and no close.
  if (periods.length === 1 && periods[0]?.open && !periods[0]?.close) {
    return [0, 1, 2, 3, 4, 5, 6].map((day) => ({ day, open: "00:00", close: "23:59" }));
  }
  const out: DayHours[] = [];
  for (const p of periods) {
    if (!p?.open || typeof p.open.day !== "number") continue;
    const open = `${pad(p.open.hour ?? 0)}:${pad(p.open.minute ?? 0)}`;
    const close = p.close ? `${pad(p.close.hour ?? 0)}:${pad(p.close.minute ?? 0)}` : "23:59";
    out.push({ day: p.open.day, open, close: close === "00:00" ? "23:59" : close });
  }
  return out.length ? out.sort((a, b) => a.day - b.day || a.open.localeCompare(b.open)) : undefined;
}

function locality(components: Raw[] | undefined): string | undefined {
  if (!Array.isArray(components)) return undefined;
  const pick = (type: string) => components.find((c) => c?.types?.includes(type))?.longText as string | undefined;
  const area = pick("sublocality_level_1") ?? pick("sublocality") ?? pick("neighborhood");
  const city = pick("locality") ?? pick("administrative_area_level_2");
  if (area && city && area !== city) return `${area}, ${city}`;
  return city ?? area;
}

export function normaliseDetails(p: Raw): PlaceDetails {
  return {
    placeId: p.id,
    name: p.displayName?.text ?? "",
    primaryType: p.primaryType,
    typeLabel: p.primaryTypeDisplayName?.text,
    types: Array.isArray(p.types) ? p.types : [],
    address: p.formattedAddress,
    locality: locality(p.addressComponents),
    location:
      typeof p.location?.latitude === "number"
        ? { lat: p.location.latitude, lng: p.location.longitude }
        : undefined,
    mapsUrl: p.googleMapsUri,
    phone: p.nationalPhoneNumber,
    internationalPhone: p.internationalPhoneNumber,
    website: p.websiteUri,
    hours: normaliseHours(p.regularOpeningHours?.periods),
    businessStatus: p.businessStatus,
    rating: p.rating,
    ratingCount: p.userRatingCount,
    reviews: (p.reviews ?? []).map((r: Raw) => ({
      author: r.authorAttribution?.displayName,
      authorUri: r.authorAttribution?.uri,
      rating: r.rating,
      text: r.originalText?.text ?? r.text?.text,
      relativeTime: r.relativePublishTimeDescription,
    })),
    photos: (p.photos ?? []).slice(0, 10).map((ph: Raw) => ({
      name: ph.name,
      width: ph.widthPx,
      height: ph.heightPx,
      attributions: (ph.authorAttributions ?? []).map((a: Raw) => ({ displayName: a.displayName, uri: a.uri })),
    })),
    summary: p.editorialSummary?.text,
  };
}

async function checked(res: Response): Promise<Raw> {
  if (!res.ok) {
    const status = res.status === 404 ? 404 : res.status === 429 ? 429 : 502;
    throw new PlacesError(
      status === 404 ? "We couldn't find that business on Google." : "Google Maps is not responding. Please try again.",
      status,
    );
  }
  return res.json();
}

export async function searchText(
  text: string,
  bias?: { lat: number; lng: number },
): Promise<PlaceCandidate[]> {
  const body: Raw = { textQuery: text, regionCode: "IN", pageSize: 3 };
  if (bias) body.locationBias = { circle: { center: { latitude: bias.lat, longitude: bias.lng }, radius: 300 } };
  const data = await checked(
    await fetch(`${API}/places:searchText`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "X-Goog-Api-Key": key(),
        "X-Goog-FieldMask": SEARCH_MASK,
      },
      body: JSON.stringify(body),
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    }),
  );
  return (data.places ?? []).slice(0, 3).map((p: Raw) => ({
    placeId: p.id,
    name: p.displayName?.text ?? "",
    address: p.formattedAddress,
    primaryType: p.primaryType,
    typeLabel: p.primaryTypeDisplayName?.text,
    rating: p.rating,
    ratingCount: p.userRatingCount,
    businessStatus: p.businessStatus,
  }));
}

export async function getDetails(placeId: string): Promise<PlaceDetails> {
  if (!/^[A-Za-z0-9_-]{10,300}$/.test(placeId)) throw new PlacesError("Invalid place id.", 400);
  const data = await checked(
    await fetch(`${API}/places/${encodeURIComponent(placeId)}?languageCode=en&regionCode=IN`, {
      headers: { "X-Goog-Api-Key": key(), "X-Goog-FieldMask": DETAILS_MASK },
      next: { revalidate: DETAILS_REVALIDATE_SECONDS, tags: [`place:${placeId}`] },
      signal: AbortSignal.timeout(8000),
    }),
  );
  return normaliseDetails(data);
}

/** Streams a photo through our server so the API key never reaches the browser. */
export async function fetchPhoto(photoName: string, maxWidthPx: number): Promise<Response> {
  if (!/^places\/[A-Za-z0-9_-]+\/photos\/[A-Za-z0-9_-]+$/.test(photoName)) {
    throw new PlacesError("Invalid photo.", 400);
  }
  const width = Math.max(200, Math.min(1600, Math.round(maxWidthPx)));
  return fetch(`${API}/${photoName}/media?maxWidthPx=${width}&key=${encodeURIComponent(key())}`, {
    next: { revalidate: DETAILS_REVALIDATE_SECONDS },
    signal: AbortSignal.timeout(10000),
  });
}
