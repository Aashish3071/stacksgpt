import { describe, expect, it } from "vitest";
import { photoNote } from "@/lib/sites/codegen";
import { parseKinds } from "@/lib/sites/photo-kinds";
import type { SiteContent } from "@/lib/sites/content";
import { imageFailureReason, imagePrompt, imageSubject, imagesToMake, photoOnly, picturesOnPage, placeNewPhotos, plannedSubjects, redoesPictures, wantsImage } from "@/lib/sites/images";
import type { Place } from "@/lib/places/types";

const place = { id: "p1", name: "Smile Park Dental", address: "1 Road, London", area: "Shoreditch", types: [], reviews: [], photos: [] } as Place;
const base = { brief: { services: "Teeth whitening £250\nInvisalign", years: "", team: "", different: "", booking: "", tone: "Calm and premium" } } as unknown as SiteContent;

describe("AI pictures", () => {
  it("builds prompts from the business, with the guardrails", () => {
    const prompt = imagePrompt(place, "dentist", base, "a bright treatment room");
    expect(prompt).toContain("dental");
    expect(prompt).toContain("in Shoreditch");
    expect(prompt).toContain("calm and premium mood");
    expect(prompt).toMatch(/no text, letters/);
    expect(prompt).toMatch(/real photograph/);
    expect(prompt).toMatch(/not an illustration, vector/);
    expect(prompt).toMatch(/no close-ups of teeth/);
  });

  it("plans a hero and uses the owner's own service, without its price", () => {
    const subjects = plannedSubjects("dentist", base, 3);
    expect(subjects).toHaveLength(3);
    expect(subjects[0]).toMatch(/treatment room/);
    expect(subjects[1]).toContain('"Teeth whitening"');
    expect(subjects[1]).not.toContain("£");
  });

  it("makes pictures only when the site needs them", () => {
    expect(imagesToMake({} as SiteContent, 0)).toBe(5);
    expect(imagesToMake({} as SiteContent, 2)).toBe(5); // unchecked: about half are of the outside
    expect(imagesToMake({} as SiteContent, 10)).toBe(1); // always a hero
    // Checked: street and building shots do not count.
    expect(imagesToMake({} as SiteContent, 4, ["street", "exterior", "entrance", "interior"])).toBe(5);
    expect(imagesToMake({} as SiteContent, 6, ["interior", "treatment", "interior", "product", "team", "interior"])).toBe(1);
    expect(imagesToMake({ photos: [{ url: "https://x/1" }, { url: "https://x/2" }, { url: "https://x/3" }] } as SiteContent, 0)).toBe(3);
    expect(imagesToMake({ photos: [{ url: "https://x/1" }, { url: "https://x/2" }, { url: "https://x/3" }, { url: "https://x/4" }] } as SiteContent, 0)).toBe(0);
    expect(imagesToMake({ photos: [{ url: "https://x/1", ai: true }] } as SiteContent, 0)).toBe(0);
  });

  it("spots a request for a picture in chat", () => {
    expect(wantsImage("Generate a hero image of a calm treatment room")).toBe(true);
    expect(wantsImage("add a photo of our reception")).toBe(true);
    expect(wantsImage("Can you make a new background picture?")).toBe(true);
    expect(wantsImage("make the headline bigger")).toBe(false);
    expect(wantsImage("remove the photo")).toBe(false);
  });

  it("takes the subject out of a chat request", () => {
    expect(imageSubject("Add a photo of our calm reception area.")).toBe("our calm reception area");
    expect(imageSubject("Please generate a new hero image showing a bright treatment room")).toBe("a bright treatment room");
    expect(imageSubject("Replace the top picture with an image of a sunny garden")).toBe("a sunny garden");
  });

  it("tells the designer which photos are AI-made", () => {
    const note = photoNote({ photos: [{ url: "https://x/1", alt: "Our reception" }, { url: "https://x/2", alt: "Treatment room", ai: true }] } as SiteContent, 3);
    expect(note).toContain("Photos available: 5.");
    expect(note).toContain("n=0: the owner's own photo (Our reception)");
    expect(note).toContain("n=1: AI-made picture (Treatment room)");
    expect(note).toContain("n=2 to n=4: real photos from the Google listing, not checked");
    expect(note).toMatch(/keep Google photos for the gallery and the visit section/);
    expect(note).toMatch(/never present them as real work/);
    expect(photoNote({} as SiteContent, 0)).toBe("Photos available: 0.");
  });

  it("says where each checked Google photo may go", () => {
    const note = photoNote({} as SiteContent, 3, ["street", "interior", null]);
    expect(note).toMatch(/n=0: Google listing photo, a street.*never the hero or a service card/);
    expect(note).toMatch(/n=1: Google listing photo, inside the business.*fine for the hero/);
    expect(note).toMatch(/n=2: Google listing photo, not checked/);
  });

  it("reads the photo labels from the vision model", () => {
    expect(parseKinds('```json\n{"0":"Exterior","1":"treatment","2":"selfie"}\n```', 3)).toEqual(["exterior", "treatment", null]);
    expect(parseKinds("I cannot see images.", 2)).toBeNull();
    expect(parseKinds('{"0":"nonsense"}', 1)).toBeNull();
  });
});

describe("sites without Google photos", () => {
  it("make a full set of pictures, less the owner's own", () => {
    expect(imagesToMake({ photoSource: "ai" } as SiteContent, 10)).toBe(8);
    expect(imagesToMake({ photoSource: "ai", photos: [{ url: "https://x/1" }] } as SiteContent, 10)).toBe(7);
    expect(plannedSubjects("dentist", {} as SiteContent, 8)).toHaveLength(8);
    expect(new Set(plannedSubjects("dentist", {} as SiteContent, 8)).size).toBe(8);
  });

  it("never asks the image model for a drawing", () => {
    expect(photoOnly("a vector illustration of knee ligaments")).toBe("knee ligaments");
    expect(photoOnly("a calm drawing room with sofas")).toBe("a calm drawing room with sofas");
    expect(imagePrompt(place, "physiotherapist", base, "an anatomical diagram of a shoulder")).not.toMatch(/Subject: [^.]*diagram/);
  });

  it("adds new pictures without moving the ones on the pages", () => {
    const photos = Array.from({ length: 3 }, (_, i) => ({ url: `https://x/${i}` }));
    const content = { photos, code: { html: '<sg-photo n="0"></sg-photo><sg-photo n="2"></sg-photo>' } } as unknown as SiteContent;
    const placed = placeNewPhotos(content, [{ url: "https://x/new", ai: true }]);
    expect(placed.numbers).toEqual([3]);
    expect(placed.photos.slice(0, 3)).toEqual(photos);
    // A full list: the new picture takes a slot no page shows.
    const full = { photos: Array.from({ length: 12 }, (_, i) => ({ url: `https://x/${i}` })), code: { html: '<sg-photo n="0"></sg-photo><sg-photo n="1"></sg-photo>' } } as unknown as SiteContent;
    const swapped = placeNewPhotos(full, [{ url: "https://x/new" }]);
    expect(swapped.numbers).toEqual([2]);
    expect(swapped.photos[0].url).toBe("https://x/0");
    expect(swapped.photos).toHaveLength(12);
  });
});

describe("redoing the pictures already on a page", () => {
  const html = `<section data-part="services"><h2>Consultations, scans and treatment</h2>
    <article><sg-photo n="2"></sg-photo><h3>Retina consultation</h3><p>Discuss a change in your sight.</p></article>
    <article><sg-photo n="3"></sg-photo><h3>OCT &amp; retinal imaging</h3><p>An OCT scan shows the layers of your retina.</p></article>
    <article><sg-photo n="4"></sg-photo><h3>Laser &amp; retinal surgery</h3><p>Retinal laser treatment and macular surgery.</p></article></section>`;

  it("lists each picture once with its own card and section", () => {
    const found = picturesOnPage(html);
    expect(found.map((p) => p.n)).toEqual([2, 3, 4]);
    expect(found[0].card).toContain("Retina consultation");
    expect(found[0].card).not.toContain("OCT");
    expect(found[2].card).toContain("Laser");
    expect(found[1].section).toBe("Consultations, scans and treatment");
  });

  it("ignores a picture number that appears twice", () => {
    expect(picturesOnPage(`<sg-photo n="1"></sg-photo><p>a</p><sg-photo n="1"></sg-photo>`)).toHaveLength(1);
  });

  it("knows when the owner means pictures already on the page", () => {
    expect(redoesPictures("Treatment images are not correct. First read the treatment and then generate the new images")).toBe(true);
    expect(redoesPictures("the photos don't match the services, please fix them")).toBe(true);
    expect(redoesPictures("Change the picture on the hero")).toBe(true);
    expect(redoesPictures("Make the headline shorter")).toBe(false);
  });

  it("gives the owner a real reason for each kind of failure", () => {
    expect(imageFailureReason("limit")).toMatch(/limit/i);
    expect(imageFailureReason("timeout")).toMatch(/slow/i);
    expect(imageFailureReason("rejected")).toMatch(/quality check/i);
    expect(imageFailureReason("off")).toMatch(/not set up/i);
    expect(imageFailureReason("provider")).toMatch(/error/i);
    for (const f of ["limit", "timeout", "rejected", "off", "storage", "provider"] as const) {
      expect(imageFailureReason(f)).not.toMatch(/^Please try again\.$/);
    }
  });
});
