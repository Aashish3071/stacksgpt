import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound, permanentRedirect } from "next/navigation";
import { CustomPage } from "@/components/site/CustomPage";
import { SiteStats } from "@/components/site/SiteStats";
import { SiteView } from "@/components/site/SiteView";
import { OWN_ADDRESS_HEADER } from "@/lib/sites/address";
import type { PageId } from "@/lib/sites/content";
import { SITE_TEXT, siteLanguage, type SiteText } from "@/lib/sites/languages";
import { pageHtml, pagePath, type PageKey } from "@/lib/sites/pages";
import { loadPublished, publicUrl } from "@/lib/sites/published";
import { jsonForScript, localBusinessJsonLd } from "@/lib/sites/seo";

/**
 * A published customer website, one page of it. Served at
 * {slug}.stacksgpt.com (rewritten here by the middleware), at /services,
 * /about and /contact for the other pages. The listing is read live from
 * Google on each request, as Google's terms require; only the place ID is
 * stored.
 */

const pageName = (t: SiteText, page: PageId) => ({ services: t.pageServices, about: t.pageAbout, contact: t.pageContact })[page];

/** Loads the site, or null when it or the page does not exist. */
async function load(slug: string, page: PageKey) {
  const data = await loadPublished(decodeURIComponent(slug));
  if (!data) return null;
  const code = data.site.published.content.code;
  if (page !== "home" && (!code || pageHtml(code, page) === null)) return null;
  return data;
}

export async function publishedMetadata(slug: string, page: PageKey): Promise<Metadata> {
  const data = await load(slug, page);
  if (!data?.place) return { title: "Website", robots: { index: false } };

  const { place, site } = data;
  const content = site.published.content;
  const name = [place.name, place.area].filter(Boolean).join(", ");
  const title = (page === "home" ? name : `${pageName(SITE_TEXT[siteLanguage(content)], page)} · ${name}`).slice(0, 70);
  const description = (content.hero.subheadline || content.about.body || content.hero.headline).slice(0, 160);
  const url = publicUrl(site);
  const pageUrl = page === "home" ? url : `${url}/${page}`;
  const image = `${url}/og.png?v=${site.published.at.getTime()}`;
  return {
    title: { absolute: title },
    description,
    applicationName: place.name,
    alternates: { canonical: pageUrl },
    // Demo listings are not real businesses.
    robots: { index: !place.demo, follow: !place.demo },
    openGraph: {
      type: "website",
      siteName: place.name,
      title,
      description,
      url: pageUrl,
      locale: siteLanguage(content),
      images: [{ url: image, width: 1200, height: 630, alt: place.name }],
    },
    twitter: { card: "summary_large_image", title, description, images: [image] },
    icons: null,
  };
}

export async function PublishedPage({ slug, page, enquirySent }: { slug: string; page: PageKey; enquirySent: boolean }) {
  const data = await load(slug, page);
  if (!data) notFound();
  // Once the owner's own domain works, the StacksGPT address forwards to it.
  if (data.site.domain && !slug.includes(".")) permanentRedirect(page === "home" ? publicUrl(data.site) : `${publicUrl(data.site)}/${page}`);

  if (!data.place) {
    return (
      <main className="sg-down">
        <h1>This website is taking a short break</h1>
        <p>Please try again in a few minutes.</p>
      </main>
    );
  }

  const own = (await headers()).get(OWN_ADDRESS_HEADER) === "1";
  const base = own ? "" : `/s/${slug}`;
  const jsonLd = localBusinessJsonLd(publicUrl(data.site), { site: data.site, place: data.place });
  return (
    <>
      {page === "home" && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonForScript(jsonLd) }} />}
      {data.site.published.content.code ? (
        <CustomPage
          place={data.place}
          content={data.site.published.content}
          slug={data.site.slug}
          enquirySent={enquirySent}
          page={page}
          link={(p) => pagePath(base, p)}
        />
      ) : (
        <SiteView place={data.place} content={data.site.published.content} category={data.site.published.category} slug={data.site.slug} />
      )}
      <SiteStats slug={data.site.slug} />
    </>
  );
}
