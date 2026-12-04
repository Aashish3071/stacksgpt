import Link from "next/link";
import {
  BuildArt,
  DentistArt,
  EditArt,
  InteriorArt,
  ListingCard,
  LogoMark,
  PasteArt,
  PhoneSite,
  SwoopArrow,
  TherapistArt,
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

const STEPS = [
  {
    art: <PasteArt />,
    tone: "sun",
    title: "Paste your Google link",
    body: "Share your business from Google Maps and drop the link in. Your name, timings, photos and location come with it.",
  },
  {
    art: <BuildArt />,
    tone: "lilac",
    title: "Get a real website",
    body: "A design made for your kind of business, with call, WhatsApp and directions buttons that work on every phone.",
  },
  {
    art: <EditArt />,
    tone: "mint",
    title: "Make it yours",
    body: "Change words, photos and colours yourself, whenever you want. No developer, no waiting, no agency invoice.",
  },
];

const BUSINESSES = [
  { art: <DentistArt />, name: "Dentists", line: "Treatments, timings and a one-tap call button for patients." },
  { art: <TherapistArt />, name: "Therapists", line: "A calm, private page with a confidential enquiry form." },
  { art: <InteriorArt />, name: "Interior designers", line: "Your portfolio up front and a consultation request." },
];

const TICKER = ["Dental clinics", "Therapy practices", "Interior studios", "Physiotherapists", "Skin clinics", "Architects", "Counsellors"];

export default function Home() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      <header className="nav wrap">
        <Link href="/" className="wordmark" aria-label="StacksGPT home">
          <LogoMark />
          <span>stacksgpt</span>
        </Link>
        <span className="pill">
          <span className="dot" aria-hidden />
          Opening soon
        </span>
      </header>

      <main>
        <section className="hero wrap">
          <div className="hero-copy">
            <p className="tag">Websites for local businesses in India</p>
            <h1>
              Your Google listing is already <mark className="hl">half a website.</mark>
            </h1>
            <p className="hero-sub">
              StacksGPT turns your Google Business Profile into a proper website for your clinic, practice or studio.
              Paste one link, get your site, change anything you like.
            </p>
            <div className="hero-stickers" aria-hidden>
              <span className="sticker s-sun">No agency</span>
              <span className="sticker s-blue">Edit it yourself</span>
              <span className="sticker s-mint">Works on every phone</span>
            </div>
          </div>
          <div className="hero-art">
            <ListingCard />
            <SwoopArrow />
            <PhoneSite />
            <span className="caption c-listing">your Google listing</span>
            <span className="caption c-site">your new website</span>
          </div>
        </section>

        <div className="ticker" aria-label="Built for">
          <div className="ticker-track">
            {[...TICKER, ...TICKER].map((t, i) => (
              <span key={i} aria-hidden={i >= TICKER.length}>
                {t}
              </span>
            ))}
          </div>
        </div>

        <section className="price-block">
          <div className="wrap price-inner">
            <p className="price">₹30,000 to ₹50,000</p>
            <p className="price-copy">
              That is what agencies usually quote for a basic business website, before every change costs extra. Most
              owners just want a page that is right, looks good and is theirs to update. That is what we are building.
            </p>
          </div>
        </section>

        <section className="wrap section">
          <h2 className="section-title">How it will work</h2>
          <ol className="steps">
            {STEPS.map((s, i) => (
              <li key={s.title} className={`step t-${s.tone}`}>
                <span className="step-no">Step {i + 1}</span>
                {s.art}
                <h3>{s.title}</h3>
                <p>{s.body}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="wrap section">
          <h2 className="section-title">
            Made for people busy doing the actual work
          </h2>
          <div className="biz-grid">
            {BUSINESSES.map((b) => (
              <article key={b.name} className="biz">
                <div className="biz-frame">{b.art}</div>
                <h3>{b.name}</h3>
                <p>{b.line}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="closer">
          <div className="wrap closer-inner">
            <p className="closer-big">Opening soon.</p>
            <p className="closer-copy">
              We are building StacksGPT in India, for India&apos;s clinics, practices and studios. Check back shortly.
            </p>
          </div>
        </section>
      </main>

      <footer className="foot wrap">
        <span className="wordmark small">
          <LogoMark size={22} />
          <span>stacksgpt</span>
        </span>
        <span>© {new Date().getFullYear()} StacksGPT · Made in India</span>
      </footer>
    </>
  );
}
