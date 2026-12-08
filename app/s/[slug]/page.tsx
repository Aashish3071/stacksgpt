import type { Metadata } from "next";
import "@/components/site/fonts";
import "@/components/site/site.css";
import { PublishedPage, publishedMetadata } from "./published";

/** A published site's home page (see published.tsx). */

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ slug: string }>; searchParams?: Promise<{ enquiry?: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  return publishedMetadata((await params).slug, "home");
}

export default async function PublishedSite({ params, searchParams }: Params) {
  const { slug } = await params;
  return <PublishedPage slug={slug} page="home" enquirySent={(await searchParams)?.enquiry === "sent"} />;
}
