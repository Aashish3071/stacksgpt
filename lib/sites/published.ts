import "server-only";
import { cache } from "react";
import { getPlace, PlacesUnavailableError } from "@/lib/places/client";
import type { Place } from "@/lib/places/types";
import { siteAddress, slugProblem } from "./address";
import { siteLanguage } from "./languages";
import { getPublishedSite } from "./store";

/**
 * A published site with its live Google listing, deduplicated per request.
 * `place` is null when Google is unreachable.
 */
export const loadPublished = cache(async (key: string) => {
  // The middleware passes an owner's own domain (it has dots) or a slug.
  const byDomain = key.includes(".");
  if (!byDomain && slugProblem(key)) return null;
  const site = await getPublishedSite(byDomain ? { domain: key.toLowerCase() } : { slug: key });
  if (!site) return null;
  try {
    const place = await getPlace(site.placeId, siteLanguage(site.published.content));
    return place ? { site, place } : null;
  } catch (error) {
    if (error instanceof PlacesUnavailableError) return { site, place: null as Place | null };
    throw error;
  }
});

/** The address search engines and visitors should use: the own domain once it works. */
export function publicUrl(site: { slug: string; domain: string | null }): string {
  return site.domain ? `https://${site.domain}` : siteAddress(site.slug);
}
