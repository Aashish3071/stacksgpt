import { describe, expect, it } from "vitest";
import { extractFromUrl, isAllowedHost, resolveInput } from "@/lib/places/resolve";

describe("isAllowedHost", () => {
  it("accepts Google hosts and short-link hosts", () => {
    for (const h of ["google.com", "www.google.com", "maps.google.com", "www.google.co.in", "maps.app.goo.gl", "goo.gl", "g.co", "share.google"]) {
      expect(isAllowedHost(h)).toBe(true);
    }
  });

  it("rejects look-alikes and other hosts", () => {
    for (const h of ["google.com.evil.io", "evilgoogle.com", "localhost", "169.254.169.254", "maps.app.goo.gl.evil.com", "example.com"]) {
      expect(isAllowedHost(h)).toBe(false);
    }
  });
});

describe("extractFromUrl", () => {
  it("reads query_place_id", () => {
    const url = new URL("https://www.google.com/maps/search/?api=1&query=x&query_place_id=ChIJN1t_tDeuEmsRUsoyG83frY4");
    expect(extractFromUrl(url)).toEqual({ kind: "place", placeId: "ChIJN1t_tDeuEmsRUsoyG83frY4" });
  });

  it("reads q=place_id:", () => {
    const url = new URL("https://maps.google.com/?q=place_id:ChIJN1t_tDeuEmsRUsoyG83frY4");
    expect(extractFromUrl(url)).toEqual({ kind: "place", placeId: "ChIJN1t_tDeuEmsRUsoyG83frY4" });
  });

  it("turns a /maps/place/ URL into a search near the coordinates", () => {
    const url = new URL("https://www.google.com/maps/place/Smile+Studio+Dental/@19.1365,72.8296,17z/data=!3m1!4b1");
    expect(extractFromUrl(url)).toEqual({ kind: "query", query: "Smile Studio Dental", near: { lat: 19.1365, lng: 72.8296 } });
  });

  it("decodes encoded names", () => {
    const url = new URL("https://www.google.com/maps/place/Form+%26+Hearth+Interiors/@18.5,73.8,15z");
    expect(extractFromUrl(url)).toMatchObject({ kind: "query", query: "Form & Hearth Interiors" });
  });

  it("reads a Google search link", () => {
    const url = new URL("https://www.google.com/search?q=Dr+Anita+Rao+Indiranagar&kgmid=/g/11abc");
    expect(extractFromUrl(url)).toEqual({ kind: "query", query: "Dr Anita Rao Indiranagar", near: undefined });
  });

  it("unwraps consent pages", () => {
    const inner = encodeURIComponent("https://www.google.com/maps/place/Clinic/@1,2,3z");
    const url = new URL(`https://consent.google.com/m?continue=${inner}`);
    expect(extractFromUrl(url)).toMatchObject({ kind: "query", query: "Clinic" });
  });

  it("returns null when nothing is usable", () => {
    expect(extractFromUrl(new URL("https://www.google.com/maps"))).toBeNull();
  });
});

describe("resolveInput", () => {
  it("treats plain text as a search", async () => {
    expect(await resolveInput("  Smile Studio   Dental, Andheri ")).toEqual({ kind: "query", query: "Smile Studio Dental, Andheri" });
  });

  it("refuses links that are not from Google", async () => {
    const r = await resolveInput("https://example.com/maps/place/x");
    expect(r.kind).toBe("error");
  });

  it("refuses non-http schemes", async () => {
    expect((await resolveInput("file:///etc/passwd")).kind).toBe("error");
  });

  it("asks for more when the input is too short", async () => {
    expect((await resolveInput("ab")).kind).toBe("error");
  });
});
