import { z } from "zod";
import type { Place } from "./types";

/**
 * A business's own basic facts, kept with its site so the published site
 * stays up when Google cannot be reached or the listing disappears. Only
 * plain facts about the business: no Google reviews, ratings, photos or
 * Google-written summary, which are always read live.
 */
export const BusinessDetailsSchema = z.object({
  name: z.string().trim().min(1).max(120),
  address: z.string().trim().max(300).default(""),
  area: z.string().trim().max(120).optional(),
  city: z.string().trim().max(80).optional(),
  country: z.string().regex(/^[a-z]{2}$/).optional(),
  phone: z.string().trim().max(40).optional(),
  internationalPhone: z.string().trim().max(40).optional(),
  website: z.string().trim().url().max(300).optional(),
  typeLabel: z.string().trim().max(80).optional(),
  utcOffsetMinutes: z.number().int().min(-840).max(840).optional(),
  hours: z.array(z.string().trim().max(120)).max(14).optional(),
});

export type BusinessDetails = z.infer<typeof BusinessDetailsSchema>;

/** The facts to keep from a live listing. */
export function detailsFromPlace(place: Place): BusinessDetails | null {
  const parsed = BusinessDetailsSchema.safeParse({
    name: place.name,
    address: place.address,
    area: place.area || undefined,
    city: place.city || undefined,
    country: place.country || undefined,
    phone: place.phone || undefined,
    internationalPhone: place.internationalPhone || undefined,
    website: place.website || undefined,
    typeLabel: place.primaryTypeLabel || undefined,
    utcOffsetMinutes: place.utcOffsetMinutes,
    hours: place.hours?.lines.length ? place.hours.lines : undefined,
  });
  return parsed.success ? parsed.data : null;
}

/** Saved details as they come back from the database, or null when absent or damaged. */
export function readDetails(value: unknown): BusinessDetails | null {
  if (!value) return null;
  const parsed = BusinessDetailsSchema.safeParse(value);
  return parsed.success ? parsed.data : null;
}

/**
 * The saved facts in the shape a live listing has, so the site renders as
 * usual: no reviews, rating or photos from Google, and no "open now".
 */
export function detailsToPlace(placeId: string, details: BusinessDetails): Place {
  const query = [details.name, details.address].filter(Boolean).join(", ");
  return {
    id: placeId,
    name: details.name,
    address: details.address,
    area: details.area,
    city: details.city,
    country: details.country,
    phone: details.phone,
    internationalPhone: details.internationalPhone,
    website: details.website,
    // Google's documented Maps URL: opens the listing by its ID, which may be stored.
    mapsUrl: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}&query_place_id=${encodeURIComponent(placeId)}`,
    primaryTypeLabel: details.typeLabel,
    utcOffsetMinutes: details.utcOffsetMinutes,
    types: [],
    hours: details.hours?.length ? { lines: details.hours } : undefined,
    reviews: [],
    photos: [],
  };
}
