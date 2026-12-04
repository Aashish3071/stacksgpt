import Link from "next/link";
import {
  DentistArt,
  FlowLane,
  Icons,
  InteriorArt,
  ListingCard,
  LogoMark,
  MiniSite,
  PasteBar,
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
  { icon: Icons.star, from: "Reviews and rating", to: "A reviews section that builds trust" },
  { icon: Icons.clock, from: "Opening hours", to: "Timings, always up to date" },
  { icon: Icons.photo, from: "Photos", to: "A gallery of your clinic or studio" },
  { icon: Icons.phone, from: "Phone number", to: "A one-tap call button" },
  { icon: Icons.pin, from: "Address", to: "A map and directions" },
  { icon: Icons.list, from: "Services", to: "A clear list of what you offer" },
];

const SITES = [
  {
    label: "Dentists",
    theme: { bg: "#f3fbfa", ink: "#0b3b37", accent: "#0f766e", soft: "#d9f0ed" },
    url: "brightsmiledental.in",
    name: "Bright Smile Dental",
    title: "Modern dental care, close to home",
    button: "Book a check-up",
    art: <DentistArt />,
  },
  {
    label: "Therapists",
    theme: { bg: "#f8f6fc", ink: "#2e2840", accent: "#6d5ba8", soft: "#ebe6f5" },
    url: "dranitarao.in",
    name: "Dr Anita Rao",
    title: "A safe space to talk things through",
    button: "Request a session",
    art: <TherapistArt />,
  },
  {
    label: "Interior designers",
    theme: { bg: "#fbf7f2", ink: "#26241f", accent: "#c2643c", soft: "#f3e6d9", font: "Georgia, serif" },
    url: "formandhearth.in",
    name: "Form & Hearth",
    title: "Homes designed around how you live",
    button: "See our projects",
    art: <InteriorArt />,
  },
];

const FAQ = [
  {
    q: "Do I need any technical knowledge?",
    a: "No. If you can paste a link and type a message, you can use StacksGPT. Everything is explained in plain language as you go.",
  },
  {
    q: "What if my business is not on Google yet?",
    a: "You will need a Google Business Profile, the listing that appears on Google Maps. We will show you how to set one up, step by step.",
  },
  {
    q: "Can I change the website later?",
    a: "Yes, as often as you like. Update timings, photos, services or prices yourself, without waiting for anyone.",
  },
  {
    q: "What will it cost?",
    a: "We will share pricing before we open. Our aim is a good website for a fraction of what an agency would charge.",
  },
];

export default function Home() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      <header className="nav wrap">
        <Link href="/" className="brand" aria-label="StacksGPT home">
          <LogoMark />
          <span>StacksGPT</span>
        </Link>
        <span className="status">
          <span className="status-dot" aria-hidden />
          Opening soon
        </span>
      </header>

      <main>
        <section className="hero">
          <div className="wrap hero-head">
            <p className="kicker">For clinics, practices and studios in India</p>
            <h1>
              Paste your Google listing
              <br />
              <span className="blue">Get your website</span>
            </h1>
            <p className="lead">
              StacksGPT turns your Google Business Profile into a professional website you can edit yourself. No
              agency, no technical work.
            </p>
            <PasteBar />
          </div>

          <div className="wrap stage">
            <ListingCard />
            <FlowLane />
            <div className="stage-site">
              <div className="site-tag">Your new website</div>
              <WebsiteMock />
            </div>
          </div>
          <p className="wrap stage-note">Example only. The clinic shown is fictional.</p>
        </section>

        <section className="wrap section">
          <div className="section-head">
            <p className="kicker">Nothing to type twice</p>
            <h2>Everything on your listing, put to work.</h2>
            <p className="section-lead">
              You have already filled in your Google listing. StacksGPT uses those details to build each part of your
              website for you.
            </p>
          </div>
          <div className="mapping">
            {MAPPING.map((m) => (
              <div key={m.from} className="map-row">
                <span className="map-icon">{m.icon}</span>
                <div>
                  <p className="map-from">{m.from}</p>
                  <p className="map-to">
                    <span className="arrow" aria-hidden>
                      →
                    </span>
                    {m.to}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="wrap section">
          <div className="section-head">
            <p className="kicker">Designed for your field</p>
            <h2>A website that looks like it belongs to your profession.</h2>
          </div>
          <div className="sites">
            {SITES.map((s) => (
              <figure key={s.label} className="site-card">
                <MiniSite theme={s.theme} url={s.url} name={s.name} title={s.title} button={s.button} art={s.art} />
                <figcaption>{s.label}</figcaption>
              </figure>
            ))}
          </div>
          <p className="more">Also for physiotherapists, skin clinics, architects, counsellors and other local practices.</p>
        </section>

        <section className="wrap section">
          <div className="compare">
            <div className="cmp cmp-old">
              <p className="cmp-label">The usual way</p>
              <p className="cmp-price">₹30,000 to ₹50,000</p>
              <p className="cmp-sub">commonly quoted by agencies for a basic website</p>
              <ul>
                <li>Long back-and-forth over calls and email</li>
                <li>Every small change means waiting, and often paying again</li>
                <li>Your details typed in from scratch</li>
              </ul>
            </div>
            <div className="cmp cmp-new">
              <p className="cmp-label">With StacksGPT</p>
              <p className="cmp-price">One link</p>
              <p className="cmp-sub">is all you need to get started</p>
              <ul>
                <li>See your website straight away</li>
                <li>Change words, photos and timings yourself, any time</li>
                <li>Built from the details already on your Google listing</li>
              </ul>
            </div>
          </div>
        </section>

        <section className="wrap section faq-wrap">
          <div className="section-head">
            <p className="kicker">Questions</p>
            <h2>Good to know</h2>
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
              <h2>StacksGPT is opening soon.</h2>
              <p>Built in India, for India&apos;s clinics, practices and studios. Please check back shortly.</p>
            </div>
            <span className="closing-badge">
              <span className="status-dot" aria-hidden />
              Opening soon
            </span>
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
    </>
  );
}
