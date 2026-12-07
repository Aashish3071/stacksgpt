import { describe, expect, it } from "vitest";
import { SiteContentSchema } from "@/lib/sites/content";
import { templateContent } from "@/lib/sites/categories";
import { chooseDesign, layoutsFor, shortlist } from "@/lib/sites/design";
import { soundsGeneric } from "@/lib/sites/copy";

const photos = (n: number) => Array.from({ length: n }, (_, i) => ({ url: `/p/${i}` }));

describe("design shortlist", () => {
  it("is stable for the same listing", () => {
    const a = shortlist({ id: "ChIJ-abc", photos: photos(5) }, "dentist");
    const b = shortlist({ id: "ChIJ-abc", photos: photos(5) }, "dentist");
    expect(a).toEqual(b);
  });

  it("gives different dentists different looks", () => {
    const looks = new Set(
      Array.from({ length: 40 }, (_, i) => JSON.stringify(chooseDesign(shortlist({ id: `place-${i}`, photos: photos(6) }, "dentist")))),
    );
    expect(looks.size).toBeGreaterThan(10);
  });

  it("never offers the photo-led layout without photos", () => {
    expect(layoutsFor(0)).not.toContain("cover");
    for (let i = 0; i < 30; i++) {
      expect(shortlist({ id: `p${i}`, photos: [] }, "lawyer").layouts).not.toContain("cover");
    }
  });

  it("keeps the model's pick only when it is on the shortlist", () => {
    const list = shortlist({ id: "x", photos: photos(4) }, "beauty");
    expect(chooseDesign(list, { palette: list.palettes[2], layout: list.layouts[1], font: list.fonts[1] })).toEqual({
      palette: list.palettes[2],
      layout: list.layouts[1],
      font: list.fonts[1],
    });
    expect(chooseDesign(list, { palette: "neon", layout: 3, font: null })).toEqual({
      palette: list.palettes[0],
      layout: list.layouts[0],
      font: list.fonts[0],
    });
  });

  it("produces valid site content", () => {
    const theme = chooseDesign(shortlist({ id: "y", photos: photos(2) }, "restaurant"));
    expect(SiteContentSchema.safeParse({ ...templateContent("restaurant", { name: "A" }), theme }).success).toBe(true);
  });
});

describe("soundsGeneric", () => {
  it("flags stock AI phrasing in several languages", () => {
    expect(soundsGeneric("Welcome to Smile Studio")).toBe(true);
    expect(soundsGeneric("Nestled in the heart of Camden")).toBe(true);
    expect(soundsGeneric("We are dedicated to providing care")).toBe(true);
    expect(soundsGeneric("Your wellness journey starts here")).toBe(true);
    expect(soundsGeneric("Willkommen bei Praxis Weber")).toBe(true);
    expect(soundsGeneric("Au cœur de Lyon")).toBe(true);
  });

  it("leaves plain, specific copy alone", () => {
    expect(soundsGeneric("Check-ups and fillings for children and adults in Camden")).toBe(false);
    expect(soundsGeneric("Zahnarztpraxis in Schwabing, auch für Kinder")).toBe(false);
  });
});

import { contrast, paletteFromAccent } from "@/lib/sites/color";
import { readOrder } from "@/lib/sites/copy";
import { describeTarget, isTarget } from "@/lib/sites/chat";

describe("AI-picked brand colour", () => {
  it("always gives readable white text on the main colour", () => {
    for (const hex of ["#ffd166", "#a0e7e5", "#7a4b2a", "#000000", "#ffffff", "#e63946"]) {
      expect(contrast(paletteFromAccent(hex).primary, "#ffffff")).toBeGreaterThanOrEqual(4.5);
    }
  });
});

describe("AI-picked section order", () => {
  it("keeps known sections once each", () => {
    expect(readOrder(["reviews", "gallery", "reviews", "about", "nope"])).toEqual(["reviews", "gallery", "about"]);
    expect(readOrder("about")).toBeNull();
    expect(readOrder(["about"])).toBeNull();
  });
});

describe("comment targets", () => {
  it("accepts the parts the preview marks and describes them", () => {
    for (const t of ["hero", "hero.headline", "services.items.2", "faq.0", "about.body"]) expect(isTarget(t)).toBe(true);
    for (const t of ["", "hero.headline; drop", "x".repeat(3) + ".1.2.3", 5]) expect(isTarget(t)).toBe(false);
    expect(describeTarget("services.items.2")).toContain("service number 3");
  });
});
