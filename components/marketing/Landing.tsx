import "@fontsource-variable/inter/index.css";
import "@/app/landing.css";
import {
  DentistArt,
  FlowLane,
  InteriorArt,
  ListingCard,
  MiniSite,
  Tick,
  TherapistArt,
  WebsiteMock,
} from "@/components/marketing/Illustrations";
import { MarketingFooter, MarketingHeader } from "@/components/marketing/Shell";
import { landingPath, localeDir, type UiLocale } from "@/lib/i18n/locales";
import { MESSAGES, type Messages } from "@/lib/i18n/messages";
import { SITE_NAME, siteUrl } from "@/app/site";
import { PRICES } from "@/lib/plans";
import { BuilderLink } from "@/components/marketing/BuilderLink";

/** The parts of each example website that are not words. English shows India and UAE businesses. */
const SITES_EN = [
  {
    theme: { bg: "#f3fbfa", ink: "#0b3b37", accent: "#0f766e", soft: "#d9f0ed" },
    url: "smilecarepune.stacksgpt.com",
    name: "Smile Care Dental",
    art: <DentistArt />,
  },
  {
    theme: { bg: "#f8f6fc", ink: "#2e2840", accent: "#6d5ba8", soft: "#ebe6f5" },
    url: "noorwellness.stacksgpt.com",
    name: "Noor Wellness Clinic",
    art: <TherapistArt />,
  },
  {
    theme: { bg: "#fbf7f2", ink: "#26241f", accent: "#c2643c", soft: "#f3e6d9", font: "Georgia, serif" },
    url: "gharinteriors.stacksgpt.com",
    name: "Ghar Interiors",
    art: <InteriorArt />,
  },
];

const SITES = [
  {
    theme: { bg: "#f3fbfa", ink: "#0b3b37", accent: "#0f766e", soft: "#d9f0ed" },
    url: "brightsmiledental.stacksgpt.com",
    name: "Bright Smile Dental",
    art: <DentistArt />,
  },
  {
    theme: { bg: "#f8f6fc", ink: "#2e2840", accent: "#6d5ba8", soft: "#ebe6f5" },
    url: "dranitarao.stacksgpt.com",
    name: "Dr Anita Rao",
    art: <TherapistArt />,
  },
  {
    theme: { bg: "#fbf7f2", ink: "#26241f", accent: "#c2643c", soft: "#f3e6d9", font: "Georgia, serif" },
    url: "formandhearth.stacksgpt.com",
    name: "Form & Hearth",
    art: <InteriorArt />,
  },
];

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

/** Moving bits around the hero: cursors editing a page, a colour being picked, text being typed. Decorative only. */
function HeroMotion() {
  const cursor = (
    <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden>
      <path d="M4 3l15 7.5-6.5 1.8L10 19z" fill="currentColor" stroke="#fff" strokeWidth="1.6" strokeLinejoin="round" />
    </svg>
  );
  return (
    <div className="hm" aria-hidden>
      <div className="hm-card hm-type">
        <i className="hm-line is-head" />
        <i className="hm-line" />
        <i className="hm-line is-short" />
        <span className="hm-caret" />
      </div>
      <div className="hm-card hm-palette">
        <span style={{ background: "#e2477f" }} />
        <span style={{ background: "#7a4fe0" }} />
        <span style={{ background: "#21a37a" }} />
        <span style={{ background: "#f5a524" }} />
      </div>
      <div className="hm-card hm-blocks">
        <b />
        <b />
        <b />
        <b />
      </div>
      <div className="hm-card hm-done">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
          <path d="M5 12.5l4.5 4.5L19 7.5" />
        </svg>
        <i className="hm-line" />
      </div>
      <div className="hm-cursor hm-cursor-a">
        {cursor}
        <span className="hm-tag">✦ AI</span>
        <span className="hm-ripple" />
      </div>
      <div className="hm-cursor hm-cursor-b">
        {cursor}
        <span className="hm-ripple" />
      </div>
    </div>
  );
}

/** The landing page in one language: stacksgpt.com, stacksgpt.com/de, /fr, /es. */
export function Landing({ locale }: { locale: UiLocale }) {
  const m = MESSAGES[locale];
  const t = m.landing;
  const jsonLd = landingJsonLd(locale);
  return (
    <div className="builder-landing" lang={locale} dir={localeDir(locale)}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />

      <MarketingHeader locale={locale} />

      <main>
        <section className="hero" id="top">
          <HeroMotion />
          <div className="wrap hero-head">
            <p className="kicker">{t.kicker}</p>
            <h1>
              {t.titleLine1}
              <br />
              <span className="blue">{t.titleLine2}</span>
            </h1>
            <p className="lead">{t.lead}</p>
            <p className="search-title">{t.searchTitle}</p>
            <PasteForm t={t} />
            <p className="hero-alt">
              {m.newSite.noGoogle} <BuilderLink href="/studio/new?describe=1">{m.newSite.describeLink}</BuilderLink>
            </p>
            <ul className="hero-trust">
              {t.heroTrust.map((line) => (
                <li key={line}>
                  <Tick />
                  {line}
                </li>
              ))}
            </ul>
          </div>

          <div className="wrap stage">
            <ListingCard t={m.art} />
            <FlowLane t={m.art} />
            <div className="stage-site">
              <div className="site-tag">{t.yourWebsite}</div>
              <WebsiteMock t={m.art} />
            </div>
          </div>
          <p className="wrap stage-note">{t.stageNote}</p>
        </section>

        <section className="wrap section">
          <div className="section-head">
            <p className="kicker">{t.problemKicker}</p>
            <h2>{t.problemTitle}</h2>
          </div>
          <div className="mapping">
            {t.problems.map((p) => (
              <div key={p.title} className="map-card">
                <p className="map-to">{p.title}</p>
                <p className="card-text">{p.text}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="wrap section">
          <div className="section-head">
            <p className="kicker">{t.stepsKicker}</p>
            <h2>{t.stepsTitle}</h2>
          </div>
          <div className="mapping">
            {t.steps.map((p, i) => (
              <div key={p.title} className="map-card">
                <span className="card-num">{i + 1}</span>
                <p className="map-to">{p.title}</p>
                <p className="card-text">{p.text}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="wrap section">
          <div className="section-head">
            <p className="kicker">{t.examplesKicker}</p>
            <h2>{t.examplesTitle}</h2>
          </div>
          <div className="sites">
            {(locale === "en" ? SITES_EN : SITES).map((s, i) => (
              <figure key={s.url} className="site-card">
                <MiniSite theme={s.theme} url={s.url} name={s.name} title={t.examples[i].title} button={t.examples[i].button} art={s.art} />
                <figcaption>{t.examples[i].label}</figcaption>
              </figure>
            ))}
          </div>
          <p className="more">{t.examplesMore}</p>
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
            <a href="#top" className="closing-btn">
              {t.closingButton}
            </a>
          </div>
        </section>
      </main>

      <MarketingFooter locale={locale} />
    </div>
  );
}

/**
 * Structured data for the landing page: who we are (Organization), the site
 * (WebSite), the product with its real prices (SoftwareApplication) and the
 * FAQ shown on the page. Prices come from lib/plans, so they cannot drift.
 */
function landingJsonLd(locale: UiLocale) {
  const m = MESSAGES[locale];
  const home = siteUrl(landingPath("en"));
  const page = siteUrl(landingPath(locale));
  const org = `${home}#organization`;
  const offer = (name: string, price: number, currency: string) => ({
    "@type": "Offer",
    name,
    price: String(price),
    priceCurrency: currency,
    category: "subscription",
  });
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": org,
        name: SITE_NAME,
        url: home,
        logo: siteUrl("/images/stacksgpt-mark-v4.jpg"),
        description: MESSAGES.en.seo.description,
      },
      {
        "@type": "WebSite",
        "@id": `${home}#website`,
        name: SITE_NAME,
        url: home,
        publisher: { "@id": org },
        inLanguage: locale,
      },
      {
        "@type": "SoftwareApplication",
        "@id": `${page}#app`,
        name: SITE_NAME,
        url: page,
        description: m.seo.description,
        applicationCategory: "BusinessApplication",
        applicationSubCategory: "AI website builder",
        operatingSystem: "Web browser",
        inLanguage: locale,
        publisher: { "@id": org },
        offers: [
          offer("Free", 0, "USD"),
          ...(["starter", "pro"] as const).flatMap((plan) =>
            (["USD", "EUR", "GBP", "INR"] as const).map((c) =>
              offer(plan === "starter" ? "Starter (monthly)" : "Pro (monthly)", PRICES[plan][c].monthly, c),
            ),
          ),
        ],
      },
      {
        "@type": "FAQPage",
        "@id": `${page}#faq`,
        inLanguage: locale,
        mainEntity: m.landing.faq.map((f) => ({
          "@type": "Question",
          name: f.q,
          acceptedAnswer: { "@type": "Answer", text: f.a },
        })),
      },
    ],
  };
}
