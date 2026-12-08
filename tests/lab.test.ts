import { describe, expect, it } from "vitest";
import { BENCHMARKS, blindOrder, isModelId, RUBRIC } from "@/lib/lab";
import { SiteContentSchema } from "@/lib/sites/content";

describe("model lab", () => {
  it("has ten benchmarks and a ten-point rubric", () => {
    expect(BENCHMARKS).toHaveLength(10);
    expect(RUBRIC).toHaveLength(10);
  });

  it("orders builds the same way every time, not by model", () => {
    const sites = ["site_a", "site_b", "site_c", "site_d"].map((id) => ({ id }));
    expect(blindOrder(sites)).toEqual(blindOrder([...sites].reverse()));
  });

  it("accepts model ids and rejects anything else", () => {
    expect(isModelId("gpt-6-luna")).toBe(true);
    expect(isModelId("claude-opus-4.8")).toBe(true);
    expect(isModelId("openai/gpt-5:free")).toBe(true);
    expect(isModelId("")).toBe(false);
    expect(isModelId("a b")).toBe(false);
    expect(isModelId("x".repeat(81))).toBe(false);
  });

  it("keeps lab details in site content", () => {
    const lab = { run: "run-1", benchmark: "SR Dental Zone", model: "gpt-6-luna", status: "built", seconds: 80, score: 7 };
    const shape = SiteContentSchema.shape.lab;
    expect(shape.parse(lab)).toEqual(lab);
    expect(() => shape.parse({ ...lab, score: 11 })).toThrow();
  });
});
