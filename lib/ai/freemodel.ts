import "server-only";
import { aiFake, env } from "@/lib/env";
import { fakeCompletion } from "./fake";

/**
 * Minimal client for FreeModel's OpenAI-compatible chat API. Returns the
 * reply text, or null when the call fails for any reason; callers decide
 * what to fall back to. Errors are logged without the request body.
 */

export type ChatMessage = { role: "system" | "user" | "assistant"; content: string };

type ContentPart = { type: "text"; text: string } | { type: "image_url"; image_url: { url: string } };
type WireMessage = { role: ChatMessage["role"]; content: string | ContentPart[] };

type ChatResponse = { choices?: { message?: { content?: string | null }; finish_reason?: string }[] };

const TIMEOUT_MS = 60_000;

async function post(messages: WireMessage[], maxTokens: number, jsonMode: boolean, temperature: number, timeoutMs = TIMEOUT_MS): Promise<Response> {
  return fetch(`${env.freemodelBaseUrl}/chat/completions`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${env.freemodelApiKey}`,
    },
    body: JSON.stringify({
      model: env.freemodelModel,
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
): Promise<string | null> {
  if (aiFake) return fakeCompletion(messages);
  if (!env.freemodelApiKey) return null;
  try {
    let res: Response | null = null;
    if (images.length > 0) {
      // Not every model can see pictures; without vision, ask again with text only.
      res = await post(withImages(messages, images), maxTokens, true, temperature);
      if (!res.ok) {
        console.error(`FreeModel rejected the photos (${res.status}); retrying without them`);
        res = null;
      }
    }
    res ??= await post(messages, maxTokens, true, temperature);
    // Some models reject JSON mode; the prompts already ask for JSON.
    if (res.status === 400) res = await post(messages, maxTokens, false, temperature);
    if (!res.ok) {
      console.error(`FreeModel request failed (${res.status}): ${(await res.text()).slice(0, 300)}`);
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

/**
 * Asks for a long free-form reply (the AI-coded pages), without JSON mode.
 * Pages take a while to write, so this waits longer. Null on failure or
 * truncation.
 */
export async function completeText(
  messages: ChatMessage[],
  maxTokens = 16000,
  temperature = 0.7,
  images: string[] = [],
): Promise<string | null> {
  if (aiFake) return fakeCompletion(messages);
  if (!env.freemodelApiKey) return null;
  const timeout = 240_000;
  try {
    let res: Response | null = null;
    if (images.length > 0) {
      res = await post(withImages(messages, images), maxTokens, false, temperature, timeout);
      if (!res.ok) {
        console.error(`FreeModel rejected the photos (${res.status}); retrying without them`);
        res = null;
      }
    }
    res ??= await post(messages, maxTokens, false, temperature, timeout);
    if (!res.ok) {
      console.error(`FreeModel request failed (${res.status}): ${(await res.text()).slice(0, 300)}`);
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
