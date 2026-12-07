import { describe, expect, it } from "vitest";
import { BUILDER, plural, translateMessage, errorTexts } from "@/lib/i18n/builder";
import { MESSAGES } from "@/lib/i18n/messages";
import { UI_LOCALES } from "@/lib/i18n/locales";

type Leaf = { path: string; value: unknown };

function leaves(obj: unknown, prefix = ""): Leaf[] {
  if (obj && typeof obj === "object" && !Array.isArray(obj)) {
    return Object.entries(obj as Record<string, unknown>).flatMap(([k, v]) => leaves(v, prefix ? `${prefix}.${k}` : k));
  }
  return [{ path: prefix, value: obj }];
}

/** Plural form objects: objects whose keys are all plural categories and include "other". */
function pluralGroups(obj: unknown, prefix = ""): { path: string; forms: Record<string, string> }[] {
  if (!obj || typeof obj !== "object" || Array.isArray(obj)) return [];
  const keys = Object.keys(obj);
  const cats = ["zero", "one", "two", "few", "many", "other"];
  if (keys.includes("other") && keys.every((k) => cats.includes(k))) return [{ path: prefix, forms: obj as Record<string, string> }];
  return Object.entries(obj).flatMap(([k, v]) => pluralGroups(v, prefix ? `${prefix}.${k}` : k));
}

const placeholders = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();
const stripPlurals = (l: Leaf[]) => l.filter((x) => !/\.(zero|one|two|few|many)$/.test(x.path)).map((x) => x.path.replace(/\.other$/, ""));

describe("builder translations", () => {
  const en = leaves(BUILDER.en);

  for (const locale of UI_LOCALES.filter((l) => l !== "en")) {
    describe(locale, () => {
      const mine = leaves(BUILDER[locale]);

      it("has every English text and nothing extra", () => {
        expect(new Set(stripPlurals(mine))).toEqual(new Set(stripPlurals(en)));
      });

      it("keeps the same placeholders", () => {
        const enByPath = new Map(en.map((l) => [l.path.replace(/\.(zero|one|two|few|many|other)$/, ""), l.value]));
        for (const { path, value } of mine) {
          const base = enByPath.get(path.replace(/\.(zero|one|two|few|many|other)$/, ""));
          if (typeof value !== "string" || typeof base !== "string") continue;
          const isPlural = /\.(zero|one|two|few|many|other)$/.test(path);
          // A plural form like "one" may say "a site" instead of "{n} site".
          const drop = (xs: string[]) => (isPlural ? xs.filter((x) => x !== "n") : xs);
          expect(drop(placeholders(value)), `${locale}.${path}`).toEqual(drop(placeholders(base)));
        }
      });

      it("has every plural form the language needs", () => {
        const needed = new Intl.PluralRules(locale).resolvedOptions().pluralCategories;
        for (const { path, forms } of pluralGroups(BUILDER[locale])) {
          for (const cat of needed) expect(forms[cat], `${locale}.${path}.${cat}`).toBeTypeOf("string");
        }
      });

      it("has no empty texts", () => {
        for (const { path, value } of mine) {
          if (typeof value === "string") expect(value.trim(), `${locale}.${path}`).not.toBe("");
        }
      });
    });
  }

  it("picks Polish plural forms", () => {
    const forms = { one: "{n} wizyta", few: "{n} wizyty", many: "{n} wizyt", other: "{n} wizyty" };
    expect(plural("pl", 1, forms)).toBe("1 wizyta");
    expect(plural("pl", 3, forms)).toBe("3 wizyty");
    expect(plural("pl", 5, forms)).toBe("5 wizyt");
  });

  it("translates a server message by its English text and leaves unknown ones alone", () => {
    const [key, english] = Object.entries(MESSAGES.en.errors)[0];
    const texts = errorTexts(MESSAGES.de.errors, BUILDER.de.errors);
    expect(translateMessage(english, texts)).toBe(MESSAGES.de.errors[key as keyof typeof MESSAGES.de.errors]);
    expect(translateMessage("Something unexpected", texts)).toBe("Something unexpected");
  });
});
