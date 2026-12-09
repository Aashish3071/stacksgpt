import "server-only";
import { completeText } from "@/lib/ai/freemodel";
import { aiFake, env } from "@/lib/env";
import { reserveServiceCall } from "@/lib/usage";
import type { EngineId, Source } from "./core";

/**
 * Asks one AI service one question, the way a customer would. ChatGPT goes
 * through OpenAI's Responses API with web search, Google's AI through
 * Gemini with Google Search grounding, so the answers are close to what
 * people see. Without those keys, a FreeModel model answers from its own
 * training (marked live: false).
 */

export type EngineAnswer =
  | { ok: true; model: string; live: boolean; text: string; sources: Source[]; searchWidget?: string }
  | { ok: false; model: string; live: boolean; reason: string };

export type Where = { country?: string; city?: string; timeZone?: string };

const TIMEOUT_MS = 70_000;

/** Which services can be asked now, and how. Null: not set up. */
export function engineSetup(engine: EngineId): { model: string; live: boolean } | null {
  if (aiFake) return { model: "fake", live: false };
  if (engine === "chatgpt") {
    if (env.openaiApiKey) return { model: env.openaiVisibilityModel, live: true };
    if (env.freemodelApiKey) return { model: env.visibilityChatgptModel ?? env.freemodelModel, live: false };
    return null;
  }
  if (env.geminiApiKey) return { model: env.geminiVisibilityModel, live: true };
  if (env.freemodelApiKey && env.visibilityGoogleModel) return { model: env.visibilityGoogleModel, live: false };
  return null;
}

const SYSTEM = "Answer the way you would answer anyone who asks you this. Be specific: name businesses where you can.";

type OpenAiResponse = {
  output?: { type: string; content?: { type: string; text?: string; annotations?: { type: string; url?: string; title?: string }[] }[] }[];
};

async function askOpenAi(question: string, where: Where, model: string): Promise<EngineAnswer> {
  const location = where.country
    ? { type: "approximate", country: where.country.toUpperCase(), ...(where.city ? { city: where.city } : {}), ...(where.timeZone ? { timezone: where.timeZone } : {}) }
    : undefined;
  const res = await fetch("https://api.openai.com/v1/responses", {
    method: "POST",
    headers: { "content-type": "application/json", authorization: `Bearer ${env.openaiApiKey}` },
    body: JSON.stringify({
      model,
      instructions: SYSTEM,
      input: question,
      tools: [{ type: "web_search", ...(location ? { user_location: location } : {}) }],
    }),
    signal: AbortSignal.timeout(TIMEOUT_MS),
    cache: "no-store",
  });
  if (!res.ok) return { ok: false, model, live: true, reason: `OpenAI answered ${res.status}` };
  const data = (await res.json()) as OpenAiResponse;
  let text = "";
  const sources: Source[] = [];
  for (const item of data.output ?? []) {
    if (item.type !== "message") continue;
    for (const part of item.content ?? []) {
      if (part.type !== "output_text" || !part.text) continue;
      text += part.text;
      for (const a of part.annotations ?? []) {
        if (a.type === "url_citation" && a.url && !sources.some((s) => s.url === a.url)) sources.push({ url: a.url, title: a.title ?? a.url });
      }
    }
  }
  return text ? { ok: true, model, live: true, text, sources: sources.slice(0, 12) } : { ok: false, model, live: true, reason: "empty answer" };
}

type GeminiResponse = {
  candidates?: {
    content?: { parts?: { text?: string }[] };
    groundingMetadata?: { groundingChunks?: { web?: { uri?: string; title?: string } }[]; searchEntryPoint?: { renderedContent?: string } };
  }[];
};

async function askGemini(question: string, model: string): Promise<EngineAnswer> {
  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
    method: "POST",
    headers: { "content-type": "application/json", "x-goog-api-key": env.geminiApiKey! },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: SYSTEM }] },
      contents: [{ role: "user", parts: [{ text: question }] }],
      tools: [{ google_search: {} }],
    }),
    signal: AbortSignal.timeout(TIMEOUT_MS),
    cache: "no-store",
  });
  if (!res.ok) return { ok: false, model, live: true, reason: `Gemini answered ${res.status}` };
  const data = (await res.json()) as GeminiResponse;
  const c = data.candidates?.[0];
  const text = (c?.content?.parts ?? []).map((p) => p.text ?? "").join("").trim();
  const sources: Source[] = [];
  for (const chunk of c?.groundingMetadata?.groundingChunks ?? []) {
    const uri = chunk.web?.uri;
    if (uri && !sources.some((s) => s.url === uri)) sources.push({ url: uri, title: chunk.web?.title ?? uri });
  }
  const widget = c?.groundingMetadata?.searchEntryPoint?.renderedContent;
  return text
    ? { ok: true, model, live: true, text, sources: sources.slice(0, 12), ...(widget ? { searchWidget: widget.slice(0, 20_000) } : {}) }
    : { ok: false, model, live: true, reason: "empty answer" };
}

async function askFreeModel(question: string, where: Where, model: string): Promise<EngineAnswer> {
  const place = [where.city, where.country?.toUpperCase()].filter(Boolean).join(", ");
  const result = await completeText(
    [
      { role: "system", content: `${SYSTEM}${place ? ` The person asking is in ${place}.` : ""}` },
      { role: "user", content: question },
    ],
    { maxTokens: 1200, temperature: 0.3, deadline: Date.now() + TIMEOUT_MS, model },
  );
  return result.ok ? { ok: true, model, live: false, text: result.text.trim(), sources: [] } : { ok: false, model, live: false, reason: result.reason };
}

/** Asks one service one question. Never throws. */
export async function ask(engine: EngineId, question: string, where: Where): Promise<EngineAnswer> {
  const setup = engineSetup(engine);
  if (!setup) return { ok: false, model: "", live: false, reason: "not set up" };
  try {
    if (setup.live) {
      if (!(await reserveServiceCall("visibility"))) return { ok: false, ...setup, reason: "daily limit reached" };
      return engine === "chatgpt" ? await askOpenAi(question, where, setup.model) : await askGemini(question, setup.model);
    }
    if (aiFake) return { ok: true, ...setup, text: `Here are a few options: Sample Rival Studio and Another Example Co. are well reviewed.`, sources: [] };
    return await askFreeModel(question, where, setup.model);
  } catch (error) {
    console.error(`Visibility question to ${engine} failed:`, error);
    return { ok: false, ...setup, reason: error instanceof Error && error.name === "TimeoutError" ? "timed out" : "request failed" };
  }
}
