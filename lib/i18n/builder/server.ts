import "server-only";
import { getLocale } from "../server";
import { MESSAGES } from "../messages";
import { BUILDER, plural, type Builder } from ".";
import type { UiLocale } from "../locales";

export async function getBuilder(): Promise<{ locale: UiLocale; b: Builder; count: (n: number, forms: Record<string, string>) => string; base: (typeof MESSAGES)[UiLocale] }> {
  const locale = await getLocale();
  return { locale, b: BUILDER[locale], base: MESSAGES[locale], count: (n, forms) => plural(locale, n, forms) };
}
