import type { Metadata } from "next";
import Link from "next/link";
import { MarketingFooter, MarketingHeader } from "@/components/marketing/Shell";
import { BLOG_ARTICLES, blogArticleUrl } from "@/lib/blog/articles";
import { getLocale } from "@/lib/i18n/server";
import { siteUrl } from "@/app/site";
import "./blog.css";

export const metadata: Metadata = {
  title: "Small Business Website Blog | StacksGPT",
  description: "Practical advice for small businesses building a useful online presence, from Google Business Profile basics to website planning and publishing.",
  alternates: { canonical: siteUrl("/blog") },
  openGraph: {
    type: "website",
    siteName: "StacksGPT",
    title: "Small Business Website Blog | StacksGPT",
    description: "Practical advice for small businesses building a useful online presence.",
    url: siteUrl("/blog"),
  },
};

export default async function BlogPage() {
  const locale = await getLocale();
  const article = BLOG_ARTICLES[0];
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Blog",
    name: "The StacksGPT Blog",
    description: "Practical advice for small-business websites and online presence.",
    url: siteUrl("/blog"),
    blogPost: BLOG_ARTICLES.map((post) => ({
      "@type": "BlogPosting",
      headline: post.title,
      url: blogArticleUrl(post.slug),
      datePublished: post.publishedAt,
      description: post.excerpt,
    })),
  };
  return (
    <div className="builder-landing blog-page" lang={locale}>
      <MarketingHeader locale={locale} />
      <main lang="en">
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
        <section className="hero blog-hero">
          <div className="wrap hero-head">
            <p className="kicker">THE STACKSGPT BLOG</p>
            <h1>Clear advice for your business online.</h1>
            <p className="lead">Practical answers to the questions that come up when you’re building a website for your business.</p>
          </div>
        </section>
        <section className="wrap blog-index" aria-labelledby="blog-latest-title">
          <div className="blog-index-head">
            <div><p className="blog-eyebrow">IDEAS AND GUIDES</p><h2 id="blog-latest-title">Latest article</h2></div>
            <Link href="/resources">Explore all resources <span aria-hidden="true">→</span></Link>
          </div>
          <article className="blog-feature">
            <Link href={`/blog/${article.slug}`} className="blog-feature-art" aria-label={`Read: ${article.title}`}>
              <span className="blog-browser" aria-hidden="true"><i /><i /><i /><b>YOUR BUSINESS ONLINE</b></span>
              <span className="blog-vs" aria-hidden="true"><span>Google Business<br />Profile</span><strong>+</strong><span>Your website</span></span>
              <span className="blog-art-caption" aria-hidden="true">Two places. One consistent business.</span>
            </Link>
            <div className="blog-feature-copy">
              <p className="blog-meta"><span>{article.category}</span><span>{article.readTime}</span></p>
              <h2><Link href={`/blog/${article.slug}`}>{article.title}</Link></h2>
              <p>{article.excerpt}</p>
              <p className="blog-byline">StacksGPT Editorial <span>·</span> <time dateTime={article.publishedAt}>{new Intl.DateTimeFormat("en", { dateStyle: "long", timeZone: "UTC" }).format(new Date(`${article.publishedAt}T12:00:00Z`))}</time></p>
              <Link href={`/blog/${article.slug}`} className="blog-read-link">Read the article <span aria-hidden="true">→</span></Link>
            </div>
          </article>
        </section>
        <section className="blog-bottom">
          <div className="wrap blog-bottom-inner"><div><p className="blog-eyebrow">START WITH WHAT YOU HAVE</p><h2>From your Google listing to a website you can make your own.</h2></div><Link href="/resources/quickstart">Read the quickstart guide <span aria-hidden="true">→</span></Link></div>
        </section>
      </main>
      <MarketingFooter locale={locale} />
    </div>
  );
}
