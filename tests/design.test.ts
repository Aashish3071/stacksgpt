import { describe, expect, it } from "vitest";
import { templateContent } from "@/lib/sites/categories";
import { CATEGORY_IDS, SiteContentSchema } from "@/lib/sites/content";
import { applyDesign, contrast, mergeDesign, normaliseOrder, paletteFromAccent, seededDesign } from "@/lib/sites/design";
import { soundsGenerated, tidy } from "@/lib/sites/copy";

describe("paletteFromAccent", () => {
  it("keeps white button text readable for any colour", () => {
    for (const accent of ["#ffeb3b", "#7fffd4", "#ff69b4", "#87ceeb", "#2453d4", "#000000"]) {
      const p = paletteFromAccent(accent);
      expect(contrast(p.primary, p.primaryInk)).toBeGreaterThanOrEqual(4.5);
      expect(contrast(p.ink, p.bg)).toBeGreaterThanOrEqual(7);
    }
  });
});

describe("seededDesign", () => {
  it("is stable for one business", () => {
    expect(seededDesign("place-1", "dentist")).toEqual(seededDesign("place-1", "dentist"));
  });

  it("varies between businesses of the same kind", () => {
    const designs = Array.from({ length: 40 }, (_, i) => seededDesign(`place-${i}`, "dentist"));
    const looks = new Set(designs.map((d) => `${d.layout}/${d.shape}/${d.services}`));
    const colours = new Set(designs.map((d) => d.accent));
    expect(looks.size).toBeGreaterThan(15);
    expect(colours.size).toBeGreaterThan(30);
  });

  it("produces valid content for every category", () => {
    for (const id of CATEGORY_IDS) {
      const content = applyDesign(templateContent(id, { name: "Test" }), seededDesign(`x-${id}`, id));
      expect(SiteContentSchema.safeParse(content).success).toBe(true);
    }
  });
});

describe("mergeDesign", () => {
  const seeded = seededDesign("place-1", "therapist");

  it("takes the model's colour, typeface and order when valid", () => {
    const out = mergeDesign(seeded, { accent: "#7A3E5B", font: "classic", order: ["services", "about", "faq"], layout: "banner" });
    expect(out.accent).toBe("#7a3e5b");
    expect(out.font).toBe("classic");
    expect(out.order).toEqual(["services", "about", "faq", "reviews", "gallery"]);
    // Structure stays with the seed.
    expect(out.layout).toBe(seeded.layout);
  });

  it("ignores invalid or washed-out choices", () => {
    const out = mergeDesign(seeded, { accent: "#f5f5f5", font: "comic", order: "about" });
    expect(out).toEqual(seeded);
  });
});

describe("normaliseOrder", () => {
  it("rejects short or unknown lists", () => {
    expect(normaliseOrder(["about"])).toBeNull();
    expect(normaliseOrder(["about", "x", "y"])).toBeNull();
  });
});

describe("machine-written phrases", () => {
  it("are noticed", () => {
    expect(soundsGenerated("Welcome to Smile Park")).toBe(true);
    expect(soundsGenerated("Your wellness journey starts here")).toBe(true);
    expect(soundsGenerated("Care that is calm — and kind")).toBe(true);
    expect(soundsGenerated("Check-ups and cleaning on Station Road")).toBe(false);
  });

  it("dashes become commas", () => {
    expect(tidy("Calm care — close to home")).toBe("Calm care, close to home");
  });
});
