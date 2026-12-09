import type { Metadata } from "next";
import { notFound } from "next/navigation";
import "@/components/site/fonts";
import "@/components/site/site.css";
import { isPageId } from "@/lib/sites/pages";
import type { SeoPageKind } from "@/lib/sites/seo";
import { isSecondLanguage, PublishedPage, publishedMetadata, type Landing } from "../../published";

/**
 * Two kinds of address with two parts (see ../../published.tsx):
 * a service or area page, /services/teeth-whitening or /areas/headingley
 * (lib/sites/seo.ts), and a page in the site's second language (Pro),
 * /de/services.
 */

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ slug: string; page: string; sub: string }>; searchParams?: Promise<{ enquiry?: string }> };

const KINDS: Record<string, SeoPageKind> = { services: "service", areas: "area" };

function landingFrom(page: string, sub: string): Landing | null {
  const kind = KINDS[page];
  if (!kind) return null;
  let slug = sub;
  try {
    slug = decodeURIComponent(sub);
  } catch {
    return null;
  }
  return { kind, slug: slug.normalize("NFC") };
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug, page, sub } = await params;
  const landing = landingFrom(page, sub);
  if (landing) return publishedMetadata(slug, "home", undefined, landing);
  const lang = isPageId(sub) ? await isSecondLanguage(slug, page) : null;
  if (!lang || !isPageId(sub)) return { title: "Website", robots: { index: false } };
  return publishedMetadata(slug, sub, lang);
}

export default async function PublishedTwoPartPage({ params, searchParams }: Params) {
  const { slug, page, sub } = await params;
  const enquirySent = (await searchParams)?.enquiry === "sent";
  const landing = landingFrom(page, sub);
  if (landing) return <PublishedPage slug={slug} page="home" enquirySent={enquirySent} landing={landing} />;
  const lang = isPageId(sub) ? await isSecondLanguage(slug, page) : null;
  if (!lang || !isPageId(sub)) notFound();
  return <PublishedPage slug={slug} page={sub} enquirySent={enquirySent} lang={lang} />;
}
