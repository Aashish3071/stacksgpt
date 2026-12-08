import type { MetadataRoute } from "next";
import { landingPath, UI_LOCALES } from "@/lib/i18n/locales";
import { landingAlternates } from "@/lib/i18n/seo";
import { siteUrl } from "./site";

export default function sitemap(): MetadataRoute.Sitemap {
  const languages = Object.fromEntries(Object.entries(landingAlternates()).map(([l, path]) => [l, siteUrl(path)]));
  return [
    ...UI_LOCALES.map((l) => ({
      url: siteUrl(landingPath(l)),
      changeFrequency: "weekly" as const,
      priority: 1,
      alternates: { languages },
    })),
    { url: siteUrl("/pricing"), changeFrequency: "monthly", priority: 0.8 },
    { url: siteUrl("/resources"), changeFrequency: "monthly", priority: 0.7 },
    { url: siteUrl("/resources/quickstart"), changeFrequency: "monthly", priority: 0.8 },
    { url: siteUrl("/blog"), changeFrequency: "weekly", priority: 0.7 },
    { url: siteUrl("/blog/google-business-profile-vs-website"), changeFrequency: "monthly", priority: 0.8 },
    { url: siteUrl("/contact"), changeFrequency: "yearly", priority: 0.4 },
    { url: siteUrl("/no-listing"), changeFrequency: "monthly", priority: 0.6 },
    { url: siteUrl("/privacy"), changeFrequency: "yearly", priority: 0.2 },
    { url: siteUrl("/terms"), changeFrequency: "yearly", priority: 0.2 },
  ];
}
