import { describe, expect, it } from "vitest";
import { UI_LOCALES } from "@/lib/i18n/locales";
import { PRICING } from "@/lib/i18n/pricing";

describe("pricing copy", () => {
  it.each(UI_LOCALES)("%s marks the own-domain line it lists on Starter", (locale) => {
    const copy = PRICING[locale];
    // The pricing page adds "coming soon" to this exact line while domains are switched off.
    expect(copy.starter).toContain(copy.domainFeature);
    expect(copy.soon.trim()).not.toBe("");
  });
});
