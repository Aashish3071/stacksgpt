import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { MarketingFooter, MarketingHeader } from "@/components/marketing/Shell";
import { siteUrl, SITE_NAME } from "@/app/site";
import { landingPath, LOCALE_PARAM, UI_LOCALES, type UiLocale } from "@/lib/i18n/locales";
import { currencyFor, PRICES } from "@/lib/plans";
import {
  GROWTH,
  growthAlternates,
  growthPath,
  isCompetitor,
  isIndustry,
  isTool,
  COMPETITOR_SLUGS,
  INDUSTRY_SLUGS,
  type Cell,
  type GrowthCopy,
  type Section,
} from "@/lib/growth";
import { LocalSeoCheck } from "./LocalSeoCheck";
import "@/app/growth.css";

const OG_LOCALE: Record<UiLocale, string> = {
  en: "en_US",
  de: "de_DE",
  fr: "fr_FR",
  es: "es_ES",
  it: "it_IT",
  nl: "nl_NL",
  pt: "pt_PT",
  pl: "pl_PL",
};

type Props = { locale: UiLocale; section: Section; slug?: string };

function seoOf({ locale, section, slug }: Props): { title: string; description: string } | null {
  const g = GROWTH[locale];
  if (!slug) return section === "for" ? g.ui.industriesHub : section === "alternatives" ? g.ui.alternativesHub : g.ui.toolsHub;
  if (section === "for" && isIndustry(slug)) return g.industries[slug];
  if (section === "alternatives" && isCompetitor(slug)) return g.competitors[slug];
  if (section === "tools" && isTool(slug)) return g.tool;
  return null;
}

export function growthMetadata(props: Props): Metadata {
  const seo = seoOf(props);
  if (!seo) return { title: "Page not found | StacksGPT" };
  const url = siteUrl(growthPath(props.locale, props.section, props.slug));
  return {
    // The titles already name StacksGPT where they need to; skip the layout's template.
    title: { absolute: seo.title },
    description: seo.description,
    alternates: { canonical: url, languages: growthAlternates(props.section, props.slug) },
    openGraph: {
      type: "website",
      siteName: SITE_NAME,
      title: seo.title,
      description: seo.description,
      url,
      locale: OG_LOCALE[props.locale],
      alternateLocale: UI_LOCALES.filter((l) => l !== props.locale).map((l) => OG_LOCALE[l]),
      images: [{ url: "/logo.jpg", alt: SITE_NAME }],
    },
    twitter: { card: "summary", title: seo.title, description: seo.description, images: ["/logo.jpg"] },
  };
}

/** One page of /for, /alternatives or /tools, in one language. */
export function GrowthPage(props: Props) {
  const { locale, section, slug } = props;
  const g = GROWTH[locale];
  let body: ReactNode;
  if (!slug) body = <Hub {...props} g={g} />;
  else if (section === "for" && isIndustry(slug)) body = <Industry locale={locale} slug={slug} g={g} />;
  else if (section === "alternatives" && isCompetitor(slug)) body = <Alternative locale={locale} slug={slug} g={g} />;
  else if (section === "tools" && isTool(slug)) body = <Tool locale={locale} g={g} />;
  else notFound();

  return (
    <div className="builder-landing growth-page" lang={locale}>
      <MarketingHeader locale={locale} localeHref={(l) => growthPath(l, section, slug)} />
      <main lang={locale}>{body}</main>
      <MarketingFooter locale={locale} localeHref={(l) => growthPath(l, section, slug)} />
    </div>
  );
}

/* ---------- shared pieces ---------- */

function JsonLd({ data }: { data: unknown }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />;
}

function breadcrumbs(locale: UiLocale, g: GrowthCopy, items: { name: string; path: string }[]) {
  return {
    "@type": "BreadcrumbList",
    itemListElement: [{ name: g.ui.breadcrumbHome, path: landingPath(locale) }, ...items].map((item, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: item.name,
      item: siteUrl(item.path),
    })),
  };
}

function faqLd(faq: { q: string; a: string }[]) {
  return {
    "@type": "FAQPage",
    mainEntity: faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
  };
}

function Crumbs({ locale, g, items }: { locale: UiLocale; g: GrowthCopy; items: { name: string; path?: string }[] }) {
  return (
    <nav className="g-crumbs wrap" aria-label="Breadcrumb">
      <ol>
        <li>
          <Link href={landingPath(locale)}>{g.ui.breadcrumbHome}</Link>
        </li>
        {items.map((item) => (
          <li key={item.name}>{item.path ? <Link href={item.path}>{item.name}</Link> : <span aria-current="page">{item.name}</span>}</li>
        ))}
      </ol>
    </nav>
  );
}

/** The paste box from the landing page: opens the builder with the business filled in. */
function StartForm({ g, locale }: { g: GrowthCopy; locale: UiLocale }) {
  return (
    <div className="g-start">
      <form className="paste paste-form" action="/studio/new" method="get">
        <span className="paste-icon" aria-hidden>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--blue)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z" />
            <circle cx="12" cy="9.5" r="2.5" />
          </svg>
        </span>
        <input className="paste-input" name="q" type="text" required maxLength={2000} placeholder={g.ui.startPlaceholder} aria-label={g.ui.startLabel} />
        <input type="hidden" name={LOCALE_PARAM} value={locale} />
        <button type="submit" className="paste-btn">
          {g.ui.startButton}
        </button>
      </form>
      <p className="g-start-note">
        <span className="g-tick" aria-hidden>
          ✓
        </span>{" "}
        {g.ui.startNote}
      </p>
    </div>
  );
}

function Faq({ title, items }: { title: string; items: { q: string; a: string }[] }) {
  return (
    <section className="wrap g-section g-faq" aria-labelledby="g-faq-title">
      <h2 id="g-faq-title">{title}</h2>
      <div className="faq">
        {items.map((f) => (
          <details key={f.q}>
            <summary>{f.q}</summary>
            <p>{f.a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}

function Features({ g }: { g: GrowthCopy }) {
  return (
    <section className="wrap g-section" aria-labelledby="g-features-title">
      <p className="g-eyebrow">{g.ui.featuresKicker}</p>
      <h2 id="g-features-title">{g.ui.featuresTitle}</h2>
      <div className="g-grid g-grid-3">
        {g.ui.features.map((f) => (
          <article key={f.title} className="g-card">
            <h3>{f.title}</h3>
            <p>{f.text}</p>
          </article>
        ))}
      </div>
    </section>
  );
}

function Steps({ g }: { g: GrowthCopy }) {
  return (
    <section className="wrap g-section" aria-labelledby="g-steps-title">
      <h2 id="g-steps-title">{g.ui.stepsTitle}</h2>
      <ol className="g-steps">
        {g.ui.steps.map((s, i) => (
          <li key={s.title}>
            <span className="g-step-n" aria-hidden>
              {i + 1}
            </span>
            <h3>{s.title}</h3>
            <p>{s.text}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}

function Pricing({ g, locale }: { g: GrowthCopy; locale: UiLocale }) {
  const currency = currencyFor(null, locale);
  const money = (n: number) => new Intl.NumberFormat(locale, { style: "currency", currency, maximumFractionDigits: 0 }).format(n);
  const plans = [
    { name: g.ui.priceFree, price: money(0), text: g.ui.priceFreeText },
    { name: g.ui.priceStarter, price: money(PRICES.starter[currency].monthly), text: g.ui.priceStarterText },
    { name: g.ui.pricePro, price: money(PRICES.pro[currency].monthly), text: g.ui.priceProText },
  ];
  return (
    <section className="g-band" aria-labelledby="g-price-title">
      <div className="wrap g-section">
        <p className="g-eyebrow">{g.ui.priceKicker}</p>
        <h2 id="g-price-title">{g.ui.priceTitle}</h2>
        <p className="g-sub">{g.ui.priceText}</p>
        <div className="g-grid g-grid-3">
          {plans.map((p) => (
            <article key={p.name} className="g-card g-plan">
              <h3>{p.name}</h3>
              <p className="g-price">
                {p.price}
                <span>{g.ui.perMonth}</span>
              </p>
              <p>{p.text}</p>
            </article>
          ))}
        </div>
        <p className="g-more">
          <Link href={`/pricing?${LOCALE_PARAM}=${locale}`}>
            {g.ui.priceLink} <span aria-hidden>→</span>
          </Link>
        </p>
      </div>
    </section>
  );
}

function Closing({ g, locale }: { g: GrowthCopy; locale: UiLocale }) {
  return (
    <section className="g-closing" aria-labelledby="g-closing-title">
      <div className="wrap">
        <h2 id="g-closing-title">{g.ui.closingTitle}</h2>
        <p>{g.ui.closingText}</p>
        <StartForm g={g} locale={locale} />
      </div>
    </section>
  );
}

function MoreLinks({ title, links }: { title: string; links: { href: string; label: string }[] }) {
  return (
    <nav className="wrap g-section g-more-links" aria-label={title}>
      <h2>{title}</h2>
      <ul>
        {links.map((l) => (
          <li key={l.href}>
            <Link href={l.href}>{l.label}</Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/* ---------- hubs ---------- */

function Hub({ locale, section, g }: Props & { g: GrowthCopy }) {
  const hub = section === "for" ? g.ui.industriesHub : section === "alternatives" ? g.ui.alternativesHub : g.ui.toolsHub;
  const cards =
    section === "for"
      ? INDUSTRY_SLUGS.map((s) => ({ href: growthPath(locale, "for", s), title: g.industries[s].name, text: g.industries[s].h1 }))
      : section === "alternatives"
        ? COMPETITOR_SLUGS.map((s) => ({ href: growthPath(locale, "alternatives", s), title: `StacksGPT vs ${g.competitors[s].name}`, text: g.competitors[s].h1 }))
        : [{ href: growthPath(locale, "tools", "local-seo-check"), title: g.tool.name, text: g.tool.h1 }];
  const ld = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CollectionPage",
        name: hub.h1,
        description: hub.description,
        url: siteUrl(growthPath(locale, section)),
        inLanguage: locale,
        hasPart: cards.map((c) => ({ "@type": "WebPage", name: c.title, url: siteUrl(c.href) })),
      },
      breadcrumbs(locale, g, [{ name: hub.h1, path: growthPath(locale, section) }]),
    ],
  };
  return (
    <>
      <JsonLd data={ld} />
      <section className="hero g-hero">
        <Crumbs locale={locale} g={g} items={[{ name: hub.h1 }]} />
        <div className="wrap hero-head">
          <h1>{hub.h1}</h1>
          <p className="lead">{hub.lead}</p>
        </div>
      </section>
      <section className="wrap g-section">
        <div className="g-grid g-grid-3">
          {cards.map((c) => (
            <Link key={c.href} href={c.href} className="g-card g-link-card">
              <h2>{c.title}</h2>
              <p>{c.text}</p>
              <span className="g-arrow" aria-hidden>
                →
              </span>
            </Link>
          ))}
        </div>
      </section>
      <Closing g={g} locale={locale} />
    </>
  );
}

/* ---------- industry ---------- */

function Industry({ locale, slug, g }: { locale: UiLocale; slug: (typeof INDUSTRY_SLUGS)[number]; g: GrowthCopy }) {
  const c = g.industries[slug];
  const faq = [...c.faq, ...g.ui.sharedFaq];
  const path = growthPath(locale, "for", slug);
  const ld = {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "WebPage", name: c.title, description: c.description, url: siteUrl(path), inLanguage: locale },
      breadcrumbs(locale, g, [
        { name: g.ui.industriesHub.h1, path: growthPath(locale, "for") },
        { name: c.name, path },
      ]),
      faqLd(faq),
    ],
  };
  return (
    <>
      <JsonLd data={ld} />
      <section className="hero g-hero">
        <Crumbs locale={locale} g={g} items={[{ name: g.ui.menuIndustries, path: growthPath(locale, "for") }, { name: c.name }]} />
        <div className="wrap hero-head">
          <p className="kicker">{c.kicker}</p>
          <h1>{c.h1}</h1>
          <p className="lead">{c.lead}</p>
          <StartForm g={g} locale={locale} />
          <p className="g-check-link">
            <Link href={growthPath(locale, "tools", "local-seo-check")}>
              {g.ui.checkLink} <span aria-hidden>→</span>
            </Link>
          </p>
        </div>
      </section>

      <section className="wrap g-section" aria-labelledby="g-problem-title">
        <p className="g-eyebrow">{g.ui.problemKicker}</p>
        <h2 id="g-problem-title">{g.ui.problemTitle}</h2>
        <div className="g-grid g-grid-3">
          {c.pains.map((p) => (
            <article key={p.title} className="g-card g-pain">
              <h3>{p.title}</h3>
              <p>{p.text}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="g-band" aria-labelledby="g-search-title">
        <div className="wrap g-section g-split">
          <div>
            <p className="g-eyebrow">{g.ui.searchesKicker}</p>
            <h2 id="g-search-title">{g.ui.searchesTitle}</h2>
            <p className="g-sub">{g.ui.searchesText}</p>
            <ul className="g-searches">
              {c.searches.map((s) => (
                <li key={s}>
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden>
                    <circle cx="11" cy="11" r="7" />
                    <path d="M20 20l-3.5-3.5" />
                  </svg>
                  {s}
                </li>
              ))}
            </ul>
          </div>
          <div className="g-card g-covers">
            <h3>{g.ui.coversTitle}</h3>
            <ul>
              {c.covers.map((line) => (
                <li key={line}>
                  <span className="g-tick" aria-hidden>
                    ✓
                  </span>
                  {line}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <Features g={g} />
      <Steps g={g} />
      <Pricing g={g} locale={locale} />
      <Honest g={g} />
      <Faq title={g.ui.faqTitle} items={faq} />
      <MoreLinks
        title={g.ui.otherIndustries}
        links={INDUSTRY_SLUGS.filter((s) => s !== slug).map((s) => ({ href: growthPath(locale, "for", s), label: g.industries[s].name }))}
      />
      <Closing g={g} locale={locale} />
    </>
  );
}

function Honest({ g }: { g: GrowthCopy }) {
  return (
    <section className="wrap g-section g-honest" aria-labelledby="g-honest-title">
      <h2 id="g-honest-title">{g.ui.honestTitle}</h2>
      {g.ui.honest.map((line) => (
        <p key={line}>{line}</p>
      ))}
    </section>
  );
}

/* ---------- alternatives ---------- */

function Mark({ cell, g }: { cell: Cell; g: GrowthCopy }) {
  const label = cell.mark === "yes" ? g.ui.yes : cell.mark === "no" ? g.ui.no : g.ui.partly;
  return (
    <span className={`g-mark is-${cell.mark}`}>
      <b aria-label={label} title={label}>
        {cell.mark === "yes" ? "✓" : cell.mark === "no" ? "✕" : "~"}
      </b>
      {cell.text}
    </span>
  );
}

function Alternative({ locale, slug, g }: { locale: UiLocale; slug: (typeof COMPETITOR_SLUGS)[number]; g: GrowthCopy }) {
  const c = g.competitors[slug];
  const faq = [...c.faq, ...g.ui.sharedFaq.slice(0, 2)];
  const path = growthPath(locale, "alternatives", slug);
  const ld = {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "WebPage", name: c.title, description: c.description, url: siteUrl(path), inLanguage: locale },
      breadcrumbs(locale, g, [
        { name: g.ui.alternativesHub.h1, path: growthPath(locale, "alternatives") },
        { name: `StacksGPT vs ${c.name}`, path },
      ]),
      faqLd(faq),
    ],
  };
  return (
    <>
      <JsonLd data={ld} />
      <section className="hero g-hero">
        <Crumbs locale={locale} g={g} items={[{ name: g.ui.menuAlternatives, path: growthPath(locale, "alternatives") }, { name: `StacksGPT vs ${c.name}` }]} />
        <div className="wrap hero-head">
          <p className="kicker">StacksGPT vs {c.name}</p>
          <h1>{c.h1}</h1>
          <p className="lead">{c.lead}</p>
          <StartForm g={g} locale={locale} />
        </div>
      </section>

      <section className="wrap g-section" aria-labelledby="g-table-title">
        <h2 id="g-table-title" className="g-visually-hidden">
          StacksGPT vs {c.name}
        </h2>
        <div className="g-table-wrap">
          <table className="g-table">
            <thead>
              <tr>
                <th scope="col">{g.ui.tableTopic}</th>
                <th scope="col" className="is-us">
                  StacksGPT
                </th>
                <th scope="col">{c.name}</th>
              </tr>
            </thead>
            <tbody>
              {c.rows.map((r) => (
                <tr key={r.topic}>
                  <th scope="row">{r.topic}</th>
                  <td className="is-us">
                    <Mark cell={r.us} g={g} />
                  </td>
                  <td>
                    <Mark cell={r.them} g={g} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="g-checked">{c.checked}</p>
      </section>

      <section className="g-band" aria-labelledby="g-diff-title">
        <div className="wrap g-section">
          <h2 id="g-diff-title">{c.differentTitle}</h2>
          <div className="g-grid g-grid-3">
            {c.different.map((d) => (
              <article key={d.title} className="g-card">
                <h3>{d.title}</h3>
                <p>{d.text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="wrap g-section g-honest" aria-labelledby="g-them-title">
        <h2 id="g-them-title">{c.pickThemTitle}</h2>
        <ul>
          {c.pickThem.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      </section>

      <Pricing g={g} locale={locale} />
      <Faq title={g.ui.faqTitle} items={faq} />
      <MoreLinks
        title={g.ui.otherAlternatives}
        links={[
          ...COMPETITOR_SLUGS.filter((s) => s !== slug).map((s) => ({ href: growthPath(locale, "alternatives", s), label: `StacksGPT vs ${g.competitors[s].name}` })),
          { href: growthPath(locale, "for"), label: g.ui.menuIndustries },
        ]}
      />
      <Closing g={g} locale={locale} />
    </>
  );
}

/* ---------- free tool ---------- */

function Tool({ locale, g }: { locale: UiLocale; g: GrowthCopy }) {
  const t = g.tool;
  const path = growthPath(locale, "tools", "local-seo-check");
  const ld = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebApplication",
        name: t.name,
        description: t.description,
        url: siteUrl(path),
        inLanguage: locale,
        applicationCategory: "BusinessApplication",
        operatingSystem: "Any",
        isAccessibleForFree: true,
        offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
        provider: { "@type": "Organization", name: SITE_NAME, url: siteUrl("/") },
      },
      breadcrumbs(locale, g, [
        { name: g.ui.toolsHub.h1, path: growthPath(locale, "tools") },
        { name: t.name, path },
      ]),
      faqLd(t.faq),
    ],
  };
  return (
    <>
      <JsonLd data={ld} />
      <section className="hero g-hero">
        <Crumbs locale={locale} g={g} items={[{ name: g.ui.toolsHub.h1, path: growthPath(locale, "tools") }, { name: t.name }]} />
        <div className="wrap hero-head">
          <p className="kicker">{t.kicker}</p>
          <h1>{t.h1}</h1>
          <p className="lead">{t.lead}</p>
        </div>
        <div className="wrap">
          <LocalSeoCheck locale={locale} />
        </div>
      </section>
      <section className="wrap g-section" aria-labelledby="g-what-title">
        <h2 id="g-what-title">{t.whatTitle}</h2>
        <ul className="g-what">
          {t.what.map((line) => (
            <li key={line}>
              <span className="g-tick" aria-hidden>
                ✓
              </span>
              {line}
            </li>
          ))}
        </ul>
      </section>
      <Features g={g} />
      <Faq title={g.ui.faqTitle} items={t.faq} />
      <MoreLinks
        title={g.ui.menuIndustries}
        links={INDUSTRY_SLUGS.map((s) => ({ href: growthPath(locale, "for", s), label: g.industries[s].name }))}
      />
      <Closing g={g} locale={locale} />
    </>
  );
}
