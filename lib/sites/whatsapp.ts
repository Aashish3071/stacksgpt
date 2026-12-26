import { parsePhoneNumberFromString, type CountryCode } from "libphonenumber-js/min";
import type { Place } from "@/lib/places/types";
import type { SiteContent } from "./content";

/** The number behind a site's WhatsApp button. Client-safe. */

type From = Pick<Place, "country" | "phone" | "internationalPhone">;

/** A number as WhatsApp needs it, with the country code ("+918218730046"). One written without it is read as a number in the business's own country. */
export function fullNumber(raw: string, place: From): string | undefined {
  const country = (place.internationalPhone && parsePhoneNumberFromString(place.internationalPhone)?.country) || (place.country?.toUpperCase() as CountryCode | undefined);
  const number = parsePhoneNumberFromString(raw.trim().replace(/^00/, "+"), country);
  return number?.isPossible() ? number.number : undefined;
}

/** The business's own phone number, offered for the WhatsApp button until the owner gives another. */
export function suggestedWhatsapp(content: SiteContent, place: From): string | undefined {
  for (const phone of [content.contact.phone, place.internationalPhone, place.phone]) {
    const number = phone ? fullNumber(phone, place) : undefined;
    if (number) return number;
  }
  return undefined;
}

/**
 * The number to save when the owner asks the chat for a WhatsApp button: the
 * one in their message, or else the business's phone number when none is set
 * yet. Undefined when the message is not about adding one.
 */
export function whatsappFromMessage(message: string, content: SiteContent, place: From): string | undefined {
  if (!/whats\s?app/i.test(message) || /\b(remove|delete|hide|without|don'?t|do not|take (it )?(off|away|out)|get rid)\b/i.test(message)) return undefined;
  for (const [found] of message.matchAll(/\+?\d[\d\s()-]{6,}\d/g)) {
    const number = fullNumber(found, place);
    if (number) return number === content.contact.whatsapp ? undefined : number;
  }
  return content.contact.whatsapp.trim() ? undefined : suggestedWhatsapp(content, place);
}
