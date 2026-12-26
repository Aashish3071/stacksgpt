import type { Place, PlacePhoto } from "@/lib/places/types";
import type { SiteContent } from "./content";
import { makeYoursUrl } from "./address";
import { LANGUAGES, SITE_TEXT, fill, siteLanguage } from "./languages";
import { KIT_CSS } from "./kit/css";
import { ICON_SPRITE } from "./kit/icons";
import { PAGE_KEYS, markCurrent, pageHtml, type PageKey } from "./pages";
import { digits, directionsUrl, sameDay, splitHours, todayHours, whatsappNumber } from "./live";

/**
 * Renders a page the AI coded (content.code). The stored HTML is already
 * sanitised (lib/sites/codegen.ts); here the live Google parts are filled
 * in: {{tokens}} for text and links, and <sg-*> elements for photos, hours,
 * reviews and the rating. Client-safe, so the editor's sandboxed preview
 * and the published page render exactly the same thing.
 */

export type Code = NonNullable<SiteContent["code"]>;

const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");

const FONT_SPEC = /^[A-Za-z][A-Za-z0-9 ]{1,40}(:[a-z@,;.0-9]{1,60})?$/;

/** A Google Fonts stylesheet for the fonts the AI chose, or null. */
export function fontsHref(fonts: string[]): string | null {
  const ok = fonts.filter((f) => FONT_SPEC.test(f)).slice(0, 4);
  if (!ok.length) return null;
  return `https://fonts.googleapis.com/css2?${ok.map((f) => `family=${f.replace(/ /g, "+")}`).join("&")}&display=swap`;
}

function attrs(raw: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const m of raw.matchAll(/([a-zA-Z][\w-]*)="([^"]*)"/g)) out[m[1].toLowerCase()] = m[2];
  return out;
}

/** Base styles for the parts we generate; the AI's CSS comes after and can override them. */
export const BASE_CSS = `
*,*::before,*::after{box-sizing:border-box}
img{max-width:100%;display:block}
.sg-photo{object-fit:cover}
.sg-enquiry{display:grid;gap:1em}
.sg-field{display:grid;gap:.35em}
.sg-field input,.sg-field textarea{font:inherit;width:100%;padding:.75em .9em;border:1px solid rgba(0,0,0,.18);border-radius:.6em;background:#fff;color:#1b1b1b}
.sg-field textarea{resize:vertical}
.sg-hp{position:absolute;left:-9999px;width:1px;height:1px;overflow:hidden}
.sg-enquiry-send{font:inherit;cursor:pointer;justify-self:start;padding:.85em 1.7em;border:0;border-radius:999px;background:#1b1b1b;color:#fff}
.sg-enquiry-sent{margin:0;padding:1em 1.2em;border-radius:.6em;background:rgba(15,118,110,.1)}
.sg-photo-empty{background:linear-gradient(135deg,rgba(0,0,0,.06),rgba(0,0,0,.14))}
.sg-hours{margin:0;display:grid;gap:.35em}
.sg-hours-row{display:flex;justify-content:space-between;gap:1.5em}
.sg-hours-row dt,.sg-hours-row dd{margin:0}
.sg-hours-row.is-today{font-weight:600}
.sg-reviews{display:grid;gap:1.5rem}
.sg-review{margin:0}
.sg-review blockquote{margin:.4em 0}
.sg-review-stars{letter-spacing:.1em;color:#f5a623;margin:0}
.sg-credits{margin:0;padding:12px 16px;font:12px/1.4 system-ui,sans-serif;opacity:.6;text-align:center}
.sg-credits a{color:inherit}
@media(max-width:600px){.sg-credits{padding:12px 88px 12px 20px;line-height:2;text-align:start}.sg-note{display:block}.sg-dot{display:none}}
.sg-source{margin:12px 0 0;font-size:12px;opacity:.65}
`;

const MAIN_SITE = (process.env.NEXT_PUBLIC_SITE_URL || "https://stacksgpt.com").replace(/\/+$/, "");

/** slug is set on the published site, where visitors get a "Report this website" link. */
export type RenderOptions = {
  /** After a visitor sent the enquiry form. */
  enquirySent?: boolean;
  /** Which page to show; the home page when missing or not built. */
  page?: PageKey;
  /**
   * The address of each page, for menu links (see pagePath). Missing in the
   * editor's preview, where menu links go nowhere: the editor switches
   * pages with its own tabs.
   */
  link?: (page: PageKey) => string;
  /** "Made with StacksGPT" and "Make your site with StacksGPT" in the footer: on unless the site's plan removes it. */
  badge?: boolean;
  /** Where "Made with StacksGPT" links: the business's directory page when listed, else stacksgpt.com. */
  badgeHref?: string;
  /**
   * Paid plans: a floating WhatsApp button above the call button. Every plan
   * gets the floating call button, which replaces the AI's own (.k-float).
   */
  whatsappButton?: boolean;
  /** Starter and Pro with online booking on: a "Book online" button on every page, linking here. */
  bookHref?: string;
  /** The button's words, in the site's language. */
  bookLabel?: string;
  /** Pro plan: links to the site in its main and second language, shown in the footer. */
  languages?: { label: string; href: string; current: boolean; lang: string }[];
};

export function renderCustom(place: Place, content: SiteContent, slug?: string, options: RenderOptions = {}): { fonts: string | null; css: string; body: string } {
  const code = content.code;
  if (!code) return { fonts: null, css: "", body: "" };
  const lang = siteLanguage(content);
  const t = SITE_TEXT[lang];
  const own: PlacePhoto[] = (content.photos ?? []).map((p) => ({ url: p.url, alt: p.alt }));
  const photos: PlacePhoto[] = content.photoSource === "ai" ? own : [...own, ...place.photos];
  const used = new Set<number>();

  const phone = content.contact.phone || place.phone || place.internationalPhone || "";
  // WhatsApp comes with Starter and Pro: without it no WhatsApp link shows, whatever was saved or written into the page.
  const wa = options.whatsappButton ? whatsappNumber(content.contact.whatsapp, place.internationalPhone) : undefined;
  const localDate = new Date(Date.now() + (place.utcOffsetMinutes ?? 0) * 60000);
  const todayName =
    place.timeZone || place.utcOffsetMinutes != null
      ? localDate.toLocaleDateString(lang, { weekday: "long", timeZone: place.timeZone ?? "UTC" })
      : null;
  const today = todayHours(place, todayName);

  const tokens: Record<string, string> = {
    name: esc(place.name),
    phone: esc(phone),
    address: esc(place.address ?? ""),
    area: esc(place.area ?? ""),
    rating: place.rating != null ? place.rating.toFixed(1) : "",
    review_count: place.ratingCount != null ? String(place.ratingCount) : "",
    email: esc(content.contact.email),
    today_hours: esc(today ?? ""),
    call_href: phone ? esc(`tel:${digits(phone)}`) : "#",
    directions_href: esc(directionsUrl(place)),
    whatsapp_href: wa ? esc(`https://wa.me/${wa}`) : "#",
    email_href: content.contact.email ? esc(`mailto:${content.contact.email}`) : "#",
    year: String(new Date().getFullYear()),
    ...Object.fromEntries(
      PAGE_KEYS.map((p) => [`page_${p}_href`, options.link ? esc(options.link(p)) : "#"]),
    ),
  };

  const cls = (a: Record<string, string>, own: string) => esc([a.class, own].filter(Boolean).join(" "));

  const parts: Record<string, (a: Record<string, string>) => string> = {
    photo: (a) => {
      const n = Math.max(0, Math.min(40, Number.parseInt(a.n ?? "0", 10) || 0));
      const p = photos[n];
      if (!p) return `<div class="${cls(a, "sg-photo sg-photo-empty")}" aria-hidden="true"></div>`;
      if (n >= (content.photos ?? []).length) used.add(n);
      const alt = p.alt ?? a.alt ?? "";
      return `<img class="${cls(a, "sg-photo")}" src="${esc(p.url)}" alt="${esc(alt)}" loading="${n < 2 ? "eager" : "lazy"}">`;
    },
    hours: (a) => {
      const lines = place.hours?.lines ?? [];
      if (!lines.length) return "";
      const rows = lines
        .map((l) => {
          const [day, hours] = splitHours(l);
          return `<div class="sg-hours-row${sameDay(day, todayName) ? " is-today" : ""}"><dt>${esc(day)}</dt><dd>${esc(hours)}</dd></div>`;
        })
        .join("");
      return `<dl class="${cls(a, "sg-hours")}">${rows}</dl>`;
    },
    open: (a) => {
      if (!place.hours?.lines.length) return "";
      const open = today !== null && !/closed|fermé|geschlossen|cerrado|chiuso|gesloten|fechado|zamknięte/i.test(today);
      const label = open ? fill(t.openToday, { hours: today ?? "" }) : t.closedToday;
      return `<span class="${cls(a, "sg-open")}" data-open="${open}">${esc(label)}</span>`;
    },
    rating: (a) => {
      if (place.rating == null) return "";
      return `<span class="${cls(a, "sg-rating")}">${place.rating.toFixed(1)} ★ <span class="sg-rating-count">${esc(fill(t.reviewsOnGoogle, { count: place.ratingCount ?? 0 }))}</span></span>`;
    },
    enquiry: (a) => {
      if (options.enquirySent) {
        return `<div class="${cls(a, "sg-enquiry")}" id="enquiry"><p class="sg-enquiry-sent" role="status">${esc(t.formSent)}</p></div>`;
      }
      // In the editor's preview the form cannot be sent (the frame does not allow forms).
      const site = slug ? `<input type="hidden" name="s" value="${esc(slug)}">` : "";
      return `<form class="${cls(a, "sg-enquiry")}" id="enquiry" method="post" action="/api/enquiry">${site}<label class="sg-field"><span>${esc(t.formName)}</span><input name="name" required maxlength="80" autocomplete="name"></label><label class="sg-field"><span>${esc(t.formContact)}</span><input name="contact" required maxlength="120" autocomplete="email"></label><label class="sg-field sg-field-wide"><span>${esc(t.formMessage)}</span><textarea name="message" required maxlength="2000" rows="4"></textarea></label><div class="sg-hp" aria-hidden="true"><input name="website" tabindex="-1" autocomplete="off"></div><button type="submit" class="sg-enquiry-send">${esc(t.formSend)}</button></form>`;
    },
    reviews: (a) => {
      const limit = Math.max(1, Math.min(6, Number.parseInt(a.limit ?? "3", 10) || 3));
      const list = place.reviews.filter((r) => r.text.trim()).slice(0, limit);
      if (!list.length) return "";
      const items = list
        .map(
          (r) =>
            `<figure class="sg-review"><p class="sg-review-stars" aria-label="${r.rating} / 5">${"★".repeat(Math.round(r.rating))}</p><blockquote>${esc(r.text.slice(0, 420))}</blockquote><figcaption>${esc(r.author)}</figcaption></figure>`,
        )
        .join("");
      // Google asks for its reviews to be credited where they are shown.
      return `<div class="${cls(a, "sg-reviews")}">${items}</div><p class="sg-source">${esc(t.reviewsFromGoogle)}</p>`;
    },
  };

  const page = options.page ?? "home";
  const html = listingPhoneToToken(pageHtml(code, page) ?? code.html, content, place);
  let body = markCurrent(html, pageHtml(code, page) === null ? "home" : page).replace(/<sg-(photo|hours|open|rating|reviews|enquiry)\b([^>]*)>(?:\s*<\/sg-\1>)?/g, (_, kind: string, raw: string) =>
    parts[kind](attrs(raw)),
  );
  // Without a number a WhatsApp button has nowhere to go: leave it out rather than have it start a phone call.
  body = wa ? onlyFloatingWhatsapp(body) : body.replace(options.whatsappButton ? WA_TOKEN_LINK : WA_LINK, "");
  const showWa = Boolean(wa);
  const hideCall = showWa && Boolean(content.contact.hideCall);
  body = body.replace(/\{\{\s*([a-z_]+)\s*\}\}/g, (m, key: string) => tokens[key] ?? "");
  // The brand mark: the owner's logo, or nothing (never a letter the AI made up).
  const logo = content.logo ? `<img class="k-logo" src="${esc(content.logo.url)}" alt="">` : "";
  body = body.replace(/<span class="k-mark"[^>]*>[\s\S]*?<\/span>/g, logo);

  // Google requires photo credits next to its photos.
  const credits = [...used]
    .map((n) => photos[n].attribution)
    .filter((a): a is NonNullable<PlacePhoto["attribution"]> => Boolean(a))
    .map((a) => (a.uri ? `<a href="${esc(a.uri)}" rel="noopener noreferrer">${esc(a.name)}</a>` : esc(a.name)));
  const switcher = options.languages?.length
    ? `<span class="sg-langs">${options.languages
        .map((l) => (l.current ? `<strong lang="${esc(l.lang)}">${esc(l.label)}</strong>` : `<a href="${esc(l.href)}" hreflang="${esc(l.lang)}" lang="${esc(l.lang)}">${esc(l.label)}</a>`))
        .join(" | ")}</span>`
    : "";
  const notes = [
    switcher,
    credits.length ? `${esc(t.photos)}: ${[...new Set(credits)].join(", ")}` : "",
    options.badge === false ? "" : `<a href="${esc(options.badgeHref ?? MAIN_SITE)}" rel="noopener">${esc(fill(t.madeWith, { brand: "StacksGPT" }))}</a>`,
    options.badge === false ? "" : `<a href="${esc(makeYoursUrl(slug))}" rel="noopener nofollow">${esc(fill(t.makeYours, { brand: "StacksGPT" }))}</a>`,
    slug ? `<a href="${MAIN_SITE}/report?site=${encodeURIComponent(slug)}" rel="noopener nofollow">${esc(t.report)}</a>` : "",
  ].filter(Boolean);
  // On phones each note gets its own line, clear of the round call button (BASE_CSS).
  if (notes.length) body += `<p class="sg-credits">${notes.map((n) => `<span class="sg-note">${n}</span>`).join('<span class="sg-dot"> · </span>')}</p>`;

  // Floating call button on every plan, unless the owner took it off; WhatsApp above it on paid plans.
  let extraCss = ".k-float{display:none!important}";
  if (showWa || phone) {
    const buttons = [
      showWa ? `<a class="sg-fab sg-fab-wa" href="https://wa.me/${esc(wa ?? "")}" rel="noopener" aria-label="WhatsApp">${WA_ICON}</a>` : "",
      phone && !hideCall ? `<a class="sg-fab sg-fab-call" href="${esc(`tel:${digits(phone)}`)}" aria-label="${esc(t.call)}">${CALL_ICON}</a>` : "",
    ].join("");
    body += `<div class="sg-fabs">${buttons}</div>`;
    extraCss += FAB_CSS;
  }

  // Online booking (Starter and Pro): a pill at the bottom left, clear of the round buttons.
  if (options.bookHref) {
    body += `<a class="sg-book" href="${esc(options.bookHref)}">${CAL_ICON}<span>${esc(options.bookLabel ?? "Book online")}</span></a>`;
    extraCss += BOOK_CSS;
  }

  // Last, so it wins over the page's own CSS.
  extraCss += LOGO_CSS;

  if (code.kit) return { fonts: fontsHref(code.fonts), css: BASE_CSS + KIT_CSS + code.css + extraCss, body: ICON_SPRITE + body };
  return { fonts: fontsHref(code.fonts), css: BASE_CSS + code.css + extraCss, body };
}

/**
 * The logo's box always follows the picture's own shape. The AI sometimes gives
 * it a fixed width, or places it as a photo (with the photo tint), which shows
 * as empty bars beside the logo. Its height stays the page's to choose.
 */
const LOGO_CSS = ".k-brand img{width:auto!important;min-width:0!important;max-height:96px;aspect-ratio:auto!important;object-fit:contain!important;background:none!important}";

/** The owner changed their call number: the listing's old one, where the AI typed it into the page, follows it. */
function listingPhoneToToken(html: string, content: SiteContent, place: Place): string {
  if (!content.contact.phone) return html;
  const old = [place.internationalPhone, place.phone].filter((p): p is string => Boolean(p));
  const same = (raw: string) => old.some((p) => digits(p).length >= 6 && digits(raw).replace(/^\+/, "").endsWith(digits(p).replace(/^\+?0*/, "")));
  let out = html.replace(/href="tel:([^"]*)"/g, (m, raw: string) => (same(raw) ? 'href="{{call_href}}"' : m));
  for (const p of old) out = out.replaceAll(p, "{{phone}}");
  return out;
}

const WA_TOKEN_LINK = /<a\b[^>]*\{\{\s*whatsapp_href\s*\}\}[^>]*>(?:(?!<\/a>)[\s\S])*<\/a>/g;
/** Also links the AI typed out itself. */
const WA_LINK = /<a\b[^>]*(?:\{\{\s*whatsapp_href\s*\}\}|href="[^"]*\b(?:wa\.me|whatsapp\.com)\b)[^>]*>(?:(?!<\/a>)[\s\S])*<\/a>/gi;

/**
 * WhatsApp is the floating button only. Buttons for it that the AI put in the
 * page, and any link to it in the header or hero, are left out, so it never
 * shows twice. Contact details keep theirs, and so does a button the owner
 * asked for in the page, which the AI marks with data-part="whatsapp".
 */
function onlyFloatingWhatsapp(html: string): string {
  const asked = (a: string) => /^<a\b[^>]*\bdata-part="whatsapp"/i.test(a);
  const button = (a: string) => /^<a\b[^>]*\bclass="[^"]*(btn|button|cta)/i.test(a);
  return html
    .replace(/<(section|header)\b[^>]*\bdata-part="(?:hero|header)"[^>]*>[\s\S]*?<\/\1>/g, (part) => part.replace(WA_LINK, (a) => (asked(a) ? a : "")))
    .replace(WA_LINK, (a) => (button(a) && !asked(a) ? "" : a));
}

const WA_ICON = `<svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true"><path fill="currentColor" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2c-1.5 0-3-.4-4.3-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.3-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2c0 1.3.9 2.5 1.1 2.7.1.2 1.8 2.8 4.4 3.9 1.6.7 2.3.8 3.1.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.2-.2-.4-.3z"/></svg>`;
const CALL_ICON = `<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path fill="currentColor" d="M6.6 10.8a15.1 15.1 0 0 0 6.6 6.6l2.2-2.2c.3-.3.7-.4 1-.2 1.1.4 2.3.6 3.6.6.6 0 1 .4 1 1V20c0 .6-.4 1-1 1A17 17 0 0 1 3 4c0-.6.4-1 1-1h3.5c.6 0 1 .4 1 1 0 1.3.2 2.5.6 3.6.1.3 0 .7-.2 1z"/></svg>`;
const CAL_ICON = `<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="currentColor" d="M7 2h2v2h6V2h2v2h3a1 1 0 0 1 1 1v15a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1h3V2zm12 8H5v9h14v-9zM7 12h4v4H7v-4z"/></svg>`;
const BOOK_CSS = `.sg-book{position:fixed;left:16px;bottom:16px;z-index:50;display:inline-flex;align-items:center;gap:8px;padding:14px 20px;border-radius:999px;background:#1b1b1b;color:#fff;font:600 15px/1 system-ui,sans-serif;text-decoration:none;box-shadow:0 6px 18px rgba(0,0,0,.22)}.sg-book:hover{transform:scale(1.03)}@media print{.sg-book{display:none}}`;
const FAB_CSS = `.sg-fabs{position:fixed;right:16px;bottom:16px;z-index:50;display:flex;flex-direction:column;gap:12px}.sg-fab{width:56px;height:56px;border-radius:50%;display:flex;align-items:center;justify-content:center;color:#fff;box-shadow:0 6px 18px rgba(0,0,0,.22);text-decoration:none;transition:transform .15s}.sg-fab:hover{transform:scale(1.06)}.sg-fab-wa{background:#25d366}.sg-fab-call{background:#1f6feb}@media print{.sg-fabs{display:none}}`;

/**
 * The page's CSS for a shadow root, where it is isolated from the rest of
 * the document: rules for html, body and :root apply to the host instead.
 */
export function shadowCss(css: string): string {
  return `:host{all:initial;display:block;min-height:100vh}${css.replace(/(^|[},;\s])(html|body|:root)(?=\s*[,{.:#[>~+\s])/g, "$1:host")}`;
}

/** The published page: its own shadow root, so neither its CSS nor ours leaks into the other. */
export function shadowMarkup(place: Place, content: SiteContent, slug?: string, options: RenderOptions = {}): { fonts: string | null; html: string } {
  const { fonts, css, body } = renderCustom(place, content, slug, options);
  return { fonts, html: `<template shadowrootmode="open"><style>${shadowCss(css)}</style>${body}</template>` };
}

/** The whole page as a document, for the editor's sandboxed preview frame. */
export function customDocument(place: Place, content: SiteContent, page: PageKey = "home", whatsappButton = false): string {
  // Menu links name the page; the editor catches them and switches its own tabs.
  const { fonts, css, body } = renderCustom(place, content, undefined, { page, whatsappButton, link: (p) => `#sg-page-${p}` });
  const head = `${fonts ? `<link rel="stylesheet" href="${esc(fonts)}">` : ""}<style>${css}</style>`;
  const lang = siteLanguage(content);
  // No script of the page can run: the policy forbids them (the frame allows
  // scripts only so the editor's own listeners work in Safari). Links stay in
  // the frame; the editor catches them, and the sandbox allows no popups.
  const csp =
    "default-src 'none'; img-src 'self' https: data: blob:; style-src 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com data:";
  return `<!doctype html><html lang="${lang}" dir="${LANGUAGES[lang].dir}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="${csp}"><base target="_self">${head}</head><body>${body}</body></html>`;
}
