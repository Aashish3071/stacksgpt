import type { Metadata } from "next";
import { SITE_NAME } from "@/app/site";
import { landingPath, UI_LOCALES, type UiLocale } from "./locales";
import { MESSAGES } from "./messages";

const OG_LOCALE: Record<UiLocale, string> = {
  en: "en_US",
  de: "de_DE",
  fr: "fr_FR",
  es: "es_ES",
  it: "it_IT",
  nl: "nl_NL",
  pt: "pt_PT",
  pl: "pl_PL",
  ar: "ar_AR",
};

/** Every language of the landing page, so search engines show each visitor theirs. */
export function landingAlternates(): Record<string, string> {
  const languages: Record<string, string> = Object.fromEntries(UI_LOCALES.map((l) => [l, landingPath(l)]));
  languages["x-default"] = landingPath("en");
  return languages;
}

export function landingMetadata(locale: UiLocale): Metadata {
  const { title, description } = MESSAGES[locale].seo;
  const path = landingPath(locale);
  return {
    title,
    description,
    alternates: { canonical: path, languages: landingAlternates() },
    openGraph: {
      type: "website",
      siteName: SITE_NAME,
      title,
      description,
      url: path,
      locale: OG_LOCALE[locale],
      alternateLocale: UI_LOCALES.filter((l) => l !== locale).map((l) => OG_LOCALE[l]),
      images: [{ url: "/images/stacksgpt-mark-v4.jpg", alt: SITE_NAME }],
    },
    twitter: { card: "summary", title, description, images: ["/images/stacksgpt-mark-v4.jpg"] },
  };
}
