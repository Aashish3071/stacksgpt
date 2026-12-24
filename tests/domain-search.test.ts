import { afterEach, describe, expect, it, vi } from "vitest";
import { askedDomain, candidateDomains, searchDomains } from "@/lib/domains/search";
import { buyLinks } from "@/lib/domains/providers";

// No real DNS in tests: what it answers depends on the machine.
const { resolveNs } = vi.hoisted(() => ({ resolveNs: vi.fn(async (): Promise<string[]> => { throw new Error("ENOTFOUND"); }) }));
vi.mock("node:dns/promises", () => ({ resolveNs, default: { resolveNs } }));

describe("domain name candidates", () => {
  it("uses the business name and town with the country's extensions", () => {
    const list = candidateDomains("", { name: "Smile Park Dental", city: "Mumbai" }, "in");
    expect(list[0]).toBe("smileparkdental.com");
    expect(list).toContain("smileparkdental.in");
    expect(list).toContain("smilepark.com");
    expect(list).toContain("smileparkdentalmumbai.co.in");
    expect(list.filter((d) => d.includes("-"))).toEqual([]);
  });

  it("suggests hyphens only when the owner types them, and drops a listing's extra words", () => {
    expect(candidateDomains("smile-park", {}, "us")[0]).toBe("smile-park.com");
    expect(candidateDomains("smile-park", {}, "us")).toContain("smilepark.com");
    expect(candidateDomains("", { name: "Dr. Rao's Clinic | Best Dentist in Pune" }, "in")[0]).toBe("drraosclinic.com");
  });

  it("puts a typed full domain first and drops accents and symbols", () => {
    expect(candidateDomains("https://www.Café-Léon.com/menu", {}, "fr")[0]).toBe("cafe-leon.com");
    expect(candidateDomains("Café Léon", {}, "fr")[0]).toBe("cafeleon.fr");
  });

  it("returns nothing for an empty or unusable name", () => {
    expect(candidateDomains("", {}, "us")).toEqual([]);
    expect(candidateDomains("!!", {}, "us")).toEqual([]);
  });

  it("never exceeds the limit", () => {
    expect(candidateDomains("a-b", { name: "Some Long Business Name", city: "Town" }, "us", 5).length).toBeLessThanOrEqual(5);
  });
});

describe("domain search", () => {
  afterEach(() => vi.unstubAllGlobals());

  /** Vercel's list of extensions, its search, and the registries, by address. */
  const stub = (search: unknown[], registry: (url: string) => Response, tlds: Response = new Response(JSON.stringify(["com", "ai"]))) =>
    vi.stubGlobal("fetch", vi.fn(async (input: string | URL) => {
      const url = String(input);
      if (url.endsWith("/tlds/supported")) return tlds.clone();
      return url.includes("api.vercel.com") ? new Response(JSON.stringify({ results: search })) : registry(url);
    }));

  it("reads availability, prices and the shortest term", async () => {
    stub([{ domain: "b.com", available: false }, { domain: "a.ai", available: true, years: 2, price: 160, renewalPrice: "160", premium: false }], () => new Response(null, { status: 500 }));
    expect(await searchDomains(["a.ai", "b.com"])).toEqual([
      { domain: "a.ai", state: "free", price: 160, renewalPrice: 160, years: 2, premium: false },
      { domain: "b.com", state: "taken", price: undefined, renewalPrice: undefined, years: 1, premium: false },
    ]);
  });

  it("asks the registry about extensions Vercel does not sell, instead of calling them taken", async () => {
    const registry = (url: string) => new Response("{}", { status: url.endsWith("/domain/free.co.in") ? 404 : 200 });
    stub([{ domain: "a.com", available: true, price: 11.9 }], registry);
    expect((await searchDomains(["a.com", "free.co.in", "used.in"]))?.map((o) => [o.domain, o.state, o.price])).toEqual([
      ["a.com", "free", 11.9],
      ["free.co.in", "free", undefined],
      ["used.in", "taken", undefined],
    ]);
    // The same when Vercel's list of extensions cannot be read.
    stub([], registry, new Response("no", { status: 500 }));
    expect((await searchDomains(["free.co.in"]))?.[0].state).toBe("free");
  });

  it("never calls a name free when the registry does not answer", async () => {
    stub([], () => new Response("busy", { status: 429 }));
    expect((await searchDomains(["nobody-knows.in"]))?.[0].state).toBe("unknown");
    // Name servers prove that somebody has it.
    resolveNs.mockResolvedValueOnce(["ns1.example.com"]);
    expect((await searchDomains(["nobody-knows.in"]))?.[0].state).toBe("taken");
  });

  it("knows which name the owner asked for", () => {
    expect(askedDomain("smilepark.ai", "in")).toBe("smilepark.ai");
    expect(askedDomain("Smile Park", "in")).toBe("smilepark.com");
    expect(askedDomain("Smile Park", "gb")).toBe("smilepark.co.uk");
    expect(askedDomain("  ", "in")).toBeNull();
    // An extension they typed is tried for the business name too.
    expect(candidateDomains("smilepark.ai", { name: "Smile Park Dental" }, "in")).toContain("smileparkdental.ai");
  });

  it("is null when the look-up fails", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("nope", { status: 500 })));
    expect(await searchDomains(["a.com"])).toBeNull();
  });
});

describe("links to domain providers", () => {
  it("open each provider's search with the chosen name", () => {
    for (const { href } of buyLinks("smileparkdental.com")) {
      const url = new URL(href);
      expect(url.protocol).toBe("https:");
      expect([...url.searchParams.values()]).toEqual(["smileparkdental.com"]);
    }
  });
});
