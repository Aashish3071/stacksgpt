import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/sites/store", () => ({ pendingDomainSite: vi.fn(), markDomainVerified: vi.fn() }));
vi.mock("@/lib/monitoring/alert", () => ({ alertError: vi.fn() }));

import { confirmOnVisit } from "@/lib/domains/confirm";
import { addDomain, domainStatus, removeDomain } from "@/lib/domains/vercel";
import { markDomainVerified, pendingDomainSite } from "@/lib/sites/store";

const calls: { method: string; path: string; body?: unknown }[] = [];
let answer: (method: string, path: string) => [number, unknown];

beforeEach(() => {
  calls.length = 0;
  vi.stubEnv("VERCEL_API_TOKEN", "t");
  vi.stubEnv("VERCEL_PROJECT_ID", "prj");
  vi.stubGlobal("fetch", async (url: URL, init: RequestInit = {}) => {
    const method = init.method ?? "GET";
    calls.push({ method, path: url.pathname, body: init.body ? JSON.parse(String(init.body)) : undefined });
    const [status, body] = answer(method, url.pathname);
    return new Response(JSON.stringify(body), { status });
  });
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

const working = (_: string, path: string): [number, unknown] => (path.endsWith("/config") ? [200, { misconfigured: false }] : [200, { verified: true }]);

describe("connecting domains at Vercel", () => {
  it("says a domain works only when it is verified and its DNS is right", async () => {
    answer = working;
    expect(await domainStatus("www.a.com")).toMatchObject({ verified: true, configured: true });
    answer = (m, p) => (p.endsWith("/config") ? [200, { misconfigured: true }] : working(m, p));
    expect(await domainStatus("www.a.com")).toMatchObject({ verified: true, configured: false });
    answer = () => [404, {}];
    expect(await domainStatus("www.a.com")).toBeNull();
  });

  it("throws when Vercel gives no answer, instead of calling the domain broken", async () => {
    answer = () => [500, {}];
    await expect(domainStatus("www.a.com")).rejects.toThrow();
    answer = (m, p) => (p.endsWith("/config") ? [429, {}] : working(m, p));
    await expect(domainStatus("www.a.com")).rejects.toThrow();
  });

  it("adds a forwarding twin, and corrects one left from before", async () => {
    answer = () => [200, {}];
    expect(await addDomain("a.com", "www.a.com")).toEqual({ ok: true });
    expect(calls[0].body).toEqual({ name: "a.com", redirect: "www.a.com", redirectStatusCode: 308 });
    calls.length = 0;
    answer = (m) => (m === "POST" ? [409, { error: { code: "domain_already_in_use" } }] : [200, { redirect: "www.a.com" }]);
    expect(await addDomain("a.com")).toEqual({ ok: true });
    expect(calls.at(-1)).toMatchObject({ method: "PATCH", body: { redirect: null } });
  });

  it("removes the twin before the domain it forwards to", async () => {
    answer = () => [200, {}];
    await removeDomain("www.a.com");
    expect(calls.map((c) => c.path.split("/").pop())).toEqual(["a.com", "www.a.com"]);
  });
});

describe("switching a domain on at the first visit", () => {
  it("confirms a waiting domain once its DNS works, asking at most once a minute", async () => {
    vi.mocked(pendingDomainSite).mockResolvedValue({ id: "s", userId: "u" });
    answer = (m, p) => (p.endsWith("/config") ? [200, { misconfigured: true }] : working(m, p));
    expect(await confirmOnVisit("www.b.com", 0)).toBe(false);
    answer = working;
    expect(await confirmOnVisit("www.b.com", 30_000)).toBe(false);
    expect(markDomainVerified).not.toHaveBeenCalled();
    expect(await confirmOnVisit("www.b.com", 61_000)).toBe(true);
    expect(markDomainVerified).toHaveBeenCalledWith("u", "s", true);
  });

  it("ignores domains nobody is waiting for", async () => {
    vi.mocked(pendingDomainSite).mockResolvedValue(null);
    expect(await confirmOnVisit("www.c.com", 0)).toBe(false);
    expect(calls).toEqual([]);
  });
});
