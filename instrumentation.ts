import type { Instrumentation } from "next";
import { sendToSentry } from "@/lib/monitoring/sentry";

export function register() {}

/** Sends a server-side error to PostHog. Never throws, so it cannot interfere with the request. */
async function captureServerException(error: unknown, path: string, routePath: string, routeType: string) {
  const token = process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN?.trim();
  if (!token || process.env.NEXT_RUNTIME !== "nodejs") {
    if (!token && process.env.NODE_ENV !== "production") {
      console.warn(
        "NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN variable required by PostHog is missing or un-configured, this causes events to be silently missed. This error stops appearing once NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN is configured",
      );
    }
    return;
  }
  try {
    const { PostHog } = await import("posthog-node");
    const client = new PostHog(token, {
      host: process.env.NEXT_PUBLIC_POSTHOG_HOST,
      flushAt: 1,
      flushInterval: 0,
      requestTimeout: 2000,
      fetchRetryCount: 0,
      enableExceptionAutocapture: true,
    });
    client.captureException(error, { properties: { path, route: routePath, route_type: routeType } });
    await client.shutdown(2000);
  } catch {
    // Analytics must never break the request.
  }
}

/** Server errors in pages, actions and route handlers go to Sentry when SENTRY_DSN is set. */
export const onRequestError: Instrumentation.onRequestError = async (error, request, context) => {
  await captureServerException(error, request.path.split("?")[0], context.routePath, context.routeType);
  await sendToSentry(process.env.SENTRY_DSN, error, {
    platform: "node",
    // The path only: query strings can hold search text.
    url: request.path.split("?")[0],
    environment: process.env.VERCEL_ENV ?? process.env.NODE_ENV,
    release: process.env.VERCEL_GIT_COMMIT_SHA,
    tags: { route: context.routePath, kind: context.routeType },
  });
  // Emails the team (once a day): the error itself already went to Sentry above.
  if (process.env.NEXT_RUNTIME === "nodejs") {
    try {
      const { alertError } = await import("@/lib/monitoring/alert");
      await alertError("server", error, `${context.routeType} ${context.routePath}`, { sentry: false });
    } catch {
      // Alerts must never break the request.
    }
  }
};
