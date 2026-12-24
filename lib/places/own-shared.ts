import { z } from "zod";
import { countryName, countryOptions } from "@/lib/directory/core";

/**
 * Businesses without a Google listing ("Describe your business"). Client-safe
 * parts: the id format and the form's fields. The database side is
 * lib/places/own.ts.
 */

export const OWN_PREFIX = "own_";

export function isOwnPlaceId(placeId: string): boolean {
  return placeId.startsWith(OWN_PREFIX);
}

const line = (max: number) => z.string().trim().max(max).optional().transform((v) => v || undefined);

export const OwnBusinessInput = z.object({
  name: z.string().trim().min(2, "Please enter your business name.").max(120, "Please keep the name under 120 characters."),
  typeLabel: line(80),
  address: line(200),
  city: z.string().trim().min(2, "Please enter your town or city.").max(80),
  country: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z]{2}$/, "Please choose your country."),
  phone: line(40),
  website: line(200),
  summary: line(600),
  /** One line per day or range, e.g. "Mon–Sat: 10am–8pm". */
  hours: z
    .string()
    .max(600)
    .optional()
    .transform((v) =>
      (v ?? "")
        .split("\n")
        .map((l) => l.trim())
        .filter(Boolean)
        .slice(0, 10),
    ),
});

export type OwnBusinessInput = z.input<typeof OwnBusinessInput>;
export type OwnBusiness = z.output<typeof OwnBusinessInput>;

/** Countries offered first in the form (launch markets), then the rest by name. */
export const OWN_COUNTRIES_FIRST = ["in", "ae"] as const;

const OWN_COUNTRIES = [
  "ae", "au", "at", "bd", "be", "bh", "br", "ca", "ch", "cz", "de", "dk", "eg", "es", "fi", "fr", "gb", "gr", "hk", "id", "ie", "il", "in", "it",
  "jp", "ke", "kw", "lk", "my", "mx", "ng", "nl", "no", "np", "nz", "om", "ph", "pk", "pl", "pt", "qa", "ro", "sa", "se", "sg", "th", "tr", "us", "vn", "za",
];

export type CountryOption = { code: string; name: string };

/** Countries in the "Describe your business" form: the launch markets first, then the rest by name. Call it on the server. */
export function ownCountries(locale: string): CountryOption[] {
  const first: readonly string[] = OWN_COUNTRIES_FIRST;
  return [...first.map((code) => ({ code, name: countryName(code, locale) })), ...countryOptions(OWN_COUNTRIES.filter((c) => !first.includes(c)), locale)];
}
