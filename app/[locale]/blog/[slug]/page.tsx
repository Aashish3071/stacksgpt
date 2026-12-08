import { notFound } from "next/navigation";
import { LocalizedArticleView, localizedArticleMetadata } from "@/components/blog/BlogViews";
import { isMultilingualSlug, MULTILINGUAL_ARTICLE_SLUGS } from "@/lib/blog/articles";
import { DEFAULT_LOCALE, isUiLocale, UI_LOCALES } from "@/lib/i18n/locales";

export const dynamicParams = false;

export function generateStaticParams() {
  return UI_LOCALES.filter((l) => l !== DEFAULT_LOCALE).flatMap((locale) =>
    MULTILINGUAL_ARTICLE_SLUGS.map((slug) => ({ locale, slug })),
  );
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string; slug: string }> }) {
  const { locale, slug } = await params;
  if (!isUiLocale(locale) || locale === DEFAULT_LOCALE || !isMultilingualSlug(slug)) {
    return { title: "Article not found | StacksGPT" };
  }
  return localizedArticleMetadata(slug, locale);
}

export default async function LocalizedBlogArticlePage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  if (!isUiLocale(locale) || locale === DEFAULT_LOCALE || !isMultilingualSlug(slug)) notFound();
  return <LocalizedArticleView slug={slug} locale={locale} />;
}
