import { z } from "zod";
import { DEFAULT_LOCALE, UI_LOCALES, type UiLocale } from "@/lib/i18n/locales";
import { CATEGORY_IDS, type CategoryId } from "@/lib/sites/content";

/**
 * The public business directory (stacksgpt.com/directory): addresses,
 * the owner's listing form and the rules for what search engines see.
 * Pure and client-safe, so the editor and the tests can use it.
 *
 *   /directory                               every country and city
 *   /directory/{country}                     the cities of one country
 *   /directory/{country}/{city}              businesses in a city
 *   /directory/{country}/{city}/{category}   one kind of business there
 *   /directory/b/{slug}                      one business
 *
 * Each has a copy per language at /{locale}/directory/…
 */

/**
 * A city or category page is shown to search engines only once it lists
 * this many businesses. Smaller pages work for visitors but are "noindex"
 * and left out of the sitemap, so Google never sees thin pages.
 */
export const MIN_INDEXED = 3;

/** ISO 3166-1 alpha-2 codes, for the owner's country picker. */
export const COUNTRY_CODES = (
  "ad ae af ag ai al am ao ar as at au aw ax az ba bb bd be bf bg bh bi bj bl bm bn bo bq br bs bt bw by bz " +
  "ca cd cf cg ch ci ck cl cm cn co cr cu cv cw cy cz de dj dk dm do dz ec ee eg er es et fi fj fk fm fo fr " +
  "ga gb gd ge gf gg gh gi gl gm gn gp gq gr gt gu gw gy hk hn hr ht hu id ie il im in iq ir is it je jm jo jp " +
  "ke kg kh ki km kn kr kw ky kz la lb lc li lk lr ls lt lu lv ly ma mc md me mf mg mh mk ml mm mn mo mp mq mr " +
  "ms mt mu mv mw mx my mz na nc ne nf ng ni nl no np nr nu nz om pa pe pf pg ph pk pl pm pr ps pt pw py qa re " +
  "ro rs ru rw sa sb sc sd se sg sh si sk sl sm sn so sr ss st sv sx sy sz tc td tg th tj tl tm tn to tr tt tv " +
  "tw tz ua ug us uy uz va vc ve vg vi vn vu wf ws xk ye yt za zm zw"
).split(" ");
const COUNTRIES = new Set(COUNTRY_CODES);

export function isCountry(code: unknown): code is string {
  return typeof code === "string" && COUNTRIES.has(code);
}

/** "United Kingdom", "Vereinigtes Königreich"… from the browser's own country names. */
export function countryName(code: string, locale: UiLocale | string = DEFAULT_LOCALE): string {
  try {
    return new Intl.DisplayNames([locale], { type: "region" }).of(code.toUpperCase()) ?? code.toUpperCase();
  } catch {
    return code.toUpperCase();
  }
}

/** Countries with their names in `locale`, sorted by name. Call it on the server and pass the result to forms. */
export function countryOptions(codes: readonly string[], locale: UiLocale | string): { code: string; name: string }[] {
  return codes.map((code) => ({ code, name: countryName(code, locale) })).sort((a, b) => a.name.localeCompare(b.name, locale));
}

/**
 * A city in an address: "London" → "london", "München" → "munchen",
 * "São Paulo" → "sao-paulo". Letters of other scripts are kept
 * ("मुंबई" stays readable), so no city ends up without an address.
 */
export function citySlug(city: string): string {
  return city
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/ß/g, "ss")
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60)
    .replace(/-+$/, "")
    .normalize("NFC");
}

export function isCategory(value: unknown): value is CategoryId {
  return typeof value === "string" && (CATEGORY_IDS as readonly string[]).includes(value);
}

/** Categories in the directory's addresses use hyphens: interior_designer → interior-designer. */
export function categorySegment(id: CategoryId): string {
  return id.replace(/_/g, "-");
}

export function categoryFromSegment(segment: string): CategoryId | null {
  const id = segment.replace(/-/g, "_");
  return isCategory(id) ? id : null;
}

/** The directory's path in a language, e.g. ("de", "gb", "london") → "/de/directory/gb/london". */
export function directoryPath(locale: UiLocale, ...segments: string[]): string {
  const base = locale === DEFAULT_LOCALE ? "/directory" : `/${locale}/directory`;
  const rest = segments.filter(Boolean).map((s) => encodeURIComponent(s));
  return rest.length ? `${base}/${rest.join("/")}` : base;
}

/** The same directory page in every language, for hreflang links. */
export function directoryAlternates(...segments: string[]): Record<string, string> {
  const languages: Record<string, string> = Object.fromEntries(UI_LOCALES.map((l) => [l, directoryPath(l, ...segments)]));
  languages["x-default"] = directoryPath(DEFAULT_LOCALE, ...segments);
  return languages;
}

/** What a directory address points at, or null for an unknown one. */
export type DirectoryRoute =
  | { kind: "home" }
  | { kind: "country"; country: string }
  | { kind: "city"; country: string; city: string }
  | { kind: "category"; country: string; city: string; category: CategoryId }
  | { kind: "business"; slug: string };

export function parseDirectoryPath(segments: string[] = []): DirectoryRoute | null {
  const parts = segments.map((s) => {
    try {
      return decodeURIComponent(s).toLowerCase();
    } catch {
      return "";
    }
  });
  if (parts.some((p) => !p)) return null;
  if (parts.length === 0) return { kind: "home" };
  if (parts[0] === "b") return parts.length === 2 && /^[a-z0-9-]{3,40}$/.test(parts[1]) ? { kind: "business", slug: parts[1] } : null;
  const [country, city, category] = parts;
  if (!isCountry(country)) return null;
  if (parts.length === 1) return { kind: "country", country };
  if (citySlug(city) !== city) return null;
  if (parts.length === 2) return { kind: "city", country, city };
  const cat = categoryFromSegment(category);
  if (parts.length === 3 && cat) return { kind: "category", country, city, category: cat };
  return null;
}

/** The owner's directory profile, as the listing form sends it. */
export const ListingSchema = z.object({
  listed: z.boolean(),
  name: z.string().trim().min(1).max(80),
  country: z.string().trim().toLowerCase().refine(isCountry, "Choose a country."),
  city: z.string().trim().min(1).max(60).refine((c) => citySlug(c).length > 0, "Type the town or city."),
  area: z.string().trim().max(60),
  summary: z.string().trim().max(160),
});
export type ListingInput = z.infer<typeof ListingSchema>;

/** A one-line summary from the site's own words (the hero line), trimmed for cards. */
export function summaryFrom(text: string | undefined, max = 160): string {
  const clean = (text ?? "").replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max - 1);
  const space = cut.lastIndexOf(" ");
  return `${(space > max * 0.6 ? cut.slice(0, space) : cut).replace(/[\s,;:.-]+$/, "")}…`;
}

/**
 * Launch markets (India and the UAE): their main cities are always offered in
 * the directory, even before anyone there has published, so owners see where
 * they will be listed. Empty pages stay out of search engines (MIN_INDEXED).
 */
export const LAUNCH_CITIES: Record<string, string[]> = {
  in: ["Mumbai", "Delhi", "Bengaluru", "Hyderabad", "Pune", "Chennai", "Kolkata", "Ahmedabad", "Jaipur", "Lucknow"],
  ae: ["Dubai", "Abu Dhabi", "Sharjah", "Ajman"],
};

/** The five launch industries: clinics, salons, coaching, restaurants and real estate. */
export const LAUNCH_CATEGORIES: CategoryId[] = ["doctor", "dentist", "beauty", "education", "restaurant", "real_estate"];

export function isLaunchCity(country: string, slug: string): boolean {
  return (LAUNCH_CITIES[country] ?? []).some((c) => citySlug(c) === slug);
}

export function launchCityName(country: string, slug: string): string | null {
  return (LAUNCH_CITIES[country] ?? []).find((c) => citySlug(c) === slug) ?? null;
}

type CityCount = { country: string; city: string; citySlug: string; n: number };

/** Adds the launch cities that have no businesses yet (n 0) after the ones that do. */
export function withLaunchCities(cities: CityCount[], country?: string): CityCount[] {
  const have = new Set(cities.map((c) => `${c.country}/${c.citySlug}`));
  const extra = Object.entries(LAUNCH_CITIES)
    .filter(([code]) => !country || code === country)
    .flatMap(([code, names]) => names.map((city) => ({ country: code, city, citySlug: citySlug(city), n: 0 })))
    .filter((c) => !have.has(`${c.country}/${c.citySlug}`));
  return [...cities, ...extra];
}
