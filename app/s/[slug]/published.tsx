import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound, permanentRedirect } from "next/navigation";
import { CustomPage } from "@/components/site/CustomPage";
import { SiteStats } from "@/components/site/SiteStats";
import { SiteView } from "@/components/site/SiteView";
import { OWN_ADDRESS_HEADER } from "@/lib/sites/address";
import { getPlace } from "@/lib/places/client";
import type { PageId, SiteContent } from "@/lib/sites/content";
import { isLanguage, LANGUAGES, SITE_TEXT, siteLanguage, type LanguageId, type SiteText } from "@/lib/sites/languages";
import { inSecondLanguage } from "@/lib/sites/translate";
import { pageHtml, pagePath, type PageKey } from "@/lib/sites/pages";
import { loadPublished, publicUrl } from "@/lib/sites/published";
import { jsonForScript, localBusinessJsonLd } from "@/lib/sites/seo";
import { siteUrl } from "@/app/site";
import { directoryPath } from "@/lib/directory/core";
import { listingBySlug } from "@/lib/directory/store";
import { isUiLocale } from "@/lib/i18n/locales";
import { bookable } from "@/lib/tools/booking";
import { TOOLS_TEXT } from "@/lib/tools/site-text";
import { getBookingSetup } from "@/lib/tools/store";

/** The business's page in the directory, in the language closest to the site's, or undefined when it is not listed. */
async function directoryHref(slug: string, language: string): Promise<string | undefined> {
  const listing = await listingBySlug(slug).catch(() => null);
  return listing ? siteUrl(directoryPath(isUiLocale(language) ? language : "en", "b", slug)) : undefined;
}

/**
 * A published customer website, one page of it. Served at
 * {slug}.stacksgpt.com (rewritten here by the middleware), at /services,
 * /about and /contact for the other pages. The listing is read live from
 * Google on each request, as Google's terms require; Google's content is
 * never stored. When Google fails, the site shows the basic details the
 * owner saved when publishing (lib/sites/published.ts).
 */

const pageName = (t: SiteText, page: PageId) => ({ services: t.pageServices, about: t.pageAbout, contact: t.pageContact })[page];

/**
 * Loads the site, or null when it or the page does not exist. With `lang`
 * (the Pro plan's second language), the translated pages and the listing
 * in that language.
 */
async function load(slug: string, page: PageKey, lang?: LanguageId) {
  const data = await loadPublished(decodeURIComponent(slug));
  if (!data) return null;
  const code = data.site.published.content.code;
  if (page !== "home" && (!code || pageHtml(code, page) === null)) return null;
  if (!lang) return { ...data, content: data.site.published.content };
  if (data.site.plan.languages < 2 || data.site.published.content.second?.language !== lang) return null;
  const content = inSecondLanguage(data.site.published.content);
  if (!content) return null;
  // The listing in the second language, only while Google is answering; else the saved details.
  const place = data.place && data.live ? await getPlace(data.site.placeId, lang).catch(() => data.place) : data.place;
  return { ...data, place, content };
}

/** The switch between the main and second language, for the footer. Null without a second language. */
function languageLinks(content: SiteContent, base: string, page: PageKey, lang?: LanguageId) {
  const second = content.second?.language;
  if (!second) return undefined;
  const main = siteLanguage(content);
  return [
    { label: LANGUAGES[main].native, href: pagePath(base, page), current: !lang, lang: main },
    { label: LANGUAGES[second].native, href: pagePath(`${base}/${second}`, page), current: lang === second, lang: second },
  ];
}

/** True when the site shows this language as its second one (Pro). */
export async function isSecondLanguage(slug: string, value: string): Promise<LanguageId | null> {
  if (!isLanguage(value)) return null;
  const data = await loadPublished(decodeURIComponent(slug));
  return data && data.site.plan.languages >= 2 && data.site.published.content.second?.language === value ? value : null;
}

export async function publishedMetadata(slug: string, page: PageKey, lang?: LanguageId): Promise<Metadata> {
  const data = await load(slug, page, lang);
  if (!data?.place) return { title: "Website", robots: { index: false } };

  const { place, site, content } = data;
  const name = [place.name, place.area].filter(Boolean).join(", ");
  const title = (page === "home" ? name : `${pageName(SITE_TEXT[siteLanguage(content)], page)} · ${name}`).slice(0, 70);
  const description = (content.hero.subheadline || content.about.body || content.hero.headline).slice(0, 160);
  const url = publicUrl(site);
  const at = (l?: LanguageId) => pagePath(l ? `${url}/${l}` : url, page);
  const pageUrl = at(lang);
  const second = site.plan.languages >= 2 ? site.published.content.second?.language : undefined;
  const languages = second ? { [siteLanguage(site.published.content)]: at(), [second]: at(second) } : undefined;
  const image = `${url}/og.png?v=${site.published.at.getTime()}`;
  return {
    title: { absolute: title },
    description,
    applicationName: place.name,
    alternates: { canonical: pageUrl, ...(languages ? { languages } : {}) },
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

export async function PublishedPage({ slug, page, enquirySent, lang }: { slug: string; page: PageKey; enquirySent: boolean; lang?: LanguageId }) {
  const data = await load(slug, page, lang);
  if (!data) notFound();
  // Once the owner's own domain works, the StacksGPT address forwards to it.
  if (data.site.domain && !slug.includes(".")) permanentRedirect(pagePath(lang ? `${publicUrl(data.site)}/${lang}` : publicUrl(data.site), page));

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
  const languages = data.site.plan.languages >= 2 ? languageLinks(data.site.published.content, base, page, lang) : undefined;
  const pageBase = lang ? `${base}/${lang}` : base;
  // Free sites' "Made with StacksGPT" badge links to their directory page when listed.
  const bookOn = data.site.plan.bookings && bookable(await getBookingSetup(data.site.id).catch(() => null));
  const book = bookOn ? { href: `${base}/book`, label: TOOLS_TEXT[siteLanguage(data.site.published.content)].bookOnline } : undefined;
  const badgeHref = data.site.plan.badge ? await directoryHref(data.site.slug, siteLanguage(data.site.published.content)) : undefined;
  return (
    <>
      {page === "home" && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonForScript(jsonLd) }} />}
      {data.content.code ? (
        <CustomPage
          place={data.place}
          content={data.content}
          slug={data.site.slug}
          enquirySent={enquirySent}
          page={page}
          link={(p) => pagePath(pageBase, p)}
          badge={data.site.plan.badge}
          badgeHref={badgeHref}
          languages={languages}
          whatsappButton={data.site.plan.whatsappButton}
          book={book}
        />
      ) : (
        <SiteView place={data.place} content={data.site.published.content} category={data.site.published.category} slug={data.site.slug} badge={data.site.plan.badge} badgeHref={badgeHref} />
      )}
      <SiteStats slug={data.site.slug} />
    </>
  );
}
