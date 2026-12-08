import type { Metadata } from "next";
import { notFound } from "next/navigation";
import "@/components/site/fonts";
import "@/components/site/site.css";
import { isPageId } from "@/lib/sites/pages";
import { isSecondLanguage, PublishedPage, publishedMetadata } from "../../published";

/** A page of a published site in its second language (Pro): /de/services. See ../../published.tsx. */

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ slug: string; page: string; sub: string }>; searchParams?: Promise<{ enquiry?: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug, page, sub } = await params;
  const lang = isPageId(sub) ? await isSecondLanguage(slug, page) : null;
  if (!lang || !isPageId(sub)) return { title: "Website", robots: { index: false } };
  return publishedMetadata(slug, sub, lang);
}

export default async function PublishedTranslatedPage({ params, searchParams }: Params) {
  const { slug, page, sub } = await params;
  const lang = isPageId(sub) ? await isSecondLanguage(slug, page) : null;
  if (!lang || !isPageId(sub)) notFound();
  return <PublishedPage slug={slug} page={sub} enquirySent={(await searchParams)?.enquiry === "sent"} lang={lang} />;
}
