import type { Metadata } from "next";
import Link from "next/link";
import { MarketingFooter, MarketingHeader } from "@/components/marketing/Shell";
import { getLocale } from "@/lib/i18n/server";
import { siteUrl } from "@/app/site";
import "./resources.css";

export const metadata: Metadata = {
  title: "Website Resources for Small Businesses | StacksGPT",
  description: "Build a website from your Google Business Profile with StacksGPT. Start with the quickstart, then explore practical guides for your business.",
  alternates: { canonical: siteUrl("/resources") },
  openGraph: {
    type: "website",
    siteName: "StacksGPT",
    title: "Website Resources for Small Businesses | StacksGPT",
    description: "A practical guide to building, editing and publishing a website from your Google Business Profile.",
    url: siteUrl("/resources"),
  },
};

export default async function ResourcesPage() {
  const locale = await getLocale();
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: "StacksGPT Resources",
    description: "Guides for building and publishing a small-business website from a Google Business Profile.",
    url: siteUrl("/resources"),
    isPartOf: { "@type": "WebSite", name: "StacksGPT", url: siteUrl("/") },
    mainEntity: {
      "@type": "ItemList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Quickstart guide: Build your website", url: siteUrl("/resources/quickstart") },
        { "@type": "ListItem", position: 2, name: "Google Business Profile vs. Website: Do You Need Both?", url: siteUrl("/blog/google-business-profile-vs-website") },
      ],
    },
  };
  return (
    <div className="builder-landing resources-page" lang={locale}>
      <MarketingHeader locale={locale} />
      <main lang="en">
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
        <section className="hero resources-hero">
          <div className="wrap hero-head">
            <p className="kicker">The StacksGPT resource library</p>
            <h1>Make your business easier to find, understand and contact.</h1>
            <p className="lead">Clear, practical help for turning the information you already share on Google into a website you can make your own.</p>
            <Link className="resources-primary" href="/resources/quickstart">Read the quickstart guide <span aria-hidden="true">↗</span></Link>
          </div>
        </section>

        <section className="wrap resources-content" aria-labelledby="resources-guides-title">
          <div className="resources-section-heading">
            <div>
              <p className="resources-eyebrow">START HERE</p>
              <h2 id="resources-guides-title">Guides and ideas</h2>
            </div>
            <p>Short, useful steps to help you get your website ready for customers.</p>
          </div>
          <div className="resource-grid">
            <article className="resource-card resource-card-guide">
              <Link href="/resources/quickstart" className="resource-card-link" aria-label="Read the StacksGPT quickstart guide">
                <div className="resource-art resource-art-guide" aria-hidden="true">
                  <span className="resource-art-window"><i /><i /><i /></span>
                  <span className="resource-art-line line-one" /><span className="resource-art-line line-two" />
                  <span className="resource-art-step">01 <b>Start with your listing</b></span>
                  <span className="resource-art-step">02 <b>Make the page yours</b></span>
                  <span className="resource-art-step">03 <b>Publish when ready</b></span>
                </div>
                <div className="resource-card-copy">
                  <span className="resource-type">QUICKSTART GUIDE <span>· 8 MIN READ</span></span>
                  <h3>From Google listing to live website</h3>
                  <p>Follow each step, from finding your listing to sharing your published website.</p>
                  <span className="resource-read">Read the guide <span aria-hidden="true">→</span></span>
                </div>
              </Link>
            </article>

            <article className="resource-card resource-card-soon" aria-labelledby="resource-blog-title">
              <Link href="/blog/google-business-profile-vs-website" className="resource-card-link" aria-label="Read: Google Business Profile vs. Website: Do You Need Both?">
              <div className="resource-art resource-art-blog" aria-hidden="true">
                <span className="blog-sheet"><b>Ideas for your website</b><i /><i /><i /><em>THE BLOG</em></span>
                <span className="blog-spark">✳</span>
              </div>
              <div className="resource-card-copy">
                  <span className="resource-type">THE STACKSGPT BLOG <span>· 6 MIN READ</span></span>
                  <h3 id="resource-blog-title">Google Business Profile vs. Website: Do You Need Both?</h3>
                  <p>Understand what each one does, when a website can help, and how to decide what your business needs.</p>
                  <span className="resource-read">Read the article <span aria-hidden="true">→</span></span>
              </div>
              </Link>
            </article>
          </div>
        </section>

        <section className="resources-path" aria-labelledby="resources-path-title">
          <div className="wrap resources-path-inner">
            <div>
              <p className="resources-eyebrow">A SIMPLE START</p>
              <h2 id="resources-path-title">You bring the business. Start with what you’ve already shared.</h2>
              <p>StacksGPT uses your Google listing as a starting point. You can check the details, make changes in your own words and decide when the website goes live.</p>
              <Link href="/resources/quickstart" className="resources-text-link">See every step in the quickstart <span aria-hidden="true">→</span></Link>
            </div>
            <ol className="resources-mini-steps">
              <li><span>1</span><div><b>Find your listing</b><small>Use a Google Maps link or search by name.</small></div></li>
              <li><span>2</span><div><b>Check and edit your page</b><small>Review the details and ask for changes.</small></div></li>
              <li><span>3</span><div><b>Publish when you’re ready</b><small>Choose your web address and share the link.</small></div></li>
            </ol>
          </div>
        </section>
      </main>
      <MarketingFooter locale={locale} />
    </div>
  );
}
