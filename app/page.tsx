import { SEO_DESCRIPTION, SITE_NAME, siteUrl } from "./site";

const POINTS = [
  {
    title: "Built from what you already have",
    body: "Your name, timings, photos, location and reviews are already on Google. We start from there, so you are not starting from a blank page.",
  },
  {
    title: "Made for your kind of business",
    body: "Designs and wording suited to dentists, therapists, interior designers and other local professionals, ready on any phone.",
  },
  {
    title: "Yours to change",
    body: "Edit words, photos and colours yourself, whenever you like. No developer, no waiting, no agency invoice.",
  },
];

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "Organization",
  name: SITE_NAME,
  url: siteUrl("/"),
  logo: siteUrl("/logo.jpg"),
  description: SEO_DESCRIPTION,
};

export default function Home() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <div className="page">
        <header className="top">
          <span className="brand">{SITE_NAME}</span>
          <span className="badge">Coming soon</span>
        </header>

        <main>
          <section className="hero">
            <p className="eyebrow">Websites for local businesses</p>
            <h1>
              Your Google Business Profile, <span>turned into a website.</span>
            </h1>
            <p className="lead">
              StacksGPT is building the simplest way for local businesses in India to get online. Clinics,
              practices and studios already keep their details up to date on Google. We turn that profile into a
              fast, professional website you can edit yourself, without paying an agency ₹30,000 to ₹50,000.
            </p>
          </section>

          <section className="points" aria-label="What we do">
            {POINTS.map((p, i) => (
              <article key={p.title} className="point">
                <span className="num" aria-hidden>
                  0{i + 1}
                </span>
                <h2>{p.title}</h2>
                <p>{p.body}</p>
              </article>
            ))}
          </section>

          <section className="soon">
            <h2>We are launching soon.</h2>
            <p>We are putting the finishing touches on StacksGPT. Check back shortly.</p>
          </section>
        </main>

        <footer className="foot">
          <span>
            © {new Date().getFullYear()} {SITE_NAME}
          </span>
          <span>Made in India</span>
        </footer>
      </div>
    </>
  );
}
