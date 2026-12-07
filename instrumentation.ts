import type { Instrumentation } from "next";
import { sendToSentry } from "@/lib/monitoring/sentry";

export function register() {}

/** Server errors in pages, actions and route handlers go to Sentry when SENTRY_DSN is set. */
export const onRequestError: Instrumentation.onRequestError = async (error, request, context) => {
  await sendToSentry(process.env.SENTRY_DSN, error, {
    platform: "node",
    // The path only: query strings can hold search text.
    url: request.path.split("?")[0],
    environment: process.env.VERCEL_ENV ?? process.env.NODE_ENV,
    release: process.env.VERCEL_GIT_COMMIT_SHA,
    tags: { route: context.routePath, kind: context.routeType },
  });
};
