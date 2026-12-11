import { describe, expect, it } from "vitest";
import { isLaunchCity, launchCityName, withLaunchCities } from "@/lib/directory/core";

describe("launch cities", () => {
  it("adds empty India and UAE cities after the ones with businesses", () => {
    const out = withLaunchCities([{ country: "in", city: "Mumbai", citySlug: "mumbai", n: 4 }]);
    expect(out[0]).toEqual({ country: "in", city: "Mumbai", citySlug: "mumbai", n: 4 });
    expect(out.filter((c) => c.citySlug === "mumbai")).toHaveLength(1);
    expect(out.some((c) => c.country === "ae" && c.citySlug === "abu-dhabi" && c.n === 0)).toBe(true);
  });

  it("keeps to one country when asked", () => {
    expect(withLaunchCities([], "ae").every((c) => c.country === "ae")).toBe(true);
    expect(withLaunchCities([], "gb")).toEqual([]);
  });

  it("knows launch cities by their address", () => {
    expect(isLaunchCity("in", "bengaluru")).toBe(true);
    expect(isLaunchCity("in", "dubai")).toBe(false);
    expect(launchCityName("ae", "abu-dhabi")).toBe("Abu Dhabi");
  });
});
