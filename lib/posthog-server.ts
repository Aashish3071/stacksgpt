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
 * operation, and the prompt and reply text is captured (privacy mode is off).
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
      privacyMode: false,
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
        $ai_input: g.input,
        $ai_output_choices: g.output ? [{ role: "assistant", content: g.output }] : [],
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
