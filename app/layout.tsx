import type { Metadata, Viewport } from "next";
import "@fontsource-variable/schibsted-grotesk/index.css";
import "@fontsource-variable/atkinson-hyperlegible-next/index.css";
// Arabic letters only: the browser downloads it when a page has Arabic text.
import "@fontsource-variable/noto-sans-arabic/index.css";
import "./globals.css";
import { cookies, headers } from "next/headers";
import { LOCALE_HEADER, isUiLocale, localeDir } from "@/lib/i18n/locales";
import { ConsentBanner } from "@/components/ConsentBanner";
import { GoogleTagManagerBody, GoogleTagManagerHead } from "@/components/GoogleTagManager";
import { CONSENT_COOKIE, consentRequired } from "@/lib/consent";
import { SEO_DESCRIPTION, SEO_TITLE, SITE_NAME, siteUrl } from "./site";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: SEO_TITLE,
  description: SEO_DESCRIPTION,
  applicationName: SITE_NAME,
  // No canonical, robots or og:url here: every page that does not set its
  // own would inherit them, and the 404 page and new routes would all point
  // search engines at the homepage. Each indexable page sets its own.
  openGraph: {
    type: "website",
    siteName: SITE_NAME,
    title: SEO_TITLE,
    description: SEO_DESCRIPTION,
    images: [{ url: "/images/stacksgpt-mark-v4.jpg", alt: SITE_NAME }],
  },
  twitter: {
    card: "summary",
    title: SEO_TITLE,
    description: SEO_DESCRIPTION,
    images: ["/images/stacksgpt-mark-v4.jpg"],
  },
  icons: {
    icon: [
      { url: "/images/stacksgpt-favicon-v4.ico", type: "image/x-icon", sizes: "16x16 32x32 64x64" },
      { url: "/images/stacksgpt-tab-icon-v4.png", type: "image/png", sizes: "64x64" },
    ],
    apple: { url: "/images/stacksgpt-touch-icon-v4.png", sizes: "180x180" },
  },
};

export const viewport: Viewport = {
  themeColor: "#f5f7fb",
  width: "device-width",
  initialScale: 1,
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  // Middleware sets the language of our own pages; published sites set their own on their content.
  const requestHeaders = await headers();
  const locale = requestHeaders.get(LOCALE_HEADER);
  const lang = isUiLocale(locale) ? locale : "en";
  // Visitors from the EU, UK and Switzerland are asked before analytics and ad
  // tags run on our own pages (lib/consent.ts). Elsewhere they run as before.
  const asked = locale !== null && consentRequired(requestHeaders.get("x-vercel-ip-country"));
  const answer = (await cookies()).get(CONSENT_COOKIE)?.value;
  const tracking = locale !== null && (!asked || answer === "yes");
  return (
    <html lang={lang} dir={localeDir(lang)} data-consent={tracking ? "ok" : "pending"} data-consent-asked={asked ? "1" : undefined}>
      {/* Tag Manager only on our own pages: middleware sets the locale header on them, not on published customer sites. */}
      <head>{tracking && <GoogleTagManagerHead />}</head>
      <body>
        {tracking && <GoogleTagManagerBody />}
        {children}
        {asked && !answer && <ConsentBanner lang={lang} />}
      </body>
    </html>
  );
}
