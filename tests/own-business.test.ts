import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/db", () => ({ getDb: () => { throw new Error("no db in tests"); }, schema: {} }));

describe("described businesses (no Google listing)", async () => {
  const { ownToPlace } = await import("@/lib/places/own");
  const { OwnBusinessInput, isOwnPlaceId } = await import("@/lib/places/own-shared");
  const row = {
    id: "own_abc123def456ghi789",
    userId: "u1",
    name: "Asha Hair Studio",
    typeLabel: "Hair salon",
    address: "12 Link Road",
    city: "Mumbai",
    country: "in",
    phone: "098765 43210",
    website: "ashahair.in",
    summary: "Haircuts and colour for women and men.",
    hours: ["Mon–Sat: 10am–8pm"],
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  it("turns the owner's details into a place", () => {
    const place = ownToPlace(row);
    expect(isOwnPlaceId(place.id)).toBe(true);
    expect(place.address).toBe("12 Link Road, Mumbai");
    expect(place.internationalPhone).toBe("+919876543210");
    expect(place.website).toBe("https://ashahair.in");
    expect(place.hours?.lines).toEqual(["Mon–Sat: 10am–8pm"]);
    expect(place.photos).toEqual([]);
  });

  it("checks the form", () => {
    expect(OwnBusinessInput.safeParse({ name: "A", city: "Mumbai", country: "in" }).success).toBe(false);
    const ok = OwnBusinessInput.parse({ name: "Asha", city: "Mumbai", country: "IN", hours: "Mon: 10-8\n\nTue: 10-8\n" });
    expect(ok.country).toBe("in");
    expect(ok.hours).toEqual(["Mon: 10-8", "Tue: 10-8"]);
    expect(ok.phone).toBeUndefined();
  });
});
