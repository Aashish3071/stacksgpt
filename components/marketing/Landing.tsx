import "@fontsource-variable/inter/index.css";
import "@/app/landing.css";
import Link from "next/link";
import {
  DentistArt,
  FlowLane,
  InteriorArt,
  ListingCard,
  MiniSite,
  Tick,
  vignettes,
  TherapistArt,
  WebsiteMock,
} from "@/components/marketing/Illustrations";
import { MarketingFooter, MarketingHeader } from "@/components/marketing/Shell";
import { landingPath, type UiLocale } from "@/lib/i18n/locales";
import { MESSAGES, type Messages } from "@/lib/i18n/messages";
import { SITE_NAME, siteUrl } from "@/app/site";
import { OFFER, type Industry } from "@/lib/marketing/industries";

/** The parts of each example website that are not words. */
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

const VIGNETTE_ORDER = ["reviews", "hours", "photos", "phone", "address", "services"] as const;

/** The hero's paste box. Opens the builder with the link already filled in. */
function PasteForm({ t, placeholder }: { t: Messages["landing"]; placeholder?: string }) {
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
        placeholder={placeholder ?? t.pastePlaceholder}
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
export function Landing({ locale, industry }: { locale: UiLocale; industry?: Industry }) {
  const m = MESSAGES[locale];
  const t = m.landing;
  const v = vignettes(m.art);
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
        <section className="hero">
          <HeroMotion />
          <div className="wrap hero-head">
            <p className="kicker">{industry?.kicker ?? t.kicker}</p>
            <h1>
              {industry?.titleLine1 ?? t.titleLine1}
              <br />
              <span className="blue">{industry?.titleLine2 ?? t.titleLine2}</span>
            </h1>
            <p className="lead">{industry?.lead ?? t.lead}</p>
            <PasteForm t={t} placeholder={industry?.placeholder} />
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

        {industry && (
          <section className="wrap section">
            <div className="section-head">
              <p className="kicker">Sound familiar?</p>
              <h2>{industry.problemsTitle}</h2>
            </div>
            <div className="mapping">
              {industry.problems.map((p) => (
                <div key={p.title} className="map-card">
                  <p className="map-from">{p.title}</p>
                  <p className="map-to">{p.text}</p>
                </div>
              ))}
            </div>
          </section>
        )}

        {locale === "en" && (
          <section className="wrap section">
            <div className="section-head">
              <h2>{OFFER.title}</h2>
            </div>
            <div className="compare">
              {[OFFER.free, OFFER.paid].map((box, i) => (
                <div key={box.label} className={i === 0 ? "cmp cmp-old" : "cmp cmp-new"}>
                  <p className="cmp-label">{box.label}</p>
                  <ul>
                    {box.points.map((line) => (
                      <li key={line}>
                        <Tick />
                        {line}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </section>
        )}

        <section className="wrap section">
          <div className="section-head">
            <p className="kicker">{t.basicsKicker}</p>
            <h2>{t.basicsTitle}</h2>
            <p className="section-lead">{t.basicsLead}</p>
          </div>
          <div className="mapping">
            {t.mapping.map((pair, i) => (
              <div key={VIGNETTE_ORDER[i]} className="map-card">
                {v[VIGNETTE_ORDER[i]]}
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
          <div className="sites">
            {SITES.map((s, i) => (
              <figure key={s.url} className="site-card">
                <MiniSite theme={s.theme} url={s.url} name={s.name} title={t.examples[i].title} button={t.examples[i].button} art={s.art} />
                <figcaption>{t.examples[i].label}</figcaption>
              </figure>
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
