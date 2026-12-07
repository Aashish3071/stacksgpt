import type { Place } from "@/lib/places/types";
import { siteAddress } from "./address";
import { CATEGORIES } from "./categories";
import { siteLanguage } from "./languages";
import type { Published } from "./store";

/** Search-engine helpers for published sites. Pure, so they can be tested. */

/** Makes a site-relative path (our photo proxy) absolute on the site's own address. */
export function absolute(slug: string, path: string): string {
  return new URL(path, `${siteAddress(slug)}/`).href;
}

/**
 * schema.org structured data for search engines: the business type, name,
 * address, phone, location and a photo, all from the live listing.
 */
export function localBusinessJsonLd(slug: string, { site, place }: { site: { published: Published }; place: Place }) {
  const content = site.published.content;
  const phone = content.contact.phone || place.internationalPhone || place.phone;
  const url = siteAddress(slug);
  return {
    "@context": "https://schema.org",
    "@type": CATEGORIES[site.published.category].schemaType,
    "@id": `${url}/#business`,
    name: place.name,
    url,
    description: content.hero.subheadline || content.about.body || undefined,
    address: place.address,
    telephone: phone || undefined,
    email: content.contact.email || undefined,
    image: place.photos.slice(0, 3).map((p) => absolute(slug, p.url)),
    geo: place.location ? { "@type": "GeoCoordinates", latitude: place.location.lat, longitude: place.location.lng } : undefined,
    hasMap: place.mapsUrl,
    inLanguage: siteLanguage(content),
  };
}

/** For a <script type="application/ld+json">: JSON that cannot close the tag. */
export function jsonForScript(value: unknown): string {
  return JSON.stringify(value).replace(/</g, "\\u003c");
}
