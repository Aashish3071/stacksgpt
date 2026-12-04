import { NextResponse, type NextRequest } from "next/server";

/**
 * One deployment serves both hosts:
 *   stacksgpt.com       marketing site
 *   app.stacksgpt.com   the builder, whose pages live under /studio
 *
 * On the app host, /new is served from /studio/new, and /studio/new
 * redirects to /new so addresses stay clean. On the marketing host in
 * production, /studio redirects to the app host. Locally and on preview
 * deployments, /studio works on any host.
 */

const APP_URL = process.env.NEXT_PUBLIC_APP_URL;
const APP_HOST = APP_URL ? new URL(APP_URL).host : null;

function isAppHost(host: string): boolean {
  return host === APP_HOST || host.startsWith("app.");
}

const PASSTHROUGH = /^\/(?:api|_next|demo|favicon\.ico|logo\.jpg|robots\.txt|sitemap\.xml)(?:\/|$)/;

export function middleware(request: NextRequest) {
  const host = request.headers.get("host") ?? "";
  const { pathname, search } = request.nextUrl;

  if (PASSTHROUGH.test(pathname)) return NextResponse.next();

  if (isAppHost(host)) {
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
