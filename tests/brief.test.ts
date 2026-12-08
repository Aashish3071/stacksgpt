import { describe, expect, it } from "vitest";
import { briefForPrompt, briefTexts, EMPTY_BRIEF } from "@/lib/sites/brief";
import { ruleBreaks } from "@/lib/sites/codegen";
import { SiteContentSchema } from "@/lib/sites/content";
import { htmlToText, isPublicIp, parseWebsiteUrl } from "@/lib/sites/website";

const brief = {
  ...EMPTY_BRIEF,
  services: "Teeth whitening £250\nInvisalign",
  years: "Open since 2012, 12 years",
  team: "Dr Priya Shah, BDS",
  website: { url: "https://smile.example/", title: "Smile", text: "Family dentist in Leeds." },
};

describe("business brief", () => {
  it("is optional and validated in site content", () => {
    const shape = SiteContentSchema.shape.brief;
    expect(shape.parse(undefined)).toBeUndefined();
    expect(shape.parse(brief)).toEqual(brief);
    expect(() => shape.parse({ ...brief, services: "x".repeat(1501) })).toThrow();
  });

  it("tells the AI only the answers that were given, plus the website text", () => {
    const prompt = briefForPrompt(brief);
    expect(prompt).toContain("Services and prices: Teeth whitening £250");
    expect(prompt).toContain("Dr Priya Shah");
    expect(prompt).not.toContain("Booking link");
    expect(prompt).toContain("Family dentist in Leeds.");
    expect(briefForPrompt(EMPTY_BRIEF)).toBe("");
    expect(briefForPrompt(undefined)).toBe("");
  });

  it("lets the owner's own prices and years through the writing rules", () => {
    const html = "<p>Whitening from £250</p><p>12 years of care</p>";
    expect(ruleBreaks(html, "", [])).toHaveLength(2);
    expect(ruleBreaks(html, "", briefTexts(brief))).toHaveLength(0);
  });
});

describe("reading the owner's website", () => {
  it("accepts public web addresses only", () => {
    expect(parseWebsiteUrl("smile.example")?.toString()).toBe("https://smile.example/");
    expect(parseWebsiteUrl("http://www.smile.example/about")?.hostname).toBe("www.smile.example");
    for (const bad of ["localhost", "http://127.0.0.1", "http://[::1]/", "ftp://smile.example", "https://smile.example:8080", "https://user:pw@smile.example", "https://maps.google.com/x", "https://instagram.com/smile", "intranet", "printer.local"]) {
      expect(parseWebsiteUrl(bad), bad).toBeNull();
    }
  });

  it("knows private addresses", () => {
    for (const ip of ["10.0.0.1", "127.0.0.1", "192.168.1.5", "172.20.0.1", "169.254.169.254", "100.64.0.1", "::1", "fd00::1", "::ffff:10.0.0.1"]) expect(isPublicIp(ip), ip).toBe(false);
    for (const ip of ["8.8.8.8", "151.101.1.1", "2606:4700::1111"]) expect(isPublicIp(ip), ip).toBe(true);
  });

  it("turns a page into readable lines and same-site links", () => {
    const base = new URL("https://smile.example/");
    const html = `<html><head><title>Smile &amp; Co</title><style>p{color:red}</style></head><body>
      <nav><a href="/about-us">About</a><a href="https://other.example/x">Other</a></nav>
      <h1>Gentle dentistry</h1><p>Whitening from &pound;250 &ndash; ask us.</p><script>alert(1)</script>
      <p>We use cookies on this site.</p><p>Gentle dentistry</p></body></html>`;
    const page = htmlToText(html, base);
    expect(page.title).toBe("Smile & Co");
    expect(page.text).toContain("Gentle dentistry");
    expect(page.text).toContain("Whitening from £250 – ask us.");
    expect(page.text).not.toContain("alert");
    expect(page.text).not.toContain("cookies");
    expect(page.text.match(/Gentle dentistry/g)).toHaveLength(1);
    expect(page.links.map((l) => l.pathname)).toEqual(["/about-us"]);
  });
});
