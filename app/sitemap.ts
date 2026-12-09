import type { MetadataRoute } from "next";
import { blogAlternates, blogPath, MULTILINGUAL_ARTICLE_SLUGS } from "@/lib/blog/articles";
import { landingPath, UI_LOCALES } from "@/lib/i18n/locales";
import { landingAlternates } from "@/lib/i18n/seo";
import { siteUrl } from "./site";

export default function sitemap(): MetadataRoute.Sitemap {
  const landingLanguages = Object.fromEntries(Object.entries(landingAlternates()).map(([l, path]) => [l, siteUrl(path)]));
  const blogIndexLanguages = blogAlternates();

  return [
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
