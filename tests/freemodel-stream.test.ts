import { afterEach, describe, expect, it, vi } from "vitest";
import { reserveServiceCall } from "@/lib/usage";

vi.mock("@/lib/usage", () => ({ reserveServiceCall: vi.fn(async () => true) }));

/** completeText against a fake FreeModel that streams its reply. */

function sse(chunks: string[], finish = "stop"): Response {
  const lines = [
    ...chunks.map((c) => `data: ${JSON.stringify({ choices: [{ delta: { content: c } }] })}\n\n`),
    `data: ${JSON.stringify({ choices: [{ delta: {}, finish_reason: finish }] })}\n\n`,
    "data: [DONE]\n\n",
  ];
  const body = new ReadableStream({
    start(controller) {
      // Split mid-line to check that partial lines are joined.
      const all = new TextEncoder().encode(lines.join(""));
      controller.enqueue(all.slice(0, 17));
      controller.enqueue(all.slice(17));
      controller.close();
    },
  });
  return new Response(body, { status: 200, headers: { "content-type": "text/event-stream" } });
}

async function load() {
  vi.resetModules();
  vi.stubEnv("FREEMODEL_API_KEY", "test-key");
  vi.stubEnv("AI_FAKE", "0");
  return import("@/lib/ai/freemodel");
}

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

const opts = () => ({ maxTokens: 1000, temperature: 0.5, deadline: Date.now() + 60_000 });

describe("completeText", () => {
  it("does not contact the provider when the shared quota is exhausted", async () => {
    vi.mocked(reserveServiceCall).mockResolvedValueOnce(false);
    const fetch = vi.fn();
    vi.stubGlobal("fetch", fetch);
    const { completeText } = await load();
    const result = await completeText([{ role: "user", content: "x" }], opts());
    expect(result.ok).toBe(false);
    expect(fetch).not.toHaveBeenCalled();
  });

  it("uses the premium key and model for paid plans, and falls back when refused", async () => {
    vi.stubEnv("FREEMODEL_PREMIUM_API_KEY", "premium-key");
    vi.stubEnv("FREEMODEL_PREMIUM_MODEL", "claude-opus-5.5");
    const seen: { key: string; model: string }[] = [];
    const fetch = vi.fn(async (_url: string, init: RequestInit) => {
      const key = String((init.headers as Record<string, string>).authorization).replace("Bearer ", "");
      seen.push({ key, model: JSON.parse(String(init.body)).model });
      return key === "premium-key" && seen.length === 2 ? new Response("no balance", { status: 402 }) : sse(["ok"]);
    });
    vi.stubGlobal("fetch", fetch);
    const { completeText } = await load();
    expect(await completeText([{ role: "user", content: "x" }], { ...opts(), premium: true })).toEqual({ ok: true, text: "ok" });
    expect(seen[0]).toEqual({ key: "premium-key", model: "claude-opus-5.5" });
    await completeText([{ role: "user", content: "x" }], { ...opts(), premium: true });
    expect(seen.slice(1).map((s) => s.key)).toEqual(["premium-key", "test-key"]);
    await completeText([{ role: "user", content: "x" }], opts());
    expect(seen[3].key).toBe("test-key");
  });

  it("joins a streamed reply", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => sse(["===HTML===\n<main>", "Hi</main>"])));
    const { completeText } = await load();
    expect(await completeText([{ role: "user", content: "x" }], opts())).toEqual({ ok: true, text: "===HTML===\n<main>Hi</main>" });
  });

  it("says when the reply was cut off", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => sse(["partial"], "length")));
    const { completeText } = await load();
    const r = await completeText([{ role: "user", content: "x" }], opts());
    expect(r.ok).toBe(false);
    expect(!r.ok && r.reason).toMatch(/cut off/);
  });

  it("retries with fewer tokens when the model's limit is lower", async () => {
    const fetch = vi
      .fn()
      .mockResolvedValueOnce(new Response("max_tokens is too large", { status: 400 }))
      .mockResolvedValueOnce(sse(["ok"]));
    vi.stubGlobal("fetch", fetch);
    const { completeText } = await load();
    expect(await completeText([{ role: "user", content: "x" }], opts())).toEqual({ ok: true, text: "ok" });
    expect(JSON.parse(fetch.mock.calls[1][1].body).max_tokens).toBe(8000);
  });

  it("reads a plain JSON reply when the service does not stream", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => Response.json({ choices: [{ message: { content: "plain" }, finish_reason: "stop" }] })));
    const { completeText } = await load();
    expect(await completeText([{ role: "user", content: "x" }], opts())).toEqual({ ok: true, text: "plain" });
  });
});

describe("completeText when the provider is down", () => {
  it("retries a 503, then uses the fallback model", async () => {
    vi.useFakeTimers();
    vi.stubEnv("FREEMODEL_MODEL", "grok-4.7");
    vi.stubEnv("FREEMODEL_FALLBACK_MODEL", "gpt-6-luna");
    const { completeText } = await load();
    const models: string[] = [];
    vi.stubGlobal("fetch", vi.fn(async (_u: string, init: RequestInit) => {
      const model = JSON.parse(String(init.body)).model as string;
      models.push(model);
      return model === "grok-4.7" ? new Response("unavailable", { status: 503 }) : sse(["ok"]);
    }));
    const done = completeText([{ role: "user", content: "hi" }], { maxTokens: 1000, temperature: 0.5, deadline: Date.now() + 280_000 });
    await vi.advanceTimersByTimeAsync(20_000);
    expect(await done).toEqual({ ok: true, text: "ok" });
    expect(models).toEqual(["grok-4.7", "grok-4.7", "grok-4.7", "gpt-6-luna"]);
    vi.useRealTimers();
  });
});
