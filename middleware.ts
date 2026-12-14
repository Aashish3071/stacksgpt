import { NextResponse, type NextRequest } from "next/server";
import { isOwnHost } from "@/lib/domains/names";
import { isRetiredPath, retiredPage } from "@/lib/seo/retired";
import { OWN_ADDRESS_HEADER, SITES_DOMAIN, slugFromHost } from "@/lib/sites/address";
import {
  cookieDomain,
  detectLocale,
  isBot,
  isUiLocale,
  landingPath,
  LOCALE_COOKIE,
  LOCALE_HEADER,
  LOCALE_PARAM,
  localeFromLandingPath,
} from "@/lib/i18n/locales";

/**
 * One deployment serves both hosts:
 *   stacksgpt.com       marketing site
 *   app.stacksgpt.com   the builder, whose pages live under /studio
 *
 *   {slug}.stacksgpt.com  a published customer website, served from /s/{slug}
 *   www.ownerdomain.com   the same, on the owner's own domain, from /s/{domain}
 *
 * On the app host, /new is served from /studio/new, and /studio/new
 * redirects to /new so addresses stay clean. On the marketing host in
 * production, /studio redirects to the app host. Locally and on preview
 * deployments, /studio works on any host, and published sites are at
 * /s/{slug} (or {slug}.localhost).
 */

const APP_URL = process.env.NEXT_PUBLIC_APP_URL;
const APP_HOST = APP_URL ? new URL(APP_URL).host : null;

function isAppHost(host: string): boolean {
  return host === APP_HOST || host.startsWith("app.");
}

const SHARED_PAGES = /^\/(?:privacy|terms|refund-policy|report|contact|no-listing|pricing|resources(?:\/.*)?|blog(?:\/.*)?|directory(?:\/.*)?)\/?$/;

/** Files every published site serves for itself. */
const SITE_FILES = /^\/(?:robots\.txt|sitemap\.xml|og\.png)$/;

// Public assets must keep their original path on every StacksGPT host. Without
// this, app.stacksgpt.com rewrites /images/* to /studio/images/* and the Studio
// header logo (and any future shared artwork) returns 404.
// /ingest is the PostHog reverse proxy (see next.config.mjs).
const PASSTHROUGH = /^\/(?:api|ingest|_next|demo|images|favicon\.ico|logo\.jpg|robots\.txt|sitemap\.xml|retired-sitemap\.xml|llms\.txt)(?:\/|$)/;

/** Tells a published site it is on its own address (see OWN_ADDRESS_HEADER). */
function onOwnAddress(request: NextRequest): Headers {
  const headers = new Headers(request.headers);
  headers.set(OWN_ADDRESS_HEADER, "1");
  return headers;
}

export function middleware(request: NextRequest) {
  const host = request.headers.get("host") ?? "";
  const { pathname, search } = request.nextUrl;

  // A published site on its own address, including its own robots.txt
  // and sitemap.xml.
  const slug = slugFromHost(host);
  const onSite = Boolean(slug) && !isAppHost(host);
  const hostname = host.toLowerCase().replace(/:\d+$/, "");
  const isCustom = !slug && Boolean(hostname) && !isOwnHost(hostname) && !isAppHost(host);
  if (onSite && SITE_FILES.test(pathname)) {
    const url = request.nextUrl.clone();
    url.pathname = `/s/${slug}${pathname}`;
    return NextResponse.rewrite(url);
  }

  if (PASSTHROUGH.test(pathname) && !(isCustom && SITE_FILES.test(pathname))) return NextResponse.next();

  // An owner's own domain (www.smilepark.co.uk): the page looks it up.
  if (isCustom) {
    const url = request.nextUrl.clone();
    url.pathname = `/s/${hostname}${pathname === "/" ? "" : pathname}`;
    return NextResponse.rewrite(url, { request: { headers: onOwnAddress(request) } });
  }

  if (onSite) {
    const url = request.nextUrl.clone();
    url.pathname = `/s/${slug}${pathname === "/" ? "" : pathname}`;
    return NextResponse.rewrite(url, { request: { headers: onOwnAddress(request) } });
  }

  // /s/{slug} on any other host: the real address once subdomains are set up.
  const sitePath = pathname.match(/^\/s\/([a-z0-9-]+)((?:\/[^/]+){0,2})\/?$/);
  if (sitePath) {
    return SITES_DOMAIN
      ? NextResponse.redirect(`https://${sitePath[1]}.${SITES_DOMAIN}${sitePath[2] || "/"}${search}`, 308)
      : NextResponse.next();
  }

  const onApp = isAppHost(host);

  // Retire URLs from the former AI-news and blueprint site without keeping
  // those articles or templates available. Customer domains are routed above.
  if (isOwnHost(hostname) && !onSite && !isCustom) {
    // Old articles, categories and blueprints are gone for good: 410 makes
    // Google and Bing drop them from results (see lib/seo/retired.ts).
    if (isRetiredPath(pathname)) return retiredPage();
    let destination: string | undefined;
    if (pathname === "/corrections" || pathname === "/corrections/") destination = "/contact";
    else if (pathname === "/partners" || pathname === "/partners/") destination = "/contact";
    if (destination) {
      const url = request.nextUrl.clone();
      url.pathname = destination;
      return NextResponse.redirect(url, 308);
    }
  }

  // The language of our own pages (landing, sign-in, new website).
  const saved = request.cookies.get(LOCALE_COOKIE)?.value;
  const picked = request.nextUrl.searchParams.get(LOCALE_PARAM);
  if (isUiLocale(picked)) {
    // A language menu link: remember the choice and drop ?hl from the address.
    const url = request.nextUrl.clone();
    url.searchParams.delete(LOCALE_PARAM);
    if (!onApp && (pathname === "/" || localeFromLandingPath(pathname))) url.pathname = landingPath(picked);
    return remember(NextResponse.redirect(url, 307), picked, host);
  }

  const pathLocale = onApp ? null : localeFromLandingPath(pathname);
  const locale =
    pathLocale ??
    detectLocale({
      cookie: saved,
      acceptLanguage: request.headers.get("accept-language"),
      country: request.headers.get("x-vercel-ip-country"),
    });

  // First visit to the English landing page from a German, French or Spanish
  // speaker or region: show them their own. Search engines are never redirected.
  if (!onApp && pathname === "/" && locale !== "en" && request.method === "GET" && !isBot(request.headers.get("user-agent"))) {
    const url = request.nextUrl.clone();
    url.pathname = landingPath(locale);
    const response = NextResponse.redirect(url, 307);
    response.headers.set("Cache-Control", "private, no-store");
    return saved ? response : remember(response, locale, host);
  }

  // The business directory works the same way: /directory/… in English,
  // /de/directory/… in German. Visitors are sent to their language's copy.
  if (!onApp && /^\/directory(?:\/|$)/.test(pathname) && locale !== "en" && request.method === "GET" && !isBot(request.headers.get("user-agent"))) {
    const url = request.nextUrl.clone();
    url.pathname = `/${locale}${pathname}`;
    const response = NextResponse.redirect(url, 307);
    response.headers.set("Cache-Control", "private, no-store");
    return saved ? response : remember(response, locale, host);
  }

  const headers = new Headers(request.headers);
  headers.set(LOCALE_HEADER, locale);
  const pass = (response: NextResponse) => (pathLocale && !saved ? remember(response, pathLocale, host) : response);

  if (onApp) {
    const keep = (response: NextResponse) => keepHandoff(request, response);
    // Shared pages, linked from the builder and from published sites.
    if (SHARED_PAGES.test(pathname)) return keep(NextResponse.next({ request: { headers } }));
    if (pathname === "/studio" || pathname.startsWith("/studio/")) {
      const clean = pathname.slice("/studio".length) || "/";
      return NextResponse.redirect(new URL(`${clean}${search}`, request.url), 308);
    }
    const url = request.nextUrl.clone();
    url.pathname = `/studio${pathname === "/" ? "" : pathname}`;
    return keep(NextResponse.rewrite(url, { request: { headers } }));
  }

  const onMarketingProd = APP_HOST && (host === "stacksgpt.com" || host === "www.stacksgpt.com");
  if (onMarketingProd && (pathname === "/studio" || pathname.startsWith("/studio/"))) {
    const clean = pathname.slice("/studio".length) || "/";
    return NextResponse.redirect(`${APP_URL!.replace(/\/+$/, "")}${clean}${search}`, 308);
  }

  return pass(NextResponse.next({ request: { headers } }));
}

/**
 * A visitor coming from stacksgpt.com brings their PostHog ids in the address
 * (ph_did, ph_sid; see instrumentation-client.ts). A page that redirects
 * (sign-in for a signed-out visitor) would drop them, so they are also kept
 * for two minutes in a cookie on the app host, which the page reads once.
 */
const HANDOFF_COOKIE = "sg_ph";
const SAFE_ID = /^[A-Za-z0-9_-]{8,100}$/;

function keepHandoff(request: NextRequest, response: NextResponse): NextResponse {
  const id = request.nextUrl.searchParams.get("ph_did");
  if (!id || !SAFE_ID.test(id)) return response;
  const session = request.nextUrl.searchParams.get("ph_sid");
  response.cookies.set(HANDOFF_COOKIE, session && SAFE_ID.test(session) ? `${id}.${session}` : id, {
    path: "/",
    maxAge: 120,
    sameSite: "lax",
    secure: request.nextUrl.protocol === "https:",
  });
  return response;
}

/** Remember a visitor's language for a year, on both stacksgpt.com and app.stacksgpt.com. */
function remember(response: NextResponse, locale: string, host: string): NextResponse {
  response.cookies.set(LOCALE_COOKIE, locale, {
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
    sameSite: "lax",
    domain: cookieDomain(host),
  });
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image).*)"],
};
