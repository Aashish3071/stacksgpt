import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";
import "@fontsource-variable/inter/opsz.css";
import "@fontsource-variable/source-serif-4/opsz.css";
import "@/components/site/site.css";
import { SiteView } from "@/components/site/SiteView";
import { getPlace, PlacesUnavailableError } from "@/lib/places/client";
import { siteAddress, slugProblem } from "@/lib/sites/address";
import { siteLanguage } from "@/lib/sites/languages";
import { getPublishedSite } from "@/lib/sites/store";

/**
 * A published customer website. Served at {slug}.stacksgpt.com (rewritten
 * here by the middleware). The listing is read live from Google on each
 * request, as Google's terms require; only the place ID is stored.
 */

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ slug: string }> };

const load = cache(async (slug: string) => {
  if (slugProblem(slug)) return null;
  const site = await getPublishedSite(slug);
  if (!site) return null;
  try {
    const place = await getPlace(site.placeId, siteLanguage(site.published.content));
    return place ? { site, place } : null;
  } catch (error) {
    if (error instanceof PlacesUnavailableError) return { site, place: null };
    throw error;
  }
});

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const data = await load(slug);
  if (!data?.place) return { title: "Website", robots: { index: false } };

  const { place, site } = data;
  const title = [place.name, place.area].filter(Boolean).join(", ").slice(0, 70);
  const description = (site.published.content.hero.subheadline || site.published.content.about.body).slice(0, 160);
  const url = siteAddress(slug);
  return {
    title: { absolute: title },
    description,
    applicationName: place.name,
    alternates: { canonical: url },
    // Demo listings are not real businesses.
    robots: { index: !place.demo, follow: !place.demo },
    openGraph: {
      type: "website",
      siteName: place.name,
      title,
      description,
      url,
      locale: siteLanguage(site.published.content),
      images: place.photos[0] ? [{ url: place.photos[0].url }] : [],
    },
    twitter: { card: "summary", title, description },
    icons: null,
  };
}

export default async function PublishedSite({ params }: Params) {
  const { slug } = await params;
  const data = await load(slug);
  if (!data) notFound();

  if (!data.place) {
    return (
      <main className="sg-down">
        <h1>This website is taking a short break</h1>
        <p>Please try again in a few minutes.</p>
      </main>
    );
  }

  return <SiteView place={data.place} content={data.site.published.content} category={data.site.published.category} slug={slug} />;
}
