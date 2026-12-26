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

const OFF = /\b(remove|delete|hide|without|don'?t|do not|no|take (it )?(off|away|out)|get rid|replace|instead of)\b/i;
const CALL_BUTTON = /\b(call|calling|phone)( now| us)? (button|icon|widget|option)s?\b/i;
const CALL_NUMBER = /\b(phone|call|calling|mobile|contact|telephone) (number|no)\b/i;
/** Every phone number in a text, as typed and with its country code. */
const numbersIn = (text: string, place: From) =>
  [...text.matchAll(/\+?\d[\d\s()-]{6,}\d/g)].flatMap(([typed]) => {
    const full = fullNumber(typed, place);
    return full ? [{ typed: typed.trim(), full }] : [];
  });
/** "Remove the call button and add WhatsApp" is two requests: each is read on its own. */
const requests = (message: string) => message.split(/[.,;!?\n]+|\band\b|\bthen\b|\bbut\b/i);

/**
 * The number to save when the owner asks the chat for a WhatsApp button: the
 * one in their message, or else the business's phone number when none is set
 * yet. Undefined when the message is not about adding one.
 */
export function whatsappFromMessage(message: string, content: SiteContent, place: From): string | undefined {
  const about = requests(message).filter((r) => /whats\s?app/i.test(r));
  // "Replace the call button with WhatsApp" takes the call button away, not WhatsApp.
  if (!about.length || about.some((r) => OFF.test(r) && !CALL_BUTTON.test(r))) return undefined;
  // A number given for calls in the same message is not the WhatsApp one.
  const texts = [...about, ...requests(message).filter((r) => !CALL_NUMBER.test(r))];
  const [number] = texts.flatMap((r) => numbersIn(r, place));
  if (number) return number.full === content.contact.whatsapp ? undefined : number.full;
  return content.contact.whatsapp.trim() ? undefined : suggestedWhatsapp(content, place);
}

/** Whether a chat message takes the call button off (true) or puts it back (false). Undefined when it asks for neither. */
export function hideCallFromMessage(message: string): boolean | undefined {
  const about = requests(message).filter((r) => CALL_BUTTON.test(r));
  if (about.some((r) => OFF.test(r))) return true;
  return about.some((r) => /\b(add|show|bring|put|restore|keep)\b/i.test(r)) ? false : undefined;
}

/** The number customers call, when a chat message gives a new one ("change my phone number from A to B" is B). */
export function phoneFromMessage(message: string, place: From): string | undefined {
  const about = requests(message).filter((r) => CALL_NUMBER.test(r) && !/whats\s?app/i.test(r) && !OFF.test(r));
  return about.flatMap((r) => numbersIn(r, place)).at(-1)?.typed.slice(0, 20);
}
