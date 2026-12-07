import "@fontsource-variable/inter/index.css";
import "@/app/landing.css";
import Link from "next/link";
import type { ReactNode } from "react";
import { LogoMark } from "./Illustrations";

/** Header and footer shared by the marketing pages. */

export function MarketingHeader() {
  return (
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
  );
}

export function MarketingFooter() {
  return (
    <footer className="foot wrap">
      <span className="brand small">
        <LogoMark size={22} />
        <span>StacksGPT</span>
      </span>
      <nav className="foot-links" aria-label="Legal">
        <Link href="/no-listing">No Google listing?</Link>
        <Link href="/privacy">Privacy</Link>
        <Link href="/terms">Terms</Link>
        <Link href="/report">Report a website</Link>
      </nav>
      <span>© {new Date().getFullYear()} StacksGPT.</span>
    </footer>
  );
}

/** A plain reading page: legal text, help articles, forms. */
export function DocPage({ title, updated, children }: { title: string; updated?: string; children: ReactNode }) {
  return (
    <div className="builder-landing">
      <MarketingHeader />
      <main className="wrap doc">
        <h1>{title}</h1>
        {updated && <p className="doc-updated">Last updated {updated}</p>}
        {children}
      </main>
      <MarketingFooter />
    </div>
  );
}
