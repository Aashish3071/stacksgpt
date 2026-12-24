import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { MarketingFooter, MarketingHeader } from "@/components/marketing/Shell";
import {
  BLOG_ARTICLES,
  blogArticleUrl,
  isMultilingualSlug,
} from "@/lib/blog/articles";
import { LocalizedArticleView, localizedArticleMetadata } from "@/components/blog/BlogViews";
import { getLocale } from "@/lib/i18n/server";
import { siteUrl } from "@/app/site";
import "../blog.css";
import { BuilderLink } from "@/components/marketing/BuilderLink";

const GBP_HELP = "https://support.google.com/business/answer/7039811?hl=en";
const GBP_EDIT = "https://support.google.com/business/answer/3039617?hl=en";
const GBP_RANKING = "https://support.google.com/business/answer/7091?hl=en";
const GBP_GUIDELINES = "https://support.google.com/business/answer/3038177?hl=en";

export const dynamicParams = false;

export function generateStaticParams() {
  return BLOG_ARTICLES.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  if (isMultilingualSlug(slug)) return localizedArticleMetadata(slug, "en");
  const article = BLOG_ARTICLES.find((item) => item.slug === slug);
  if (!article) return { title: "Article not found | StacksGPT" };
  const url = blogArticleUrl(article.slug);
  const image = `${url}/opengraph-image`;
  return {
    title: "Google Business Profile vs. Website | StacksGPT",
    description: article.metaDescription,
    alternates: { canonical: url },
    openGraph: {
      type: "article",
      siteName: "StacksGPT",
      title: article.title,
      description: article.metaDescription,
      url,
      publishedTime: `${article.publishedAt}T12:00:00Z`,
      authors: [siteUrl("/blog")],
      images: [{ url: image, width: 1200, height: 630, alt: article.title }],
    },
    twitter: { card: "summary_large_image", title: article.title, description: article.metaDescription, images: [image] },
  };
}

export default async function BlogArticlePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (isMultilingualSlug(slug)) return <LocalizedArticleView slug={slug} locale="en" />;
  const article = BLOG_ARTICLES.find((item) => item.slug === slug);
  if (!article) notFound();
  const locale = await getLocale();
  const publishedDate = `${article.publishedAt}T12:00:00Z`;
  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "BlogPosting",
      headline: article.title,
      description: article.metaDescription,
      datePublished: publishedDate,
      dateModified: publishedDate,
      mainEntityOfPage: { "@type": "WebPage", "@id": blogArticleUrl(article.slug) },
      author: { "@type": "Organization", name: "StacksGPT Editorial", url: siteUrl("/blog") },
      publisher: { "@type": "Organization", name: "StacksGPT", url: siteUrl("/") },
      image: `${blogArticleUrl(article.slug)}/opengraph-image`,
      articleSection: article.category,
      inLanguage: "en",
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: siteUrl("/") },
        { "@type": "ListItem", position: 2, name: "Resources", item: siteUrl("/resources") },
        { "@type": "ListItem", position: 3, name: "Blog", item: siteUrl("/blog") },
        { "@type": "ListItem", position: 4, name: article.title, item: blogArticleUrl(article.slug) },
      ],
    },
  ].map((item) => JSON.stringify(item).replace(/</g, "\\u003c"));

  return (
    <div className="builder-landing blog-page" lang={locale}>
      <MarketingHeader locale={locale} />
      <main lang="en" className="blog-article-main">
        {jsonLd.map((data, i) => <script key={i} type="application/ld+json" dangerouslySetInnerHTML={{ __html: data }} />)}
        <article className="blog-article">
          <nav className="blog-breadcrumb" aria-label="Breadcrumb"><Link href="/">Home</Link><span>/</span><Link href="/resources">Resources</Link><span>/</span><Link href="/blog">Blog</Link></nav>
          <header className="blog-article-header">
            <p className="blog-meta"><span>{article.category}</span><span>{article.readTime}</span></p>
            <h1>{article.title}</h1>
            <p className="blog-deck">Your Google Business Profile helps people find and contact you. A website gives you room to explain what you do. Here’s how to decide whether you need both.</p>
            <p className="blog-byline">By StacksGPT Editorial <span>·</span> <time dateTime={publishedDate}>{new Intl.DateTimeFormat("en", { dateStyle: "long", timeZone: "UTC" }).format(new Date(publishedDate))}</time></p>
          </header>

          <div className="blog-article-art" aria-hidden="true"><div className="blog-article-art-card"><span>ON GOOGLE</span><strong>Your business profile</strong><small>Hours · Photos · Reviews · Directions</small></div><span className="blog-article-art-plus">+</span><div className="blog-article-art-card site-card"><span>YOUR WEBSITE</span><strong>Your business, in more detail</strong><small>Services · What to expect · Contact</small></div></div>

          <div className="blog-article-body">
            <p className="blog-answer"><strong>Short answer:</strong> They do different jobs. A Google Business Profile can show your business on Google Search and Maps. A website gives you a page you can shape around your services, customer questions, and next steps. Many businesses use both, but the right choice depends on what customers need to know before they get in touch.</p>

            <section id="profile">
              <h2>What a Google Business Profile does well</h2>
              <p>A Business Profile helps you manage how your business appears across Google Search and Maps. Depending on your business and settings, people can see useful basics such as your hours, phone, location or service area, photos, and customer reviews. You can also share your website on the profile when you have one.</p>
              <p>That makes the profile a strong place for people to confirm the essentials: “Is this the right business?”, “Are they open?”, and “How do I call or get directions?” Google recommends keeping profile information accurate and complete so customers can understand what you do and when you’re available.</p>
              <p className="blog-source">Google’s guides: <a href={GBP_HELP} target="_blank" rel="noreferrer">Get started with a Business Profile</a> and <a href={GBP_EDIT} target="_blank" rel="noreferrer">edit your Business Profile</a>.</p>
            </section>

            <section id="website">
              <h2>What a website adds</h2>
              <p>A profile has a set format. On your website, you decide how to organize the information and what you want to explain. That can include:</p>
              <ul>
                <li>A clear description of the services you offer and who they’re for.</li>
                <li>More detail about how a service works, what to expect, or how to prepare.</li>
                <li>Your own project photos, portfolio, menu, or other useful business information.</li>
                <li>A clear way to call, ask a question, request an enquiry, or book if your business offers that.</li>
              </ul>
              <p>A website is also a place you can link to from your Business Profile and share in messages, emails, or printed materials. It doesn’t replace keeping your profile up to date. It gives interested customers another useful place to learn about your business.</p>
            </section>

            <section id="both">
              <h2>When using both makes sense</h2>
              <p>Using a profile and a website together can be useful when a customer needs more than your address and opening hours before deciding to contact you. For example, a therapist may want to explain the types of appointments offered. A home-service business may need to describe its service area and the jobs it takes on. A designer may want to show examples of previous work.</p>
              <p>If your profile already answers the questions customers ask and you don’t need a separate page yet, you can start with the profile. Consider adding a website when you have information to share that doesn’t fit comfortably there, or when customers would benefit from a clearer path to your next step.</p>
            </section>

            <section id="ranking">
              <h2>Will a website improve your local Google ranking?</h2>
              <p>Don’t treat a website as a ranking guarantee. Google says local results are mainly based on relevance, distance, and prominence. Its guidance does not say that simply adding a website guarantees a higher position. A useful, accurate website can help customers understand your business, but local visibility depends on more than one page or one setting.</p>
              <p>Keep your Business Profile accurate, and make sure the details on your website agree with the business information you intend customers to rely on. If your business serves customers at their locations and hides its street address on Google, don’t publish that private address on your website by mistake.</p>
              <p className="blog-source">Read Google’s <a href={GBP_RANKING} target="_blank" rel="noreferrer">guidance on local ranking</a> and <a href={GBP_GUIDELINES} target="_blank" rel="noreferrer">guidelines for representing your business</a>.</p>
            </section>

            <section id="checklist">
              <h2>A simple checklist for a small-business website</h2>
              <p>If you decide a website would help, a first page can be simple. Before you publish, check that it answers these questions:</p>
              <ol>
                <li><strong>Who are you and what do you do?</strong> Use the name customers know and a plain description of your business.</li>
                <li><strong>What can customers contact you about?</strong> List the services you actually provide. Leave out anything you don’t offer.</li>
                <li><strong>Where and when can customers reach you?</strong> Check your phone, hours, address, or service area. Only show an address if it’s appropriate for your business.</li>
                <li><strong>What should they do next?</strong> Make the main action clear, whether that’s calling, asking a question, requesting an enquiry, or visiting.</li>
                <li><strong>Does it work on a phone?</strong> Review the wording, buttons, images, and contact details on a small screen.</li>
              </ol>
              <p>Start from verified information, then review every detail yourself. Don’t publish claims, prices, qualifications, or promises unless you can confirm they are accurate.</p>
            </section>

            <section id="start">
              <h2>Start with the information you already have</h2>
              <p>If your Google listing is current, it can save you from beginning with a blank page. StacksGPT uses a Google Maps listing as a starting point for a website preview. You can check the result, make edits, and choose whether to publish it.</p>
              <p>There’s no need to publish just because a page has been generated. Review it first, correct anything that’s missing or wrong, and decide whether a separate website is useful for your customers.</p>
            </section>

            <aside className="blog-cta">
              <p className="blog-eyebrow">A SIMPLE FIRST STEP</p>
              <h2>See what your business could look like online.</h2>
              <p>Create a free homepage preview from your Google listing, then review it before deciding what to do next.</p>
              <BuilderLink href="/studio/new">Build my free preview <span aria-hidden="true">→</span></BuilderLink>
            </aside>

            <footer className="blog-article-foot">
              <p>Topics: Google Business Profile, small-business website, local business</p>
              <nav aria-label="Related reading"><Link href="/resources/quickstart">How to build your website from a Google listing →</Link><Link href="/resources">More StacksGPT resources →</Link></nav>
            </footer>
          </div>
        </article>
      </main>
      <MarketingFooter locale={locale} />
    </div>
  );
}
