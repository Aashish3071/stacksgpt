import { describe, expect, it } from "vitest";
import { photoNote } from "@/lib/sites/codegen";
import type { SiteContent } from "@/lib/sites/content";
import { imagePrompt, imageSubject, imagesToMake, plannedSubjects, wantsImage } from "@/lib/sites/images";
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
    expect(prompt).toMatch(/no recognisable faces/);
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
    expect(imagesToMake({} as SiteContent, 2)).toBe(4);
    expect(imagesToMake({} as SiteContent, 8)).toBe(1); // always a hero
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
    expect(note).toContain("n=2 to n=4: real photos from the Google listing");
    expect(note).toMatch(/never present them as real work/);
    expect(photoNote({} as SiteContent, 0)).toBe("Photos available: 0.");
  });
});
