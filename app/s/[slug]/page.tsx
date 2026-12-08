import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import "@/components/site/fonts";
import "@/components/site/site.css";
import { SiteStats } from "@/components/site/SiteStats";
import { CustomPage } from "@/components/site/CustomPage";
import { SiteView } from "@/components/site/SiteView";
import { siteLanguage } from "@/lib/sites/languages";
import { loadPublished, publicUrl } from "@/lib/sites/published";
import { jsonForScript, localBusinessJsonLd } from "@/lib/sites/seo";

/**
 * A published customer website. Served at {slug}.stacksgpt.com (rewritten
 * here by the middleware). The listing is read live from Google on each
 * request, as Google's terms require; only the place ID is stored.
 */

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ slug: string }>; searchParams?: Promise<{ enquiry?: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const data = await loadPublished(decodeURIComponent(slug));
  if (!data?.place) return { title: "Website", robots: { index: false } };

  const { place, site } = data;
  const content = site.published.content;
  const title = [place.name, place.area].filter(Boolean).join(", ").slice(0, 70);
  const description = (content.hero.subheadline || content.about.body || content.hero.headline).slice(0, 160);
  const url = publicUrl(site);
  const image = `${url}/og.png?v=${site.published.at.getTime()}`;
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
      locale: siteLanguage(content),
      images: [{ url: image, width: 1200, height: 630, alt: place.name }],
    },
    twitter: { card: "summary_large_image", title, description, images: [image] },
    icons: null,
  };
}

export default async function PublishedSite({ params, searchParams }: Params) {
  const { slug } = await params;
  const enquirySent = (await searchParams)?.enquiry === "sent";
  const data = await loadPublished(decodeURIComponent(slug));
  if (!data) notFound();
  // Once the owner's own domain works, the StacksGPT address forwards to it.
  if (data.site.domain && !slug.includes(".")) permanentRedirect(publicUrl(data.site));

  if (!data.place) {
    return (
      <main className="sg-down">
        <h1>This website is taking a short break</h1>
        <p>Please try again in a few minutes.</p>
      </main>
    );
  }

  const jsonLd = localBusinessJsonLd(publicUrl(data.site), { site: data.site, place: data.place });
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonForScript(jsonLd) }} />
      {data.site.published.content.code ? (
        <CustomPage place={data.place} content={data.site.published.content} slug={data.site.slug} enquirySent={enquirySent} />
      ) : (
        <SiteView place={data.place} content={data.site.published.content} category={data.site.published.category} slug={data.site.slug} />
      )}
      <SiteStats slug={data.site.slug} />
    </>
  );
}
