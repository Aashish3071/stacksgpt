import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/env", () => ({ aiFake: false, env: { isProduction: true, serperApiKey: "test-key" } }));
vi.mock("@/lib/usage", () => ({ reserveServiceCall: vi.fn(async () => true) }));
vi.mock("@/lib/sites/website", () => ({ fetchPage: vi.fn(), publicFileExists: vi.fn(async () => true) }));

const { crawl } = await import("@/lib/seo-check/crawl");
const { rankings } = await import("@/lib/seo-check/serp");
const { fetchPage } = await import("@/lib/sites/website");

const url = new URL("https://smile.stacksgpt.com/");
const home = { url, html: "<html><head><title>Smile Park</title></head><body><h1>Dentist</h1></body></html>" };

beforeEach(() => {
  vi.useFakeTimers();
  vi.mocked(fetchPage).mockReset();
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("reading the live site", () => {
  it("tries the home page again before calling it unreachable", async () => {
    vi.mocked(fetchPage).mockResolvedValueOnce(null).mockResolvedValueOnce(home);
    const read = crawl(url.href);
    await vi.runAllTimersAsync();
    expect((await read)?.pages[0].title).toBe("Smile Park");
  });

  it("is unreachable after two failures, and logs why", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    vi.mocked(fetchPage).mockImplementation(async (_url, options) => {
      options?.onFail?.("answered 500");
      return null;
    });
    const read = crawl(url.href);
    await vi.runAllTimersAsync();
    expect(await read).toBeNull();
    expect(fetchPage).toHaveBeenCalledTimes(2);
    expect(log.mock.calls[0][0]).toContain("answered 500");
    log.mockRestore();
  });
});

describe("Google positions", () => {
  const us = { hosts: ["smile.stacksgpt.com"], name: "Smile Park" };
  const searches = ["a1a", "b2b", "c3c", "d4d", "e5e", "f6f"];

  it("keeps the order of the searches", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => Response.json({ organic: [], places: [] })));
    expect((await rankings(searches, us, "in", "en"))?.map((r) => r.q)).toEqual(searches);
  });

  it("keeps the positions it has when Serper starts failing", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.stubGlobal(
      "fetch",
      vi.fn(async (_url: string, init: { body: string }) => (/e5e|f6f/.test(init.body) ? new Response(null, { status: 500 }) : Response.json({ organic: [], places: [] }))),
    );
    expect((await rankings(searches, us, "in", "en"))?.map((r) => r.q)).toEqual(searches.slice(0, 4));
  });
});
