import { describe, expect, it } from "vitest";
import { templateContent } from "@/lib/sites/categories";
import { SiteContentSchema } from "@/lib/sites/content";
import { breaksRules, mergeDraft, parseDraft } from "@/lib/sites/copy";

const base = templateContent("dentist", { name: "Smile Studio Dental", area: "Andheri West, Mumbai" });

describe("templateContent", () => {
  it("produces valid content for every category", () => {
    for (const c of ["dentist", "therapist", "interior_designer"] as const) {
      expect(SiteContentSchema.safeParse(templateContent(c, { name: "A" })).success).toBe(true);
    }
  });
});

describe("breaksRules", () => {
  it("catches superlatives, invented experience and prices", () => {
    expect(breaksRules("The best dentist in Mumbai")).toBe(true);
    expect(breaksRules("Over 15 years of experience")).toBe(true);
    expect(breaksRules("Cleaning from ₹999")).toBe(true);
    expect(breaksRules("Cleaning from $99")).toBe(true);
    expect(breaksRules("A first visit is £40")).toBe(true);
    expect(breaksRules("Sessions cost 80 dollars")).toBe(true);
    expect(breaksRules("Painless treatment")).toBe(true);
    expect(breaksRules("Book now!")).toBe(true);
  });

  it("allows plain copy", () => {
    expect(breaksRules("We see 3 patients an hour")).toBe(false);
    expect(breaksRules("Gentle dental care for the whole family")).toBe(false);
  });
});

describe("mergeDraft", () => {
  it("keeps good fields and falls back on bad ones", () => {
    const merged = mergeDraft(base, {
      headline: "The best smiles in Mumbai",
      subheadline: "A family dental clinic in Andheri West.",
      aboutHeading: "About us",
      aboutBody: "We see adults and children. Call us to book a visit.",
      servicesHeading: "Treatments",
      services: [
        { name: "Cleaning", description: "Professional cleaning." },
        { name: "Fillings", description: "Tooth-coloured fillings." },
        { name: "Braces", description: "Options for straighter teeth." },
      ],
      faq: [
        { q: "Do you see children?", a: "Yes." },
        { q: "Is it guaranteed?", a: "Guaranteed results." },
      ],
    });
    expect(merged.hero.headline).toBe(base.hero.headline);
    expect(merged.hero.subheadline).toBe("A family dental clinic in Andheri West.");
    expect(merged.services.items.map((s) => s.name)).toEqual(["Cleaning", "Fillings", "Braces"]);
    // Only one FAQ survives, which is below the minimum, so the template stays.
    expect(merged.faq).toEqual(base.faq);
    expect(merged.source).toBe("ai");
    expect(SiteContentSchema.safeParse(merged).success).toBe(true);
  });
});

describe("parseDraft", () => {
  const draft = {
    headline: "Gentle dental care in Andheri",
    subheadline: "Call us to book a visit.",
    aboutHeading: "About us",
    aboutBody: "We see adults and children.",
    servicesHeading: "Treatments",
    services: [{ name: "Fillings", description: "Repairs for small chips." }],
    faq: [{ q: "Do I need an appointment?", a: "Please call ahead." }],
  };

  it("reads plain and fenced JSON replies", () => {
    expect(parseDraft(JSON.stringify(draft))).toEqual(draft);
    expect(parseDraft("Here it is:\n```json\n" + JSON.stringify(draft) + "\n```")).toEqual(draft);
  });

  it("rejects broken or wrongly shaped replies", () => {
    expect(parseDraft("Sorry, I can't help with that.")).toBeNull();
    expect(parseDraft('{"headline": "x"')).toBeNull();
    expect(parseDraft('{"headline": "x"}')).toBeNull();
  });
});
