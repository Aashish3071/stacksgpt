import { siteUrl } from "@/app/site";
import { DEFAULT_LOCALE, UI_LOCALES, type UiLocale } from "@/lib/i18n/locales";
import {
  LOCALIZED_ARTICLES,
  type LocalizedArticleContent,
  type MultilingualArticleSlug,
} from "./localized-articles";

export type BlogArticleSummary = {
  slug: string;
  title: string;
  excerpt: string;
  publishedAt: string;
  readTime: string;
  category: string;
  metaDescription: string;
};

export const BLOG_ARTICLES: BlogArticleSummary[] = [
  {
    slug: "turn-google-business-profile-into-website",
    title: LOCALIZED_ARTICLES["turn-google-business-profile-into-website"].en.title,
    excerpt: LOCALIZED_ARTICLES["turn-google-business-profile-into-website"].en.deck,
    publishedAt: "2026-12-25",
    readTime: LOCALIZED_ARTICLES["turn-google-business-profile-into-website"].en.readTime,
    category: LOCALIZED_ARTICLES["turn-google-business-profile-into-website"].en.category,
    metaDescription: LOCALIZED_ARTICLES["turn-google-business-profile-into-website"].en.metaDescription,
  },
  {
    slug: "one-page-vs-multi-page-website",
    title: LOCALIZED_ARTICLES["one-page-vs-multi-page-website"].en.title,
    excerpt: LOCALIZED_ARTICLES["one-page-vs-multi-page-website"].en.deck,
    publishedAt: "2026-12-21",
    readTime: LOCALIZED_ARTICLES["one-page-vs-multi-page-website"].en.readTime,
    category: LOCALIZED_ARTICLES["one-page-vs-multi-page-website"].en.category,
    metaDescription: LOCALIZED_ARTICLES["one-page-vs-multi-page-website"].en.metaDescription,
  },
  {
    slug: "why-your-website-is-not-showing-up-on-google",
    title: LOCALIZED_ARTICLES["why-your-website-is-not-showing-up-on-google"].en.title,
    excerpt: LOCALIZED_ARTICLES["why-your-website-is-not-showing-up-on-google"].en.deck,
    publishedAt: "2026-12-16",
    readTime: LOCALIZED_ARTICLES["why-your-website-is-not-showing-up-on-google"].en.readTime,
    category: LOCALIZED_ARTICLES["why-your-website-is-not-showing-up-on-google"].en.category,
    metaDescription: LOCALIZED_ARTICLES["why-your-website-is-not-showing-up-on-google"].en.metaDescription,
  },
  {
    slug: "what-photos-to-put-on-a-small-business-website",
    title: LOCALIZED_ARTICLES["what-photos-to-put-on-a-small-business-website"].en.title,
    excerpt: LOCALIZED_ARTICLES["what-photos-to-put-on-a-small-business-website"].en.deck,
    publishedAt: "2026-12-14",
    readTime: LOCALIZED_ARTICLES["what-photos-to-put-on-a-small-business-website"].en.readTime,
    category: LOCALIZED_ARTICLES["what-photos-to-put-on-a-small-business-website"].en.category,
    metaDescription: LOCALIZED_ARTICLES["what-photos-to-put-on-a-small-business-website"].en.metaDescription,
  },
  {
    slug: "how-to-choose-a-domain-name-for-your-business",
    title: LOCALIZED_ARTICLES["how-to-choose-a-domain-name-for-your-business"].en.title,
    excerpt: LOCALIZED_ARTICLES["how-to-choose-a-domain-name-for-your-business"].en.deck,
    publishedAt: "2026-12-11",
    readTime: LOCALIZED_ARTICLES["how-to-choose-a-domain-name-for-your-business"].en.readTime,
    category: LOCALIZED_ARTICLES["how-to-choose-a-domain-name-for-your-business"].en.category,
    metaDescription: LOCALIZED_ARTICLES["how-to-choose-a-domain-name-for-your-business"].en.metaDescription,
  },
  {
    slug: "what-to-put-on-a-small-business-homepage",
    title: LOCALIZED_ARTICLES["what-to-put-on-a-small-business-homepage"].en.title,
    excerpt: LOCALIZED_ARTICLES["what-to-put-on-a-small-business-homepage"].en.deck,
    publishedAt: "2026-12-08",
    readTime: LOCALIZED_ARTICLES["what-to-put-on-a-small-business-homepage"].en.readTime,
    category: LOCALIZED_ARTICLES["what-to-put-on-a-small-business-homepage"].en.category,
    metaDescription: LOCALIZED_ARTICLES["what-to-put-on-a-small-business-homepage"].en.metaDescription,
  },
  {
    slug: "should-you-show-prices-on-your-website",
    title: LOCALIZED_ARTICLES["should-you-show-prices-on-your-website"].en.title,
    excerpt: LOCALIZED_ARTICLES["should-you-show-prices-on-your-website"].en.deck,
    publishedAt: "2026-12-08",
    readTime: LOCALIZED_ARTICLES["should-you-show-prices-on-your-website"].en.readTime,
    category: LOCALIZED_ARTICLES["should-you-show-prices-on-your-website"].en.category,
    metaDescription: LOCALIZED_ARTICLES["should-you-show-prices-on-your-website"].en.metaDescription,
  },
  {
    slug: "google-business-profile-vs-website",
    title: "Google Business Profile vs. Website: Do You Need Both?",
    excerpt: "Your Google Business Profile helps people find and contact you. A website gives you room to explain what you do. Here’s how to decide whether you need both.",
    publishedAt: "2026-12-08",
    readTime: "6 min read",
    category: "Small business websites",
    metaDescription: "See what your Google Business Profile does, when a website adds value, and how local businesses can use both without promising better rankings.",
  },
];

export const MULTILINGUAL_ARTICLE_SLUGS = Object.keys(LOCALIZED_ARTICLES) as MultilingualArticleSlug[];

export function isMultilingualSlug(slug: string): slug is MultilingualArticleSlug {
  return slug in LOCALIZED_ARTICLES;
}

export function getLocalizedArticle(slug: MultilingualArticleSlug, locale: UiLocale): LocalizedArticleContent {
  return LOCALIZED_ARTICLES[slug][locale];
}

export function blogPath(locale: UiLocale, slug?: string): string {
  const base = locale === DEFAULT_LOCALE ? "/blog" : `/${locale}/blog`;
  return slug ? `${base}/${slug}` : base;
}

export function blogArticleUrl(slug: string, locale: UiLocale = DEFAULT_LOCALE): string {
  return siteUrl(blogPath(locale, slug));
}

export function blogAlternates(slug?: string): Record<string, string> {
  const languages: Record<string, string> = Object.fromEntries(
    UI_LOCALES.map((l) => [l, siteUrl(blogPath(l, slug))]),
  );
  languages["x-default"] = siteUrl(blogPath("en", slug));
  return languages;
}

export function blogArticlesForLocale(locale: UiLocale): BlogArticleSummary[] {
  if (locale === DEFAULT_LOCALE) return BLOG_ARTICLES;
  return MULTILINGUAL_ARTICLE_SLUGS.map((slug) => {
    const base = BLOG_ARTICLES.find((a) => a.slug === slug)!;
    const loc = LOCALIZED_ARTICLES[slug][locale];
    return {
      slug,
      title: loc.title,
      excerpt: loc.deck,
      publishedAt: base.publishedAt,
      readTime: loc.readTime,
      category: loc.category,
      metaDescription: loc.metaDescription,
    };
  });
}
