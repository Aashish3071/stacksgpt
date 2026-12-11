import type { UiLocale } from "../locales";
import { ar } from "./ar";
import { de } from "./de";
import { en, type ErrorKey, type Messages } from "./en";
import { es } from "./es";
import { fr } from "./fr";
import { it } from "./it";
import { nl } from "./nl";
import { pl } from "./pl";
import { pt } from "./pt";

export type { ErrorKey, Messages };

export const MESSAGES: Record<UiLocale, Messages> = { en, de, fr, es, it, nl, pt, pl, ar };

/** Fill `{name}`-style holes: fill("{count} reviews", { count: 3 }). */
export function fill(text: string, values: Record<string, string | number>): string {
  return text.replace(/\{(\w+)\}/g, (hole, key: string) => (key in values ? String(values[key]) : hole));
}

const ERROR_KEYS = new Map(Object.entries(en.errors).map(([key, text]) => [text, key as ErrorKey]));

/**
 * A server message in the visitor's language. Messages are written in English
 * where they are raised (lib/places/resolve.ts, app/studio/actions.ts); ones
 * without a translation are returned as they are.
 */
export function localizeError(message: string, locale: UiLocale): string {
  const key = ERROR_KEYS.get(message);
  return key ? MESSAGES[locale].errors[key] : message;
}
