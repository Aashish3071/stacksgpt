"use client";

import { useEffect } from "react";
import { sendToSentry } from "@/lib/monitoring/sentry";

/**
 * Shown when a page fails to render. The error is reported if Sentry is set up.
 * "Try again" loads the page anew: Next.js's own reset() only draws the same
 * failed answer again, so when the server or the connection failed it did nothing.
 */
export default function ErrorPage({ error }: { error: Error & { digest?: string } }) {
  useEffect(() => {
    // Loaded on demand so customer sites never download PostHog; it only sends where it was started.
    void import("posthog-js").then(({ default: posthog }) => {
      if (posthog.__loaded) posthog.captureException(error);
    });
    void sendToSentry(process.env.NEXT_PUBLIC_SENTRY_DSN, error, {
      platform: "javascript",
      url: location.origin + location.pathname,
      tags: error.digest ? { digest: error.digest } : undefined,
    });
  }, [error]);

  return (
    <main style={{ maxWidth: 520, margin: "15vh auto", padding: 24, fontFamily: "system-ui, sans-serif", textAlign: "center" }}>
      <h1 style={{ fontSize: 26, margin: "0 0 8px" }}>Something went wrong</h1>
      <p style={{ color: "#555", lineHeight: 1.6 }}>Sorry, this page could not be shown. Please try again in a moment.</p>
      <button
        type="button"
        onClick={() => window.location.reload()}
        style={{ marginTop: 16, padding: "10px 18px", font: "inherit", fontWeight: 600, border: 0, borderRadius: 8, background: "#5740b3", color: "#fff", cursor: "pointer" }}
      >
        Try again
      </button>
    </main>
  );
}
