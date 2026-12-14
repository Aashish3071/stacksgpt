import { sendToSentry } from "@/lib/monitoring/sentry";

/**
 * PostHog runs only on StacksGPT's own pages: the marketing site and the app.
 * Published customer websites ({slug}.stacksgpt.com, owners' own domains and
 * /s/{slug}) promise their visitors no trackers, so it never starts there.
 */
const posthogToken = process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN?.trim();
const OUR_HOSTS = new Set(["stacksgpt.com", "www.stacksgpt.com", "app.stacksgpt.com"]);
const appUrl = process.env.NEXT_PUBLIC_APP_URL;
if (appUrl) {
  try {
    OUR_HOSTS.add(new URL(appUrl).hostname);
  } catch {
    // A malformed app URL just leaves the fixed list.
  }
}
/** Paths that show a customer's site, even on one of our hosts. */
const CUSTOMER_SITE_PATH = /^\/s(?:\/|$)/;

function onOurPage(): boolean {
  const { hostname, pathname } = window.location;
  const ours = OUR_HOSTS.has(hostname) || (process.env.NODE_ENV === "development" && hostname === "localhost");
  return ours && !CUSTOMER_SITE_PATH.test(pathname);
}

if (posthogToken && typeof window !== "undefined" && onOurPage()) {
  // Loaded only here, so customer sites never download it.
  void import("posthog-js")
    .then(({ default: posthog }) => {
      // Visitors from the EU, UK and Switzerland have not said yes yet (the layout
      // marks the page): nothing is stored or sent until they accept, which reloads the page.
      const waiting = document.documentElement.dataset.consent === "pending";
      posthog.init(posthogToken, {
        ...(waiting ? { opt_out_capturing_by_default: true, persistence: "memory" as const, disable_session_recording: true } : {}),
        api_host: "/ingest",
        ui_host: process.env.NEXT_PUBLIC_POSTHOG_HOST?.includes("eu.") ? "https://eu.posthog.com" : "https://us.posthog.com",
        defaults: "2026-08-30",
        capture_exceptions: true,
        // Keep the cookie on the host that set it, so it is never sent to customer sites on {slug}.stacksgpt.com.
        cross_subdomain_cookie: false,
        debug: process.env.NODE_ENV === "development",
        // A page that moves to a customer site in the same tab stops sending.
        before_send: (event) => (event && onOurPage() ? event : null),
      });
    })
    .catch(() => {
      // Analytics must not interrupt the page if the SDK chunk cannot load.
    });
} else if (!posthogToken && process.env.NODE_ENV === "development") {
  console.error(
    "NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN variable required by PostHog is missing or un-configured, this causes events to be silently missed. This error stops appearing once NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN is configured",
  );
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
