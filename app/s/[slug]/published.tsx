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
import { inHomeFrame, pageHtml, pagePath, type PageKey } from "@/lib/sites/pages";
import { loadPublished, publicUrl } from "@/lib/sites/published";
import {
  findLivePage,
  homeDescription,
  homeTitle,
  jsonForScript,
  landingHeading,
  landingJsonLd,
  landingMain,
  landingTitle,
  livePages,
  localBusinessJsonLd,
  SEO_CSS,
  seoPagePath,
  type SeoPageKind,
} from "@/lib/sites/seo";
import { siteUrl } from "@/app/site";
import { directoryPath } from "@/lib/directory/core";
import { listingBySlug } from "@/lib/directory/store";
import { isUiLocale } from "@/lib/i18n/locales";

/** The business's page in the directory, in the language closest to the site's, or undefined when it is not listed. */
async function directoryHref(slug: string, language: string): Promise<string | undefined> {
  const listing = await listingBySlug(slug).catch(() => null);
  return listing ? siteUrl(directoryPath(isUiLocale(language) ? language : "en", "b", slug)) : undefined;
}

/**
 * A published customer website, one page of it. Served at
 * {slug}.stacksgpt.com (rewritten here by the middleware), at /services,
 * /about and /contact for the other pages. The listing is read live from
 * Google on each request, as Google's terms require; only the place ID is
 * stored.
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
  const place = data.place ? await getPlace(data.site.placeId, lang).catch(() => data.place) : null;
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

/** A service or area page (lib/sites/seo.ts): /services/{slug} or /areas/{slug}. */
export type Landing = { kind: SeoPageKind; slug: string };

/** The landing page, when the site's plan includes it and its text is written. */
function landingOf(data: NonNullable<Awaited<ReturnType<typeof load>>>, landing: Landing) {
  if (!data.place || !data.content.code) return null;
  return findLivePage(data.site.published.content.seo, data.site.plan, landing.kind, landing.slug);
}

export async function publishedMetadata(slug: string, page: PageKey, lang?: LanguageId, landing?: Landing): Promise<Metadata> {
  const data = await load(slug, page, lang);
  if (!data?.place) return { title: "Website", robots: { index: false } };

  const { place, site, content } = data;
  const language = siteLanguage(content);
  const url = publicUrl(site);
  const category = site.published.category;
  let title: string;
  let description: string;
  let pageUrl: string;
  let languages: Record<string, string> | undefined;
  if (landing) {
    const found = landingOf(data, landing);
    if (!found) return { title: "Website", robots: { index: false } };
    title = landingTitle(landing.kind, found, place, category, language);
    description = found.summary;
    pageUrl = seoPagePath(url, landing.kind, found.slug);
  } else {
    title = page === "home" ? homeTitle(content, place, category) : `${pageName(SITE_TEXT[language], page)} · ${place.name}`.slice(0, 70);
    // The second language keeps the translated page's own words.
    description = lang ? (content.hero.subheadline || content.about.body || content.hero.headline).slice(0, 160) : homeDescription(content);
    const at = (l?: LanguageId) => pagePath(l ? `${url}/${l}` : url, page);
    pageUrl = at(lang);
    const second = site.plan.languages >= 2 ? site.published.content.second?.language : undefined;
    languages = second ? { [siteLanguage(site.published.content)]: at(), [second]: at(second) } : undefined;
  }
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
      locale: language,
      images: [{ url: image, width: 1200, height: 630, alt: place.name }],
    },
    twitter: { card: "summary_large_image", title, description, images: [image] },
    icons: null,
  };
}

export async function PublishedPage({
  slug,
  page,
  enquirySent,
  lang,
  landing,
}: {
  slug: string;
  page: PageKey;
  enquirySent: boolean;
  lang?: LanguageId;
  landing?: Landing;
}) {
  const data = await load(slug, page, lang);
  if (!data) notFound();
  const found = landing ? landingOf(data, landing) : null;
  if (landing && !found && data.place) notFound();
  // Once the owner's own domain works, the StacksGPT address forwards to it.
  if (data.site.domain && !slug.includes(".")) {
    permanentRedirect(landing ? seoPagePath(publicUrl(data.site), landing.kind, landing.slug) : pagePath(lang ? `${publicUrl(data.site)}/${lang}` : publicUrl(data.site), page));
  }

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
  const url = publicUrl(data.site);
  const seoPages = livePages(data.site.published.content.seo, data.site.plan);
  const language = siteLanguage(data.content);
  const business = localBusinessJsonLd(url, { site: data.site, place: data.place, pages: seoPages });
  const languages = data.site.plan.languages >= 2 && !landing ? languageLinks(data.site.published.content, base, page, lang) : undefined;
  const pageBase = lang ? `${base}/${lang}` : base;
  // Free sites' "Made with StacksGPT" badge links to their directory page when listed.
  const badgeHref = data.site.plan.badge ? await directoryHref(data.site.slug, siteLanguage(data.site.published.content)) : undefined;

  // A service or area page: its own <main> in the home page's frame.
  let content = data.content;
  let jsonLd: unknown[] = [business];
  if (landing && found && content.code) {
    const category = data.site.published.category;
    const heading = landingHeading(landing.kind, found, data.place, category, language);
    const main = landingMain({ kind: landing.kind, page: found, heading, language, base, pages: seoPages });
    const code = content.code;
    content = { ...content, code: { ...code, html: inHomeFrame(code.html, main), css: code.kit ? code.css : SEO_CSS + code.css, pages: [] } };
    jsonLd = [business, ...landingJsonLd(url, { kind: landing.kind, page: found, heading, place: data.place, language })];
  }
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonForScript(jsonLd.length === 1 ? jsonLd[0] : jsonLd) }} />
      {content.code ? (
        <CustomPage
          place={data.place}
          content={content}
          slug={data.site.slug}
          enquirySent={enquirySent}
          page={page}
          current={landing ? (landing.kind === "service" ? "services" : null) : undefined}
          link={(p) => pagePath(pageBase, p)}
          badge={data.site.plan.badge}
          badgeHref={badgeHref}
          languages={languages}
        />
      ) : (
        <SiteView place={data.place} content={data.site.published.content} category={data.site.published.category} slug={data.site.slug} badge={data.site.plan.badge} badgeHref={badgeHref} />
      )}
      <SiteStats slug={data.site.slug} />
    </>
  );
}
