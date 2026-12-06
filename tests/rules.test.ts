import { describe, expect, it } from "vitest";
import { templateContent } from "@/lib/sites/categories";
import { changedParts, enforceRules } from "@/lib/sites/rules";

const before = templateContent("dentist", { name: "Smile Studio Dental", area: "Andheri West, Mumbai" });

function edit(fn: (c: typeof before) => void) {
  const next = structuredClone(before);
  fn(next);
  return next;
}

describe("enforceRules", () => {
  it("keeps ordinary edits", () => {
    const after = edit((c) => (c.hero.headline = "Gentle dental care near you"));
    const out = enforceRules(before, after, ["make the headline warmer"]);
    expect(out.blocked).toBe(false);
    expect(out.content.hero.headline).toBe("Gentle dental care near you");
  });

  it("reverts invented claims", () => {
    const after = edit((c) => (c.about.body = "With over 15 years of experience, we are the best clinic in Mumbai."));
    const out = enforceRules(before, after, ["improve the about text"]);
    expect(out.blocked).toBe(true);
    expect(out.content.about.body).toBe(before.about.body);
  });

  it("allows facts the owner gave", () => {
    const after = edit((c) => (c.about.body = "Dr Rao has 12 years of experience."));
    const out = enforceRules(before, after, ["say I have 12 years of experience"]);
    expect(out.blocked).toBe(false);
    expect(out.content.about.body).toBe("Dr Rao has 12 years of experience.");
  });

  it("drops a new list item with invented prices", () => {
    const after = edit((c) => c.services.items.push({ name: "Whitening", description: "From ₹4,999 per session." }));
    const out = enforceRules(before, after, ["add teeth whitening"]);
    expect(out.blocked).toBe(true);
    expect(out.content.services.items).toHaveLength(before.services.items.length);
  });

  it("only accepts contact details the owner typed", () => {
    const invented = edit((c) => {
      c.contact.whatsapp = "+91 98200 11111";
      c.hero.primaryAction = "whatsapp";
    });
    const out = enforceRules(before, invented, ["add a whatsapp button"]);
    expect(out.content.contact.whatsapp).toBe("");
    expect(out.content.hero.primaryAction).toBe(before.hero.primaryAction);

    const given = enforceRules(before, invented, ["my whatsapp is 9820011111"]);
    expect(given.content.contact.whatsapp).toBe("+91 98200 11111");
    expect(given.content.hero.primaryAction).toBe("whatsapp");
  });
});

describe("changedParts", () => {
  it("names the parts that differ", () => {
    const after = edit((c) => {
      c.theme.palette = "clay";
      c.faq.push({ q: "Is there parking?", a: "Please call to ask." });
    });
    expect(changedParts(before, after)).toEqual(["Colours and style", "Questions"]);
    expect(changedParts(before, before)).toEqual([]);
  });
});
