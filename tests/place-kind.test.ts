import { describe, expect, it } from "vitest";
import { isAddressOnly } from "@/lib/places/kind";

describe("isAddressOnly", () => {
  it("turns away street addresses and flats", () => {
    expect(isAddressOnly(["subpremise"])).toBe(true);
    expect(isAddressOnly(["premise", "street_address"])).toBe(true);
    expect(isAddressOnly(["locality", "political"])).toBe(true);
    expect(isAddressOnly(["administrative_area_level_1", "political"])).toBe(true);
  });

  it("keeps businesses", () => {
    expect(isAddressOnly(["dentist", "health", "point_of_interest", "establishment"])).toBe(false);
    expect(isAddressOnly(["psychologist", "health"])).toBe(false);
    expect(isAddressOnly(["premise", "establishment", "point_of_interest"])).toBe(false);
  });

  it("keeps places Google gives no types for", () => {
    expect(isAddressOnly([])).toBe(false);
  });
});
