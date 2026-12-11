import { beforeEach, describe, expect, it, vi } from "vitest";
import { detailsFromPlace, detailsToPlace, readDetails } from "@/lib/places/details";
import { listingMissingEmail } from "@/lib/sites/listing-missing";
import type { Place } from "@/lib/places/types";

vi.mock("@/lib/env", () => ({ env: { mapsApiKey: "test-key" }, placesDemoMode: false }));
vi.mock("@/lib/usage", () => ({ reserveServiceCall: vi.fn(async () => true) }));
vi.mock("@/lib/places/own", () => ({ getOwnPlace: vi.fn(), isOwnPlaceId: (id: string) => id.startsWith("own_") }));
vi.mock("@/lib/sites/store", () => ({ getPublishedSite: vi.fn() }));
vi.mock("@/lib/sites/listing-missing-send", () => ({ noteListingMissing: vi.fn(async () => {}), noteListingFound: vi.fn(async () => {}) }));
vi.mock("next/server", () => ({ after: (fn: () => unknown) => fn() }));
vi.mock("react", async (orig) => ({ ...(await orig<typeof import("react")>()), cache: <T,>(fn: T) => fn }));

const { getPlace, PlacesUnavailableError } = await import("@/lib/places/client");
const { loadPublished } = await import("@/lib/sites/published");
const { getPublishedSite } = await import("@/lib/sites/store");
const { noteListingMissing, noteListingFound } = await import("@/lib/sites/listing-missing-send");
const { reserveServiceCall } = await import("@/lib/usage");

const PLACE_ID = "ChIJabcdefghij123";
const live: Place = {
  id: PLACE_ID,
  name: "Smile Studio",
  address: "12 MG Road, Gurugram",
  area: "Sector 14, Gurugram",
  city: "Gurugram",
  country: "in",
  phone: "0124 555 0100",
  internationalPhone: "+91 124 555 0100",
  website: "https://smile.example",
  primaryTypeLabel: "Dentist",
  types: ["dentist"],
  summary: "Written by Google",
  rating: 4.8,
  ratingCount: 120,
  hours: { lines: ["Monday: 9 AM–6 PM"], openNow: true },
  reviews: [{ author: "A", rating: 5, text: "Great" }],
  photos: [{ url: "/p/1" }],
};
const details = detailsFromPlace(live)!;
const site = (extra: object = {}) => ({
  id: "site_1",
  placeId: PLACE_ID,
  slug: "smile",
  published: { content: { language: "en" }, category: "dentist", at: new Date() },
  domain: null,
  plan: {},
  details,
  listingMissingAt: null,
  ...extra,
});

const googleAnswers = (res: Response | Error) =>
  vi.spyOn(globalThis, "fetch").mockImplementation(async () => {
    if (res instanceof Error) throw res;
    return res.clone();
  });

beforeEach(() => {
  vi.restoreAllMocks();
  vi.mocked(noteListingMissing).mockClear();
  vi.mocked(noteListingFound).mockClear();
  vi.mocked(reserveServiceCall).mockResolvedValue(true);
});

describe("saved business details", () => {
  it("keep only plain facts, never Google's reviews, rating, photos or summary", () => {
    expect(details).toEqual({
      name: "Smile Studio",
      address: "12 MG Road, Gurugram",
      area: "Sector 14, Gurugram",
      city: "Gurugram",
      country: "in",
      phone: "0124 555 0100",
      internationalPhone: "+91 124 555 0100",
      website: "https://smile.example",
      typeLabel: "Dentist",
      hours: ["Monday: 9 AM–6 PM"],
    });
    const shown = detailsToPlace(PLACE_ID, details);
    expect(shown).toMatchObject({ name: "Smile Studio", reviews: [], photos: [], hours: { lines: ["Monday: 9 AM–6 PM"] } });
    expect(shown.rating).toBeUndefined();
    expect(shown.mapsUrl).toContain(`query_place_id=${PLACE_ID}`);
  });

  it("ignore damaged saved data", () => {
    expect(readDetails(null)).toBeNull();
    expect(readDetails({ name: "" })).toBeNull();
    expect(readDetails(details)).toEqual(details);
  });
});

describe("Google details call", () => {
  it("counts a slow or unreachable Google as unavailable", async () => {
    googleAnswers(Object.assign(new Error("timed out"), { name: "TimeoutError" }));
    await expect(getPlace(PLACE_ID)).rejects.toBeInstanceOf(PlacesUnavailableError);
  });
});

describe("published site when Google fails", () => {
  it("shows the live listing while Google answers, and clears an old missing note", async () => {
    vi.mocked(getPublishedSite).mockResolvedValue(site({ listingMissingAt: new Date() }) as never);
    googleAnswers(new Response(JSON.stringify({ id: PLACE_ID, displayName: { text: "Smile Studio" }, rating: 4.8 })));
    const data = await loadPublished("smile");
    expect(data?.live).toBe(true);
    expect(data?.place?.rating).toBe(4.8);
    expect(noteListingFound).toHaveBeenCalledWith("site_1");
  });

  it("stays up with the saved details when the listing is gone, and tells the owner", async () => {
    vi.mocked(getPublishedSite).mockResolvedValue(site() as never);
    googleAnswers(new Response("{}", { status: 404 }));
    const data = await loadPublished("smile");
    expect(data?.live).toBe(false);
    expect(data?.place?.name).toBe("Smile Studio");
    expect(data?.place?.reviews).toEqual([]);
    expect(noteListingMissing).toHaveBeenCalledWith("site_1", true);
  });

  it("stays up with the saved details when Google errors", async () => {
    vi.mocked(getPublishedSite).mockResolvedValue(site() as never);
    googleAnswers(new Response("oops", { status: 503 }));
    const data = await loadPublished("smile");
    expect(data?.place?.name).toBe("Smile Studio");
    expect(noteListingMissing).not.toHaveBeenCalled();
  });

  it("stays up with the saved details when our daily Google cap is used up", async () => {
    vi.mocked(getPublishedSite).mockResolvedValue(site() as never);
    vi.mocked(reserveServiceCall).mockResolvedValue(false);
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    const data = await loadPublished("smile");
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(data?.place?.name).toBe("Smile Studio");
  });

  it("stays up with the saved details when Google is slow", async () => {
    vi.mocked(getPublishedSite).mockResolvedValue(site() as never);
    googleAnswers(Object.assign(new Error("timed out"), { name: "TimeoutError" }));
    expect((await loadPublished("smile"))?.place?.name).toBe("Smile Studio");
  });

  it("never answers not found because of Google, even with nothing saved", async () => {
    vi.mocked(getPublishedSite).mockResolvedValue(site({ details: null }) as never);
    googleAnswers(new Response("{}", { status: 404 }));
    const data = await loadPublished("smile");
    expect(data).not.toBeNull();
    expect(data?.place).toBeNull();
    expect(noteListingMissing).toHaveBeenCalledWith("site_1", false);
  });
});

describe("missing listing email", () => {
  it("says the site is still up and what to check", () => {
    const mail = listingMissingEmail({ business: "Smile & Co", studioUrl: "https://app.stacksgpt.com/studio/sites/1/home", fallback: true });
    expect(mail.subject).toBe("Smile & Co: your Google listing could not be found");
    expect(mail.html).toContain("Smile &amp; Co");
    expect(mail.text).toContain("Your website is still online");
    expect(listingMissingEmail({ business: "X", studioUrl: "https://x.test", fallback: false }).text).toContain("short break page");
  });
});
