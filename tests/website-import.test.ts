import { describe, expect, it } from "vitest";
import { resolveInput } from "@/lib/places/resolve";
import { identityFromHtml, isPrivateAddress, websiteUrl } from "@/lib/places/website";

describe("website import", () => {
  it("refuses private and odd addresses", () => {
    for (const a of ["127.0.0.1", "10.1.2.3", "172.20.0.1", "192.168.1.1", "169.254.169.254", "100.64.0.1", "0.0.0.0", "::1", "fd00::1", "fe80::1", "::ffff:127.0.0.1"]) {
      expect(isPrivateAddress(a)).toBe(true);
    }
    for (const a of ["8.8.8.8", "93.184.216.34", "2606:4700::1111"]) expect(isPrivateAddress(a)).toBe(false);
    for (const u of ["http://localhost/", "http://127.0.0.1/", "https://example.com:8080/", "ftp://example.com/", "http://user:pw@example.com/", "http://printer.local/", "intranet/"]) {
      expect(websiteUrl(u)).toBeNull();
    }
    expect(websiteUrl("brightsmile.co.uk")?.href).toBe("https://brightsmile.co.uk/");
  });

  it("reads the business from JSON-LD, then og:site_name, then the title", () => {
    const ld = `<script type="application/ld+json">{"@context":"https://schema.org","@graph":[{"@type":"WebSite","name":"Site"},{"@type":"Dentist","name":"Bright Smile Dental","address":{"@type":"PostalAddress","addressLocality":"Riverside"}}]}</script>`;
    expect(identityFromHtml(ld)).toEqual({ name: "Bright Smile Dental", town: "Riverside" });
    expect(identityFromHtml(`<meta property="og:site_name" content="Form &amp; Hearth">`)).toEqual({ name: "Form & Hearth" });
    expect(identityFromHtml("<title>Home | Dr Anita Rao</title>")).toEqual({ name: "Dr Anita Rao" });
    expect(identityFromHtml("<p>nothing</p>")).toEqual({});
  });

  it("turns a non-Google link into a search when a website reader is given", async () => {
    const r = await resolveInput("https://brightsmile.co.uk", async () => "Bright Smile Dental, Riverside");
    expect(r).toEqual({ kind: "query", query: "Bright Smile Dental, Riverside" });
    expect((await resolveInput("https://brightsmile.co.uk", async () => null)).kind).toBe("error");
  });
});
