import type { MetadataRoute } from "next";
import { blogAlternates, blogPath, MULTILINGUAL_ARTICLE_SLUGS } from "@/lib/blog/articles";
import { isUiLocale, landingPath, UI_LOCALES } from "@/lib/i18n/locales";
import { landingAlternates } from "@/lib/i18n/seo";
import { categorySegment, directoryAlternates, directoryPath, MIN_INDEXED } from "@/lib/directory/core";
import { allListings } from "@/lib/directory/store";
import { siteUrl } from "./site";

// Rebuilt hourly, so new directory listings appear without a deploy.
export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const landingLanguages = Object.fromEntries(Object.entries(landingAlternates()).map(([l, path]) => [l, siteUrl(path)]));
  const blogIndexLanguages = blogAlternates();

  return [
    ...(await directoryEntries()),
    ...UI_LOCALES.map((l) => ({
      url: siteUrl(landingPath(l)),
      changeFrequency: "weekly" as const,
      priority: 1,
      alternates: { languages: landingLanguages },
    })),
    { url: siteUrl("/pricing"), changeFrequency: "monthly", priority: 0.8 },
    { url: siteUrl("/resources"), changeFrequency: "monthly", priority: 0.7 },
    { url: siteUrl("/resources/quickstart"), changeFrequency: "monthly", priority: 0.8 },
    ...UI_LOCALES.map((l) => ({
      url: siteUrl(blogPath(l)),
      changeFrequency: "weekly" as const,
      priority: 0.7,
      alternates: { languages: blogIndexLanguages },
    })),
    ...MULTILINGUAL_ARTICLE_SLUGS.flatMap((slug) => {
      const languages = blogAlternates(slug);
      return UI_LOCALES.map((l) => ({
        url: siteUrl(blogPath(l, slug)),
        changeFrequency: "monthly" as const,
        priority: 0.8,
        alternates: { languages },
      }));
    }),
    { url: siteUrl("/blog/google-business-profile-vs-website"), changeFrequency: "monthly", priority: 0.8 },
    { url: siteUrl("/contact"), changeFrequency: "yearly", priority: 0.4 },
    { url: siteUrl("/no-listing"), changeFrequency: "monthly", priority: 0.6 },
    { url: siteUrl("/privacy"), changeFrequency: "yearly", priority: 0.2 },
    { url: siteUrl("/terms"), changeFrequency: "yearly", priority: 0.2 },
    { url: siteUrl("/refund-policy"), changeFrequency: "yearly", priority: 0.2 },
  ];
}

/**
 * The directory's pages that search engines may index: the front page,
 * and countries, cities and city categories with at least MIN_INDEXED
 * businesses (smaller ones are "noindex"), each in every language, plus
 * one address per business.
 */
async function directoryEntries(): Promise<MetadataRoute.Sitemap> {
  let listings: Awaited<ReturnType<typeof allListings>>;
  try {
    listings = await allListings();
  } catch (error) {
    console.error("Sitemap: directory unavailable", error);
    listings = [];
  }
  const count = (key: string, map: Map<string, number>) => map.set(key, (map.get(key) ?? 0) + 1);
  const pages = new Map<string, number>();
  for (const l of listings) {
    count(l.country, pages);
    count(`${l.country}/${l.citySlug}`, pages);
    count(`${l.country}/${l.citySlug}/${categorySegment(l.category)}`, pages);
  }
  const inEveryLanguage = (segments: string[], priority: number) => {
    const languages = Object.fromEntries(Object.entries(directoryAlternates(...segments)).map(([l, path]) => [l, siteUrl(path)]));
    return UI_LOCALES.map((l) => ({ url: siteUrl(directoryPath(l, ...segments)), changeFrequency: "daily" as const, priority, alternates: { languages } }));
  };
  if (listings.length < MIN_INDEXED) return [];
  return [
    ...inEveryLanguage([], 0.8),
    ...[...pages]
      .filter(([, n]) => n >= MIN_INDEXED)
      .flatMap(([key]) => {
        const segments = key.split("/");
        return inEveryLanguage(segments, segments.length === 2 ? 0.7 : 0.6);
      }),
    ...listings.map((l) => ({
      url: siteUrl(directoryPath(isUiLocale(l.language) ? l.language : "en", "b", l.slug)),
      changeFrequency: "weekly" as const,
      priority: 0.5,
    })),
  ];
}
