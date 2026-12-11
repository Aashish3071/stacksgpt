import { sendToSentry } from "@/lib/monitoring/sentry";

const posthogToken = process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN;

if (posthogToken && typeof window !== "undefined") {
  const { hostname } = window.location;
  const marketingHost = hostname === "stacksgpt.com" || hostname === "www.stacksgpt.com";
  const localHost = process.env.NODE_ENV === "development" && hostname === "localhost";

  if (marketingHost || localHost) {
    void import("posthog-js/dist/module.no-external").then(({ default: posthog }) => {
      posthog.init(posthogToken, {
        api_host: process.env.NEXT_PUBLIC_POSTHOG_HOST || "https://us.i.posthog.com",
        defaults: "2026-08-30",
        capture_pageview: "history_change",
        capture_pageleave: false,
        autocapture: false,
        disable_session_recording: true,
        disable_surveys: true,
        advanced_disable_flags: true,
        person_profiles: "never",
        persistence: "memory",
        before_send: (event) => {
          if (event?.event !== "$pageview") return null;
          const { pathname, origin } = window.location;
          if (/^\/(?:studio|sites|s|api)(?:\/|$)/.test(pathname)) return null;
          return {
            ...event,
            properties: {
              distinct_id: event.properties?.distinct_id,
              $lib: event.properties?.$lib,
              $lib_version: event.properties?.$lib_version,
              $process_person_profile: false,
              $geoip_disable: true,
              $current_url: origin + pathname,
              $host: hostname,
              $pathname: pathname,
            },
          };
        },
      });
    }).catch(() => {
      // Analytics must not interrupt the page if the SDK chunk cannot load.
    });
  }
}

/** Browser errors go to Sentry when NEXT_PUBLIC_SENTRY_DSN is set. */
const dsn = process.env.NEXT_PUBLIC_SENTRY_DSN;

if (dsn && typeof window !== "undefined") {
  let sent = 0;
  const report = (error: unknown) => {
    // A broken page can throw in a loop; a few reports are enough.
    if (sent++ >= 5) return;
    void sendToSentry(dsn, error, {
      platform: "javascript",
      url: location.origin + location.pathname,
      environment: process.env.NEXT_PUBLIC_VERCEL_ENV ?? process.env.NODE_ENV,
    });
  };
  window.addEventListener("error", (e) => report(e.error ?? e.message));
  window.addEventListener("unhandledrejection", (e) => report(e.reason));
}
