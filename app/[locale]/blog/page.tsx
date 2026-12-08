import { notFound } from "next/navigation";
import { BlogIndexView, blogIndexMetadata } from "@/components/blog/BlogViews";
import { DEFAULT_LOCALE, isUiLocale, UI_LOCALES } from "@/lib/i18n/locales";

export const dynamicParams = false;

export function generateStaticParams() {
  return UI_LOCALES.filter((l) => l !== DEFAULT_LOCALE).map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isUiLocale(locale) || locale === DEFAULT_LOCALE) return {};
  return blogIndexMetadata(locale);
}

export default async function LocalizedBlogPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isUiLocale(locale) || locale === DEFAULT_LOCALE) notFound();
  return <BlogIndexView locale={locale} />;
}
