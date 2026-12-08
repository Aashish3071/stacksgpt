import type { Metadata } from "next";
import { notFound } from "next/navigation";
import "@/components/site/fonts";
import "@/components/site/site.css";
import { isPageId } from "@/lib/sites/pages";
import { isSecondLanguage, PublishedPage, publishedMetadata } from "../published";

/**
 * Another page of a published site: /services, /about or /contact, or the
 * home page in the site's second language, /de (Pro). See ../published.tsx.
 */

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ slug: string; page: string }>; searchParams?: Promise<{ enquiry?: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug, page } = await params;
  if (isPageId(page)) return publishedMetadata(slug, page);
  const lang = await isSecondLanguage(slug, page);
  if (lang) return publishedMetadata(slug, "home", lang);
  return { title: "Website", robots: { index: false } };
}

export default async function PublishedSubpage({ params, searchParams }: Params) {
  const { slug, page } = await params;
  const enquirySent = (await searchParams)?.enquiry === "sent";
  if (isPageId(page)) return <PublishedPage slug={slug} page={page} enquirySent={enquirySent} />;
  const lang = await isSecondLanguage(slug, page);
  if (!lang) notFound();
  return <PublishedPage slug={slug} page="home" enquirySent={enquirySent} lang={lang} />;
}
