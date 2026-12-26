import { describe, expect, it } from "vitest";
import { UI_LOCALES } from "@/lib/i18n/locales";
import { OWN_DOMAIN } from "@/lib/i18n/own-domain";
import { PLANS } from "@/lib/plans";
import { PRICING } from "@/lib/i18n/pricing";
import { BUILDER } from "@/lib/i18n/builder";
import { MESSAGES } from "@/lib/i18n/messages";

describe("pricing copy", () => {
  it.each(UI_LOCALES)("%s marks the own-domain lines it lists on Starter and Pro", (locale) => {
    const copy = PRICING[locale];
    const [starter, pro] = copy.domainFeatures;
    // The pricing page adds "coming soon" to these exact lines while domains are switched off.
    expect(copy.starter).toContain(starter);
    expect(copy.pro).toContain(pro);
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

  // Starter paid monthly has no own domain: every line that offers one with Starter says "yearly".
  it.each(UI_LOCALES)("%s says Starter needs yearly payment for an own domain", (locale) => {
    const yearly = /year|jährlich|annuel|l’année|anual|annual|per jaar|jaarlijks|roczn|سنوي/i;
    const b = BUILDER[locale];
    const faq = MESSAGES[locale].landing.faq.filter((f) => /Starter/.test(f.a) && /dom[aeií]|نطاق/i.test(f.a));
    expect(faq).toHaveLength(1);
    for (const text of [PRICING[locale].domainFeatures[0], OWN_DOMAIN[locale].lead, faq[0].a, b.domain.needsPlan, b.domain.buyNeedsPlan, b.domain.keepsUntil, b.home.upDomain, b.plan.yearlyOnly])
      expect(text).toMatch(yearly);
    for (const text of [OWN_DOMAIN[locale].lead, faq[0].a, b.domain.needsPlan, b.domain.buyNeedsPlan, b.domain.keepsUntil, b.home.upDomain]) expect(text).toContain("Pro");
    expect(b.domain.keepsUntil).toContain("{date}");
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
