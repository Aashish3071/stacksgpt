import { describe, expect, it } from "vitest";
import { UI_LOCALES } from "@/lib/i18n/locales";
import { OWN_DOMAIN } from "@/lib/i18n/own-domain";
import { PLANS } from "@/lib/plans";
import { PRICING } from "@/lib/i18n/pricing";
import { BUILDER } from "@/lib/i18n/builder";
import { MESSAGES } from "@/lib/i18n/messages";

describe("pricing copy", () => {
  it.each(UI_LOCALES)("%s marks the own-domain line it lists on Starter", (locale) => {
    const copy = PRICING[locale];
    // The pricing page adds "coming soon" to this exact line while domains are switched off.
    expect(copy.starter).toContain(copy.domainFeature);
    expect(copy.soon.trim()).not.toBe("");
  });

  it.each(UI_LOCALES)("%s states each plan's real number of AI edits", (locale) => {
    const copy = PRICING[locale];
    expect(copy.starter.some((f) => f.includes(String(PLANS.starter.editsPerMonth)))).toBe(true);
    expect(copy.pro.some((f) => f.includes(String(PLANS.pro.editsPerMonth)))).toBe(true);
  });

  it.each(UI_LOCALES)("%s explains own domains in full", (locale) => {
    const copy = OWN_DOMAIN[locale];
    expect(copy.steps).toHaveLength(OWN_DOMAIN.en.steps.length);
    expect(copy.included).toHaveLength(OWN_DOMAIN.en.included.length);
    expect(copy.lead).toContain("Starter");
    expect(copy.note.trim()).not.toBe("");
  });

  // No plan has included a domain since 24 December 2026, in any language.
  it.each(UI_LOCALES)("%s promises no free domain with a plan", (locale) => {
    expect(BUILDER[locale].plan.yearly).not.toMatch(/dom[aeií]|نطاق/i);
    const all = JSON.stringify([PRICING[locale], OWN_DOMAIN[locale], MESSAGES[locale], BUILDER[locale].plan, BUILDER[locale].domain]);
    expect(all).not.toMatch(/free domain|domain is free|gratis-domain|domain im ersten jahr kostenlos|domaine (standard est )?(offert|gratuit)|dominio (est[áa]ndar es |standard è )?gratis|(gratis|gratis standaard) domein|domein het eerste jaar gratis|domínio (normal é )?grátis|domena (jest )?(gratis|bezpłatna)|نطاق مجاني|النطاق العادي مجاني/i);
  });

  it.each(UI_LOCALES)("%s lists as many features on each plan as English", (locale) => {
    for (const plan of ["free", "starter", "pro"] as const) expect(PRICING[locale][plan]).toHaveLength(PRICING.en[plan].length);
  });
});
