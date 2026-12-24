import type { Metadata } from "next";
import Link from "next/link";
import { MarketingFooter, MarketingHeader } from "@/components/marketing/Shell";
import { siteUrl } from "@/app/site";
import {
  BLOG_ARTICLES,
  blogAlternates,
  blogArticlesForLocale,
  blogArticleUrl,
  blogPath,
  getLocalizedArticle,
  isMultilingualSlug,
} from "@/lib/blog/articles";
import { BLOG_UI, type ArticleBlock, type MultilingualArticleSlug } from "@/lib/blog/localized-articles";
import { landingPath, localeDir, UI_LOCALES, type UiLocale } from "@/lib/i18n/locales";
import "@/app/blog/blog.css";
import { BuilderLink } from "@/components/marketing/BuilderLink";

/** "Read more" arrows point the way the text runs. */
const arrow = (locale: UiLocale) => (localeDir(locale) === "rtl" ? "←" : "→");

const OG_LOCALE: Record<UiLocale, string> = {
  en: "en_US",
  de: "de_DE",
  fr: "fr_FR",
  es: "es_ES",
  it: "it_IT",
  nl: "nl_NL",
  pt: "pt_PT",
  pl: "pl_PL",
  ar: "ar_AR",
};

export function blogIndexMetadata(locale: UiLocale): Metadata {
  const ui = BLOG_UI[locale];
  const url = siteUrl(blogPath(locale));
  return {
    title: ui.indexTitle,
    description: ui.indexDescription,
    alternates: { canonical: url, languages: blogAlternates() },
    openGraph: {
      type: "website",
      siteName: "StacksGPT",
      title: ui.indexTitle,
      description: ui.indexDescription,
      url,
      locale: OG_LOCALE[locale],
      alternateLocale: UI_LOCALES.filter((l) => l !== locale).map((l) => OG_LOCALE[l]),
    },
  };
}

export function localizedArticleMetadata(slug: MultilingualArticleSlug, locale: UiLocale): Metadata {
  const base = BLOG_ARTICLES.find((a) => a.slug === slug)!;
  const content = getLocalizedArticle(slug, locale);
  const url = blogArticleUrl(slug, locale);
  const image = `${url}/opengraph-image`;
  return {
    title: content.seoTitle,
    description: content.metaDescription,
    alternates: { canonical: url, languages: blogAlternates(slug) },
    openGraph: {
      type: "article",
      siteName: "StacksGPT",
      title: content.title,
      description: content.metaDescription,
      url,
      locale: OG_LOCALE[locale],
      alternateLocale: UI_LOCALES.filter((l) => l !== locale).map((l) => OG_LOCALE[l]),
      publishedTime: `${base.publishedAt}T12:00:00Z`,
      authors: [siteUrl(blogPath(locale))],
      images: [{ url: image, width: 1200, height: 630, alt: content.title }],
    },
    twitter: {
      card: "summary_large_image",
      title: content.title,
      description: content.metaDescription,
      images: [image],
    },
  };
}

export function BlogIndexView({ locale }: { locale: UiLocale }) {
  const ui = BLOG_UI[locale];
  const articles = blogArticlesForLocale(locale);
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Blog",
    name: ui.blogName,
    description: ui.indexDescription,
    url: siteUrl(blogPath(locale)),
    inLanguage: locale,
    blogPost: articles.map((post) => ({
      "@type": "BlogPosting",
      headline: post.title,
      url: blogArticleUrl(post.slug, isMultilingualSlug(post.slug) ? locale : "en"),
      datePublished: post.publishedAt,
      description: post.excerpt,
    })),
  };

  return (
    <div className="builder-landing blog-page" lang={locale} dir={localeDir(locale)}>
      <MarketingHeader locale={locale} localeHref={(l) => blogPath(l)} />
      <main lang={locale} dir={localeDir(locale)}>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
        <section className="hero blog-hero">
          <div className="wrap hero-head">
            <p className="kicker">{ui.kicker}</p>
            <h1>{ui.heroTitle}</h1>
            <p className="lead">{ui.heroLead}</p>
          </div>
        </section>
        <section className="wrap blog-index" aria-labelledby="blog-latest-title">
          <div className="blog-index-head">
            <div>
              <p className="blog-eyebrow">{ui.ideasEyebrow}</p>
              <h2 id="blog-latest-title">{ui.latestHeading}</h2>
            </div>
            <Link href="/resources">
              {ui.allResources} <span aria-hidden="true">{arrow(locale)}</span>
            </Link>
          </div>
          {articles.map((article) => {
            const href = blogPath(isMultilingualSlug(article.slug) ? locale : "en", article.slug);
            const art = isMultilingualSlug(article.slug)
              ? getLocalizedArticle(article.slug, locale).art
              : {
                  leftLabel: "ON GOOGLE",
                  leftTitle: "Google Business Profile",
                  leftSub: "Hours · Photos · Reviews",
                  rightLabel: "YOUR WEBSITE",
                  rightTitle: "Your website",
                  rightSub: "Services · Contact",
                };
            return (
              <article key={article.slug} className="blog-feature">
                <Link href={href} className="blog-feature-art" aria-label={`${ui.readArticle}: ${article.title}`}>
                  <span className="blog-browser" aria-hidden="true">
                    <i />
                    <i />
                    <i />
                    <b>{art.leftLabel}</b>
                  </span>
                  <span className="blog-vs" aria-hidden="true">
                    <span>{art.leftTitle}</span>
                    <strong>+</strong>
                    <span>{art.rightTitle}</span>
                  </span>
                  <span className="blog-art-caption" aria-hidden="true">
                    {art.rightSub}
                  </span>
                </Link>
                <div className="blog-feature-copy">
                  <p className="blog-meta">
                    <span>{article.category}</span>
                    <span>{article.readTime}</span>
                  </p>
                  <h2>
                    <Link href={href}>{article.title}</Link>
                  </h2>
                  <p>{article.excerpt}</p>
                  <p className="blog-byline">
                    {ui.bylinePrefix} <span>·</span>{" "}
                    <time dateTime={article.publishedAt}>
                      {new Intl.DateTimeFormat(locale, { dateStyle: "long", timeZone: "UTC" }).format(
                        new Date(`${article.publishedAt}T12:00:00Z`),
                      )}
                    </time>
                  </p>
                  <Link href={href} className="blog-read-link">
                    {ui.readArticle} <span aria-hidden="true">{arrow(locale)}</span>
                  </Link>
                </div>
              </article>
            );
          })}
        </section>
        <section className="blog-bottom">
          <div className="wrap blog-bottom-inner">
            <div>
              <p className="blog-eyebrow">{ui.bottomEyebrow}</p>
              <h2>{ui.bottomTitle}</h2>
            </div>
            <Link href="/resources/quickstart">
              {ui.bottomLink} <span aria-hidden="true">{arrow(locale)}</span>
            </Link>
          </div>
        </section>
      </main>
      <MarketingFooter locale={locale} localeHref={(l) => blogPath(l)} />
    </div>
  );
}

function renderBlock(block: ArticleBlock, index: number, isStartSection: boolean, locale: UiLocale, startLinkLabel: string) {
  if (block.type === "p") {
    if (isStartSection && block.text.includes(startLinkLabel)) {
      const idx = block.text.indexOf(startLinkLabel);
      const before = block.text.slice(0, idx);
      const after = block.text.slice(idx + startLinkLabel.length);
      return (
        <p key={index}>
          {before}
          <Link href={landingPath(locale)}>{startLinkLabel}</Link>
          {after}
        </p>
      );
    }
    return <p key={index}>{block.text}</p>;
  }
  if (block.type === "ul") {
    const linkText = (text: string) => {
      const idx = startLinkLabel ? text.indexOf(startLinkLabel) : -1;
      if (idx === -1) return text;
      return (
        <>
          {text.slice(0, idx)}
          <Link href={landingPath(locale)}>{startLinkLabel}</Link>
          {text.slice(idx + startLinkLabel.length)}
        </>
      );
    };
    return (
      <ul key={index}>
        {block.items.map((item, i) => {
          const colon = item.indexOf(":");
          if (colon > 0 && colon < 60) {
            return (
              <li key={i}>
                <strong>{item.slice(0, colon + 1)}</strong>
                {linkText(item.slice(colon + 1))}
              </li>
            );
          }
          return <li key={i}>{linkText(item)}</li>;
        })}
      </ul>
    );
  }
  if (block.type === "ol") {
    return (
      <ol key={index}>
        {block.items.map((item, i) => (
          <li key={i}>
            <strong>{item.lead}</strong> {item.text}
          </li>
        ))}
      </ol>
    );
  }
  return (
    <p key={index} className="blog-source">
      {block.before}
      {block.links.length === 1 ? (
        <a href={block.links[0].href} target="_blank" rel="noreferrer">
          {block.links[0].label}
        </a>
      ) : (
        <>
          <a href={block.links[0].href} target="_blank" rel="noreferrer">
            {block.links[0].label}
          </a>
          {block.between}
          <a href={block.links[1].href} target="_blank" rel="noreferrer">
            {block.links[1].label}
          </a>
        </>
      )}
      {block.after}
    </p>
  );
}

export function LocalizedArticleView({ slug, locale }: { slug: MultilingualArticleSlug; locale: UiLocale }) {
  const base = BLOG_ARTICLES.find((a) => a.slug === slug)!;
  const content = getLocalizedArticle(slug, locale);
  const ui = BLOG_UI[locale];
  const publishedDate = `${base.publishedAt}T12:00:00Z`;
  const canonical = blogArticleUrl(slug, locale);

  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "BlogPosting",
      headline: content.title,
      description: content.metaDescription,
      datePublished: publishedDate,
      dateModified: publishedDate,
      mainEntityOfPage: { "@type": "WebPage", "@id": canonical },
      author: { "@type": "Organization", name: "StacksGPT Editorial", url: siteUrl(blogPath(locale)) },
      publisher: { "@type": "Organization", name: "StacksGPT", url: siteUrl("/") },
      image: `${canonical}/opengraph-image`,
      articleSection: content.category,
      inLanguage: locale,
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: ui.home, item: siteUrl(landingPath(locale)) },
        { "@type": "ListItem", position: 2, name: ui.resources, item: siteUrl("/resources") },
        { "@type": "ListItem", position: 3, name: ui.blog, item: siteUrl(blogPath(locale)) },
        { "@type": "ListItem", position: 4, name: content.title, item: canonical },
      ],
    },
  ].map((item) => JSON.stringify(item).replace(/</g, "\\u003c"));

  return (
    <div className="builder-landing blog-page" lang={locale} dir={localeDir(locale)}>
      <MarketingHeader locale={locale} localeHref={(l) => blogPath(l, slug)} />
      <main lang={locale} dir={localeDir(locale)} className="blog-article-main">
        {jsonLd.map((data, i) => (
          <script key={i} type="application/ld+json" dangerouslySetInnerHTML={{ __html: data }} />
        ))}
        <article className="blog-article">
          <nav className="blog-breadcrumb" aria-label="Breadcrumb">
            <Link href={landingPath(locale)}>{ui.home}</Link>
            <span>/</span>
            <Link href="/resources">{ui.resources}</Link>
            <span>/</span>
            <Link href={blogPath(locale)}>{ui.blog}</Link>
          </nav>
          <header className="blog-article-header">
            <p className="blog-meta">
              <span>{content.category}</span>
              <span>{content.readTime}</span>
            </p>
            <h1>{content.title}</h1>
            <p className="blog-deck">{content.deck}</p>
            <p className="blog-byline">
              {ui.bylinePrefix} <span>·</span>{" "}
              <time dateTime={publishedDate}>
                {new Intl.DateTimeFormat(locale, { dateStyle: "long", timeZone: "UTC" }).format(new Date(publishedDate))}
              </time>
            </p>
          </header>

          <div className="blog-article-art" aria-hidden="true">
            <div className="blog-article-art-card">
              <span>{content.art.leftLabel}</span>
              <strong>{content.art.leftTitle}</strong>
              <small>{content.art.leftSub}</small>
            </div>
            <span className="blog-article-art-plus">+</span>
            <div className="blog-article-art-card site-card">
              <span>{content.art.rightLabel}</span>
              <strong>{content.art.rightTitle}</strong>
              <small>{content.art.rightSub}</small>
            </div>
          </div>

          <div className="blog-article-body">
            <p className="blog-answer">
              <strong>{content.shortAnswerLabel}</strong> {content.shortAnswer}
            </p>

            {content.sections.map((section) => (
              <section key={section.id} id={section.id}>
                <h2>{section.heading}</h2>
                {section.blocks.map((block, i) =>
                  renderBlock(block, i, section.id === "start", locale, content.startLinkLabel),
                )}
              </section>
            ))}

            <aside className="blog-cta">
              <p className="blog-eyebrow">{ui.ctaEyebrow}</p>
              <h2>{ui.ctaTitle}</h2>
              <p>{ui.ctaBody}</p>
              <BuilderLink href="/studio/new">
                {ui.ctaButton} <span aria-hidden="true">{arrow(locale)}</span>
              </BuilderLink>
            </aside>

            <footer className="blog-article-foot">
              <p>
                {content.topicsLabel} {content.topics}
              </p>
              <nav aria-label="Related reading">
                <Link href="/blog/google-business-profile-vs-website">{ui.relatedGbp} {arrow(locale)}</Link>
                <Link href="/resources/quickstart">{ui.relatedQuickstart} {arrow(locale)}</Link>
                <Link href="/resources">{ui.relatedResources} {arrow(locale)}</Link>
              </nav>
            </footer>
          </div>
        </article>
      </main>
      <MarketingFooter locale={locale} localeHref={(l) => blogPath(l, slug)} />
    </div>
  );
}
