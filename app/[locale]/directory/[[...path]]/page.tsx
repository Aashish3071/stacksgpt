import { notFound } from "next/navigation";
import { DirectoryPage, directoryMetadata } from "@/components/directory/DirectoryPage";
import { DEFAULT_LOCALE, isUiLocale } from "@/lib/i18n/locales";

export const dynamic = "force-dynamic";

type Params = {
  params: Promise<{ locale: string; path?: string[] }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export async function generateMetadata({ params, searchParams }: Params) {
  const [{ locale, path }, query] = await Promise.all([params, searchParams]);
  if (!isUiLocale(locale) || locale === DEFAULT_LOCALE) return {};
  return directoryMetadata({ locale, segments: path, searchParams: query });
}

export default async function LocalizedDirectory({ params, searchParams }: Params) {
  const [{ locale, path }, query] = await Promise.all([params, searchParams]);
  if (!isUiLocale(locale) || locale === DEFAULT_LOCALE) notFound();
  return <DirectoryPage locale={locale} segments={path} searchParams={query} />;
}
