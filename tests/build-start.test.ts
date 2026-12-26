import { beforeEach, describe, expect, it, vi } from "vitest";
import type { SiteContent } from "@/lib/sites/content";

// One site in memory, written the way the database would be.
let stored: SiteContent;
const log: string[] = [];
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

vi.mock("server-only", () => ({}));
vi.mock("@/lib/env", () => ({ aiCopyEnabled: true, aiImagesEnabled: true }));
vi.mock("@/lib/places/client", () => ({
  getPlace: vi.fn(async () => ({ id: "p1", name: "Collagen Aesthetics", photos: [] })),
  PlacesUnavailableError: class extends Error {},
}));
vi.mock("@/lib/sites/images", () => ({
  imagesToMake: (c: SiteContent) => Math.max(0, 4 - (c.photos ?? []).length),
  kindOf: () => "salon",
  pictureAlt: (s: string) => s,
  makeImage: vi.fn(async (_id: string, _p: unknown, _c: unknown, _content: unknown, subject: string) => {
    log.push(`image ${subject} start`);
    await wait(40);
    // One picture fails: its number must still show a picture.
    return subject === "room" ? null : { url: `https://blob.test/${subject}.png`, alt: subject, ai: true };
  }),
}));
vi.mock("@/lib/sites/picture-plan", () => ({
  planPictures: vi.fn(async (input: { count: number }) => ["hero", "facial", "room", "detail"].slice(0, input.count)),
}));
vi.mock("@/lib/sites/picture-request", () => ({ pictureRequest: vi.fn() }));
vi.mock("@/lib/sites/photo-look", () => ({ lookAtPhotos: vi.fn(async () => null) }));
vi.mock("@/lib/sites/translate", () => ({ pagesToTranslate: vi.fn(), translatePage: vi.fn() }));
vi.mock("@/lib/sites/rules", () => ({ changedParts: () => [] }));
vi.mock("@/lib/sites/codegen", () => ({
  buildPage: vi.fn(async (input: { content: SiteContent }) => {
    log.push(`home start, photos planned: ${(input.content.photos ?? []).length}`);
    await wait(60);
    return { ok: true, reply: "Your website is ready.", code: { fonts: [], css: "", html: "<main>home</main>" } };
  }),
  buildSubpage: vi.fn(),
  editPage: vi.fn(),
}));
vi.mock("@/lib/sites/store", () => ({
  getOwnedSite: vi.fn(async () => ({ id: "s1", placeId: "p1", category: "salon", plan: { premiumModel: false }, content: structuredClone(stored) })),
  updateSiteContent: vi.fn(async (_u: string, _id: string, content: SiteContent) => {
    stored = structuredClone(content);
    return true;
  }),
  addMessages: vi.fn(async () => []),
  listMessages: vi.fn(async () => []),
  chatMessagesToday: vi.fn(async () => 0),
}));

const { buildStart } = await import("@/lib/sites/build-steps");

describe("start of a build: pictures and home page side by side", () => {
  beforeEach(() => {
    stored = {} as SiteContent;
    log.length = 0;
  });

  it("designs the home page while the pictures are made, and keeps both", async () => {
    const t0 = Date.now();
    const result = await buildStart("u1", "s1");
    const took = Date.now() - t0;
    expect(result.ok).toBe(true);
    // The home page started before the pictures finished, with all 4 planned.
    expect(log[0]).toMatch(/^image|^home/);
    expect(log).toContain("home start, photos planned: 4");
    // Side by side: about as long as the slower part (two rounds of pictures), not the sum.
    expect(took).toBeLessThan(150);
    // Neither write overwrote the other.
    expect(stored.code?.html).toBe("<main>home</main>");
    expect(stored.photoSource).toBe("ai");
    expect(stored.photos).toHaveLength(4);
    // The failed picture's number shows another picture, so numbers still line up.
    expect(stored.photos?.map((p) => p.url)).toEqual([
      "https://blob.test/hero.png",
      "https://blob.test/facial.png",
      "https://blob.test/detail.png",
      "https://blob.test/detail.png",
    ]);
  });

  it("builds only the home page when the pictures are already there (a retry)", async () => {
    stored = { photoSource: "ai", photos: [1, 2, 3, 4].map((n) => ({ url: `https://blob.test/${n}.png`, ai: true })) } as SiteContent;
    await buildStart("u1", "s1");
    expect(log.some((l) => l.startsWith("image"))).toBe(false);
    expect(stored.code?.html).toBe("<main>home</main>");
    expect(stored.photos).toHaveLength(4);
  });
});
