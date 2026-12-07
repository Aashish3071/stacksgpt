import "server-only";
import { cookies, headers } from "next/headers";
import { DEFAULT_LOCALE, isUiLocale, LOCALE_COOKIE, LOCALE_HEADER, type UiLocale } from "./locales";
import { MESSAGES, type Messages } from "./messages";

/** The language middleware picked for this request (see lib/i18n/locales.ts). */
export async function getLocale(): Promise<UiLocale> {
  const fromHeader = (await headers()).get(LOCALE_HEADER);
  if (isUiLocale(fromHeader)) return fromHeader;
  // Server actions and anything middleware skipped: fall back to the saved choice.
  const saved = (await cookies()).get(LOCALE_COOKIE)?.value;
  return isUiLocale(saved) ? saved : DEFAULT_LOCALE;
}

export async function getMessages(): Promise<{ locale: UiLocale; t: Messages }> {
  const locale = await getLocale();
  return { locale, t: MESSAGES[locale] };
}
