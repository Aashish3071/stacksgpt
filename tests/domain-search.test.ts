import { afterEach, describe, expect, it, vi } from "vitest";
import { candidateDomains, searchDomains } from "@/lib/domains/search";

describe("domain name candidates", () => {
  it("uses the business name and town with the country's extensions", () => {
    const list = candidateDomains("", { name: "Smile Park Dental", city: "Mumbai" }, "in");
    expect(list[0]).toBe("smile-park-dental.com");
    expect(list).toContain("smile-park-dental.in");
    expect(list).toContain("smile-park-dental-mumbai.co.in");
  });

  it("puts a typed full domain first and drops accents and symbols", () => {
    expect(candidateDomains("https://www.Café-Léon.com/menu", {}, "fr")[0]).toBe("cafe-leon.com");
    expect(candidateDomains("Café Léon", {}, "fr")[0]).toBe("cafe-leon.fr");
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
