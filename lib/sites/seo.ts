import type { Place } from "@/lib/places/types";
import type { Plan } from "@/lib/plans";
import { MAX_SERVICE_PAGES } from "@/lib/plans";
import { CATEGORIES } from "./categories";
import type { CategoryId, SeoPage, SeoSettings, SiteContent } from "./content";
import { fill, SITE_TEXT, siteLanguage, type LanguageId } from "./languages";
import type { Published } from "./store";

/**
 * Search-engine set-up for published sites, done for the owner: the home
 * page's title and description, schema.org data on every page, and the
 * service and area pages (one landing page per service, and per nearby
 * town or neighbourhood the business serves). Pure and client-safe, so it
 * can be tested and the Studio can show the same previews.
 */

/** Makes a site-relative path (our photo proxy) absolute on the site's own address. */
export function absolute(base: string, path: string): string {
  return new URL(path, `${base}/`).href;
}

/* ---------- Words the landing pages add, in each site language ---------- */

type SeoText = { home: string; otherServices: string; areasWeServe: string };

export const SEO_TEXT: Record<LanguageId, SeoText> = {
  en: { home: "Home", otherServices: "Other services", areasWeServe: "Areas we serve" },
  es: { home: "Inicio", otherServices: "Otros servicios", areasWeServe: "Zonas que atendemos" },
  fr: { home: "Accueil", otherServices: "Nos autres services", areasWeServe: "Secteurs desservis" },
  de: { home: "Startseite", otherServices: "Weitere Leistungen", areasWeServe: "Unser Einzugsgebiet" },
  it: { home: "Home", otherServices: "Altri servizi", areasWeServe: "Zone servite" },
  pt: { home: "Início", otherServices: "Outros serviços", areasWeServe: "Áreas atendidas" },
  nl: { home: "Home", otherServices: "Andere diensten", areasWeServe: "Ons werkgebied" },
  pl: { home: "Strona główna", otherServices: "Inne usługi", areasWeServe: "Obsługiwane okolice" },
  tr: { home: "Ana sayfa", otherServices: "Diğer hizmetler", areasWeServe: "Hizmet verdiğimiz bölgeler" },
  ar: { home: "الرئيسية", otherServices: "خدمات أخرى", areasWeServe: "المناطق التي نخدمها" },
  hi: { home: "होम", otherServices: "अन्य सेवाएँ", areasWeServe: "हमारे सेवा क्षेत्र" },
  id: { home: "Beranda", otherServices: "Layanan lainnya", areasWeServe: "Area layanan" },
  ja: { home: "ホーム", otherServices: "その他のサービス", areasWeServe: "対応エリア" },
};

/* ---------- Page names and addresses ---------- */

/** "Teeth Whitening" → "teeth-whitening"; letters of other scripts are kept. */
export function pageSlug(name: string): string {
  return name
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/ß/g, "ss")
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60)
    .replace(/-+$/, "")
    .normalize("NFC");
}

/** Clean, de-duplicated names (one per line or in a list), each with its own address. */
export function seoPagesFrom(names: string[], keep: SeoPage[] = [], max = MAX_SERVICE_PAGES): SeoPage[] {
  const out: SeoPage[] = [];
  const slugs = new Set<string>();
  for (const raw of names) {
    const name = raw.replace(/\s+/g, " ").trim().slice(0, 60);
    let slug = pageSlug(name);
    if (!name || !slug || slugs.has(slug)) continue;
    if (slug === "areas" || slug === "services") slug = `${slug}-1`;
    slugs.add(slug);
    // A page the AI already wrote keeps its text while its name stays the same.
    const old = keep.find((p) => p.name.toLowerCase() === name.toLowerCase());
    out.push({ name, slug, summary: old?.summary ?? "", body: old?.body ?? "" });
    if (out.length >= max) break;
  }
  return out;
}

/** The services the site already lists, as starting names for service pages. */
export function suggestedServices(content: SiteContent): string[] {
  return content.services.items.map((s) => s.name);
}

export type SeoPageKind = "service" | "area";
export const SEO_SEGMENT: Record<SeoPageKind, string> = { service: "services", area: "areas" };

/** A written page is shown; one still waiting for its text is not (thin pages hurt a site). */
export const isWritten = (p: SeoPage) => p.body.trim().length > 0 && p.summary.trim().length > 0;

/** The SEO pages the site's plan allows and that are written, by kind. */
export function livePages(seo: SeoSettings | undefined, plan: Pick<Plan, "servicePages" | "areaPages">): Record<SeoPageKind, SeoPage[]> {
  if (!plan.servicePages) return { service: [], area: [] };
  return {
    service: (seo?.services ?? []).filter(isWritten).slice(0, MAX_SERVICE_PAGES),
    area: (seo?.areas ?? []).filter(isWritten).slice(0, plan.areaPages),
  };
}

export function findLivePage(seo: SeoSettings | undefined, plan: Pick<Plan, "servicePages" | "areaPages">, kind: SeoPageKind, slug: string): SeoPage | null {
  return livePages(seo, plan)[kind].find((p) => p.slug === slug) ?? null;
}

/** Where a landing page lives under the site's base path ("" on its own domain). */
export function seoPagePath(base: string, kind: SeoPageKind, slug: string): string {
  return `${base}/${SEO_SEGMENT[kind]}/${encodeURIComponent(slug)}`;
}

/* ---------- Titles and descriptions ---------- */

/** What the business is, in the site's language when Google has it: "Dentist". */
export function kindLabel(place: Place, category: CategoryId): string {
  return place.primaryTypeLabel || CATEGORIES[category].label;
}

/** The town the business is in, for "Dentist in Leeds". */
export function townOf(place: Place): string | undefined {
  return place.city || place.area || undefined;
}

/** Cuts text to a length at a word boundary, without a dangling separator. */
export function clipTo(text: string, max: number): string {
  const t = text.replace(/\s+/g, " ").trim();
  if (t.length <= max) return t;
  const cut = t.slice(0, max + 1);
  const space = cut.lastIndexOf(" ");
  return (space > max * 0.6 ? cut.slice(0, space) : t.slice(0, max)).replace(/[\s,;:·|–-]+$/, "");
}

/** "Smile Park Dental | Dentist in London", under 60 characters. */
export function defaultTitle(place: Place, category: CategoryId, language: LanguageId): string {
  const town = townOf(place);
  const kind = kindLabel(place, category);
  const what = town ? fill(SITE_TEXT[language].kindIn, { kind, area: town }) : kind;
  const full = `${place.name} | ${what}`;
  return full.length <= 60 ? full : clipTo(place.name, 60);
}

/** The home page's search title: the owner's or the AI's, else made from the listing. */
export function homeTitle(content: SiteContent, place: Place, category: CategoryId): string {
  return clipTo(content.seo?.title || defaultTitle(place, category, siteLanguage(content)), 70);
}

export function homeDescription(content: SiteContent): string {
  return clipTo(content.seo?.description || content.hero.subheadline || content.about.body || content.hero.headline, 160);
}

/** The H1 and title words of a landing page: "Teeth whitening in Leeds", "Dentist in Headingley". */
export function landingHeading(kind: SeoPageKind, page: SeoPage, place: Place, category: CategoryId, language: LanguageId): string {
  const t = SITE_TEXT[language];
  if (kind === "area") return fill(t.kindIn, { kind: kindLabel(place, category), area: page.name });
  const town = townOf(place);
  return town ? fill(t.kindIn, { kind: page.name, area: town }) : page.name;
}

export function landingTitle(kind: SeoPageKind, page: SeoPage, place: Place, category: CategoryId, language: LanguageId): string {
  const heading = landingHeading(kind, page, place, category, language);
  const full = `${heading} | ${place.name}`;
  return full.length <= 60 ? full : clipTo(heading, 60);
}

/* ---------- The landing page itself ---------- */

const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");

const paragraphs = (body: string) =>
  body
    .split(/\n\s*\n|\n/)
    .map((p) => p.trim())
    .filter(Boolean)
    .map((p) => `<p>${esc(p)}</p>`)
    .join("");

/**
 * The <main> of a service or area page. It is put inside the home page's
 * frame (header, footer) and filled like any AI-coded page, so {{tokens}}
 * and <sg-*> parts work here too. Uses the section kit's classes, which
 * kit sites style; .sg-seo gives older sites a readable fallback.
 */
export function landingMain(input: {
  kind: SeoPageKind;
  page: SeoPage;
  heading: string;
  language: LanguageId;
  /** The site's base path for links ("" on its own domain, "/s/{slug}" elsewhere). */
  base: string;
  pages: Record<SeoPageKind, SeoPage[]>;
}): string {
  const { kind, page, heading, language, base, pages } = input;
  const t = SITE_TEXT[language];
  const s = SEO_TEXT[language];
  const parent = kind === "service" ? `<a href="{{page_services_href}}">${esc(t.pageServices)}</a>` : "";
  const list = (k: SeoPageKind, title: string) => {
    const others = pages[k].filter((p) => !(k === kind && p.slug === page.slug));
    if (!others.length) return "";
    const items = others.map((p) => `<li><a class="k-link" href="${esc(seoPagePath(base, k, p.slug))}">${esc(p.name)}</a></li>`).join("");
    return `<div class="sg-seo-links"><h2 class="k-h3">${esc(title)}</h2><ul>${items}</ul></div>`;
  };
  const links = [list("service", kind === "service" ? s.otherServices : t.services), list("area", s.areasWeServe)].filter(Boolean).join("");
  return `<main class="sg-seo">
<section class="k-page-hero" data-part="hero"><div class="k-wrap"><nav class="k-crumbs"><a href="{{page_home_href}}">${esc(s.home)}</a>${parent}<span>${esc(page.name)}</span></nav><h1 class="k-h1">${esc(heading)}</h1><p class="k-lead">${esc(page.summary)}</p><div class="k-actions"><a class="k-btn k-btn-primary" href="{{call_href}}">${esc(t.call)}</a><a class="k-btn k-btn-ghost" href="{{directions_href}}">${esc(t.directions)}</a></div><div class="k-proof"><sg-rating class="k-rating"></sg-rating></div></div></section>
<section class="k-section" data-part="about"><div class="k-wrap"><div class="k-text sg-seo-body">${paragraphs(page.body)}</div></div></section>
${links ? `<section class="k-section is-tint" data-part="services"><div class="k-wrap sg-seo-grid">${links}</div></section>` : ""}
<section class="k-section" data-part="reviews"><div class="k-wrap"><h2 class="k-h2">${esc(t.whatPeopleSay)}</h2><div class="k-reviews"><sg-reviews limit="3"></sg-reviews></div></div></section>
<section class="k-section is-tint" data-part="contact"><div class="k-wrap k-visit"><div class="k-hours"><h2 class="k-h3">${esc(t.openingHours)}</h2><sg-open></sg-open><sg-hours></sg-hours></div><div class="k-form"><h2 class="k-h3">${esc(t.enquiry)}</h2><sg-enquiry></sg-enquiry></div></div></section>
</main>`;
}

/** Fallback styles for landing pages on sites not built from the kit (BASE_CSS has the rest). */
export const SEO_CSS = `
.sg-seo{display:block}
.sg-seo .k-wrap{max-width:1080px;margin:0 auto;padding:0 20px}
.sg-seo>section{padding:48px 0}
.sg-seo .k-crumbs{display:flex;flex-wrap:wrap;gap:.5em;font-size:.9em;opacity:.75}
.sg-seo .k-crumbs>*+*::before{content:"/";margin-right:.5em;opacity:.6}
.sg-seo .k-actions{display:flex;flex-wrap:wrap;gap:12px;margin-top:20px}
.sg-seo .k-visit{display:grid;gap:32px;grid-template-columns:repeat(auto-fit,minmax(280px,1fr))}
`;

/* ---------- schema.org ---------- */

type SiteLike = { published: Published };

/**
 * schema.org data for the business: its type, name, address, phone,
 * location, photos, Google Maps profile, the areas it serves and its
 * services (linked to their pages when they have one).
 */
export function localBusinessJsonLd(
  url: string,
  { site, place, pages }: { site: SiteLike; place: Place; pages?: Record<SeoPageKind, SeoPage[]> },
) {
  const content = site.published.content;
  const phone = content.contact.phone || place.internationalPhone || place.phone;
  const town = townOf(place);
  const served = [...new Set([town, ...(pages?.area ?? []).map((a) => a.name)].filter((a): a is string => Boolean(a)))];
  const servicePages = pages?.service ?? [];
  const services = servicePages.length ? servicePages.map((s) => ({ name: s.name, url: seoPagePath(url, "service", s.slug) })) : content.services.items.map((s) => ({ name: s.name, url: undefined }));
  return {
    "@context": "https://schema.org",
    "@type": CATEGORIES[site.published.category].schemaType,
    "@id": `${url}/#business`,
    name: place.name,
    url,
    description: content.seo?.description || content.hero.subheadline || content.about.body || undefined,
    address: place.address,
    telephone: phone || undefined,
    email: content.contact.email || undefined,
    image: place.photos.slice(0, 3).map((p) => absolute(url, p.url)),
    logo: content.logo?.url,
    geo: place.location ? { "@type": "GeoCoordinates", latitude: place.location.lat, longitude: place.location.lng } : undefined,
    hasMap: place.mapsUrl,
    sameAs: place.mapsUrl ? [place.mapsUrl] : undefined,
    areaServed: served.length ? served.map((name) => ({ "@type": "Place", name })) : undefined,
    hasOfferCatalog: services.length
      ? {
          "@type": "OfferCatalog",
          name: SITE_TEXT[siteLanguage(content)].services,
          itemListElement: services.map((s) => ({ "@type": "Offer", itemOffered: { "@type": "Service", name: s.name, url: s.url } })),
        }
      : undefined,
    inLanguage: siteLanguage(content),
  };
}

/** The extra schema.org data of a landing page: the service itself, and where the page sits. */
export function landingJsonLd(url: string, input: { kind: SeoPageKind; page: SeoPage; heading: string; place: Place; language: LanguageId }) {
  const { kind, page, heading, place, language } = input;
  const pageUrl = seoPagePath(url, kind, page.slug);
  const crumbs = [
    { name: SEO_TEXT[language].home, item: `${url}/` },
    ...(kind === "service" ? [{ name: SITE_TEXT[language].pageServices, item: `${url}/services` }] : []),
    { name: page.name, item: pageUrl },
  ];
  const town = townOf(place);
  return [
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: crumbs.map((c, i) => ({ "@type": "ListItem", position: i + 1, name: c.name, item: c.item })),
    },
    kind === "service"
      ? {
          "@context": "https://schema.org",
          "@type": "Service",
          name: page.name,
          description: page.summary,
          url: pageUrl,
          provider: { "@id": `${url}/#business` },
          areaServed: town ? { "@type": "Place", name: town } : undefined,
        }
      : {
          "@context": "https://schema.org",
          "@type": "WebPage",
          name: heading,
          description: page.summary,
          url: pageUrl,
          about: { "@id": `${url}/#business` },
          spatialCoverage: { "@type": "Place", name: page.name },
        },
  ];
}

/* ---------- Google Business Profile check ---------- */

/** Google's "write a review" link for a listing. */
export function reviewUrl(placeId: string): string {
  return `https://search.google.com/local/writereview?placeid=${encodeURIComponent(placeId)}`;
}

const hostOf = (u: string | undefined) => {
  if (!u) return null;
  try {
    return new URL(/^https?:\/\//i.test(u) ? u : `https://${u}`).hostname.toLowerCase().replace(/^www\./, "");
  } catch {
    return null;
  }
};

export type ProfileCheck = {
  /** Google listing links to this website. */
  websiteLinked: boolean;
  /** The website link on Google, when it points somewhere else. */
  websiteOnGoogle: string | null;
  hours: boolean;
  photos: number;
  reviews: number;
  rating: number | null;
  description: boolean;
};

/**
 * What the business's Google profile is missing for local search, read
 * live from the listing. Without API access to the owner's profile, this
 * is a check with steps, not a sync.
 */
export function profileCheck(place: Place, siteUrl: string | null): ProfileCheck {
  const ours = hostOf(siteUrl ?? undefined);
  const theirs = hostOf(place.website);
  return {
    websiteLinked: Boolean(ours && theirs && ours === theirs),
    websiteOnGoogle: place.website ?? null,
    hours: Boolean(place.hours?.lines.length),
    photos: place.photos.length,
    reviews: place.ratingCount ?? 0,
    rating: place.rating ?? null,
    description: Boolean(place.summary),
  };
}

/** For a <script type="application/ld+json">: JSON that cannot close the tag. */
export function jsonForScript(value: unknown): string {
  return JSON.stringify(value).replace(/</g, "\\u003c");
}
