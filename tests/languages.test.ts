import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { createElement } from "react";
import { SiteView } from "@/components/site/SiteView";
import { demoPlace } from "@/lib/places/demo";
import { templateContent } from "@/lib/sites/categories";
import { SiteContentSchema } from "@/lib/sites/content";
import { breaksRules, draftSystemPrompt } from "@/lib/sites/copy";
import { CLOSED_WORDS, fill, LANGUAGE_IDS, SITE_TEXT, siteLanguage } from "@/lib/sites/languages";
import { changedParts } from "@/lib/sites/rules";

describe("site languages", () => {
  it("has every label in every language, with the same placeholders", () => {
    const keys = Object.keys(SITE_TEXT.en) as (keyof typeof SITE_TEXT.en)[];
    for (const id of LANGUAGE_IDS) {
      for (const key of keys) {
        const text = SITE_TEXT[id][key];
        expect(text, `${id}.${key}`).toBeTypeOf("string");
        const holes = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort().join();
        expect(holes(text), `${id}.${key}`).toBe(holes(SITE_TEXT.en[key]));
      }
    }
  });

  it("treats older sites without a language as English", () => {
    const content = templateContent("dentist", { name: "A" });
    expect(SiteContentSchema.parse(content).language).toBeUndefined();
    expect(siteLanguage(content)).toBe("en");
    expect(SiteContentSchema.safeParse({ ...content, language: "xx" }).success).toBe(false);
  });

  it("fills placeholders", () => {
    expect(fill(SITE_TEXT.fr.openToday, { hours: "09:00–18:00" })).toBe("Ouvert aujourd’hui, 09:00–18:00");
  });

  it("recognises closed days in other languages", () => {
    for (const word of ["Closed", "Cerrado", "Fermé", "Geschlossen", "定休日"]) expect(CLOSED_WORDS.test(word)).toBe(true);
    expect(CLOSED_WORDS.test("09:00–18:00")).toBe(false);
  });

  it("renders the site's fixed labels in its language", () => {
    const place = demoPlace("demo-smile-studio-dental")!;
    const content = { ...templateContent("dentist", { name: place.name }), language: "es" as const };
    const html = renderToStaticMarkup(createElement(SiteView, { place, content, category: "dentist" }));
    expect(html).toContain('lang="es"');
    expect(html).toContain("Llamar ahora");
    expect(html).not.toContain("Call now");
    const ar = renderToStaticMarkup(createElement(SiteView, { place, content: { ...content, language: "ar" as const }, category: "dentist" }));
    expect(ar).toContain('dir="rtl"');
  });

  it("tells the model which language to write in", () => {
    expect(draftSystemPrompt("de")).toContain("Write all website text in German");
    expect(draftSystemPrompt()).toContain("Write all website text in English");
  });

  it("reports a language change as a changed part", () => {
    const content = templateContent("dentist", { name: "A" });
    expect(changedParts(content, { ...content, language: "en" })).toEqual([]);
    expect(changedParts(content, { ...content, language: "fr" })).toEqual(["Language"]);
  });
});

describe("writing rules in other languages", () => {
  it.each([
    "El mejor dentista de Madrid",
    "Le meilleur cabinet de Paris",
    "Die beste Praxis in Berlin",
    "Il migliore studio",
    "O melhor atendimento",
    "Najlepszy gabinet",
    "En iyi klinik",
    "Klinik terbaik",
    "Resultados garantizados",
    "Ergebnisse garantiert",
    "Más de 20 años de experiencia",
    "Seit 15 Jahren",
    "Consulta desde 50 euro",
    "最高の歯科医院",
    "ようこそ！",
  ])("blocks %s", (text) => {
    expect(breaksRules(text)).toBe(true);
  });

  it.each([
    "Para que se sienta mejor",
    "Un cabinet dentaire près de chez vous",
    "Eine Zahnarztpraxis in Ihrer Nähe",
    "Rufen Sie uns an, wir helfen gern.",
    "Llámenos y le ayudaremos.",
    "駅から近い歯科医院です。",
  ])("allows %s", (text) => {
    expect(breaksRules(text)).toBe(false);
  });
});
