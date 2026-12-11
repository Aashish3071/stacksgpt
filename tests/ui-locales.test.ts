import { describe, expect, it } from "vitest";
import { cookieDomain, detectLocale, isBot, landingPath, localeDir, localeFromLandingPath, preferredLanguages, UI_LOCALES } from "@/lib/i18n/locales";
import { localizeError, MESSAGES } from "@/lib/i18n/messages";
import { landingAlternates } from "@/lib/i18n/seo";

/** Every string in a message tree, by its path ("landing.faq.0.q"). */
function leaves(value: unknown, path = ""): [string, string][] {
  if (typeof value === "string") return [[path, value]];
  if (Array.isArray(value)) return value.flatMap((v, i) => leaves(v, `${path}.${i}`));
  if (value && typeof value === "object") return Object.entries(value).flatMap(([k, v]) => leaves(v, path ? `${path}.${k}` : k));
  return [];
}

const holes = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort().join();

describe("StacksGPT page languages", () => {
  const english = new Map(leaves(MESSAGES.en));

  it.each(UI_LOCALES)("%s has every line English has, with the same placeholders", (locale) => {
    const lines = new Map(leaves(MESSAGES[locale]));
    expect([...lines.keys()].sort()).toEqual([...english.keys()].sort());
    for (const [path, text] of lines) {
      expect(text.trim(), `${locale}.${path}`).not.toBe("");
      expect(holes(text), `${locale}.${path}`).toBe(holes(english.get(path)!));
    }
  });

  it.each(UI_LOCALES)("%s search title and description fit in search results", (locale) => {
    const { title, description } = MESSAGES[locale].seo;
    expect(title.length, title).toBeLessThan(60);
    expect(description.length, description).toBeGreaterThanOrEqual(110);
    expect(description.length, description).toBeLessThanOrEqual(160);
  });

  it("lists every language for search engines, with English as the default", () => {
    expect(landingAlternates()).toEqual({
      en: "/",
      de: "/de",
      fr: "/fr",
      es: "/es",
      it: "/it",
      nl: "/nl",
      pt: "/pt",
      pl: "/pl",
      ar: "/ar",
      "x-default": "/",
    });
    expect(UI_LOCALES.map(landingPath)).toEqual(["/", "/de", "/fr", "/es", "/it", "/nl", "/pt", "/pl", "/ar"]);
    expect(localeFromLandingPath("/de")).toBe("de");
    expect(localeFromLandingPath("/fr/")).toBe("fr");
    expect(localeFromLandingPath("/ar")).toBe("ar");
    expect(localeFromLandingPath("/en")).toBeNull();
    expect(localeFromLandingPath("/privacy")).toBeNull();
  });

  it("translates server messages and leaves unknown ones as they are", () => {
    expect(localizeError(MESSAGES.en.errors.notGoogle, "de")).toBe(MESSAGES.de.errors.notGoogle);
    expect(localizeError("Something new", "fr")).toBe("Something new");
  });
});

describe("choosing a visitor's language", () => {
  it("reads browser languages in order of preference", () => {
    expect(preferredLanguages("en;q=0.5, de-DE, fr;q=0.8")).toEqual(["de", "fr", "en"]);
    expect(preferredLanguages("")).toEqual([]);
  });

  it("keeps the language a visitor picked", () => {
    expect(detectLocale({ cookie: "en", acceptLanguage: "de-DE", country: "DE" })).toBe("en");
    expect(detectLocale({ cookie: "es", acceptLanguage: "en-US", country: "US" })).toBe("es");
  });

  it("uses the browser's language when we have it", () => {
    expect(detectLocale({ acceptLanguage: "fr-CA,fr;q=0.9,en;q=0.8", country: "CA" })).toBe("fr");
    expect(detectLocale({ acceptLanguage: "es-US,es;q=0.9", country: "US" })).toBe("es");
    expect(detectLocale({ acceptLanguage: "it-IT,de;q=0.7", country: "DE" })).toBe("it");
    expect(detectLocale({ acceptLanguage: "pl-PL", country: "GB" })).toBe("pl");
    expect(detectLocale({ acceptLanguage: "ja-JP,nl;q=0.7", country: "JP" })).toBe("nl");
    expect(detectLocale({ acceptLanguage: "ar-SA,ar;q=0.9,en;q=0.8", country: "SA" })).toBe("ar");
    expect(detectLocale({ acceptLanguage: "ar-EG", country: "US" })).toBe("ar");
  });

  it("uses the region when the browser is in English or sends nothing", () => {
    expect(detectLocale({ acceptLanguage: "en-GB,en;q=0.9", country: "DE" })).toBe("de");
    expect(detectLocale({ acceptLanguage: null, country: "ES" })).toBe("es");
    expect(detectLocale({ acceptLanguage: "en-US", country: "AE" })).toBe("ar");
    expect(detectLocale({ acceptLanguage: "en-GB", country: "EG" })).toBe("ar");
    expect(detectLocale({ acceptLanguage: "en-US", country: "US" })).toBe("en");
    expect(detectLocale({ acceptLanguage: "en-GB", country: "GB" })).toBe("en");
    expect(detectLocale({ acceptLanguage: "hi-IN", country: "IN" })).toBe("en");
    expect(detectLocale({})).toBe("en");
  });

  it("never redirects search engines", () => {
    expect(isBot("Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)")).toBe(true);
    expect(isBot(null)).toBe(true);
    expect(isBot("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Safari/605.1.15")).toBe(false);
  });

  it("shares the choice between stacksgpt.com and the builder", () => {
    expect(cookieDomain("stacksgpt.com")).toBe(".stacksgpt.com");
    expect(cookieDomain("app.stacksgpt.com")).toBe(".stacksgpt.com");
    expect(cookieDomain("localhost:3000")).toBeUndefined();
  });
});

describe("right-to-left languages", () => {
  it("writes Arabic right to left and the rest left to right", () => {
    expect(localeDir("ar")).toBe("rtl");
    for (const locale of UI_LOCALES.filter((l) => l !== "ar")) expect(localeDir(locale)).toBe("ltr");
  });
});
