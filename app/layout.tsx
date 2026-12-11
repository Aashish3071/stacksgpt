import type { Metadata, Viewport } from "next";
import "@fontsource-variable/schibsted-grotesk/index.css";
import "@fontsource-variable/atkinson-hyperlegible-next/index.css";
// Arabic letters only: the browser downloads it when a page has Arabic text.
import "@fontsource-variable/noto-sans-arabic/index.css";
import "./globals.css";
import { headers } from "next/headers";
import { LOCALE_HEADER, isUiLocale, localeDir } from "@/lib/i18n/locales";
import { GoogleTagManagerBody, GoogleTagManagerHead } from "@/components/GoogleTagManager";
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
  const locale = (await headers()).get(LOCALE_HEADER);
  const lang = isUiLocale(locale) ? locale : "en";
  return (
    <html lang={lang} dir={localeDir(lang)}>
      {/* Tag Manager only on our own pages: middleware sets the locale header on them, not on published customer sites. */}
      <head>{locale !== null && <GoogleTagManagerHead />}</head>
      <body>
        {locale !== null && <GoogleTagManagerBody />}
        {children}
      </body>
    </html>
  );
}
