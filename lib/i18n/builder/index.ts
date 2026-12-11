import type { UiLocale } from "../locales";
import { en } from "../messages/en";
import { builderAr } from "./ar";
import { builderDe } from "./de";
import { builderEn, type Builder } from "./en";
import { builderEs } from "./es";
import { builderFr } from "./fr";
import { builderIt } from "./it";
import { builderNl } from "./nl";
import { builderPl } from "./pl";
import { builderPt } from "./pt";

export type { Builder };

export const BUILDER: Record<UiLocale, Builder> = {
  en: builderEn,
  de: builderDe,
  fr: builderFr,
  es: builderEs,
  it: builderIt,
  nl: builderNl,
  pt: builderPt,
  pl: builderPl,
  ar: builderAr,
};

/** "{n} visits" in the right plural form for the language. */
export function plural(locale: string, n: number, forms: Record<string, string>): string {
  const form = forms[new Intl.PluralRules(locale).select(n)] ?? forms.other;
  return form.replace(/\{n\}/g, n.toLocaleString(locale));
}

/** Every server message, by its English text, so the page can show it in the owner's language. */
const ERROR_KEYS: Map<string, string> = new Map([
  ...Object.entries(en.errors).map(([key, text]) => [text, `base.${key}`] as [string, string]),
  ...Object.entries(builderEn.errors).map(([key, text]) => [text, `builder.${key}`] as [string, string]),
]);

/** The messages of one language, keyed as in ERROR_KEYS. */
export function errorTexts(base: Record<string, string>, builder: Record<string, string>): Record<string, string> {
  return {
    ...Object.fromEntries(Object.entries(base).map(([k, v]) => [`base.${k}`, v])),
    ...Object.fromEntries(Object.entries(builder).map(([k, v]) => [`builder.${k}`, v])),
  };
}

export function translateMessage(message: string, texts: Record<string, string>): string {
  const key = ERROR_KEYS.get(message);
  return (key && texts[key]) || message;
}
