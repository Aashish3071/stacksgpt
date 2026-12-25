/* eslint-disable @next/next/no-img-element -- site pictures are already sized in our Blob store */
import "@/app/directory/directory.css";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SITE_NAME, siteUrl } from "@/app/site";
import { MarketingFooter, MarketingHeader } from "@/components/marketing/Shell";
import { DirectoryVisit } from "./DirectoryVisit";
import {
  categorySegment,
  countryName,
  directoryAlternates,
  directoryPath,
  isLaunchCity,
  LAUNCH_CATEGORIES,
  launchCityName,
  MIN_INDEXED,
  parseDirectoryPath,
  withLaunchCities,
  type DirectoryRoute,
} from "@/lib/directory/core";
import { DIRECTORY, fillIn, type DirectoryMessages } from "@/lib/directory/messages";
import {
  cityListings,
  directoryCities,
  latestListings,
  listingBySlug,
  searchListings,
  type Listing,
} from "@/lib/directory/store";
import { MESSAGES } from "@/lib/i18n/messages";
import { plural } from "@/lib/i18n/builder";
import { DEFAULT_LOCALE, isUiLocale, localeDir, type UiLocale } from "@/lib/i18n/locales";
import { CATEGORIES } from "@/lib/sites/categories";
import type { CategoryId } from "@/lib/sites/content";
import { digits, directionsUrl, splitHours, whatsappNumber } from "@/lib/sites/live";
import { loadPublished } from "@/lib/sites/published";
import { jsonForScript } from "@/lib/sites/seo";
import { BuilderLink } from "@/components/marketing/BuilderLink";

/**
 * The public business directory, in every language of our own pages.
 * app/directory and app/[locale]/directory both render this.
 */

type Props = { locale: UiLocale; segments?: string[]; searchParams?: Record<string, string | string[] | undefined> };

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

function withBrand(title: string): string {
  const full = `${title} | ${SITE_NAME}`;
  return full.length <= 60 ? full : title;
}

/** City and category pages: what is on them and whether search engines may index them. */
async function cityData(route: Extract<DirectoryRoute, { kind: "city" | "category" }>) {
  const items = await cityListings(route.country, route.city, route.kind === "category" ? route.category : undefined);
  const city = items[0]?.city ?? launchCityName(route.country, route.city) ?? route.city;
  return { items, city };
}

export async function directoryMetadata({ locale, segments, searchParams }: Props): Promise<Metadata> {
  const route = parseDirectoryPath(segments);
  if (!route) return {};
  const t = DIRECTORY[locale];
  const path = (...s: string[]) => ({ canonical: siteUrl(directoryPath(locale, ...s)), languages: absolute(directoryAlternates(...s)) });
  const og = (title: string, description: string, url: string) => ({
    openGraph: { type: "website" as const, siteName: SITE_NAME, title, description, url, images: [{ url: "/images/stacksgpt-mark-v4.jpg", alt: SITE_NAME }] },
  });

  switch (route.kind) {
    case "home": {
      const searching = Boolean(one(searchParams?.q).trim());
      const total = (await safe(() => directoryCities(), [])).reduce((n, c) => n + c.n, 0);
      const alternates = path();
      return {
        title: t.homeTitle,
        description: t.homeDescription,
        alternates,
        // Search results, and the front page until it lists a few businesses, stay out of Google.
        robots: searching || total < MIN_INDEXED ? { index: false, follow: true } : undefined,
        ...og(t.homeTitle, t.homeDescription, alternates.canonical),
      };
    }
    case "country": {
      const cities = await safe(() => directoryCities(route.country), []);
      const total = cities.reduce((n, c) => n + c.n, 0);
      const country = countryName(route.country, locale);
      const title = withBrand(fillIn(t.countryTitle, { country }));
      const description = fillIn(t.countryDescription, { country });
      const alternates = path(route.country);
      return { title, description, alternates, robots: total >= MIN_INDEXED ? undefined : { index: false, follow: true }, ...og(title, description, alternates.canonical) };
    }
    case "city":
    case "category": {
      const { items, city } = await safe(() => cityData(route), { items: [] as Listing[], city: route.city });
      const country = countryName(route.country, locale);
      const segs = route.kind === "city" ? [route.country, route.city] : [route.country, route.city, categorySegment(route.category)];
      const title =
        route.kind === "city"
          ? withBrand(fillIn(t.cityTitle, { city }))
          : withBrand(fillIn(t.categoryTitle, { category: t.categories[route.category], city }));
      const description =
        route.kind === "city"
          ? fillIn(t.cityDescription, { city, country })
          : fillIn(t.categoryDescription, { category: t.categories[route.category], city, country });
      const alternates = path(...segs);
      return { title, description, alternates, robots: items.length >= MIN_INDEXED ? undefined : { index: false, follow: true }, ...og(title, description, alternates.canonical) };
    }
    case "business": {
      const item = await safe(() => listingBySlug(route.slug), null);
      if (!item) return { title: t.homeTitle, robots: { index: false } };
      const title = withBrand(`${item.name}, ${item.city}`);
      const description = item.summary || fillIn(t.cityLead, { city: item.city, country: countryName(item.country, locale) });
      // One address for search engines: the copy in the language closest to the site's own.
      const canonicalLocale = businessLocale(item);
      return {
        title,
        description,
        alternates: { canonical: siteUrl(directoryPath(canonicalLocale, "b", item.slug)) },
        ...og(title, description, siteUrl(directoryPath(locale, "b", item.slug))),
      };
    }
  }
}

export async function DirectoryPage({ locale, segments, searchParams }: Props) {
  const route = parseDirectoryPath(segments);
  if (!route) notFound();
  const t = DIRECTORY[locale];
  const localeHref = (l: UiLocale) => directoryPath(l, ...(segments ?? []));

  let body: React.ReactNode;
  switch (route.kind) {
    case "home":
      body = <Home locale={locale} t={t} q={one(searchParams?.q).trim().slice(0, 80)} />;
      break;
    case "country":
      body = <Country locale={locale} t={t} country={route.country} />;
      break;
    case "city":
    case "category":
      body = <City locale={locale} t={t} route={route} />;
      break;
    case "business":
      body = <Business locale={locale} t={t} slug={route.slug} enquiry={one(searchParams?.enquiry)} />;
      break;
  }

  return (
    <div className="builder-landing dir">
      <MarketingHeader locale={locale} localeHref={localeHref} />
      <main className="wrap dir-main" lang={locale} dir={localeDir(locale)}>
        {body}
        <OwnerCall t={t} />
      </main>
      <MarketingFooter locale={locale} localeHref={localeHref} />
    </div>
  );
}

/* ---------- Pages ---------- */

async function Home({ locale, t, q }: { locale: UiLocale; t: DirectoryMessages; q: string }) {
  const [cities, latest, results] = await Promise.all([
    safe(() => directoryCities(), []).then((c) => withLaunchCities(c)),
    q ? Promise.resolve([] as Listing[]) : safe(() => latestListings(), []),
    q ? safe(() => searchListings(q), []) : Promise.resolve(null),
  ]);
  const countries = [...new Set(cities.map((c) => c.country))].sort((a, b) => countryName(a, locale).localeCompare(countryName(b, locale), locale));

  return (
    <>
      <header className="dir-hero">
        <h1>{t.homeHeading}</h1>
        <p className="lead">{t.homeLead}</p>
        <SearchBox locale={locale} t={t} q={q} />
      </header>

      {results ? (
        <section className="dir-section">
          <h2>{fillIn(t.results, { q })}</h2>
          {results.length ? <Cards items={results} locale={locale} t={t} /> : <p className="dir-empty">{t.noResults}</p>}
        </section>
      ) : (
        <>
          {cities.length > 0 && (
            <section className="dir-section">
              <h2>{t.cities}</h2>
              <ul className="dir-chips">
                {cities.slice(0, 40).map((c) => (
                  <li key={`${c.country}/${c.citySlug}`}>
                    <Link href={directoryPath(locale, c.country, c.citySlug)}>
                      {c.city} {c.n > 0 && <span className="dir-count">{c.n}</span>}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
          {countries.length > 0 && (
            <section className="dir-section">
              <h2>{t.countries}</h2>
              <ul className="dir-chips">
                {countries.map((c) => (
                  <li key={c}>
                    <Link href={directoryPath(locale, c)}>{countryName(c, locale)}</Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
          <section className="dir-section">
            <h2>{t.latest}</h2>
            {latest.length ? <Cards items={latest} locale={locale} t={t} /> : <p className="dir-empty">{t.empty}</p>}
          </section>
        </>
      )}
    </>
  );
}

async function Country({ locale, t, country }: { locale: UiLocale; t: DirectoryMessages; country: string }) {
  const cities = withLaunchCities(await safe(() => directoryCities(country), []), country);
  const name = countryName(country, locale);
  return (
    <>
      <Crumbs locale={locale} t={t} trail={[{ label: name }]} />
      <header className="dir-hero is-small">
        <h1>{fillIn(t.countryTitle, { country: name })}</h1>
        <SearchBox locale={locale} t={t} q="" />
      </header>
      <section className="dir-section">
        <h2>{t.cities}</h2>
        {cities.length ? (
          <ul className="dir-chips">
            {cities.map((c) => (
              <li key={c.citySlug}>
                <Link href={directoryPath(locale, country, c.citySlug)}>
                  {c.city} {c.n > 0 && <span className="dir-count">{c.n}</span>}
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="dir-empty">{t.empty}</p>
        )}
      </section>
    </>
  );
}

async function City({ locale, t, route }: { locale: UiLocale; t: DirectoryMessages; route: Extract<DirectoryRoute, { kind: "city" | "category" }> }) {
  // Every business in the city, so the type filter can show what exists.
  const all = await safe(() => cityListings(route.country, route.city), []);
  const launch = isLaunchCity(route.country, route.city);
  if (!all.length && route.kind === "city" && !launch) notFound();
  const category = route.kind === "category" ? route.category : null;
  const items = category ? all.filter((l) => l.category === category) : all;
  const city = all[0]?.city ?? launchCityName(route.country, route.city) ?? route.city;
  const country = countryName(route.country, locale);
  const counted = countBy(all.map((l) => l.category));
  // Launch cities also offer the launch industries before anyone there has published.
  const kinds: [CategoryId, number][] = launch
    ? [...counted, ...LAUNCH_CATEGORIES.filter((id) => !counted.some(([k]) => k === id)).map((id) => [id, 0] as [CategoryId, number])]
    : counted;
  const heading = category ? fillIn(t.categoryTitle, { category: t.categories[category], city }) : fillIn(t.cityTitle, { city });
  const here = siteUrl(directoryPath(locale, route.country, route.city, ...(category ? [categorySegment(category)] : [])));

  const crumbs = [
    { label: country, href: directoryPath(locale, route.country) },
    category ? { label: city, href: directoryPath(locale, route.country, route.city) } : { label: city },
    ...(category ? [{ label: t.categories[category] }] : []),
  ];

  return (
    <>
      <Crumbs locale={locale} t={t} trail={crumbs} />
      <header className="dir-hero is-small">
        <h1>{heading}</h1>
        <p className="lead">
          {plural(locale, items.length, t.businesses)} · {fillIn(t.cityLead, { city, country })}
        </p>
      </header>
      {kinds.length > 1 && (
        <nav className="dir-kinds" aria-label={t.kinds}>
          <Link href={directoryPath(locale, route.country, route.city)} aria-current={category ? undefined : "page"}>
            {t.all} <span className="dir-count">{all.length}</span>
          </Link>
          {kinds.map(([id, n]) => (
            <Link key={id} href={directoryPath(locale, route.country, route.city, categorySegment(id))} aria-current={id === category ? "page" : undefined}>
              {t.categories[id]} {n > 0 && <span className="dir-count">{n}</span>}
            </Link>
          ))}
        </nav>
      )}
      <section className="dir-section">
        {items.length ? <Cards items={items} locale={locale} t={t} /> : <p className="dir-empty">{t.empty}</p>}
      </section>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: jsonForScript({
            "@context": "https://schema.org",
            "@type": "ItemList",
            name: heading,
            url: here,
            numberOfItems: items.length,
            itemListElement: items.map((l, i) => ({ "@type": "ListItem", position: i + 1, url: siteUrl(directoryPath(locale, "b", l.slug)), name: l.name })),
          }),
        }}
      />
      <BreadcrumbJsonLd locale={locale} t={t} trail={crumbs} />
    </>
  );
}

async function Business({ locale, t, slug, enquiry }: { locale: UiLocale; t: DirectoryMessages; slug: string; enquiry: string }) {
  const item = await safe(() => listingBySlug(slug), null);
  if (!item) notFound();
  // Phone, hours and rating are Google's: shown live, never stored.
  const live = await safe(() => loadPublished(item.slug), null);
  const place = live?.place ?? null;
  const contact = live?.site.published.content.contact;
  const phone = contact?.phone || place?.internationalPhone || place?.phone || "";
  const whatsapp = contact ? whatsappNumber(contact.whatsapp, place?.phone) : undefined;
  const country = countryName(item.country, locale);
  const crumbs = [
    { label: country, href: directoryPath(locale, item.country) },
    { label: item.city, href: directoryPath(locale, item.country, item.citySlug) },
    { label: item.name },
  ];
  const others = (await safe(() => cityListings(item.country, item.citySlug, item.category), [])).filter((l) => l.slug !== item.slug).slice(0, 6);
  const ref = (url: string) => `${url}${url.includes("?") ? "&" : "?"}ref=directory`;

  return (
    <>
      <Crumbs locale={locale} t={t} trail={crumbs} />
      <DirectoryVisit slug={item.slug} />
      <article className="dir-biz">
        <div className="dir-biz-main">
          {item.photo && <img className="dir-biz-photo" src={item.photo} alt="" />}
          <p className="dir-kicker">
            <Link href={directoryPath(locale, item.country, item.citySlug, categorySegment(item.category))}>{t.categories[item.category]}</Link>
            {" · "}
            {[item.area, item.city].filter(Boolean).join(", ")}
          </p>
          <h1>{item.name}</h1>
          {item.summary && <p className="lead">{item.summary}</p>}
          <div className="dir-actions">
            <a className="dir-btn is-primary" href={ref(item.url)} rel="noopener">
              {t.website}
            </a>
            {phone && (
              <a className="dir-btn" href={`tel:${digits(phone)}`}>
                {t.call} {phone}
              </a>
            )}
            {whatsapp && (
              <a className="dir-btn" href={`https://wa.me/${whatsapp}`} rel="noopener">
                {t.whatsapp}
              </a>
            )}
            {place && !place.demo && (
              <a className="dir-btn" href={directionsUrl(place)} rel="noopener">
                {t.directions}
              </a>
            )}
          </div>

          {place && (place.hours?.lines.length || place.rating) ? (
            <section className="dir-facts">
              {place.rating ? (
                <p className="dir-rating">
                  {place.rating.toFixed(1)} ★ <span>{fillIn(t.reviews, { n: place.ratingCount ?? 0 })}</span>
                </p>
              ) : null}
              {place.hours?.lines.length ? (
                <>
                  <h2>
                    {t.hours}
                    {place.hours.openNow != null && <span className={`dir-open ${place.hours.openNow ? "is-open" : ""}`}>{place.hours.openNow ? t.openNow : t.closedNow}</span>}
                  </h2>
                  <dl className="dir-hours">
                    {place.hours.lines.map((line) => {
                      const [day, hours] = splitHours(line);
                      return (
                        <div key={line}>
                          <dt>{day}</dt>
                          <dd>{hours}</dd>
                        </div>
                      );
                    })}
                  </dl>
                </>
              ) : null}
              <p className="dir-source">{t.fromGoogle}</p>
            </section>
          ) : null}
          <p className="dir-source">
            <a href={`/report?site=${encodeURIComponent(item.slug)}`} rel="nofollow">
              {MESSAGES[locale].common.report}
            </a>
          </p>
        </div>

        <aside className="dir-enquiry" id="enquiry">
          <h2>{t.enquiry}</h2>
          {enquiry === "sent" ? (
            <p className="dir-sent" role="status">
              {t.sent}
            </p>
          ) : (
            <form method="post" action="/api/enquiry">
              <p>{t.enquiryLead}</p>
              {enquiry === "error" && (
                <p className="dir-error" role="alert">
                  {t.error}
                </p>
              )}
              <input type="hidden" name="s" value={item.slug} />
              <label>
                <span>{t.yourName}</span>
                <input name="name" required maxLength={80} autoComplete="name" />
              </label>
              <label>
                <span>{t.yourContact}</span>
                <input name="contact" required maxLength={120} autoComplete="email" />
              </label>
              <label>
                <span>{t.yourMessage}</span>
                <textarea name="message" required maxLength={2000} rows={4} />
              </label>
              <div className="dir-hp" aria-hidden="true">
                <input name="website" tabIndex={-1} autoComplete="off" />
              </div>
              <button type="submit" className="dir-btn is-primary">
                {t.send}
              </button>
            </form>
          )}
        </aside>
      </article>

      {others.length > 0 && (
        <section className="dir-section">
          <h2>{fillIn(t.more, { category: midSentence(t.categories[item.category], locale), city: item.city })}</h2>
          <Cards items={others} locale={locale} t={t} />
        </section>
      )}

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: jsonForScript({
            "@context": "https://schema.org",
            "@type": CATEGORIES[item.category].schemaType,
            name: item.name,
            url: item.url,
            description: item.summary || undefined,
            image: item.photo || undefined,
            telephone: phone || undefined,
            address: {
              "@type": "PostalAddress",
              addressLocality: item.city,
              addressCountry: item.country.toUpperCase(),
            },
          }),
        }}
      />
      <BreadcrumbJsonLd locale={locale} t={t} trail={crumbs} />
    </>
  );
}

/* ---------- Pieces ---------- */

function SearchBox({ locale, t, q }: { locale: UiLocale; t: DirectoryMessages; q: string }) {
  return (
    <form className="dir-search" action={directoryPath(locale)} role="search">
      <label className="sr-only" htmlFor="dir-q">
        {t.searchLabel}
      </label>
      <input id="dir-q" name="q" type="search" defaultValue={q} placeholder={t.searchPlaceholder} maxLength={80} />
      <button type="submit">{t.search}</button>
    </form>
  );
}

function Cards({ items, locale, t }: { items: Listing[]; locale: UiLocale; t: DirectoryMessages }) {
  return (
    <ul className="dir-cards">
      {items.map((l) => (
        <li key={l.slug} className="dir-card">
          <Link href={directoryPath(locale, "b", l.slug)}>
            {l.photo ? <img src={l.photo} alt="" loading="lazy" /> : <span className="dir-card-blank" aria-hidden="true">{l.name.slice(0, 1)}</span>}
            <span className="dir-card-text">
              <span className="dir-card-kind">
                {t.categories[l.category]} · {l.area || l.city}
              </span>
              <strong>{l.name}</strong>
              {l.summary && <span className="dir-card-line">{l.summary}</span>}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

type Crumb = { label: string; href?: string };

function Crumbs({ locale, t, trail }: { locale: UiLocale; t: DirectoryMessages; trail: Crumb[] }) {
  return (
    <nav className="dir-crumbs" aria-label="Breadcrumb">
      <Link href={directoryPath(locale)}>{t.directory}</Link>
      {trail.map((c) => (
        <span key={c.label}>
          {" / "}
          {c.href ? <Link href={c.href}>{c.label}</Link> : <span aria-current="page">{c.label}</span>}
        </span>
      ))}
    </nav>
  );
}

function BreadcrumbJsonLd({ locale, t, trail }: { locale: UiLocale; t: DirectoryMessages; trail: Crumb[] }) {
  const items = [{ label: t.directory, href: directoryPath(locale) }, ...trail.filter((c) => c.href)];
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        __html: jsonForScript({
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: items.map((c, i) => ({ "@type": "ListItem", position: i + 1, name: c.label, item: siteUrl(c.href!) })),
        }),
      }}
    />
  );
}

function OwnerCall({ t }: { t: DirectoryMessages }) {
  return (
    <aside className="dir-owner">
      <div>
        <h2>{t.ownerTitle}</h2>
        <p>{t.ownerLead}</p>
      </div>
      <BuilderLink className="dir-btn is-light" href="/studio/new">
        {t.ownerCta}
      </BuilderLink>
    </aside>
  );
}

/* ---------- Helpers ---------- */

/** "Dentists" inside a sentence: "More dentists in London". German keeps its capital nouns. */
function midSentence(label: string, locale: UiLocale): string {
  return locale === "de" ? label : label.charAt(0).toLocaleLowerCase(locale) + label.slice(1);
}

function countBy(ids: CategoryId[]): [CategoryId, number][] {
  const counts = new Map<CategoryId, number>();
  for (const id of ids) counts.set(id, (counts.get(id) ?? 0) + 1);
  return [...counts].sort((a, b) => b[1] - a[1]);
}

function absolute(languages: Record<string, string>): Record<string, string> {
  return Object.fromEntries(Object.entries(languages).map(([l, p]) => [l, siteUrl(p)]));
}

/** The directory language closest to the site's own language, for a business page's canonical address. */
function businessLocale(item: Listing): UiLocale {
  return isUiLocale(item.language) ? item.language : DEFAULT_LOCALE;
}

/** The directory stays up when the database or Google is briefly unreachable. */
async function safe<T>(load: () => Promise<T>, fallback: T): Promise<T> {
  try {
    return await load();
  } catch (error) {
    console.error("[directory]", error);
    return fallback;
  }
}
