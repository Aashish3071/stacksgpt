import "@fontsource-variable/inter/index.css";
import "@/app/landing.css";
import Link from "next/link";
import Image from "next/image";
import { Tick } from "@/components/marketing/Illustrations";
import { EXAMPLES } from "@/lib/sites/examples";
import { PRICING } from "@/lib/i18n/pricing";
import { MarketingFooter, MarketingHeader } from "@/components/marketing/Shell";
import { landingPath, type UiLocale } from "@/lib/i18n/locales";
import { MESSAGES, type Messages } from "@/lib/i18n/messages";
import { SITE_NAME, siteUrl } from "@/app/site";

/** The hero's paste box. Opens the builder with the link already filled in. */
function PasteForm({ t }: { t: Messages["landing"] }) {
  return (
    <form className="paste paste-form" action="/studio/new" method="get">
      <span className="paste-icon" aria-hidden>
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--blue)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z" />
          <circle cx="12" cy="9.5" r="2.5" />
        </svg>
      </span>
      <input
        className="paste-input"
        name="q"
        type="text"
        required
        maxLength={2000}
        placeholder={t.pastePlaceholder}
        aria-label={t.pasteLabel}
      />
      <button type="submit" className="paste-btn">
        {t.pasteButton}
      </button>
    </form>
  );
}

/** The landing page in one language: stacksgpt.com, stacksgpt.com/de, /fr, /es. */
export function Landing({ locale }: { locale: UiLocale }) {
  const m = MESSAGES[locale];
  const t = m.landing;
  const featured = EXAMPLES[0];
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: SITE_NAME,
    url: siteUrl(landingPath(locale)),
    logo: siteUrl("/logo.jpg"),
    description: m.seo.description,
  };
  return (
    <div className="builder-landing" lang={locale}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      <MarketingHeader locale={locale} />

      <main>
        <section className="hero product-hero"><div className="wrap product-hero-grid">
          <div className="hero-head">
            <p className="kicker">{t.kicker}</p>
            <h1>
              {t.titleLine1}
              <br />
              <span className="blue">{t.titleLine2}</span>
            </h1>
            <p className="lead">{t.lead}</p>
            <PasteForm t={t} />
          </div>

          <figure className="featured-example">
            <Link href={`/example/${featured.slug}`} aria-label={`${PRICING[locale].example}: ${featured.name}`}>
              <div className="featured-image"><Image src={featured.image} alt="" fill priority sizes="(min-width: 900px) 45vw, 92vw" /></div>
              <div className="sample-caption"><div><small>{t.examplesKicker}</small><strong>{featured.name}</strong></div><span>{PRICING[locale].example} ↗</span></div>
            </Link>
          </figure>
          </div>
        </section>

        <section className="wrap section">
          <div className="section-head">
            <p className="kicker">{t.basicsKicker}</p>
            <h2>{t.basicsTitle}</h2>
            <p className="section-lead">{t.basicsLead}</p>
          </div>
          <div className="mapping">
            {t.mapping.map((pair) => (
              <div key={pair.from} className="map-card">
                <p className="map-from">{pair.from}</p>
                <p className="map-to">{pair.to}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="wrap section">
          <div className="section-head">
            <p className="kicker">{t.examplesKicker}</p>
            <h2>{t.examplesTitle}</h2>
          </div>
          <div className="sites" id="examples">
            {EXAMPLES.map((site, i) => (
              <Link className="sample-tile" key={site.slug} href={`/example/${site.slug}`}>
                <div className="sample-photo"><Image src={site.image} alt="" fill sizes="(min-width: 900px) 30vw, 90vw" /></div>
                <div className="sample-caption"><div><small>{t.examples[i].label}</small><strong>{site.name}</strong></div><span aria-hidden>↗</span></div>
              </Link>
            ))}
          </div>
          <p className="more">{t.examplesMore}</p>
        </section>

        <section className="wrap section">
          <div className="compare">
            <div className="cmp cmp-old">
              <p className="cmp-label">{t.listingLabel}</p>
              <p className="cmp-price">{t.listingTitle}</p>
              <p className="cmp-sub">{t.listingSub}</p>
              <ul>
                {t.listingDetails.map((line) => (
                  <li key={line}>
                    <Tick />
                    {line}
                  </li>
                ))}
              </ul>
            </div>
            <div className="cmp cmp-new">
              <p className="cmp-label">{t.editLabel}</p>
              <p className="cmp-price">{t.editTitle}</p>
              <p className="cmp-sub">{t.editSub}</p>
              <ul>
                {t.edits.map((line) => (
                  <li key={line}>
                    <Tick />
                    {line}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        <section className="wrap section faq-wrap">
          <div className="section-head">
            <p className="kicker">{t.faqKicker}</p>
            <h2>{t.faqTitle}</h2>
          </div>
          <div className="faq">
            {t.faq.map((f) => (
              <details key={f.q}>
                <summary>{f.q}</summary>
                <p>{f.a}</p>
              </details>
            ))}
          </div>
        </section>

        <section className="wrap closing">
          <div className="closing-card">
            <div>
              <h2>{t.closingTitle}</h2>
              <p>{t.closingText}</p>
            </div>
            <Link href="/studio/new" className="closing-btn">
              {t.closingButton}
            </Link>
          </div>
        </section>
      </main>

      <MarketingFooter locale={locale} />
    </div>
  );
}
