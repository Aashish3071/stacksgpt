import "@fontsource-variable/inter/index.css";
import "./landing.css";
import Link from "next/link";
import {
  DentistArt,
  FlowLane,
  InteriorArt,
  ListingCard,
  LogoMark,
  MiniSite,
  Tick,
  Vignettes,
  TherapistArt,
  WebsiteMock,
} from "@/components/marketing/Illustrations";
import { SEO_DESCRIPTION, SITE_NAME, siteUrl } from "./site";

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "Organization",
  name: SITE_NAME,
  url: siteUrl("/"),
  logo: siteUrl("/logo.jpg"),
  description: SEO_DESCRIPTION,
};

const MAPPING = [
  { visual: Vignettes.reviews, from: "Reviews and rating", to: "Let visitors hear from past customers" },
  { visual: Vignettes.hours, from: "Opening hours", to: "Show when you’re open" },
  { visual: Vignettes.photos, from: "Photos", to: "Give people a look inside" },
  { visual: Vignettes.phone, from: "Phone number", to: "Let customers call with a tap" },
  { visual: Vignettes.address, from: "Address", to: "Help visitors find the door" },
  { visual: Vignettes.services, from: "Business category", to: "Introduce the services you offer" },
];

const LISTING_DETAILS = [
  "Your address and directions",
  "Opening hours and contact details",
  "Photos and reviews from your listing",
];

const STUDIO_EDITS = [
  "“Put teeth cleaning first in my list of treatments.”",
  "“Make the welcome message sound warmer.”",
  "“Shorten the introduction to two sentences.”",
];

const SITES = [
  {
    label: "Dentists",
    theme: { bg: "#f3fbfa", ink: "#0b3b37", accent: "#0f766e", soft: "#d9f0ed" },
    url: "brightsmiledental.stacksgpt.com",
    name: "Bright Smile Dental",
    title: "Modern dental care, close to home",
    button: "Book a check-up",
    art: <DentistArt />,
  },
  {
    label: "Therapists",
    theme: { bg: "#f8f6fc", ink: "#2e2840", accent: "#6d5ba8", soft: "#ebe6f5" },
    url: "dranitarao.stacksgpt.com",
    name: "Dr Anita Rao",
    title: "A safe space to talk things through",
    button: "Request a session",
    art: <TherapistArt />,
  },
  {
    label: "Interior designers",
    theme: { bg: "#fbf7f2", ink: "#26241f", accent: "#c2643c", soft: "#f3e6d9", font: "Georgia, serif" },
    url: "formandhearth.stacksgpt.com",
    name: "Form & Hearth",
    title: "Homes designed around how you live",
    button: "See our projects",
    art: <InteriorArt />,
  },
];

const FAQ = [
  { q: "Where do I find my listing?", a: "Find your business in Google Maps, choose Share and copy the link. You can also start with your business name and city." },
  { q: "Can I change the words myself?", a: "Yes. Type directly into the editor or ask for a change in your own words. Check the result on phone and desktop before you publish." },
  { q: "When does my website go live?", a: "Your site goes live when you select Publish. Later edits stay private until you select Update." },
  { q: "What address will my website use?", a: "Choose an available name for your site on stacksgpt.com. You can share the published address with customers." },
];

/** The hero's paste box. Opens the builder with the link already filled in. */
function PasteForm() {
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
        placeholder="Paste a Maps link or enter your business name and city"
        aria-label="Your Google Maps link, or your business name and area"
      />
      <button type="submit" className="paste-btn">
        Build my website
      </button>
    </form>
  );
}

export default function Home() {
  return (
    <div className="builder-landing">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      <header className="nav wrap">
        <Link href="/" className="brand" aria-label="StacksGPT home">
          <LogoMark />
          <span>StacksGPT</span>
        </Link>
        <nav className="nav-actions" aria-label="Account">
          <Link href="/studio" className="nav-link">
            Sign in
          </Link>
          <Link href="/studio/new" className="nav-cta">
            Get started
          </Link>
        </nav>
      </header>

      <main>
        <section className="hero">
          <div className="wrap hero-head">
            <p className="kicker">For local businesses in India</p>
            <h1>
              Turn your Google listing
              <br />
              <span className="blue">into a website.</span>
            </h1>
            <p className="lead">
              Bring your photos, hours and reviews over from Google Maps. Tell us what you’d like to change, then publish a site you can share with customers.
            </p>
            <PasteForm />
          </div>

          <div className="wrap stage">
            <ListingCard />
            <FlowLane />
            <div className="stage-site">
              <div className="site-tag">Your website</div>
              <WebsiteMock />
            </div>
          </div>
          <p className="wrap stage-note">Example website for a fictional dental clinic.</p>
        </section>

        <section className="wrap section">
          <div className="section-head">
            <p className="kicker">The basics are already there.</p>
            <h2>Give customers the details they came for.</h2>
            <p className="section-lead">
              Your Google listing gives you a head start on the questions people ask before they visit.
            </p>
          </div>
          <div className="mapping">
            {MAPPING.map((m) => (
              <div key={m.from} className="map-card">
                {m.visual}
                <p className="map-from">{m.from}</p>
                <p className="map-to">{m.to}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="wrap section">
          <div className="section-head">
            <p className="kicker">Example websites</p>
            <h2>What would yours look like?</h2>
          </div>
          <div className="sites">
            {SITES.map((s) => (
              <figure key={s.label} className="site-card">
                <MiniSite theme={s.theme} url={s.url} name={s.name} title={s.title} button={s.button} art={s.art} />
                <figcaption>{s.label}</figcaption>
              </figure>
            ))}
          </div>
          <p className="more">Explore a treatment, request a session or discover a design project. Each example gives visitors a different place to start.</p>
        </section>

        <section className="wrap section">
          <div className="compare">
            <div className="cmp cmp-old">
              <p className="cmp-label">Start with your listing</p>
              <p className="cmp-price">The basics are already there.</p>
              <p className="cmp-sub">Bring over the details you’ve already shared on Google.</p>
              <ul>
                {LISTING_DETAILS.map((t) => (
                  <li key={t}>
                    <Tick />
                    {t}
                  </li>
                ))}
              </ul>
            </div>
            <div className="cmp cmp-new">
              <p className="cmp-label">Make it yours</p>
              <p className="cmp-price">Ask for a change.</p>
              <p className="cmp-sub">Try an instruction like one of these.</p>
              <ul>
                {STUDIO_EDITS.map((t) => (
                  <li key={t}>
                    <Tick />
                    {t}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        <section className="wrap section faq-wrap">
          <div className="section-head">
            <p className="kicker">Questions</p>
            <h2>Before you build</h2>
          </div>
          <div className="faq">
            {FAQ.map((f) => (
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
              <h2>Start with the business you’ve already built.</h2>
              <p>Find your business on Google Maps. We’ll turn its details into a website you can make your own.</p>
            </div>
            <Link href="/studio/new" className="closing-btn">
              Get started
            </Link>
          </div>
        </section>
      </main>

      <footer className="foot wrap">
        <span className="brand small">
          <LogoMark size={22} />
          <span>StacksGPT</span>
        </span>
        <span>© {new Date().getFullYear()} StacksGPT. Made in India.</span>
      </footer>
    </div>
  );
}
