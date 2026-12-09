import { describe, expect, it } from "vitest";
import {
  categoryFromSegment,
  categorySegment,
  citySlug,
  countryName,
  directoryAlternates,
  directoryPath,
  ListingSchema,
  parseDirectoryPath,
  summaryFrom,
} from "@/lib/directory/core";
import { DIRECTORY } from "@/lib/directory/messages";
import { UI_LOCALES } from "@/lib/i18n/locales";
import { CATEGORY_IDS } from "@/lib/sites/content";

describe("citySlug", () => {
  it("makes readable city addresses", () => {
    expect(citySlug("London")).toBe("london");
    expect(citySlug("München")).toBe("munchen");
    expect(citySlug("São Paulo")).toBe("sao-paulo");
    expect(citySlug("Frankfurt am Main")).toBe("frankfurt-am-main");
    expect(citySlug("Gießen")).toBe("giessen");
    expect(citySlug("  New York, NY ")).toBe("new-york-ny");
  });

  it("keeps cities in other scripts", () => {
    const slug = citySlug("मुंबई");
    expect(slug.length).toBeGreaterThan(0);
    expect(slug).not.toContain("-");
  });
});

describe("directory paths", () => {
  it("puts other languages under their prefix", () => {
    expect(directoryPath("en")).toBe("/directory");
    expect(directoryPath("de", "gb", "london")).toBe("/de/directory/gb/london");
    expect(directoryPath("en", "b", "smile-park")).toBe("/directory/b/smile-park");
  });

  it("lists every language plus x-default", () => {
    const alt = directoryAlternates("gb", "london");
    expect(Object.keys(alt)).toHaveLength(UI_LOCALES.length + 1);
    expect(alt["x-default"]).toBe("/directory/gb/london");
    expect(alt.fr).toBe("/fr/directory/gb/london");
  });

  it("round-trips category segments", () => {
    for (const id of CATEGORY_IDS) expect(categoryFromSegment(categorySegment(id))).toBe(id);
    expect(categorySegment("interior_designer")).toBe("interior-designer");
  });

  it("parses the pages it makes", () => {
    expect(parseDirectoryPath([])).toEqual({ kind: "home" });
    expect(parseDirectoryPath(["gb"])).toEqual({ kind: "country", country: "gb" });
    expect(parseDirectoryPath(["gb", "london"])).toEqual({ kind: "city", country: "gb", city: "london" });
    expect(parseDirectoryPath(["gb", "london", "real-estate"])).toEqual({ kind: "category", country: "gb", city: "london", category: "real_estate" });
    expect(parseDirectoryPath(["b", "smile-park"])).toEqual({ kind: "business", slug: "smile-park" });
    expect(parseDirectoryPath([encodeURIComponent("मुंबई")].map((s) => s))).toBeNull();
    expect(parseDirectoryPath(["in", encodeURIComponent(citySlug("मुंबई"))])).toEqual({ kind: "city", country: "in", city: citySlug("मुंबई") });
  });

  it("rejects unknown pages", () => {
    expect(parseDirectoryPath(["zz"])).toBeNull();
    expect(parseDirectoryPath(["gb", "London Town"])).toBeNull();
    expect(parseDirectoryPath(["gb", "london", "spaceships"])).toBeNull();
    expect(parseDirectoryPath(["gb", "london", "dentist", "extra"])).toBeNull();
    expect(parseDirectoryPath(["b"])).toBeNull();
    expect(parseDirectoryPath(["b", "x"])).toBeNull();
    expect(parseDirectoryPath(["%E0%A4"])).toBeNull();
  });
});

describe("listing form", () => {
  const good = { listed: true, name: "Smile Park Dental", country: "GB", city: "London", area: "", summary: "Family dentist." };

  it("accepts a normal profile and lower-cases the country", () => {
    const parsed = ListingSchema.parse(good);
    expect(parsed.country).toBe("gb");
  });

  it("needs a real country, a city and a name", () => {
    expect(ListingSchema.safeParse({ ...good, country: "xx" }).success).toBe(false);
    expect(ListingSchema.safeParse({ ...good, city: " ,, " }).success).toBe(false);
    expect(ListingSchema.safeParse({ ...good, name: "" }).success).toBe(false);
    expect(ListingSchema.safeParse({ ...good, summary: "x".repeat(161) }).success).toBe(false);
  });
});

describe("summaryFrom", () => {
  it("keeps short lines and cuts long ones at a word", () => {
    expect(summaryFrom("  Gentle   dental care. ")).toBe("Gentle dental care.");
    const long = summaryFrom("word ".repeat(60), 40);
    expect(long.length).toBeLessThanOrEqual(40);
    expect(long.endsWith("…")).toBe(true);
    expect(summaryFrom(undefined)).toBe("");
  });
});

describe("directory words", () => {
  const keys = (o: object) => Object.keys(o).sort();
  const placeholders = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();

  for (const locale of UI_LOCALES) {
    it(`${locale} has every text, category and placeholder`, () => {
      const t = DIRECTORY[locale];
      expect(keys(t)).toEqual(keys(DIRECTORY.en));
      expect(keys(t.categories)).toEqual([...CATEGORY_IDS].sort());
      for (const [k, v] of Object.entries(DIRECTORY.en)) {
        if (typeof v === "string") expect(placeholders((t as Record<string, unknown>)[k] as string), `${locale}.${k}`).toEqual(placeholders(v));
      }
      expect(t.businesses.other).toContain("{n}");
    });

    it(`${locale} titles and descriptions fit search results`, () => {
      const t = DIRECTORY[locale];
      expect(t.homeTitle.length).toBeLessThanOrEqual(60);
      expect(t.homeDescription.length).toBeGreaterThanOrEqual(110);
      expect(t.homeDescription.length).toBeLessThanOrEqual(160);
    });
  }

  it("names countries in each language", () => {
    expect(countryName("gb", "en")).toBe("United Kingdom");
    expect(countryName("de", "de")).toBe("Deutschland");
  });
});
