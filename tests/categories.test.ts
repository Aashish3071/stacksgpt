import { describe, expect, it } from "vitest";
import { CATEGORIES, groupedCategories, suggestCategory, templateContent } from "@/lib/sites/categories";
import { CATEGORY_IDS, SiteContentSchema } from "@/lib/sites/content";
import { breaksRules } from "@/lib/sites/copy";

function strings(value: unknown): string[] {
  if (typeof value === "string") return [value];
  if (Array.isArray(value)) return value.flatMap(strings);
  if (value && typeof value === "object") return Object.values(value).flatMap(strings);
  return [];
}

describe("business types", () => {
  it.each(CATEGORY_IDS)("%s has a valid, rule-abiding starter website", (id) => {
    const content = templateContent(id, { name: "Example", area: "Riverside" });
    expect(SiteContentSchema.safeParse(content).success).toBe(true);
    const offending = strings({ ...content, version: undefined, source: undefined }).filter(breaksRules);
    expect(offending).toEqual([]);
  });

  it("lists every type exactly once across the groups", () => {
    const ids = groupedCategories().flatMap((g) => g.items.map((c) => c.id));
    expect([...ids].sort()).toEqual([...CATEGORY_IDS].sort());
    for (const id of CATEGORY_IDS) expect(CATEGORIES[id].id).toBe(id);
  });

  it("suggests a type from the primary Google type first", () => {
    expect(suggestCategory(["health", "doctor", "dentist"], "", "dentist")).toBe("dentist");
    expect(suggestCategory(["hair_salon", "point_of_interest"], "")).toBe("beauty");
    expect(suggestCategory(["establishment"], "Northside Plumbing")).toBe("trades");
    expect(suggestCategory(["establishment"], "Lotus Yoga")).toBe("fitness");
    expect(suggestCategory(["establishment"], "Blue Door")).toBeNull();
  });
});
