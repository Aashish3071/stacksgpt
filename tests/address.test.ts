import { describe, expect, it } from "vitest";
import { slugFromHost, slugify, slugProblem } from "@/lib/sites/address";

describe("slugify", () => {
  it("makes a readable address from a business name", () => {
    expect(slugify("Smile Studio Dental")).toBe("smile-studio-dental");
    expect(slugify("Form & Hearth Interiors")).toBe("form-and-hearth-interiors");
    expect(slugify("  Dr. Anita Rao — Counselling ")).toBe("dr-anita-rao-counselling");
  });
});

describe("slugProblem", () => {
  it("accepts good addresses", () => {
    expect(slugProblem("smile-studio")).toBeNull();
  });

  it("rejects bad or reserved ones", () => {
    expect(slugProblem("ab")).not.toBeNull();
    expect(slugProblem("Smile")).not.toBeNull();
    expect(slugProblem("-smile")).not.toBeNull();
    expect(slugProblem("smile--studio")).not.toBeNull();
    expect(slugProblem("app")).not.toBeNull();
    expect(slugProblem("www")).not.toBeNull();
  });
});

describe("slugFromHost", () => {
  it("reads local test hosts", () => {
    expect(slugFromHost("smile-studio.localhost:3000")).toBe("smile-studio");
    expect(slugFromHost("app.localhost:3000")).toBeNull();
    expect(slugFromHost("localhost:3000")).toBeNull();
    expect(slugFromHost("a.b.localhost")).toBeNull();
  });
});
