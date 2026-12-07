import { beforeAll, describe, expect, it, vi } from "vitest";
import { demoPlace } from "@/lib/places/demo";
import { templateContent } from "@/lib/sites/categories";
import { absolute, jsonForScript, localBusinessJsonLd } from "@/lib/sites/seo";

describe("published site SEO", () => {
  beforeAll(() => vi.stubEnv("NEXT_PUBLIC_APP_URL", "https://app.example.com"));
  const place = demoPlace("demo-smile-studio-dental")!;
  const content = templateContent("dentist", { name: place.name });
  const site = { placeId: place.id, published: { content, category: "dentist" as const, at: new Date() } };

  it("describes the business with its schema.org type", () => {
    const ld = localBusinessJsonLd("https://smile-park.example.com", { site, place });
    expect(ld["@type"]).toBe("Dentist");
    expect(ld.name).toBe(place.name);
    expect(ld.address).toBe(place.address);
    expect(ld.image.every((u) => /^https?:\/\//.test(u))).toBe(true);
  });

  it("resolves photo paths against the site's origin", () => {
    expect(absolute("https://smile-park.example.com", "/api/places/photo?x=1")).toMatch(/^https?:\/\/[^/]+\/api\/places\/photo\?x=1$/);
    expect(absolute("https://smile-park.example.com", "https://example.com/a.jpg")).toBe("https://example.com/a.jpg");
  });

  it("cannot break out of the script tag", () => {
    expect(jsonForScript({ name: "</script><script>alert(1)</script>" })).not.toContain("</script>");
  });
});
