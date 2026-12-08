import type { Metadata } from "next";
import { notFound } from "next/navigation";
import "@/components/site/fonts";
import "@/components/site/site.css";
import { isPageId } from "@/lib/sites/pages";
import { PublishedPage, publishedMetadata } from "../published";

/** Another page of a published site: /services, /about or /contact (see ../published.tsx). */

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ slug: string; page: string }>; searchParams?: Promise<{ enquiry?: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug, page } = await params;
  if (!isPageId(page)) return { title: "Website", robots: { index: false } };
  return publishedMetadata(slug, page);
}

export default async function PublishedSubpage({ params, searchParams }: Params) {
  const { slug, page } = await params;
  if (!isPageId(page)) notFound();
  return <PublishedPage slug={slug} page={page} enquirySent={(await searchParams)?.enquiry === "sent"} />;
}
