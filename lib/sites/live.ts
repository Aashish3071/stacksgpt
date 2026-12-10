import { parsePhoneNumberFromString } from "libphonenumber-js/min";
import type { Place } from "@/lib/places/types";

/** Small helpers for the live Google listing parts of a page. Client-safe. */

export function digits(phone: string): string {
  return phone.replace(/[^\d+]/g, "");
}

export function whatsappNumber(raw: string, listingPhone?: string): string | undefined {
  if (!raw.trim()) return undefined;
  const country = listingPhone ? parsePhoneNumberFromString(listingPhone)?.country : undefined;
  const number = parsePhoneNumberFromString(raw.replace(/^00/, "+"), country);
  return number?.isPossible() ? number.number.slice(1) : undefined;
}

export function directionsUrl(place: Place): string {
  if (place.demo) return "https://www.google.com/maps";
  // A described business has no Google place id: search its name and address.
  if (place.id.startsWith("own_")) return `https://www.google.com/maps/search/?${new URLSearchParams({ api: "1", query: [place.name, place.address].filter(Boolean).join(", ") })}`;
  const params = new URLSearchParams({ api: "1", query: place.name, query_place_id: place.id });
  return `https://www.google.com/maps/search/?${params}`;
}

export function splitHours(line: string): [string, string] {
  const i = line.indexOf(":");
  return i > 0 ? [line.slice(0, i), line.slice(i + 1).trim()] : [line, ""];
}

export function sameDay(a: string, b: string | null): boolean {
  return b !== null && a.trim().toLocaleLowerCase() === b.toLocaleLowerCase();
}

export function todayHours(place: Place, today: string | null): string | null {
  const line = today ? place.hours?.lines.find((l) => sameDay(splitHours(l)[0], today)) : undefined;
  return line ? splitHours(line)[1] : null;
}

