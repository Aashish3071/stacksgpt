import "server-only";
import { after } from "next/server";
import { cache } from "react";
import { getPlace, PlacesUnavailableError } from "@/lib/places/client";
import { detailsToPlace } from "@/lib/places/details";
import { isOwnPlaceId } from "@/lib/places/own-shared";
import { placesDemoMode } from "@/lib/env";
import type { Place } from "@/lib/places/types";
import { siteAddress, slugProblem } from "./address";
import { cleanStoredCode } from "./codegen";
import { siteLanguage } from "./languages";
import { noteListingFound, noteListingMissing } from "./listing-missing-send";
import { confirmOnVisit } from "@/lib/domains/confirm";
import { getPublishedSite } from "./store";

/**
 * A published site with its live Google listing, deduplicated per request.
 *
 * When Google cannot be reached, our daily Google cap is used up, or Google
 * says the listing is gone, the site shows the details the owner saved when
 * publishing (`live` is then false), without Google's reviews, rating and
 * photos. A site is never "not found" because of Google: with no saved
 * details, `place` is null and the page shows a short break instead.
 */
export const loadPublished = cache(async (key: string) => {
  // The middleware passes an owner's own domain (it has dots) or a slug.
  const byDomain = key.includes(".");
  if (!byDomain && slugProblem(key)) return null;
  const address: { slug: string } | { domain: string } = byDomain ? { domain: key.toLowerCase() } : { slug: key };
  let found = await getPublishedSite(address);
  // The first visit after the owner's DNS starts working switches the domain on.
  if (!found && "domain" in address && (await confirmOnVisit(address.domain))) found = await getPublishedSite(address);
  if (!found) return null;
  // Visitors only ever get page code that has been through the cleaner.
  const content = cleanStoredCode(found.published.content);
  // WhatsApp comes with Starter and Pro: a number left from an earlier plan shows nowhere, the directory included.
  if (!found.plan.whatsappButton) content.contact = { ...content.contact, whatsapp: "" };
  const site = { ...found, published: { ...found.published, content } };
  const saved = site.details ? detailsToPlace(site.placeId, site.details) : null;
  try {
    const place = await getPlace(site.placeId, siteLanguage(site.published.content));
    if (place) {
      if (site.listingMissingAt) after(() => noteListingFound(site.id).catch((e) => console.error("Listing found note failed:", e)));
      return { site, place: place as Place | null, live: true };
    }
    // Only a Google listing can go missing; a described business or a demo has none.
    if (!isOwnPlaceId(site.placeId) && !placesDemoMode) {
      after(() => noteListingMissing(site.id, Boolean(saved)).catch((e) => console.error("Listing missing note failed:", e)));
    }
    return { site, place: saved, live: false };
  } catch (error) {
    if (error instanceof PlacesUnavailableError) return { site, place: saved, live: false };
    throw error;
  }
});

/** The address search engines and visitors should use: the own domain once it works. */
export function publicUrl(site: { slug: string; domain: string | null }): string {
  return site.domain ? `https://${site.domain}` : siteAddress(site.slug);
}
