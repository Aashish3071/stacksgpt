import "server-only";
import type { SiteRecord } from "@/lib/sites/store";
import { siteLanguage } from "@/lib/sites/languages";
import { getPlace } from "./client";
import { detailsToPlace } from "./details";
import { isOwnPlaceId } from "./own-shared";
import type { Place } from "./types";

/**
 * The business's name, phone and other plain facts, for Studio pages that
 * only need those (a heading, a WhatsApp greeting). A published site already
 * has them saved, confirmed by the owner (lib/places/details.ts), so the page
 * does not wait for Google. Before the first publish they are read live.
 * No rating, reviews or photos: use getPlace for those. Null when unavailable.
 */
export async function businessFacts(site: Pick<SiteRecord, "placeId" | "content" | "details">): Promise<Place | null> {
  if (site.details && !isOwnPlaceId(site.placeId)) return detailsToPlace(site.placeId, site.details);
  return getPlace(site.placeId, siteLanguage(site.content)).catch(() => null);
}
