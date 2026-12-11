import "server-only";
import { cache } from "react";
import { env, placesDemoMode } from "@/lib/env";
import { reserveServiceCall } from "@/lib/usage";
import { demoPlace, demoSearch } from "./demo";
import { getOwnPlace, isOwnPlaceId } from "./own";
import { photoProxyUrl } from "./photo-sign";
import type { Place, PlaceCandidate } from "./types";

const API = "https://places.googleapis.com/v1";

const DETAIL_FIELDS = [
  "id",
  "displayName",
  "formattedAddress",
  "shortFormattedAddress",
  "addressComponents",
  "utcOffsetMinutes",
  "nationalPhoneNumber",
  "internationalPhoneNumber",
  "websiteUri",
  "googleMapsUri",
  "location",
  "rating",
  "userRatingCount",
  "primaryType",
  "primaryTypeDisplayName",
  "types",
  "editorialSummary",
  "regularOpeningHours",
  "currentOpeningHours.openNow",
  "reviews",
  "photos",
].join(",");

const SEARCH_FIELDS = ["places.id", "places.displayName", "places.formattedAddress", "places.primaryTypeDisplayName"].join(",");

export class PlacesUnavailableError extends Error {}

/* ---------- raw response shapes (only the fields we ask for) ---------- */

type LocalizedText = { text?: string };
type RawPlace = {
  id: string;
  displayName?: LocalizedText;
  formattedAddress?: string;
  shortFormattedAddress?: string;
  addressComponents?: { longText?: string; shortText?: string; types?: string[] }[];
  utcOffsetMinutes?: number;
  nationalPhoneNumber?: string;
  internationalPhoneNumber?: string;
  websiteUri?: string;
  googleMapsUri?: string;
  location?: { latitude: number; longitude: number };
  rating?: number;
  userRatingCount?: number;
  primaryType?: string;
  primaryTypeDisplayName?: LocalizedText;
  types?: string[];
  editorialSummary?: LocalizedText;
  regularOpeningHours?: { weekdayDescriptions?: string[] };
  currentOpeningHours?: { openNow?: boolean };
  reviews?: {
    rating?: number;
    text?: LocalizedText;
    originalText?: LocalizedText;
    relativePublishTimeDescription?: string;
    authorAttribution?: { displayName?: string; uri?: string };
  }[];
  photos?: {
    name: string;
    widthPx?: number;
    heightPx?: number;
    authorAttributions?: { displayName?: string; uri?: string }[];
  }[];
};

function headers(fieldMask: string): HeadersInit {
  if (!env.mapsApiKey) throw new PlacesUnavailableError("Google Maps is not configured.");
  return {
    "X-Goog-Api-Key": env.mapsApiKey,
    "X-Goog-FieldMask": fieldMask,
    "Content-Type": "application/json",
  };
}

function areaOf(raw: RawPlace): string | undefined {
  const parts = raw.addressComponents ?? [];
  const pick = (type: string) => parts.find((p) => p.types?.includes(type))?.longText;
  const sub = pick("sublocality_level_1") ?? pick("sublocality") ?? pick("neighborhood");
  const city = pick("locality");
  return [sub, city].filter(Boolean).join(", ") || undefined;
}

/** The town and country, for the business directory's suggested profile. */
function cityOf(raw: RawPlace): { city?: string; country?: string } {
  const parts = raw.addressComponents ?? [];
  const find = (type: string) => parts.find((p) => p.types?.includes(type));
  // The UK files most towns under postal_town rather than locality.
  const city = find("locality")?.longText ?? find("postal_town")?.longText ?? find("administrative_area_level_2")?.longText;
  const country = find("country")?.shortText?.toLowerCase();
  return { city, country: country && /^[a-z]{2}$/.test(country) ? country : undefined };
}

function normalise(raw: RawPlace): Place {
  return {
    id: raw.id,
    name: raw.displayName?.text ?? "Your business",
    address: raw.formattedAddress ?? "",
    area: areaOf(raw),
    ...cityOf(raw),
    utcOffsetMinutes: raw.utcOffsetMinutes,
    phone: raw.nationalPhoneNumber,
    internationalPhone: raw.internationalPhoneNumber,
    website: raw.websiteUri,
    mapsUrl: raw.googleMapsUri,
    location: raw.location ? { lat: raw.location.latitude, lng: raw.location.longitude } : undefined,
    rating: raw.rating,
    ratingCount: raw.userRatingCount,
    primaryType: raw.primaryType,
    primaryTypeLabel: raw.primaryTypeDisplayName?.text,
    types: raw.types ?? [],
    summary: raw.editorialSummary?.text,
    hours: raw.regularOpeningHours?.weekdayDescriptions
      ? { lines: raw.regularOpeningHours.weekdayDescriptions, openNow: raw.currentOpeningHours?.openNow }
      : undefined,
    reviews: (raw.reviews ?? [])
      .map((r) => ({
        author: r.authorAttribution?.displayName ?? "Google user",
        authorUri: r.authorAttribution?.uri,
        rating: r.rating ?? 0,
        text: (r.text?.text ?? r.originalText?.text ?? "").trim(),
        relativeTime: r.relativePublishTimeDescription,
      }))
      .filter((r) => r.text),
    photos: (raw.photos ?? []).slice(0, 10).map((p) => ({
      url: photoProxyUrl(p.name),
      width: p.widthPx,
      height: p.heightPx,
      attribution: p.authorAttributions?.[0]?.displayName
        ? { name: p.authorAttributions[0].displayName!, uri: p.authorAttributions[0].uri }
        : undefined,
    })),
  };
}

/**
 * Live listing details. Deduplicated within one request with React `cache`,
 * but never stored, in line with the Google Maps Platform terms.
 */
export const getPlace = cache(async (placeId: string, language: string = "en"): Promise<Place | null> => {
  // A business the owner described (no Google listing): their own details, no Google call.
  if (isOwnPlaceId(placeId)) return getOwnPlace(placeId);
  if (placesDemoMode) return demoPlace(placeId);
  if (!/^[A-Za-z0-9_-]{10,300}$/.test(placeId)) return null;
  const lang = /^[a-z]{2}$/.test(language) ? language : "en";
  if (!env.mapsApiKey || !(await reserveServiceCall("places_details"))) throw new PlacesUnavailableError("Places details unavailable.");
  // A slow or unreachable Google counts as unavailable, so published sites can fall back.
  const res = await fetch(`${API}/places/${encodeURIComponent(placeId)}?languageCode=${lang}`, {
    headers: headers(DETAIL_FIELDS),
    cache: "no-store",
    signal: AbortSignal.timeout(8_000),
  }).catch((error: unknown) => {
    throw new PlacesUnavailableError(`Places details unreachable: ${error instanceof Error ? error.name : "error"}`);
  });
  if (res.status === 404 || res.status === 400) return null;
  if (!res.ok) throw new PlacesUnavailableError(`Places details failed with ${res.status}`);
  return normalise((await res.json()) as RawPlace);
});

export async function searchPlaces(query: string, near?: { lat: number; lng: number }): Promise<PlaceCandidate[]> {
  if (placesDemoMode) return demoSearch(query);
  if (!env.mapsApiKey || !(await reserveServiceCall("places_search"))) throw new PlacesUnavailableError("Places search unavailable.");
  const body: Record<string, unknown> = { textQuery: query, languageCode: "en", pageSize: 5 };
  if (near) body.locationBias = { circle: { center: { latitude: near.lat, longitude: near.lng }, radius: 2000 } };
  const res = await fetch(`${API}/places:searchText`, {
    method: "POST",
    headers: headers(SEARCH_FIELDS),
    body: JSON.stringify(body),
    cache: "no-store",
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) throw new PlacesUnavailableError(`Places search failed with ${res.status}`);
  const data = (await res.json()) as { places?: RawPlace[] };
  return (data.places ?? []).map((p) => ({
    id: p.id,
    name: p.displayName?.text ?? "Unnamed place",
    address: p.formattedAddress ?? "",
    typeLabel: p.primaryTypeDisplayName?.text,
  }));
}

/** Streams a photo from Google through our server. */
export async function fetchPhoto(ref: string, width: number): Promise<Response> {
  if (!env.mapsApiKey) throw new PlacesUnavailableError("Google Maps is not configured.");
  if (!(await reserveServiceCall("places_photo"))) throw new PlacesUnavailableError("Places photos unavailable.");
  const w = Math.min(Math.max(Math.round(width), 200), 1600);
  return fetch(`${API}/${ref}/media?maxWidthPx=${w}&key=${encodeURIComponent(env.mapsApiKey)}`, {
    cache: "no-store",
    signal: AbortSignal.timeout(15_000),
  });
}
