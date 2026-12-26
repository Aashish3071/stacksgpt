import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Place } from "@/lib/places/types";
import type { SiteContent } from "@/lib/sites/content";

/**
 * A refurbished computer shop, built for real except for the models and the
 * database: its CCTV card once showed someone on a phone, and its desktops
 * card a room of people.
 */
const place = {
  id: "p1", name: "Hamar Computer World", address: "1 Road", area: "Laxmi Nagar", types: ["store"], primaryTypeLabel: "Computer store", photos: [],
  reviews: [{ author: "A", rating: 5, text: "Bought a refurbished laptop and they fitted CCTV cameras at my shop." }],
} as Place;

const draft = {
  source: "ai",
  services: { heading: "What we sell", items: [{ name: "Desktop computers", description: "With a testing warranty." }, { name: "CCTV cameras", description: "Cameras and installation." }] },
} as unknown as SiteContent;

let stored: SiteContent;
const prompts: string[] = [];
let plan: string | null;
let check: string;

vi.mock("@/lib/env", () => ({ aiFake: false, aiCopyEnabled: true, aiImagesEnabled: true, env: { freemodelApiKey: "k", freemodelBaseUrl: "https://model.test/v1", freemodelModel: "m", freemodelImageModel: "i", blobToken: "b" } }));
vi.mock("@/lib/usage", () => ({ reserveServiceCall: vi.fn(async () => true) }));
vi.mock("@/lib/posthog-server", () => ({ captureGeneration: vi.fn() }));
vi.mock("@vercel/blob", () => ({ put: vi.fn(async (path: string) => ({ url: `https://blob.test/${path}` })) }));
vi.mock("@/lib/places/client", () => ({ getPlace: vi.fn(async () => place), PlacesUnavailableError: class extends Error {} }));
vi.mock("@/lib/ai/freemodel", () => ({
  completeJson: vi.fn(async (messages: { content: string }[]) => (messages[0].content.startsWith("You plan") ? plan : check)),
  completeText: vi.fn(),
}));
vi.mock("@/lib/sites/codegen", () => ({ buildPage: vi.fn(async () => ({ ok: true, reply: "Ready.", code: { fonts: [], css: "", kit: 1, html: HOME } })), buildSubpage: vi.fn(), editPage: vi.fn() }));
vi.mock("@/lib/sites/store", () => ({
  getOwnedSite: vi.fn(async () => ({ id: "s1", placeId: "p1", category: "other", plan: { premiumModel: false }, content: structuredClone(stored) })),
  updateSiteContent: vi.fn(async (_u: string, _s: string, next: SiteContent) => { stored = structuredClone(next); return true; }),
  addMessages: vi.fn(async () => []),
  listMessages: vi.fn(async () => []),
  chatMessagesToday: vi.fn(async () => 0),
}));

const card = (n: number, name: string) => `<a class="k-card has-img"><sg-photo n="${n}" class="k-img"></sg-photo><h3>${name}</h3><p>Ask us.</p></a>`;
// The designer put the desktops picture (n=1) on the CCTV card as well.
const HOME = `<header></header><main><section data-part="hero"><sg-photo n="0"></sg-photo><h1>Refurbished computers</h1></section><section><h2>What we sell</h2>${card(1, "Desktop computers")}${card(1, "CCTV cameras")}</section></main>`;

const { buildStart, checkPictures } = await import("@/lib/sites/build-steps");
const { mismatchedPictures, parseFixes, parsePlan, pictureSpots, planPictures, putPicture } = await import("@/lib/sites/picture-plan");

beforeEach(() => {
  stored = structuredClone(draft);
  prompts.length = 0;
  check = '{"fix": []}';
  plan = JSON.stringify({
    pictures: [
      { for: "", scene: "A row of refurbished laptops open on a shop counter." },
      { for: "Desktop computers", scene: "A tower PC with monitor, keyboard and mouse on a counter." },
      { for: "CCTV cameras", scene: "A white dome camera and a bullet camera mounted on a shop wall." },
    ],
  });
  vi.stubGlobal("fetch", vi.fn(async (url: string, init: { body: string }) => {
    const body = JSON.parse(init.body);
    if (url.endsWith("/images/generations")) {
      prompts.push(body.prompt);
      return Response.json({ data: [{ b64_json: Buffer.alloc(2000, prompts.length).toString("base64") }] });
    }
    return Response.json({ choices: [{ message: { content: "YES" } }] });
  }));
});

describe("pictures of a first build", () => {
  it("are made from the business's own products, each named after its card", async () => {
    await buildStart("u", "s1");
    expect(prompts).toHaveLength(8);
    const cctv = prompts.find((p) => p.includes("CCTV cameras"))!;
    expect(cctv).toContain("Subject: CCTV cameras: A white dome camera and a bullet camera mounted on a shop wall.");
    expect(prompts.join()).not.toMatch(/lifestyle/);
    expect(stored.photos?.[1].alt).toMatch(/^Desktop computers: A tower PC/);
    expect(stored.photos?.[2].alt).toMatch(/^CCTV cameras: A white dome/);
  });

  it("still show the services on the draft when the plan fails or is late", async () => {
    plan = "Sorry, I cannot.";
    const subjects = await planPictures({ place, category: "other", content: draft, count: 8 });
    expect(subjects).toHaveLength(8);
    expect(subjects[1]).toMatch(/^Desktop computers: /);
    expect(subjects[2]).toMatch(/^CCTV cameras: /);
    const { completeJson } = await import("@/lib/ai/freemodel");
    vi.mocked(completeJson).mockImplementationOnce(() => new Promise(() => {}));
    expect(await planPictures({ place, category: "other", content: draft, count: 3, ms: 10 })).toEqual(subjects.slice(0, 3));
  });

  it("never take the placeholder template's lines for services", async () => {
    plan = null;
    const content = { ...draft, source: "template", services: { heading: "", items: [{ name: "Visit us", description: "" }] } } as SiteContent;
    expect((await planPictures({ place, category: "other", content, count: 8 })).join()).not.toContain("Visit us");
  });

  it("reads only usable plans", () => {
    expect(parsePlan("{}", 8)).toBeNull();
    expect(parsePlan('{"pictures":[{"for":"A","scene":"short"}]}', 8)).toBeNull();
    expect(parsePlan("```json\n" + plan + "\n```", 2)).toHaveLength(2);
  });
});

describe("the picture check at the end of a build", () => {
  it("remakes only the picture on the card it does not fit", async () => {
    await buildStart("u", "s1");
    prompts.length = 0;
    // Third picture on the page: the CCTV card.
    check = JSON.stringify({ fix: [{ pictures: [3], for: "CCTV cameras", scene: "A technician's hands mounting a dome camera on a ceiling." }] });
    expect(await checkPictures("u", "s1")).toBe(1);
    expect(prompts).toHaveLength(1);
    expect(stored.code?.html).toContain('n="0"');
    expect(stored.code?.html).toContain(card(1, "Desktop computers"));
    expect(stored.code?.html).toContain(card(8, "CCTV cameras"));
    expect(stored.photos?.[8].alt).toMatch(/dome camera on a ceiling/);
    expect(stored.photos?.[1].alt).toMatch(/^Desktop computers/);
  });

  it("changes nothing when all fit, or the model gives no usable answer", async () => {
    await buildStart("u", "s1");
    const before = structuredClone(stored);
    expect(await checkPictures("u", "s1")).toBe(0);
    check = "not json";
    expect(await checkPictures("u", "s1")).toBe(0);
    expect(stored).toEqual(before);
  });

  it("never questions the owner's own photos", async () => {
    const content = { ...draft, photos: [{ url: "https://x/0" }, { url: "https://x/1", ai: true }], code: { html: HOME, css: "", fonts: [] } } as SiteContent;
    expect(pictureSpots(content).map((s) => [s.at, s.n])).toEqual([[1, 1], [2, 1]]);
    expect(await mismatchedPictures(place, "other", [])).toEqual([]);
  });

  it("takes a free place when the list is full, and gives up when there is none", () => {
    const image = { url: "https://x/new", alt: "CCTV", ai: true as const };
    const photos = Array.from({ length: 12 }, (_, i) => ({ url: `https://x/${i}`, ai: true }));
    const content = { ...draft, photos, code: { html: HOME, css: "", fonts: [] } } as SiteContent;
    const fix = { spots: [pictureSpots(content)[2]], subject: "CCTV" };
    const next = putPicture(content, fix, image)!;
    expect(next.photos).toHaveLength(12);
    expect(next.photos?.[2].url).toBe("https://x/new");
    expect(next.code?.html).toContain(card(2, "CCTV cameras"));
    const own = { ...content, photos: photos.map((p, i) => (i > 1 ? { url: p.url } : p)) } as SiteContent;
    expect(putPicture(own, fix, image)).toBeNull();
    // The page changed meanwhile: leave it alone.
    expect(putPicture({ ...content, code: { html: "<main></main>", css: "", fonts: [] } } as SiteContent, fix, image)).toBeNull();
  });

  it("ignores pictures that are not on the list", () => {
    expect(parseFixes('{"fix":[{"pictures":[9],"for":"X","scene":"A long enough scene here."}]}', [])).toEqual([]);
  });
});
