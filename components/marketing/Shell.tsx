import "@fontsource-variable/inter/index.css";
import "@/app/landing.css";
import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { landingPath, localeDir, LOCALE_NAMES, LOCALE_PARAM, UI_LOCALES, type UiLocale } from "@/lib/i18n/locales";
import { MESSAGES } from "@/lib/i18n/messages";
import { PRICING } from "@/lib/i18n/pricing";
import { blogPath } from "@/lib/blog/articles";
import { CookieSettingsLink } from "@/components/ConsentBanner";
import { BuilderLink } from "@/components/marketing/BuilderLink";

/** Header and footer shared by the marketing pages. */

export function MarketingHeader({
  locale = "en",
  pricing = false,
  localeHref,
}: {
  locale?: UiLocale;
  pricing?: boolean;
  localeHref?: (l: UiLocale) => string;
}) {
  const t = MESSAGES[locale].common;
  return (
    <header className="nav wrap" lang={locale} dir={localeDir(locale)}>
      <Link href={landingPath(locale)} className="brand" aria-label={t.home}>
        <Image src="/images/stacksgpt-angular-white.png" width={600} height={166} className="brand-lockup" alt="" priority />
      </Link>
      <nav className="nav-actions">
        <details className="resources-menu">
          <summary className="nav-link">{t.resources}<span className="resources-chevron" aria-hidden="true">⌄</span></summary>
          <ul className="resources-dropdown">
            <li><Link href="/resources/quickstart">Quick Start Guide</Link></li>
            <li><Link href={blogPath(locale)}>Blog</Link></li>
          </ul>
        </details>
        <Link href={pricing ? "/pricing" : `/pricing?${LOCALE_PARAM}=${locale}`} className="nav-link" aria-current={pricing ? "page" : undefined}>
          {PRICING[locale].title}
        </Link>
        <LanguageMenu locale={locale} landing={!pricing} localeHref={localeHref} />
        <BuilderLink href="/studio" className="nav-link">
          {t.signIn}
        </BuilderLink>
        <BuilderLink href="/studio/new" className="nav-cta">
          {t.getStarted}
        </BuilderLink>
      </nav>
      <div className="mobile-header-actions">
        <LanguageMenu locale={locale} landing={!pricing} localeHref={localeHref} />
        <details className="mobile-menu">
          <summary aria-label="Open main menu"><span /><span /><span /></summary>
          <nav className="mobile-menu-panel" aria-label="Mobile navigation">
            <section className="mobile-menu-group" aria-labelledby="mobile-resources-heading">
              <h2 id="mobile-resources-heading">{t.resources}</h2>
              <Link href="/resources/quickstart">Quick Start Guide</Link>
              <Link href={blogPath(locale)}>Blog</Link>
            </section>
            <section className="mobile-menu-group" aria-labelledby="mobile-plans-heading">
              <h2 id="mobile-plans-heading">Plans</h2>
              <Link href={pricing ? "/pricing" : `/pricing?${LOCALE_PARAM}=${locale}`} aria-current={pricing ? "page" : undefined}>{PRICING[locale].title}</Link>
            </section>
            <section className="mobile-menu-group mobile-menu-account" aria-labelledby="mobile-account-heading">
              <h2 id="mobile-account-heading">Account</h2>
              <BuilderLink href="/studio" className="mobile-menu-signin">{t.signIn}</BuilderLink>
              <BuilderLink href="/studio/new" className="mobile-menu-cta">{t.getStarted}</BuilderLink>
            </section>
          </nav>
        </details>
      </div>
    </header>
  );
}

/**
 * Links to every language. On the landing page each points at that
 * language's own address; elsewhere the page stays and only the language
 * changes. Either way the choice is remembered (see middleware.ts).
 */
export function LanguageMenu({
  locale,
  landing = true,
  localeHref,
}: {
  locale: UiLocale;
  landing?: boolean;
  localeHref?: (l: UiLocale) => string;
}) {
  return (
    <details className="lang-menu">
      <summary aria-label={MESSAGES[locale].common.language}>
        <GlobeIcon />
        <span>{locale.toUpperCase()}</span>
      </summary>
      <ul>
        {UI_LOCALES.map((l) => (
          <li key={l}>
            <a
              href={`${localeHref ? localeHref(l) : landing ? landingPath(l) : ""}?${LOCALE_PARAM}=${l}`}
              hrefLang={l}
              lang={l}
              aria-current={l === locale ? "true" : undefined}
            >
              {LOCALE_NAMES[l]}
            </a>
          </li>
        ))}
      </ul>
    </details>
  );
}

function GlobeIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
      <circle cx="12" cy="12" r="9" />
      <path d="M3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3z" />
    </svg>
  );
}

export function MarketingFooter({
  locale = "en",
  pricing = false,
  localeHref,
}: {
  locale?: UiLocale;
  pricing?: boolean;
  localeHref?: (l: UiLocale) => string;
}) {
  const t = MESSAGES[locale].common;
  return (
    <footer className="foot wrap" lang={locale} dir={localeDir(locale)}>
      <span className="brand small">
        <Image src="/images/stacksgpt-angular.png" width={600} height={166} className="brand-lockup-footer" alt="StacksGPT" />
      </span>
      <nav className="foot-links" aria-label={t.footerNav}>
        <Link href={pricing ? "/pricing" : `/pricing?${LOCALE_PARAM}=${locale}`} aria-current={pricing ? "page" : undefined}>
          {PRICING[locale].title}
        </Link>
        <Link href="/resources">{t.resources}</Link>
        <Link href="/blog">Blog</Link>
        <Link href="/contact">Contact</Link>
        <Link href="/no-listing">{t.noListing}</Link>
        <Link href="/privacy">{t.privacy}</Link>
        <Link href="/terms">{t.terms}</Link>
        <Link href="/refund-policy">{t.refunds}</Link>
        <Link href="/report">{t.report}</Link>
        <CookieSettingsLink lang={locale} />
      </nav>
      <nav className="foot-langs" aria-label={t.language}>
        {UI_LOCALES.map((l) => (
          <a key={l} href={`${localeHref ? localeHref(l) : pricing ? "/pricing" : landingPath(l)}?${LOCALE_PARAM}=${l}`} hrefLang={l} lang={l} aria-current={l === locale ? "true" : undefined}>
            {LOCALE_NAMES[l]}
          </a>
        ))}
      </nav>
      <span>© {new Date().getFullYear()} StacksGPT.</span>
    </footer>
  );
}

/** A plain reading page: legal text, help articles, forms. */
export function DocPage({
  title,
  updated,
  locale = "en",
  children,
}: {
  title: string;
  updated?: string;
  locale?: UiLocale;
  children: ReactNode;
}) {
  return (
    <div className="builder-landing">
      <MarketingHeader locale={locale} />
      <main className="wrap doc" lang={locale} dir={localeDir(locale)}>
        <h1>{title}</h1>
        {updated && <p className="doc-updated">Last updated {updated}</p>}
        {children}
      </main>
      <MarketingFooter locale={locale} />
    </div>
  );
}
