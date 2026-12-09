import type { CheckId } from "./types";

/**
 * The free local SEO check, as pure functions so they can be tested:
 * what a Google listing and a home page's HTML say about how easy a
 * business is to find. Client-safe; the fetching is in check.ts.
 */

export type CheckResult = { id: CheckId; ok: boolean };

/** Only counts from the listing, never its content: nothing here is stored. */
export type ListingFacts = {
  website?: string;
  hasHours: boolean;
  photos: number;
  reviews: number;
  hasPhone: boolean;
};

/** Google returns at most 10 photos, so 10 means "10 or more". */
export const MIN_PHOTOS = 10;
export const MIN_REVIEWS = 10;

export function analyseListing(listing: ListingFacts | null): CheckResult[] {
  if (!listing) return [{ id: "gbpFound", ok: false }];
  return [
    { id: "gbpFound", ok: true },
    { id: "gbpWebsite", ok: Boolean(listing.website) },
    { id: "gbpHours", ok: listing.hasHours },
    { id: "gbpPhotos", ok: listing.photos >= MIN_PHOTOS },
    { id: "gbpReviews", ok: listing.reviews >= MIN_REVIEWS },
    { id: "gbpPhone", ok: listing.hasPhone },
  ];
}

const ENTITY: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };
const decode = (s: string) =>
  s.replace(/&(#\d+|#x[0-9a-f]+|[a-z]+);/gi, (m, c: string) =>
    c[0] === "#" ? String.fromCodePoint(c[1].toLowerCase() === "x" ? parseInt(c.slice(2), 16) : Number(c.slice(1)) || 32) : ENTITY[c.toLowerCase()] ?? m,
  );

function meta(html: string, key: string): string | null {
  for (const tag of html.match(/<meta\b[^>]*>/gi) ?? []) {
    const name = tag.match(/\b(?:name|property)\s*=\s*["']([^"']+)["']/i)?.[1]?.toLowerCase();
    if (name === key) return decode(tag.match(/\bcontent\s*=\s*["']([^"']*)["']/i)?.[1] ?? "").trim();
  }
  return null;
}

/** schema.org types in JSON-LD and microdata that describe a local business. */
const BUSINESS_TYPES =
  /"@type"\s*:\s*\[?\s*"(LocalBusiness|Organization|Dentist|Physician|MedicalClinic|MedicalBusiness|HealthAndBeautyBusiness|HairSalon|BeautySalon|DaySpa|Plumber|Electrician|HomeAndConstructionBusiness|HVACBusiness|RoofingContractor|GeneralContractor|Locksmith|Restaurant|CafeOrCoffeeShop|FoodEstablishment|Bakery|BarOrPub|LegalService|Attorney|AccountingService|ProfessionalService|RealEstateAgent|AutoRepair|ExerciseGym|SportsActivityLocation|VeterinaryCare|Store|ChildCare|EducationalOrganization|LodgingBusiness|Hotel)"/i;

const normalise = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/** What a home page does for local search. `city` is the town the owner typed, if any. */
export function analyseHtml(html: string, url: URL, city?: string): CheckResult[] {
  const title = decode(html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] ?? "").replace(/\s+/g, " ").trim();
  const description = meta(html, "description") ?? "";
  const h1s = html.match(/<h1\b/gi)?.length ?? 0;
  const viewport = meta(html, "viewport") ?? "";
  const schema = BUSINESS_TYPES.test(html) || /itemtype\s*=\s*["']https?:\/\/schema\.org\/(LocalBusiness|Dentist|Plumber|Electrician|Restaurant|HairSalon)/i.test(html);
  const tel = /href\s*=\s*["']tel:/i.test(html);
  const ogImage = Boolean(meta(html, "og:image"));
  const text = decode(
    html
      .replace(/<(script|style|noscript|svg|template|head)\b[\s\S]*?<\/\1>/gi, " ")
      .replace(/<[^>]+>/g, " "),
  )
    .replace(/\s+/g, " ")
    .trim();
  const words = text ? text.split(" ").length : 0;
  const images = html.match(/<img\b[^>]*>/gi) ?? [];
  const withAlt = images.filter((img) => /\balt\s*=\s*["'][^"']+["']/i.test(img)).length;
  const town = city?.split(",")[0].trim();
  const results: CheckResult[] = [
    { id: "siteReachable", ok: true },
    { id: "https", ok: url.protocol === "https:" },
    { id: "title", ok: title.length >= 15 && title.length <= 65 },
    { id: "description", ok: description.length >= 70 && description.length <= 160 },
    { id: "h1", ok: h1s === 1 },
    { id: "mobile", ok: /width\s*=\s*device-width/i.test(viewport) },
    { id: "schema", ok: schema },
    { id: "tapToCall", ok: tel },
  ];
  if (town && town.length >= 2) results.push({ id: "city", ok: normalise(`${title} ${text}`).includes(normalise(town)) });
  results.push(
    { id: "words", ok: words >= 250 },
    { id: "imageAlt", ok: images.length === 0 || withAlt / images.length >= 0.7 },
    { id: "socialPreview", ok: ogImage },
  );
  return results;
}
