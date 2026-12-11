import { randomUUID } from "node:crypto";
import { headers } from "next/headers";
import { PostHog } from "posthog-node";

let posthogServer: PostHog | null = null;

/** Server-side PostHog client, or null when no project token is configured. */
export function getPostHogServer(): PostHog | null {
  const token = process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN?.trim();
  if (!token) {
    if (process.env.NODE_ENV !== "production") {
      console.warn(
        "NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN variable required by PostHog is missing or un-configured, this causes events to be silently missed. This error stops appearing once NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN is configured",
      );
    }
    return null;
  }
  posthogServer ??= new PostHog(token, {
    host: process.env.NEXT_PUBLIC_POSTHOG_HOST,
    // Route handlers are short-lived: send right away.
    flushAt: 1,
    flushInterval: 0,
    requestTimeout: 2000,
    fetchRetryCount: 0,
    // Uncaught exceptions and unhandled rejections, Node.js runtime only.
    enableExceptionAutocapture: process.env.NEXT_RUNTIME === "nodejs",
  });
  return posthogServer;
}

type Props = Record<string, string | number | boolean | null | undefined>;

async function send(distinctId: string, event: string, properties: Props): Promise<void> {
  try {
    const posthog = getPostHogServer();
    if (!posthog) return;
    posthog.capture({ distinctId, event, properties });
    await posthog.flush().catch(() => {});
  } catch {
    // Analytics must never break the request.
  }
}

/**
 * Captures an event for a signed-in owner. Owners are identified in the browser by
 * their account id. A guest is still anonymous there, so the event joins the browser's
 * own anonymous id (sent in a header) and merges when the guest signs up.
 */
export async function captureForUser(user: { id: string; isAnonymous?: boolean | null }, event: string, properties: Props = {}): Promise<void> {
  let distinctId = user.id;
  let sessionId: string | undefined;
  try {
    const h = await headers();
    sessionId = h.get("x-posthog-session-id")?.trim() || undefined;
    if (user.isAnonymous) distinctId = h.get("x-posthog-distinct-id")?.trim() || user.id;
  } catch {
    // No request context (a job or cron): use the account id.
  }
  await send(distinctId, event, { ...properties, ...(sessionId ? { $session_id: sessionId } : {}) });
}

/** Captures an event for a visitor who has no account (a published site's customer): personless. */
export async function capturePersonless(event: string, properties: Props = {}): Promise<void> {
  await send(randomUUID(), event, { ...properties, $process_person_profile: false });
}
