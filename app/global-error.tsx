"use client";

import { useEffect } from "react";
import posthog from "posthog-js";
import { sendToSentry } from "@/lib/monitoring/sentry";

/** Last-resort error page, used when the root layout itself fails. */
export default function GlobalError({ error }: { error: Error & { digest?: string } }) {
  useEffect(() => {
    posthog.captureException(error);
    void sendToSentry(process.env.NEXT_PUBLIC_SENTRY_DSN, error, {
      platform: "javascript",
      url: location.origin + location.pathname,
      tags: error.digest ? { digest: error.digest } : undefined,
    });
  }, [error]);

  return (
    <html lang="en">
      <body style={{ fontFamily: "system-ui, sans-serif", textAlign: "center", padding: "15vh 24px" }}>
        <h1>Something went wrong</h1>
        <p>Please reload the page in a moment.</p>
      </body>
    </html>
  );
}
