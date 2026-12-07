import { NextResponse, type NextRequest } from "next/server";
import { isOwnHost } from "@/lib/domains/names";
import { SITES_DOMAIN, slugFromHost } from "@/lib/sites/address";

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

const SHARED_PAGES = /^\/(?:privacy|terms|report|no-listing)\/?$/;

/** Files every published site serves for itself. */
const SITE_FILES = /^\/(?:robots\.txt|sitemap\.xml|og\.png)$/;

const PASSTHROUGH = /^\/(?:api|_next|demo|favicon\.ico|logo\.jpg|robots\.txt|sitemap\.xml)(?:\/|$)/;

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
    return NextResponse.rewrite(url);
  }

  if (onSite) {
    const url = request.nextUrl.clone();
    url.pathname = `/s/${slug}${pathname === "/" ? "" : pathname}`;
    return NextResponse.rewrite(url);
  }

  // /s/{slug} on any other host: the real address once subdomains are set up.
  const sitePath = pathname.match(/^\/s\/([a-z0-9-]+)(\/[^/]*)?\/?$/);
  if (sitePath) {
    return SITES_DOMAIN
      ? NextResponse.redirect(`https://${sitePath[1]}.${SITES_DOMAIN}${sitePath[2] ?? "/"}${search}`, 308)
      : NextResponse.next();
  }

  if (isAppHost(host)) {
    // Shared pages, linked from the builder and from published sites.
    if (SHARED_PAGES.test(pathname)) return NextResponse.next();
    if (pathname === "/studio" || pathname.startsWith("/studio/")) {
      const clean = pathname.slice("/studio".length) || "/";
      return NextResponse.redirect(new URL(`${clean}${search}`, request.url), 308);
    }
    const url = request.nextUrl.clone();
    url.pathname = `/studio${pathname === "/" ? "" : pathname}`;
    return NextResponse.rewrite(url);
  }

  const onMarketingProd = APP_HOST && (host === "stacksgpt.com" || host === "www.stacksgpt.com");
  if (onMarketingProd && (pathname === "/studio" || pathname.startsWith("/studio/"))) {
    const clean = pathname.slice("/studio".length) || "/";
    return NextResponse.redirect(`${APP_URL!.replace(/\/+$/, "")}${clean}${search}`, 308);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image).*)"],
};
