import { describe, expect, it } from "vitest";
import { checkSite, cleanSearches, defaultSearches, isUs, nextCheck, rankingFor, readPage, siteScore } from "@/lib/seo-check/core";

const page = (body: string, head = "") => `<!doctype html><html lang="en"><head><meta name="viewport" content="width=device-width">${head}</head><body>${body}</body></html>`;
const words = (n: number) => Array.from({ length: n }, () => "teeth").join(" ");

describe("reading a page", () => {
  it("reads titles, headings, images and links, including a declarative shadow root", () => {
    const html = page(
      `<div><template shadowrootmode="open"><h1>Dentist in Riverside</h1><h2>Services</h2><p>${words(300)}</p><img src="a.jpg"><img src="b.jpg" alt="Chair"><a href="/services">S</a><a href="tel:+44">Call</a><a href="https://other.com/">x</a></template></div><script type="application/ld+json">{"@type":"Dentist"}</script>`,
      `<title>Smile Park Dental, Riverside</title><meta name="description" content="Calm dentistry &amp; care">`,
    );
    const p = readPage(html, new URL("https://smile.example.com/"));
    expect(p.title).toBe("Smile Park Dental, Riverside");
    expect(p.description).toBe("Calm dentistry & care");
    expect(p.h1).toEqual(["Dentist in Riverside"]);
    expect(p.words).toBeGreaterThanOrEqual(300);
    expect(p.images).toBe(2);
    expect(p.imagesNoAlt).toBe(1);
    expect(p.internalLinks).toEqual(["/services"]);
    expect(p.phoneLink).toBe(true);
    expect(p.localSchema).toBe(true);
    expect(p.viewport).toBe(true);
  });

  it("spots noindex", () => {
    expect(readPage(page("", '<meta name="robots" content="noindex">'), new URL("https://a.com/")).noindex).toBe(true);
  });
});

describe("checks and score", () => {
  const good = readPage(
    page(`<h1>Dentist in Riverside</h1><p>${words(300)}</p><a href="tel:1">c</a><script type="application/ld+json">{"@type":"LocalBusiness"}</script>`, `<title>Smile Park Dental in Riverside</title><meta name="description" content="${"Calm family dentistry in Riverside. ".repeat(3)}">`),
    new URL("https://a.com/"),
  );
  it("finds nothing wrong on a good page", () => {
    expect(checkSite([good], { https: true, sitemap: true }, "Riverside")).toEqual([]);
    expect(siteScore([], 1)).toBe(100);
  });

  it("finds missing basics, worst first, and lowers the score", () => {
    const bad = readPage(`<html><body><p>Hi</p><img src="x"></body></html>`, new URL("https://a.com/about"));
    const issues = checkSite([good, bad], { https: false, sitemap: false }, "Riverside");
    const codes = issues.map((i) => i.code);
    expect(codes).toEqual(expect.arrayContaining(["titleMissing", "descMissing", "h1Missing", "thin", "imgAlt", "noViewport", "notHttps", "noSitemap"]));
    expect(issues[0].severity).toBe("high");
    expect(siteScore(issues, 2)).toBeLessThan(40);
  });

  it("flags a town that appears in no title or heading", () => {
    expect(checkSite([good], { https: true, sitemap: true }, "Camden").map((i) => i.code)).toEqual(["noPlace"]);
  });

  it("scores zero when nothing could be read", () => {
    expect(siteScore([], 0)).toBe(0);
  });
});

describe("Google positions", () => {
  const us = { hosts: ["smile-park.stacksgpt.com"], name: "Smile Park Dental" };
  it("matches by website or name", () => {
    expect(isUs({ title: "Other", link: "https://www.smile-park.stacksgpt.com/x" }, us)).toBe(true);
    expect(isUs({ title: "Smile Park Dental – Riverside" }, us)).toBe(true);
    expect(isUs({ title: "Smile Clinic" }, us)).toBe(false);
  });

  it("names the businesses above on Maps", () => {
    const maps = [
      { position: 1, title: "Bright Smile", reviews: 400 },
      { position: 2, title: "Smile Park Dental" },
      { position: 3, title: "City Dental" },
    ];
    const r = rankingFor("dentist riverside", [], maps, us);
    expect(r.maps).toBe(2);
    expect(r.web).toBeNull();
    expect(r.above.map((a) => a.title)).toEqual(["Bright Smile"]);
  });

  it("lists the top three when the business is not found", () => {
    const web = [1, 2, 3, 4].map((n) => ({ position: n, title: `Site ${n}`, link: `https://s${n}.com` }));
    expect(rankingFor("q", web, [], us).above).toHaveLength(3);
  });
});

describe("schedule and searches", () => {
  const now = new Date("2026-12-11T00:00:00Z");
  it("allows one check on Free, monthly on Starter, weekly on Pro", () => {
    expect(nextCheck("once", null, now).allowed).toBe(true);
    expect(nextCheck("once", new Date("2026-01-01"), now).allowed).toBe(false);
    expect(nextCheck("monthly", new Date("2026-12-01"), now).allowed).toBe(false);
    expect(nextCheck("monthly", new Date("2026-11-01"), now).allowed).toBe(true);
    expect(nextCheck("weekly", new Date("2026-12-03"), now).allowed).toBe(true);
    expect(nextCheck("weekly", new Date("2026-12-08"), now).due?.toISOString()).toBe("2026-12-15T00:00:00.000Z");
  });

  it("cleans the owner's searches", () => {
    expect(cleanSearches(["  dentist  riverside ", "Dentist Riverside", "x", ...Array.from({ length: 12 }, (_, i) => `search ${i}`)])).toHaveLength(10);
    expect(defaultSearches("Dentist", "Riverside", "London")).toContain("dentist Riverside");
  });
});
