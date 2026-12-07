import "server-only";
import { cache } from "react";
import { getPlace, PlacesUnavailableError } from "@/lib/places/client";
import type { Place } from "@/lib/places/types";
import { slugProblem } from "./address";
import { siteLanguage } from "./languages";
import { getPublishedSite } from "./store";

/**
 * A published site with its live Google listing, deduplicated per request.
 * `place` is null when Google is unreachable.
 */
export const loadPublished = cache(async (slug: string) => {
  if (slugProblem(slug)) return null;
  const site = await getPublishedSite(slug);
  if (!site) return null;
  try {
    const place = await getPlace(site.placeId, siteLanguage(site.published.content));
    return place ? { site, place } : null;
  } catch (error) {
    if (error instanceof PlacesUnavailableError) return { site, place: null as Place | null };
    throw error;
  }
});
