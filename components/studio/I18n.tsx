"use client";

import { createContext, useContext, useMemo, type ReactNode } from "react";
import { builderEn, type Builder } from "@/lib/i18n/builder/en";
import { errorTexts, plural, translateMessage } from "@/lib/i18n/builder";
import { en, type Messages } from "@/lib/i18n/messages/en";
import type { UiLocale } from "@/lib/i18n/locales";

type Base = Pick<Messages, "errors" | "categories" | "categoryGroups">;

type Value = {
  locale: UiLocale;
  t: Builder;
  /** Business types and their groups, from the sign-up messages. */
  base: Base;
  /** A server message in the owner's language. */
  msg: (message: string) => string;
  /** A count in the right plural form. */
  count: (n: number, forms: Record<string, string>) => string;
};

const make = (locale: UiLocale, t: Builder, base: Base): Value => {
  const errors = errorTexts(base.errors, t.errors);
  return {
  locale,
  t,
  base,
  msg: (message) => translateMessage(message, errors),
  count: (n, forms) => plural(locale, n, forms),
  };
};

const I18nContext = createContext<Value>(make("en", builderEn, en));

/** Gives the builder's client components the owner's language. Set up in app/studio/layout.tsx. */
export function I18nProvider({
  locale,
  t,
  base,
  children,
}: {
  locale: UiLocale;
  t: Builder;
  base: Base;
  children: ReactNode;
}) {
  const value = useMemo(() => make(locale, t, base), [locale, t, base]);
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): Value {
  return useContext(I18nContext);
}
