import { siteUrl } from "@/app/site";
import { DEFAULT_LOCALE, UI_LOCALES, type UiLocale } from "@/lib/i18n/locales";
import { de } from "./content/de";
import { en } from "./content/en";
import { es } from "./content/es";
import { fr } from "./content/fr";
import { it } from "./content/it";
import { nl } from "./content/nl";
import { pl } from "./content/pl";
import { pt } from "./content/pt";
import { COMPETITOR_SLUGS, INDUSTRY_SLUGS, TOOL_SLUGS, type CompetitorSlug, type GrowthCopy, type IndustrySlug, type ToolSlug } from "./types";

export * from "./types";

/** The SEO landing pages in every language. Client-safe. */
export const GROWTH: Record<UiLocale, GrowthCopy> = { en, de, fr, es, it, nl, pt, pl };

/** The three page families, each with a hub: /for, /alternatives, /tools. */
export type Section = "for" | "alternatives" | "tools";
export const SECTIONS: Section[] = ["for", "alternatives", "tools"];

export const SECTION_SLUGS: Record<Section, readonly string[]> = {
  for: INDUSTRY_SLUGS,
  alternatives: COMPETITOR_SLUGS,
  tools: TOOL_SLUGS,
};

export function isIndustry(slug: string | undefined): slug is IndustrySlug {
  return (INDUSTRY_SLUGS as readonly string[]).includes(slug ?? "");
}
export function isCompetitor(slug: string | undefined): slug is CompetitorSlug {
  return (COMPETITOR_SLUGS as readonly string[]).includes(slug ?? "");
}
export function isTool(slug: string | undefined): slug is ToolSlug {
  return (TOOL_SLUGS as readonly string[]).includes(slug ?? "");
}

/** "/for/dentists" in English, "/de/for/dentists" in German. Slugs stay English in every language. */
export function growthPath(locale: UiLocale, section: Section, slug?: string): string {
  const base = locale === DEFAULT_LOCALE ? `/${section}` : `/${locale}/${section}`;
  return slug ? `${base}/${slug}` : base;
}

/** hreflang alternates, absolute, with English as x-default. */
export function growthAlternates(section: Section, slug?: string): Record<string, string> {
  const languages: Record<string, string> = Object.fromEntries(UI_LOCALES.map((l) => [l, siteUrl(growthPath(l, section, slug))]));
  languages["x-default"] = siteUrl(growthPath("en", section, slug));
  return languages;
}

/** Every page of the three families, for the sitemap and static generation. */
export function allGrowthPages(): { section: Section; slug?: string }[] {
  return SECTIONS.flatMap((section) => [{ section }, ...SECTION_SLUGS[section].map((slug) => ({ section, slug }))]);
}
