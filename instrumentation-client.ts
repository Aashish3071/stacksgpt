import posthog from "posthog-js";
import { sendToSentry } from "@/lib/monitoring/sentry";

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

// Leave missing tokens unset and the client uninitialized rather than passing an empty or placeholder key.
const posthogToken = process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN?.trim();

if (posthogToken) {
  posthog.init(posthogToken, {
    api_host: "/ingest",
    ui_host: process.env.NEXT_PUBLIC_POSTHOG_HOST?.includes("eu.") ? "https://eu.posthog.com" : "https://us.posthog.com",
    defaults: "2026-08-30",
    capture_exceptions: true,
    // The app's own server reads the distinct and session ids from these headers to tag its errors.
    tracing_headers: [window.location.hostname],
    debug: process.env.NODE_ENV === "development",
  });
} else if (process.env.NODE_ENV === "development") {
  console.error("NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN variable required by PostHog is missing or un-configured, this causes events to be silently missed. This error stops appearing once NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN is configured");
}
