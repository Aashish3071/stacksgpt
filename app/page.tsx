import Link from "next/link";
import {
  BrowserMockup,
  Check,
  LampIcon,
  LogoMark,
  MoreIcon,
  TalkIcon,
  ToothIcon,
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

const ASSURANCES = [
  "No technical knowledge needed",
  "Change words and photos yourself, any time",
  "Looks right on phones and computers",
];

const STEPS = [
  {
    title: "Paste your Google link",
    body: "Open your business on Google Maps, tap Share and paste the link. Your name, address, timings, photos and reviews come across on their own.",
  },
  {
    title: "Review your new website",
    body: "You then see a complete website designed for your kind of business, with buttons for patients and clients to call or find you.",
  },
  {
    title: "Make changes and publish",
    body: "Edit any text or photo the way you would in a document. When you are happy, publish it on your own web address.",
  },
];

const AUDIENCE = [
  { icon: <ToothIcon />, name: "Dentists and clinics", line: "Treatments, timings and a clear way for patients to call or book." },
  { icon: <TalkIcon />, name: "Therapists and counsellors", line: "A calm, private page with a confidential way to get in touch." },
  { icon: <LampIcon />, name: "Interior designers", line: "Your best projects shown properly, with a simple consultation request." },
  { icon: <MoreIcon />, name: "Other local professionals", line: "Physiotherapists, architects, skin clinics and similar practices." },
];

const FAQ = [
  {
    q: "Do I need to know anything about websites?",
    a: "No. If you can paste a link and type a message, you can use StacksGPT. Everything is explained in plain language as you go.",
  },
  {
    q: "What if my business is not on Google yet?",
    a: "You will need a Google Business Profile, the listing that appears on Google Maps. We will show you how to set one up, step by step.",
  },
  {
    q: "Can I change the website later?",
    a: "Yes, as often as you like. Update timings, photos, treatments or prices yourself, without waiting for anyone.",
  },
  {
    q: "What will it cost?",
    a: "We will share pricing before we open. Our aim is simple: a good website for a fraction of what an agency would charge.",
  },
];

export default function Home() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      <header className="nav">
        <div className="wrap nav-inner">
          <Link href="/" className="brand" aria-label="StacksGPT home">
            <LogoMark />
            <span>StacksGPT</span>
          </Link>
          <span className="status">
            <span className="status-dot" aria-hidden />
            Opening soon
          </span>
        </div>
      </header>

      <main>
        <section className="hero wrap">
          <div className="hero-copy">
            <p className="eyebrow">Websites for clinics, practices and studios in India</p>
            <h1>A proper website for your practice, made from your Google listing.</h1>
            <p className="lead">
              Your Google Business Profile already has your timings, address, photos and reviews. StacksGPT turns it into
              a professional website that you own and can update yourself.
            </p>
            <ul className="assure">
              {ASSURANCES.map((a) => (
                <li key={a}>
                  <Check />
                  {a}
                </li>
              ))}
            </ul>
          </div>
          <div className="hero-visual">
            <BrowserMockup />
          </div>
        </section>

        <section className="problem">
          <div className="wrap problem-inner">
            <div>
              <p className="eyebrow">Why we are building this</p>
              <p className="figure">₹30,000 to ₹50,000</p>
              <p className="figure-note">is what agencies commonly quote for a basic business website.</p>
            </div>
            <div className="problem-copy">
              <p>
                Then every small change means another call, another wait and often another bill. Do-it-yourself tools
                promise to be easy, but leave you with a blank page and a long list of decisions.
              </p>
              <p>
                Most doctors, therapists and designers want something simpler: a website that is correct,
                looks professional and is theirs to keep up to date.
              </p>
            </div>
          </div>
        </section>

        <section className="wrap section">
          <p className="eyebrow">How it will work</p>
          <h2>Three steps, no technical work.</h2>
          <ol className="steps">
            {STEPS.map((s, i) => (
              <li key={s.title}>
                <span className="step-num">{i + 1}</span>
                <h3>{s.title}</h3>
                <p>{s.body}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="wrap section">
          <p className="eyebrow">Who it is for</p>
          <h2>Built for professionals who would rather be with their clients.</h2>
          <div className="audience">
            {AUDIENCE.map((a) => (
              <article key={a.name}>
                {a.icon}
                <h3>{a.name}</h3>
                <p>{a.line}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="wrap section faq-section">
          <div>
            <p className="eyebrow">Questions</p>
            <h2>Common questions</h2>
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

        <section className="closing">
          <div className="wrap closing-inner">
            <h2>StacksGPT is opening soon.</h2>
            <p>
              We are building it in India, for India&apos;s clinics, practices and studios. Please check back shortly.
            </p>
          </div>
        </section>
      </main>

      <footer className="foot">
        <div className="wrap foot-inner">
          <span className="brand small">
            <LogoMark size={22} />
            <span>StacksGPT</span>
          </span>
          <span>© {new Date().getFullYear()} StacksGPT. Made in India.</span>
        </div>
      </footer>
    </>
  );
}
