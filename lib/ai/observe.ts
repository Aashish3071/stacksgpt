import "server-only";
import { randomUUID } from "node:crypto";
import { headers } from "next/headers";
import { after } from "next/server";
import { getPostHogServer } from "@/lib/posthog-server";

/**
 * PostHog AI Observability for the FreeModel chat calls (manual capture: the app
 * calls the OpenAI-compatible API with fetch, so there is no SDK wrapper to swap in).
 * Each call to completeJson or completeText is one trace; its retries (a fallback to
 * text-only, no JSON mode, a smaller token limit) are further generations in that trace.
 * Capturing never blocks or fails the model call.
 *
 * Prompt and completion text is captured on purpose ($ai_input, $ai_output_choices).
 * To stop sending it, drop those two properties in recordGeneration below
 * (https://posthog.com/docs/ai-observability/privacy-mode).
 */

export type GenerationRecord = {
  traceId: string;
  spanName: string;
  model: string;
  baseUrl: string;
  messages: { role: string; content: unknown }[];
  output: string | null;
  inputTokens?: number;
  outputTokens?: number;
  latencyMs: number;
  httpStatus?: number;
  error?: string;
  temperature: number;
  maxTokens: number;
  stream: boolean;
  stopReason?: string;
};

const ID_OK = /^[A-Za-z0-9\-_~.@()!':|]{1,200}$/;

/** A new id for one turn: every generation made for one completeJson/completeText call shares it. */
export function newTraceId(): string {
  return randomUUID();
}

/** Inline (data:) images are huge and not text: keep links, drop the bytes. */
function cleanContent(content: unknown): unknown {
  if (!Array.isArray(content)) return content;
  return content.map((part) => {
    const url = (part as { image_url?: { url?: string } })?.image_url?.url;
    if (typeof url === "string" && url.startsWith("data:")) return { type: "image_url", image_url: { url: "[inline image]" } };
    return part;
  });
}

async function identity(): Promise<{ distinctId: string; sessionId: string | null; personless: boolean }> {
  try {
    const h = await headers();
    const distinctId = h.get("x-posthog-distinct-id")?.trim();
    const session = h.get("x-posthog-session-id")?.trim();
    return {
      distinctId: distinctId && ID_OK.test(distinctId) ? distinctId : randomUUID(),
      sessionId: session && ID_OK.test(session) ? session : null,
      personless: !distinctId || !ID_OK.test(distinctId),
    };
  } catch {
    // No request context (a job): the generation stays anonymous.
    return { distinctId: randomUUID(), sessionId: null, personless: true };
  }
}

/** Fire and forget: queues one $ai_generation event. Never throws, never waits. */
export function recordGeneration(g: GenerationRecord): void {
  void (async () => {
    try {
      const posthog = getPostHogServer();
      if (!posthog) return;
      const who = await identity();
      posthog.captureAi({
        distinctId: who.distinctId,
        event: "$ai_generation",
        properties: {
          $ai_trace_id: g.traceId,
          $ai_session_id: who.sessionId,
          $ai_span_name: g.spanName,
          $ai_model: g.model,
          $ai_provider: "freemodel",
          $ai_base_url: g.baseUrl,
          $ai_request_url: `${g.baseUrl}/chat/completions`,
          $ai_input: g.messages.map((m) => ({ role: m.role, content: cleanContent(m.content) })),
          $ai_output_choices: g.output === null ? [] : [{ role: "assistant", content: g.output }],
          $ai_input_tokens: g.inputTokens,
          $ai_output_tokens: g.outputTokens,
          $ai_latency: g.latencyMs / 1000,
          $ai_http_status: g.httpStatus,
          $ai_is_error: Boolean(g.error),
          $ai_error: g.error,
          $ai_stop_reason: g.stopReason,
          $ai_temperature: g.temperature,
          $ai_max_tokens: g.maxTokens,
          $ai_stream: g.stream,
          ...(who.personless ? { $process_person_profile: false } : {}),
        },
      });
      // Let the send finish after the response, without holding the model call up.
      try {
        after(() => posthog.flush().catch(() => {}));
      } catch {
        void posthog.flush().catch(() => {});
      }
    } catch {
      // Analytics must never break the model call.
    }
  })();
}
