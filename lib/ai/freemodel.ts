import "server-only";
import { aiFake, env } from "@/lib/env";
import { reserveServiceCall } from "@/lib/usage";
import { captureGeneration, type GenerationCapture } from "@/lib/posthog-server";
import { fakeCompletion } from "./fake";
import { alertError } from "@/lib/monitoring/alert";

/**
 * Minimal client for FreeModel's OpenAI-compatible chat API. Returns the
 * reply text, or null when the call fails for any reason; callers decide
 * what to fall back to. Errors are logged without the request body.
 */

export type ChatMessage = { role: "system" | "user" | "assistant"; content: string };

type ContentPart = { type: "text"; text: string } | { type: "image_url"; image_url: { url: string } };
type WireMessage = { role: ChatMessage["role"]; content: string | ContentPart[] };

type ChatResponse = { choices?: { message?: { content?: string | null }; finish_reason?: string }[]; usage?: { prompt_tokens?: number; completion_tokens?: number } };

const TIMEOUT_MS = 60_000;

/** Reports one model call to PostHog AI Observability (the text of the messages; photos are left out). */
function record(traceId: string, spanName: string, wire: WireMessage[], rest: Pick<GenerationCapture, "model" | "latencySeconds"> & Partial<GenerationCapture>): Promise<void> {
  const input = wire.map((m) => ({
    role: m.role,
    content: typeof m.content === "string" ? m.content : m.content.map((p) => (p.type === "text" ? p.text : "[image]")).join("\n"),
  }));
  return captureGeneration({ traceId, spanName, provider: "freemodel", baseUrl: env.freemodelBaseUrl, input, ...rest });
}

async function post(messages: WireMessage[], maxTokens: number, jsonMode: boolean, temperature: number, timeoutMs = TIMEOUT_MS, model = env.freemodelModel, traceId?: string): Promise<Response> {
  if (!(await reserveServiceCall("ai"))) return new Response(null, { status: 429 });
  const started = Date.now();
  const seconds = () => (Date.now() - started) / 1000;
  let res: Response;
  try {
    res = await request(messages, maxTokens, jsonMode, temperature, timeoutMs, model);
  } catch (error) {
    if (traceId) await record(traceId, "complete_json", messages, { model, latencySeconds: seconds(), temperature, maxTokens, error: error instanceof Error ? error.message : "request failed" });
    throw error;
  }
  if (traceId) {
    let data: ChatResponse | null = null;
    if (res.ok) data = (await res.clone().json().catch(() => null)) as ChatResponse | null;
    await record(traceId, "complete_json", messages, {
      model,
      latencySeconds: seconds(),
      httpStatus: res.status,
      temperature,
      maxTokens,
      error: res.ok ? undefined : `FreeModel answered ${res.status}`,
      output: data?.choices?.[0]?.message?.content,
      stopReason: data?.choices?.[0]?.finish_reason,
      inputTokens: data?.usage?.prompt_tokens,
      outputTokens: data?.usage?.completion_tokens,
    });
  }
  return res;
}

function request(messages: WireMessage[], maxTokens: number, jsonMode: boolean, temperature: number, timeoutMs: number, model: string): Promise<Response> {
  return fetch(`${env.freemodelBaseUrl}/chat/completions`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${env.freemodelApiKey}`,
    },
    body: JSON.stringify({
      model,
      max_tokens: maxTokens,
      temperature,
      messages,
      ...(jsonMode ? { response_format: { type: "json_object" } } : {}),
    }),
    signal: AbortSignal.timeout(timeoutMs),
    cache: "no-store",
  });
}

/**
 * Asks for a JSON reply. Returns the raw text, or null on failure or
 * truncation. First drafts use a higher temperature so sites do not read
 * alike; edits stay low so the model changes only what was asked.
 */
/** Puts photo links on the last message, in the OpenAI vision format. */
function withImages(messages: ChatMessage[], images: string[]): WireMessage[] {
  const last = messages[messages.length - 1];
  return [
    ...messages.slice(0, -1),
    {
      role: last.role,
      content: [{ type: "text", text: last.content }, ...images.map<ContentPart>((url) => ({ type: "image_url", image_url: { url } }))],
    },
  ];
}

export async function completeJson(
  messages: ChatMessage[],
  maxTokens = 4000,
  temperature = 0.4,
  images: string[] = [],
  /** Another FreeModel model than the standard one (the SEO check's). */
  model?: string,
): Promise<string | null> {
  if (aiFake) return fakeCompletion(messages);
  if (!env.freemodelApiKey) return null;
  // One trace for this operation: the first try and its retries share it.
  const traceId = crypto.randomUUID();
  try {
    let res: Response | null = null;
    if (images.length > 0) {
      // Not every model can see pictures; without vision, ask again with text only.
      res = await post(withImages(messages, images), maxTokens, true, temperature, TIMEOUT_MS, undefined, traceId);
      if (!res.ok) {
        console.error(`FreeModel rejected the photos (${res.status}); retrying without them`);
        res = null;
      }
    }
    res ??= await post(messages, maxTokens, true, temperature, TIMEOUT_MS, model, traceId);
    // Some models reject JSON mode; the prompts already ask for JSON.
    if (res.status === 400) res = await post(messages, maxTokens, false, temperature, TIMEOUT_MS, model, traceId);
    if (!res.ok) {
      console.error(`FreeModel request failed (${res.status})`);
      return null;
    }
    const data = (await res.json()) as ChatResponse;
    const choice = data.choices?.[0];
    if (choice?.finish_reason === "length") {
      console.error("FreeModel reply was cut off at the token limit");
      return null;
    }
    return choice?.message?.content ?? null;
  } catch (error) {
    console.error("FreeModel request failed:", error);
    return null;
  }
}

export type TextResult = { ok: true; text: string } | { ok: false; reason: string };

/** Pauses before asking again when the provider answers 429 or 5xx. */
const RETRY_PAUSES_MS = [3_000, 8_000];

/**
 * Asks for a long free-form reply (the AI-coded pages), without JSON mode.
 * The reply is streamed, so a slow model keeps the connection alive, and it
 * stops at `deadline` (a time in ms) so the request finishes inside the
 * function's time limit. On failure, says why, for the owner and the logs.
 */
export async function completeText(
  messages: ChatMessage[],
  options: { maxTokens: number; temperature: number; deadline: number; images?: string[]; model?: string; premium?: boolean },
): Promise<TextResult> {
  if (aiFake) return { ok: true, text: await fakeCompletion(messages) };
  if (!env.freemodelApiKey) return { ok: false, reason: "no API key" };
  // Paid plans' pages use the premium key and model, when both are set.
  let premium = Boolean(options.premium && env.freemodelPremiumApiKey && env.freemodelPremiumModel && !options.model);
  // One trace for this operation: the first try and its retries share it.
  const traceId = crypto.randomUUID();
  let requestSent = false;
  // Set once the main model keeps failing on the provider's side: the rest of this call uses the fallback model.
  let fallback = false;
  const attemptOnce = async (wire: WireMessage[], maxTokens: number): Promise<TextResult & { status?: number; empty?: boolean }> => {
    const key = premium ? env.freemodelPremiumApiKey : env.freemodelApiKey;
    const model = fallback && env.freemodelFallbackModel ? env.freemodelFallbackModel : premium ? env.freemodelPremiumModel : options.model ?? env.freemodelModel;
    if (!(await reserveServiceCall("ai"))) return { ok: false, reason: "the AI is temporarily unavailable" };
    const left = options.deadline - Date.now();
    if (left < 15_000) return { ok: false, reason: "out of time" };
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), left);
    let text = "";
    let finish: string | undefined;
    let streamError = "";
    try {
      requestSent = true;
      const res = await fetch(`${env.freemodelBaseUrl}/chat/completions`, {
        method: "POST",
        headers: { "content-type": "application/json", authorization: `Bearer ${key}` },
        body: JSON.stringify({ model, max_tokens: maxTokens, temperature: options.temperature, messages: wire, stream: true }),
        signal: controller.signal,
        cache: "no-store",
      });
      if (!res.ok || !res.body) {
        const detail = (await res.text()).slice(0, 300);
        console.error(`FreeModel request failed (${res.status})`);
        const reason = res.status === 400 && /token/i.test(detail)
          ? "the AI service rejected the requested token limit"
          : `the AI service answered ${res.status}`;
        return { ok: false, reason, status: res.status };
      }
      // Some providers ignore stream: true and send one JSON body.
      if (!(res.headers.get("content-type") ?? "").includes("event-stream")) {
        const data = (await res.json()) as ChatResponse;
        text = data.choices?.[0]?.message?.content ?? "";
        finish = data.choices?.[0]?.finish_reason;
      } else {
        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = "";
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split("\n");
          buffer = lines.pop() ?? "";
          for (const line of lines) {
            const data = line.replace(/^data:\s*/, "").trim();
            if (!line.startsWith("data:") || !data || data === "[DONE]") continue;
            try {
              const chunk = JSON.parse(data) as { choices?: { delta?: { content?: string | null }; finish_reason?: string | null }[]; error?: { message?: string } | string };
              if (chunk.error) streamError = typeof chunk.error === "string" ? chunk.error : chunk.error.message ?? "error";
              text += chunk.choices?.[0]?.delta?.content ?? "";
              finish = chunk.choices?.[0]?.finish_reason ?? finish;
            } catch {
              // A partial or keep-alive line.
            }
          }
        }
      }
      if (finish === "length") {
        console.error(`FreeModel reply was cut off at ${maxTokens} tokens`);
        return { ok: false, reason: "the AI's reply was too long and was cut off" };
      }
      if (!text.trim()) {
        if (streamError) console.error(`FreeModel stream error: ${streamError.slice(0, 200)}`);
        return { ok: false, reason: "the AI sent an empty reply", empty: true };
      }
      return { ok: true, text };
    } catch (error) {
      if (controller.signal.aborted) {
        console.error(`FreeModel reply took too long (${text.length} characters received)`);
        return { ok: false, reason: "the AI took too long to write the page" };
      }
      console.error("FreeModel request failed:", error);
      return { ok: false, reason: "the AI service could not be reached" };
    } finally {
      clearTimeout(timer);
    }
  };
  /** Runs one try and reports it to PostHog AI Observability when a request went out. */
  const attempt = async (wire: WireMessage[], maxTokens: number): Promise<TextResult & { status?: number; empty?: boolean }> => {
    requestSent = false;
    const started = Date.now();
    const result = await attemptOnce(wire, maxTokens);
    if (requestSent) {
      await record(traceId, "complete_text", wire, {
        model: (fallback && env.freemodelFallbackModel ? env.freemodelFallbackModel : premium ? env.freemodelPremiumModel : options.model ?? env.freemodelModel) ?? "unknown",
        latencySeconds: (Date.now() - started) / 1000,
        httpStatus: result.status,
        stream: true,
        temperature: options.temperature,
        maxTokens,
        output: result.ok ? result.text : undefined,
        error: result.ok ? undefined : result.reason,
      });
    }
    return result;
  };

  const images = options.images ?? [];
  let result = images.length ? await attempt(withImages(messages, images), options.maxTokens) : null;
  // Not every model can see pictures; without vision, ask again with text only.
  if (result && !result.ok && result.status) result = null;
  result ??= await attempt(messages, options.maxTokens);
  // If the premium key or model is refused (bad key, no balance, wrong id), build with the standard one.
  if (premium && !result.ok && result.status && result.status !== 400) {
    console.error(`Premium model refused (${result.status}); using the standard model`);
    premium = false;
    result = await attempt(messages, options.maxTokens);
  }
  // A model with a smaller output limit rejects a large max_tokens.
  if (!result.ok && result.status === 400 && /token/i.test(result.reason)) result = await attempt(messages, 8000);
  // An empty reply is usually a passing hiccup at the provider: ask once more.
  if (!result.ok && result.empty) result = await attempt(messages, options.maxTokens);
  // The provider is busy or down (429, 5xx): wait and ask again, then, if it
  // still fails, try the fallback model (the chosen one may be overloaded or
  // not offered), instead of telling the owner to try again.
  const busy = (r: { ok: boolean; status?: number }) => !r.ok && r.status !== undefined && (r.status === 429 || r.status >= 500);
  for (const pause of RETRY_PAUSES_MS) {
    if (!busy(result) || options.deadline - Date.now() < pause + 60_000) break;
    await new Promise((r) => setTimeout(r, pause));
    result = await attempt(messages, options.maxTokens);
  }
  const current = premium ? env.freemodelPremiumModel : options.model ?? env.freemodelModel;
  if (busy(result) && env.freemodelFallbackModel && env.freemodelFallbackModel !== current && options.deadline - Date.now() > 60_000) {
    console.error(`FreeModel model ${current} failed (${result.status}); trying ${env.freemodelFallbackModel}`);
    fallback = true;
    // The fallback model belongs to the standard key.
    premium = false;
    result = await attempt(messages, options.maxTokens);
  }
  if (!result.ok && providerRefused(result)) await alertError("ai", result.reason, `FreeModel answered ${result.status} after retries (model ${fallback ? env.freemodelFallbackModel : current ?? "default"})`);
  return result.ok ? { ok: true, text: result.text } : { ok: false, reason: result.reason };
}

/**
 * The provider itself refused (no balance, bad key, unknown model, or down),
 * as opposed to a reply that was cut off or not usable: the next owner would
 * hit it too, so the team is alerted. 429 is left out: our own daily AI cap
 * answers 429 too, and the spend alert already emails about that.
 */
export function providerRefused(result: { ok: boolean; status?: number }): boolean {
  const status = result.status;
  return !result.ok && status !== undefined && (status === 401 || status === 402 || status === 403 || status === 404 || status >= 500);
}

/** Pulls the first JSON object out of a reply, tolerating code fences or stray text. */
export function extractJson(text: string): unknown {
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start < 0 || end <= start) return null;
  try {
    return JSON.parse(text.slice(start, end + 1));
  } catch {
    return null;
  }
}

/**
 * The model ids FreeModel offers, for the model lab. Empty when the list
 * cannot be read (no key, or the service is down).
 */
export async function listModels(): Promise<string[]> {
  if (aiFake) return ["fake-model-a", "fake-model-b"];
  if (!env.freemodelApiKey) return [];
  try {
    const res = await fetch(`${env.freemodelBaseUrl}/models`, {
      headers: { authorization: `Bearer ${env.freemodelApiKey}` },
      signal: AbortSignal.timeout(15_000),
      cache: "no-store",
    });
    if (!res.ok) return [];
    const data = (await res.json()) as { data?: { id?: unknown }[] };
    return (data.data ?? []).map((m) => m.id).filter((id): id is string => typeof id === "string").sort();
  } catch {
    return [];
  }
}
