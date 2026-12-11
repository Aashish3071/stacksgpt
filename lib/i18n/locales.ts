/**
 * Languages of StacksGPT's own pages: the landing page, sign-in and the
 * new-website flow. (Customer websites have their own, longer list in
 * lib/sites/languages.ts.)
 *
 * This file runs in middleware too, so it imports nothing server-only.
 */

export const UI_LOCALES = ["en", "de", "fr", "es", "it", "nl", "pt", "pl", "ar"] as const;
export type UiLocale = (typeof UI_LOCALES)[number];
export const DEFAULT_LOCALE: UiLocale = "en";

/** Remembers a visitor's language across stacksgpt.com and app.stacksgpt.com. */
export const LOCALE_COOKIE = "sg_lang";
/** Set by middleware on every request so pages know which language to show. */
export const LOCALE_HEADER = "x-sg-lang";
/** `?hl=de` on any page switches the language and remembers it. */
export const LOCALE_PARAM = "hl";

export const LOCALE_NAMES: Record<UiLocale, string> = {
  en: "English",
  de: "Deutsch",
  fr: "Français",
  es: "Español",
  it: "Italiano",
  nl: "Nederlands",
  pt: "Português",
  pl: "Polski",
  ar: "العربية",
};

/** Languages written right to left. */
export const RTL_LOCALES: readonly UiLocale[] = ["ar"];

export function localeDir(locale: UiLocale): "ltr" | "rtl" {
  return RTL_LOCALES.includes(locale) ? "rtl" : "ltr";
}

export function isUiLocale(value: unknown): value is UiLocale {
  return typeof value === "string" && (UI_LOCALES as readonly string[]).includes(value);
}

/** Where visitors in each country are shown by default, when their browser is set to English or sends nothing. */
const COUNTRY_LOCALE: Record<string, UiLocale> = {
  DE: "de", AT: "de", CH: "de", LI: "de", LU: "de",
  FR: "fr", MC: "fr",
  IT: "it", SM: "it", VA: "it",
  NL: "nl", BE: "nl", SR: "nl",
  PT: "pt", BR: "pt", AO: "pt", MZ: "pt",
  PL: "pl",
  SA: "ar", AE: "ar", QA: "ar", KW: "ar", BH: "ar", OM: "ar", YE: "ar", EG: "ar", JO: "ar", LB: "ar",
  SY: "ar", IQ: "ar", PS: "ar", LY: "ar", SD: "ar", TN: "ar", DZ: "ar", MA: "ar", MR: "ar",
  ES: "es", MX: "es", AR: "es", CO: "es", CL: "es", PE: "es", VE: "es", EC: "es", GT: "es", CU: "es",
  BO: "es", DO: "es", HN: "es", PY: "es", SV: "es", NI: "es", CR: "es", PA: "es", UY: "es", PR: "es",
};

/** Browser languages in order of preference, e.g. "de-DE,de;q=0.9,en;q=0.8" → ["de", "de", "en"]. */
export function preferredLanguages(acceptLanguage: string | null | undefined): string[] {
  if (!acceptLanguage) return [];
  return acceptLanguage
    .split(",")
    .map((part, i) => {
      const [tag, ...params] = part.trim().split(";");
      const q = params.map((p) => p.trim()).find((p) => p.startsWith("q="));
      const weight = q ? Number(q.slice(2)) : 1;
      return { lang: tag.trim().slice(0, 2).toLowerCase(), weight: Number.isFinite(weight) ? weight : 0, i };
    })
    .filter((x) => x.lang && x.lang !== "*" && x.weight > 0)
    .sort((a, b) => b.weight - a.weight || a.i - b.i)
    .map((x) => x.lang);
}

/**
 * The language to show a visitor:
 * 1. the one they picked before (cookie);
 * 2. the first language their browser asks for that we have, unless that is English;
 * 3. their country's language, from where they are browsing;
 * 4. English.
 *
 * An English browser in Germany gets German, because many owners never change
 * their phone's language. They can switch back, and the choice is remembered.
 */
export function detectLocale(input: {
  cookie?: string | null;
  acceptLanguage?: string | null;
  country?: string | null;
}): UiLocale {
  if (isUiLocale(input.cookie)) return input.cookie;
  const firstSupported = preferredLanguages(input.acceptLanguage).find(isUiLocale);
  if (firstSupported && firstSupported !== "en") return firstSupported;
  const fromCountry = input.country ? COUNTRY_LOCALE[input.country.toUpperCase()] : undefined;
  return fromCountry ?? firstSupported ?? DEFAULT_LOCALE;
}

/** The landing page's address in a language: "/" for English, "/de" for German. */
export function landingPath(locale: UiLocale): string {
  return locale === DEFAULT_LOCALE ? "/" : `/${locale}`;
}

/** "/de" → "de"; anything else → null. */
export function localeFromLandingPath(pathname: string): UiLocale | null {
  const m = pathname.match(/^\/([a-z]{2})\/?$/);
  return m && isUiLocale(m[1]) && m[1] !== DEFAULT_LOCALE ? m[1] : null;
}

const BOT = /bot|crawl|spider|slurp|preview|facebookexternalhit|embedly|lighthouse/i;

/** Search engines and link previews always get the address they asked for. */
export function isBot(userAgent: string | null | undefined): boolean {
  return !userAgent || BOT.test(userAgent);
}

/** Share the cookie between stacksgpt.com and app.stacksgpt.com in production. */
export function cookieDomain(hostname: string): string | undefined {
  const h = hostname.toLowerCase().replace(/:\d+$/, "");
  return h === "stacksgpt.com" || h.endsWith(".stacksgpt.com") ? ".stacksgpt.com" : undefined;
}
