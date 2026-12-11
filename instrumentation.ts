import type { Instrumentation } from "next";
import { sendToSentry } from "@/lib/monitoring/sentry";

export function register() {}

/** Server errors in pages, actions and route handlers go to Sentry when SENTRY_DSN is set, and to PostHog when it is configured. */
export const onRequestError: Instrumentation.onRequestError = async (error, request, context) => {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    try {
      const { getPostHogServer } = await import("@/lib/posthog-server");
      const posthog = getPostHogServer();
      if (posthog) {
        // The browser SDK sends who the user is on each same-origin request.
        const header = (name: string) => {
          const value = request.headers[name];
          return (Array.isArray(value) ? value[0] : value)?.trim() || undefined;
        };
        const sessionId = header("x-posthog-session-id");
        posthog.captureException(error, {
          distinctId: header("x-posthog-distinct-id"),
          properties: {
            ...(sessionId ? { $session_id: sessionId } : {}),
            // The path only: query strings can hold search text.
            path: request.path.split("?")[0],
            route: context.routePath,
            kind: context.routeType,
          },
        });
        await posthog.flush().catch(() => {});
      }
    } catch {
      // Error reporting must never break the request.
    }
  }
  await sendToSentry(process.env.SENTRY_DSN, error, {
    platform: "node",
    // The path only: query strings can hold search text.
    url: request.path.split("?")[0],
    environment: process.env.VERCEL_ENV ?? process.env.NODE_ENV,
    release: process.env.VERCEL_GIT_COMMIT_SHA,
    tags: { route: context.routePath, kind: context.routeType },
  });
};
