import { describe, expect, it } from "vitest";
import { UI_LOCALES } from "@/lib/i18n/locales";
import { OWN_DOMAIN } from "@/lib/i18n/own-domain";
import { PRICING } from "@/lib/i18n/pricing";

describe("pricing copy", () => {
  it.each(UI_LOCALES)("%s marks the own-domain line it lists on Starter", (locale) => {
    const copy = PRICING[locale];
    // The pricing page adds "coming soon" to this exact line while domains are switched off.
    expect(copy.starter).toContain(copy.domainFeature);
    expect(copy.soon.trim()).not.toBe("");
  });

  it.each(UI_LOCALES)("%s explains own domains in full", (locale) => {
    const copy = OWN_DOMAIN[locale];
    expect(copy.steps).toHaveLength(OWN_DOMAIN.en.steps.length);
    expect(copy.included).toHaveLength(OWN_DOMAIN.en.included.length);
    expect(copy.lead).toContain("Starter");
    expect(copy.note.trim()).not.toBe("");
  });
});
