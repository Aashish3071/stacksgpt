import { afterEach, describe, expect, it, vi } from "vitest";
import { candidateDomains, searchDomains } from "@/lib/domains/search";
import { buyLinks } from "@/lib/domains/providers";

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

  it("reads availability and prices", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ results: [{ domain: "a.com", available: true, years: 1, price: "11.99", renewalPrice: 14.99, premium: false }, { domain: "b.com", available: false }] }))));
    expect(await searchDomains(["a.com", "b.com"])).toEqual([
      { domain: "a.com", available: true, price: 11.99, renewalPrice: 14.99, premium: false },
      { domain: "b.com", available: false, price: undefined, renewalPrice: undefined, premium: false },
    ]);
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
