import { parsePhoneNumberFromString } from "libphonenumber-js/min";

/**
 * Which ways of proving ownership a Google listing allows. Pure functions,
 * shared by the server and tests.
 *
 * - Phone: a code by text or call to the number on the listing. Only the
 *   person who answers the business's phone can read it back.
 * - Website email: a code to an address at the domain of the website on the
 *   listing (name@theirbusiness.com). Only someone with a mailbox on the
 *   business's own domain can read it. Free mail providers and hosts shared
 *   by many businesses (Facebook pages, Wix subdomains…) don't count.
 */

/** The listing's phone number in E.164 form (+442079460958), or null. */
export function phoneTarget(internationalPhone?: string, nationalPhone?: string): string | null {
  for (const raw of [internationalPhone, nationalPhone]) {
    if (!raw) continue;
    const number = parsePhoneNumberFromString(raw.replace(/^00/, "+"));
    if (number?.isPossible()) return number.number;
  }
  return null;
}

/** Hosts many unrelated businesses share; owning a page there proves nothing about mail. */
const SHARED_HOSTS = [
  "facebook.com",
  "fb.com",
  "instagram.com",
  "linkedin.com",
  "twitter.com",
  "x.com",
  "tiktok.com",
  "youtube.com",
  "linktr.ee",
  "google.com",
  "business.site",
  "g.page",
  "goo.gl",
  "wixsite.com",
  "wix.com",
  "squarespace.com",
  "weebly.com",
  "wordpress.com",
  "blogspot.com",
  "godaddysites.com",
  "jimdofree.com",
  "jimdosite.com",
  "webnode.page",
  "site123.me",
  "carrd.co",
  "yelp.com",
  "tripadvisor.com",
  "booksy.com",
  "fresha.com",
  "treatwell.co.uk",
  "doctolib.fr",
  "doctolib.de",
  "opentable.com",
  "ubereats.com",
  "deliveroo.co.uk",
  "just-eat.co.uk",
  "booking.com",
  "airbnb.com",
  "etsy.com",
  "amazon.com",
  "stacksgpt.com",
  "vercel.app",
  "netlify.app",
  "github.io",
];

/** Free and shared mailbox providers: anyone can get an address there. */
const FREE_MAIL = [
  "gmail.com",
  "googlemail.com",
  "outlook.com",
  "hotmail.com",
  "hotmail.co.uk",
  "live.com",
  "msn.com",
  "yahoo.com",
  "yahoo.co.uk",
  "ymail.com",
  "icloud.com",
  "me.com",
  "mac.com",
  "aol.com",
  "proton.me",
  "protonmail.com",
  "gmx.com",
  "gmx.de",
  "gmx.net",
  "web.de",
  "t-online.de",
  "mail.com",
  "zoho.com",
  "yandex.com",
  "orange.fr",
  "free.fr",
  "laposte.net",
  "libero.it",
  "wp.pl",
  "o2.pl",
  "onet.pl",
];

const onOrUnder = (host: string, base: string) => host === base || host.endsWith(`.${base}`);

/**
 * The business's own domain from the website on its listing ("smilepark.co.uk"
 * from "https://www.smilepark.co.uk/book"), or null when there is no website
 * or it lives on a shared host.
 */
export function websiteDomain(website?: string): string | null {
  if (!website) return null;
  let host: string;
  try {
    host = new URL(/^https?:\/\//i.test(website) ? website : `https://${website}`).hostname.toLowerCase();
  } catch {
    return null;
  }
  host = host.replace(/\.$/, "").replace(/^www\d?\./, "");
  if (!host.includes(".") || /^[\d.]+$/.test(host) || host.includes(":")) return null;
  if (SHARED_HOSTS.some((base) => onOrUnder(host, base))) return null;
  return host;
}

/** A plain email address, lowercased, or null. */
export function cleanEmail(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const email = raw.trim().toLowerCase();
  return /^[^\s@]{1,64}@[a-z0-9.-]+\.[a-z]{2,}$/.test(email) && email.length <= 254 ? email : null;
}

/**
 * True when a mailbox at `email` shows control of the business's website
 * domain: the address is on that domain or a parent of it (the website
 * shop.smilepark.co.uk accepts name@smilepark.co.uk), never a free provider.
 */
export function emailOnDomain(email: string, domain: string): boolean {
  const clean = cleanEmail(email);
  if (!clean) return false;
  const mailDomain = clean.slice(clean.lastIndexOf("@") + 1);
  if (FREE_MAIL.includes(mailDomain)) return false;
  // A parent must still be a registrable name, not a bare suffix like "co.uk".
  if (mailDomain.split(".").length < 2 || /^(co|com|org|net|gov|ac|edu)\.[a-z]{2}$/.test(mailDomain)) return false;
  return onOrUnder(domain, mailDomain);
}

/** Six random digits. */
export function newCode(): string {
  const n = crypto.getRandomValues(new Uint32Array(1))[0] % 1_000_000;
  return String(n).padStart(6, "0");
}

/** The digits of what the owner typed as a code. */
export function cleanCode(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const code = raw.replace(/\D/g, "");
  return /^\d{4,10}$/.test(code) ? code : null;
}

export const CODE_MINUTES = 15;
/** Wrong guesses allowed per code. */
export const MAX_ATTEMPTS = 5;
/** Codes one account can have sent for one listing in a UTC day. */
export const MAX_SENDS_PER_DAY = 5;
