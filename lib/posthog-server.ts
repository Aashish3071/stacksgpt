import { PostHog } from "posthog-node";

type Who = { id: string; isAnonymous?: boolean | null } | null;

export type GenerationCapture = {
  /** Groups the model calls of one operation (a call and its retries). */
  traceId: string;
  spanName: string;
  model: string;
  provider: string;
  baseUrl?: string;
  input: { role: string; content: string }[];
  output?: string | null;
  latencySeconds: number;
  httpStatus?: number;
  error?: string;
  stream?: boolean;
  temperature?: number;
  maxTokens?: number;
  inputTokens?: number;
  outputTokens?: number;
  stopReason?: string;
};

/**
 * Sends one `$ai_generation` event for an LLM call the app made itself (the
 * calls go straight to an OpenAI-compatible HTTP API, so no PostHog wrapper
 * fits). The events carry no person: they are personless, one trace per
 * operation, and the prompt and reply text is never sent (privacy mode is on).
 * Never throws and waits at most two seconds.
 */
export async function captureGeneration(g: GenerationCapture): Promise<void> {
  const token = process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN?.trim();
  if (!token) {
    if (process.env.NODE_ENV !== "production") {
      console.warn(
        "NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN variable required by PostHog is missing or un-configured, this causes events to be silently missed. This error stops appearing once NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN is configured",
      );
    }
    return;
  }
  try {
    const client = new PostHog(token, {
      host: process.env.NEXT_PUBLIC_POSTHOG_HOST,
      flushAt: 1,
      flushInterval: 0,
      requestTimeout: 2000,
      fetchRetryCount: 0,
      privacyMode: true,
    });
    client.captureAi({
      distinctId: g.traceId,
      event: "$ai_generation",
      properties: {
        $process_person_profile: false,
        $ai_trace_id: g.traceId,
        // One-shot operations: no conversation groups them.
        $ai_session_id: null,
        $ai_span_name: g.spanName,
        $ai_model: g.model,
        $ai_provider: g.provider,
        $ai_base_url: g.baseUrl,
        // Prompt and reply text stay out of PostHog; only sizes, timing and errors are sent.
        $ai_input_tokens: g.inputTokens,
        $ai_output_tokens: g.outputTokens,
        $ai_latency: g.latencySeconds,
        $ai_http_status: g.httpStatus,
        $ai_is_error: Boolean(g.error),
        $ai_error: g.error,
        $ai_stream: g.stream ?? false,
        $ai_temperature: g.temperature,
        $ai_max_tokens: g.maxTokens,
        $ai_stop_reason: g.stopReason,
      },
    });
    await client.shutdown(2000);
  } catch {
    // Analytics must never break the AI call.
  }
}

/**
 * Sends one server-side PostHog event. `who` is the signed-in owner; guests
 * and visitors (null) are sent personless, so they do not create people.
 * Never throws and waits at most two seconds, so analytics cannot fail or
 * stall the request it is called from.
 */
export async function captureServer(event: string, who: Who, properties: Record<string, unknown> = {}): Promise<void> {
  const token = process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN?.trim();
  if (!token) {
    if (process.env.NODE_ENV !== "production") {
      console.warn(
        "NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN variable required by PostHog is missing or un-configured, this causes events to be silently missed. This error stops appearing once NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN is configured",
      );
    }
    return;
  }
  try {
    const client = new PostHog(token, {
      host: process.env.NEXT_PUBLIC_POSTHOG_HOST,
      flushAt: 1,
      flushInterval: 0,
      requestTimeout: 2000,
      fetchRetryCount: 0,
      enableExceptionAutocapture: true,
    });
    const personless = !who || Boolean(who.isAnonymous);
    client.capture({
      distinctId: who?.id ?? crypto.randomUUID(),
      event,
      properties: personless ? { ...properties, $process_person_profile: false } : properties,
    });
    await client.shutdown(2000);
  } catch {
    // Analytics must never break the request.
  }
}

/** The PostHog browser cookie for this project: `ph_<token>_posthog`, JSON with the visitor's distinct_id. */
export function browserDistinctId(raw: string | undefined): string | null {
  if (!raw) return null;
  try {
    const id = (JSON.parse(decodeURIComponent(raw)) as { distinct_id?: unknown }).distinct_id;
    return typeof id === "string" && id.length > 0 && id.length <= 200 ? id : null;
  } catch {
    return null;
  }
}

type Identity = { distinctId: string; personless: boolean };

/**
 * Who a Studio event belongs to, so server events land on the same person as
 * the browser's own events in PostHog:
 *  - a signed-in owner: their user id (the browser identifies with the same id);
 *  - a guest or visitor: the anonymous id in the browser's PostHog cookie, so
 *    their steps before sign-up join their account once they sign up;
 *  - a visitor from the EU/UK/CH who has not accepted cookies: a one-off id
 *    with no person, so the step is counted but never tied to anyone.
 */
async function studioIdentity(who: Who): Promise<Identity> {
  const anonymous = (): Identity => ({ distinctId: crypto.randomUUID(), personless: true });
  try {
    const { cookies, headers } = await import("next/headers");
    const [jar, h] = await Promise.all([cookies(), headers()]);
    const { CONSENT_COOKIE, consentRequired } = await import("@/lib/consent");
    if (consentRequired(h.get("x-vercel-ip-country")) && jar.get(CONSENT_COOKIE)?.value !== "yes") return anonymous();
    if (who && !who.isAnonymous) return { distinctId: who.id, personless: false };
    const token = process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN?.trim();
    const browser = token ? browserDistinctId(jar.get(`ph_${token}_posthog`)?.value) : null;
    return { distinctId: browser ?? who?.id ?? crypto.randomUUID(), personless: true };
  } catch {
    // Outside a request (a background step): only a known owner can be named.
    return who && !who.isAnonymous ? { distinctId: who.id, personless: false } : anonymous();
  }
}

/**
 * Sends one product event from a Studio server action or route: a step of
 * the visitor's journey (link looked up, site built, published, listed…).
 * The identity is read now, from the request; the event is sent after the
 * response, so it never slows the owner down. Never throws.
 */
export async function captureStudio(event: string, who: Who, properties: Record<string, unknown> = {}): Promise<void> {
  const token = process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN?.trim();
  if (!token) return;
  try {
    const id = await studioIdentity(who);
    const send = async () => {
      try {
        const client = new PostHog(token, {
          host: process.env.NEXT_PUBLIC_POSTHOG_HOST,
          flushAt: 1,
          flushInterval: 0,
          requestTimeout: 2000,
          fetchRetryCount: 0,
        });
        client.capture({
          distinctId: id.distinctId,
          event,
          properties: { ...properties, source_side: "server", ...(id.personless ? { $process_person_profile: false } : {}) },
        });
        await client.shutdown(2000);
      } catch {
        // Analytics must never break the request.
      }
    };
    try {
      const { after } = await import("next/server");
      after(send);
    } catch {
      // Not inside a request that can run work afterwards: send now.
      await send();
    }
  } catch {
    // Analytics must never break the request.
  }
}
