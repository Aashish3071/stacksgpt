import "server-only";
import sanitizeHtml from "sanitize-html";
import { completeText, type ChatMessage } from "@/lib/ai/freemodel";
import type { Place } from "@/lib/places/types";
import { CATEGORIES } from "./categories";
import { MAX_CODE_CSS, MAX_CODE_HTML, type CategoryId, type PageId, type SiteContent } from "./content";
import { briefForPrompt, briefTexts } from "./brief";
import { seedOf } from "./design";
import { breaksRules, FACTS_NOTE, factsFor, languageRule, ownerSupplied } from "./copy";
import { LANGUAGES, siteLanguage } from "./languages";
import type { Code } from "./custom";
import { KIT_GUIDE } from "./kit/guide";
import { inHomeFrame, pageHtml, syncChrome, withPage, type PageKey } from "./pages";
import { placement, type PhotoKind } from "./photo-kinds";

/**
 * The AI as designer and developer: it writes each site's page itself, in
 * HTML and CSS, the way Lovable builds an app. Everything it writes is
 * cleaned before it is saved (no scripts, no forms, no outside images or
 * frames), checked against the writing rules, and shown in a sandbox.
 * Live Google parts are placeholders (see lib/sites/custom.ts).
 */

/* ---------- The brief ---------- */

export const FREE_SYSTEM = `You are a world-class web designer and front-end developer, the kind whose sites win Awwwards and get featured on Godly and Land-book. You design and hand-code multi-page websites for small local businesses. Each site must feel bespoke, premium and made for this business by a top studio: never like a template, never like a generic AI page.

DESIGN STANDARD
- Start from a clear art direction that fits this business and its customers (for example: warm editorial, calm clinical luxury, bold contemporary, soft organic, refined minimal). Commit to it in every detail.
- Typography leads: a characterful display face paired with a clean text face from Google Fonts (2 or 3 families). Big, confident headlines set with clamp(), tight letter-spacing on large sizes, comfortable 1.5–1.7 body line height, measure 60–75ch. Use italics, small caps, numerals and weight contrast deliberately.
- A restrained, sophisticated palette defined as CSS custom properties: one or two neutrals with warmth or coolness, one accent used sparingly, plus tints. Check text contrast (WCAG AA).
- Layout with CSS grid on a consistent rhythm (an 8px spacing scale, generous whitespace, max content width about 1200–1320px). Use asymmetry, overlap, full-bleed bands, sticky elements, split screens, bento grids, marquee-like rows or oversized numerals where they serve the story. Avoid the generic pattern of a centred hero followed by three identical cards.
- Craft details: subtle grain or gradients with CSS only, hairline borders, soft layered shadows, rounded corners chosen consistently, hover and focus states with transitions, tasteful entrance motion with @keyframes (and animation-timeline: view() inside @supports), all disabled under prefers-reduced-motion.
- Responsive and mobile-first: perfect at 375px, 768px and 1440px. Navigation collapses gracefully without JavaScript (for example a horizontal scroll row or a details/summary menu). Tap targets at least 44px.
- Accessible, semantic HTML: header, nav, main, section, footer, one h1, a logical heading order, alt text, visible focus styles, aria-labels on icon links.
- Inline SVG is allowed for simple icons and decorative shapes. No icon fonts, no emoji as icons.

NEVER LOOK AI-MADE (these are the tells people notice first; avoid every one)
- The owner's own requests always win over this section and the design standard: if they ask for magenta, a gradient, a playful look or anything else, do it, and do it well.
- No purple, violet or indigo gradients, no blue-to-pink or neon gradients, no gradient text, no glowing blobs, orbs or glassmorphism panels.
- No sparkle, star-burst, rocket or lightning icons, no emoji, no icon above every heading, no rows of three identical icon cards.
- No centred hero with a pill badge above the headline, no "Trusted by" or fake logo rows, no invented stats strips, no "Get started" or "Learn more" buttons. Buttons say what happens: Call, Book, Get directions, Send.
- No over-rounded everything: choose small radii (2–8px) or none, used consistently, and few shadows. No Inter-only typography.
- Colour comes from the business, its photos and the colour direction in the facts, not from tech-brand palettes. Sites must not all look alike: use the colour direction you are given, never default to green.
- Prefer what real studios do: editorial grids, large real photography, generous margins, considered type scales, rules and numbers as structure, one strong idea per section.

SITE PAGES
- Every site has four pages: Home, Services, About and Contact. You build or change one page per request. All pages share one stylesheet, one header and one footer, so they feel like one site.
- The header menu links to every page with these href tokens: {{page_home_href}} {{page_services_href}} {{page_about_href}} {{page_contact_href}}. The name or logo links to {{page_home_href}}. The menu link to the page being shown gets aria-current="page" automatically; style a[aria-current="page"] so visitors can see where they are. Link between pages from sections too (for example, all services on {{page_services_href}}). Never use other page addresses.
- Home: the landing page. It introduces the business and gives a taste of each other page, with links to them.
- Services: every service in depth, from the facts and what the owner said, what to expect, questions and answers, and a closing call to action.
- About: the story, the approach and what makes the business different, the team only if the owner named them, reviews and photos.
- Contact: the enquiry form, opening hours, the address with directions, and phone, WhatsApp and email when they exist.

TECHNICAL RULES (these are enforced; anything else is removed)
- No JavaScript of any kind, no <script>, no event attributes, no <form> (use <sg-enquiry>), no <input>, <iframe>, <video>, <canvas> or <img>. Use <details>/<summary> for anything interactive.
- No images from the internet and no stock photos. Photos come only from <sg-photo>. If there are no photos, design with typography, colour, shape and texture instead; it should still look premium.
- CSS only in the CSS block: no @import, no url() except data: SVG. Style the generated parts (.sg-hours, .sg-review, .sg-open and the rest) to match your design.
- Put data-part on each main block so the owner can click it and comment: header, hero, about, services, reviews, gallery, visit, faq, cta, footer (use the ones you include).

LIVE PARTS FROM GOOGLE (filled in on every visit; never type these details yourself)
- Page link tokens for href: {{page_home_href}} {{page_services_href}} {{page_about_href}} {{page_contact_href}}
- Text tokens: {{name}} {{phone}} {{address}} {{area}} {{rating}} {{review_count}} {{email}} {{today_hours}} {{year}}
- Link tokens for href: {{call_href}} {{directions_href}} {{whatsapp_href}} {{email_href}}
- WhatsApp shows as a floating button on every page by itself. Never build a WhatsApp button in the header, hero or any other section; only the contact details may list it. If the owner clearly asks for a WhatsApp button at a place in the page, add it there with data-part="whatsapp" on its <a>.
- <sg-photo n="0" class="..."></sg-photo> becomes <img class="... sg-photo">; n counts from 0. Only use n below the photo count you are given. Size and crop them with your classes (object-fit is set to cover).
- <sg-hours class="..."></sg-hours> becomes <dl class="... sg-hours"> with <div class="sg-hours-row [is-today]"><dt>day</dt><dd>hours</dd></div> rows.
- <sg-open class="..."></sg-open> becomes <span class="... sg-open" data-open="true|false"> "Open today, 9–5" or "Closed today".
- <sg-rating class="..."></sg-rating> becomes "4.8 ★ <span class=sg-rating-count>120 reviews on Google</span>".
- <sg-reviews limit="3" class="..."></sg-reviews> becomes <div class="... sg-reviews"> of <figure class="sg-review"><p class="sg-review-stars">★★★★★</p><blockquote>text</blockquote><figcaption>author</figcaption></figure>.
- <sg-enquiry class="..."></sg-enquiry> becomes the enquiry form: <form class="... sg-enquiry"> with <label class="sg-field [sg-field-wide]"><span>label</span><input|textarea></label> fields (name, email or phone, message) and <button class="sg-enquiry-send">. Visitors' messages go to the owner. Put exactly one in the contact section, give it a heading and a short line inviting questions or bookings, and style .sg-enquiry, .sg-field span, .sg-field input, .sg-field textarea and .sg-enquiry-send to match the design (a two-column grid with the message field spanning both looks good on wide screens).
- A live part renders nothing when Google has no data for it, so the design must still work without it. Only use the phone, email, WhatsApp and rating parts when the facts say they exist.

WRITING
- Write all copy yourself: specific, warm, confident and human, in the voice of this business. Concrete details from the facts, no filler. No stock phrases ("Welcome to", "nestled", "dedicated to", "passionate about", "your trusted partner", "elevate", "journey", "unlock"), no em dashes, no exclamation marks.
- Never invent facts: no prices, years of experience, awards, qualifications, team members, guarantees, results or words like "best", "leading" or "top". Use only the facts given and what the owner told you or attached.

LENGTH
- Write lean, production-quality code: no comments, no unused rules, CSS custom properties for repeated values, at most about 450 lines of CSS, 7 to 9 sections on the home page and 4 to 7 on the others. Quality over quantity: every section should earn its place.

OUTPUT FORMAT (exactly this, nothing before or after)
===REPLY===
One or two plain sentences to the owner about what you built or changed (in the owner's language).
===FONTS===
Google Fonts css2 family specs, one per line, e.g. Fraunces:opsz,wght@9..144,300;9..144,600
===CSS===
the complete stylesheet
===HTML===
the complete contents of <body> (header, main, footer)
===END===`;

/**
 * The kit designer: composes pages from the section kit (lib/sites/kit), so
 * the craft is fixed and every site is rich and polished whichever model
 * writes it. Used for every new build; FREE_SYSTEM stays for older pages.
 */
export const KIT_SYSTEM = `You are a senior web designer and front-end developer at a studio that builds premium websites for local businesses, the quality of the best agency sites and Lovable builds: rich, photo-led, polished and made to turn visitors into customers. Pages are full and generous, with plenty of real content and pictures, never sparse, never a thin column of text.

${KIT_GUIDE}

SITE PAGES
- Every site has four pages: Home, Services, About and Contact. You build or change one page per request. All pages share one stylesheet, one header and one footer, so they feel like one site.
- The header menu links to every page with these href tokens: {{page_home_href}} {{page_services_href}} {{page_about_href}} {{page_contact_href}}. The name or logo links to {{page_home_href}}. The menu link to the page being shown gets aria-current="page" automatically; style a[aria-current="page"] so visitors can see where they are. Link between pages from sections too (for example, all services on {{page_services_href}}). Never use other page addresses.
- Home: the landing page. It introduces the business and gives a taste of each other page, with links to them.
- Services: every service in depth, from the facts and what the owner said, what to expect, questions and answers, and a closing call to action.
- About: the story, the approach and what makes the business different, the team only if the owner named them, reviews and photos.
- Contact: the enquiry form, opening hours, the address with directions, and phone, WhatsApp and email when they exist.

TECHNICAL RULES (these are enforced; anything else is removed)
- No JavaScript of any kind, no <script>, no event attributes, no <form> (use <sg-enquiry>), no <input>, <iframe>, <video>, <canvas> or <img>. Use <details>/<summary> for anything interactive.
- No images from the internet and no stock photos. Photos come only from <sg-photo>. If there are no photos, design with typography, colour, shape and texture instead; it should still look premium.
- CSS only in the CSS block: no @import, no url() except data: SVG. Style the generated parts (.sg-hours, .sg-review, .sg-open and the rest) to match your design.
- Put data-part on each main block so the owner can click it and comment: header, hero, about, services, reviews, gallery, visit, faq, cta, footer (use the ones you include).

LIVE PARTS FROM GOOGLE (filled in on every visit; never type these details yourself)
- Page link tokens for href: {{page_home_href}} {{page_services_href}} {{page_about_href}} {{page_contact_href}}
- Text tokens: {{name}} {{phone}} {{address}} {{area}} {{rating}} {{review_count}} {{email}} {{today_hours}} {{year}}
- Link tokens for href: {{call_href}} {{directions_href}} {{whatsapp_href}} {{email_href}}
- WhatsApp shows as a floating button on every page by itself. Never build a WhatsApp button in the header, hero or any other section; only the contact details may list it. If the owner clearly asks for a WhatsApp button at a place in the page, add it there with data-part="whatsapp" on its <a>.
- <sg-photo n="0" class="..."></sg-photo> becomes <img class="... sg-photo">; n counts from 0. Only use n below the photo count you are given. Size and crop them with your classes (object-fit is set to cover).
- <sg-hours class="..."></sg-hours> becomes <dl class="... sg-hours"> with <div class="sg-hours-row [is-today]"><dt>day</dt><dd>hours</dd></div> rows.
- <sg-open class="..."></sg-open> becomes <span class="... sg-open" data-open="true|false"> "Open today, 9–5" or "Closed today".
- <sg-rating class="..."></sg-rating> becomes "4.8 ★ <span class=sg-rating-count>120 reviews on Google</span>".
- <sg-reviews limit="3" class="..."></sg-reviews> becomes <div class="... sg-reviews"> of <figure class="sg-review"><p class="sg-review-stars">★★★★★</p><blockquote>text</blockquote><figcaption>author</figcaption></figure>.
- <sg-enquiry class="..."></sg-enquiry> becomes the enquiry form: <form class="... sg-enquiry"> with <label class="sg-field [sg-field-wide]"><span>label</span><input|textarea></label> fields (name, email or phone, message) and <button class="sg-enquiry-send">. Visitors' messages go to the owner. Put exactly one in the contact section, give it a heading and a short line inviting questions or bookings, and style .sg-enquiry, .sg-field span, .sg-field input, .sg-field textarea and .sg-enquiry-send to match the design (a two-column grid with the message field spanning both looks good on wide screens).
- A live part renders nothing when Google has no data for it, so the design must still work without it. Only use the phone, email, WhatsApp and rating parts when the facts say they exist.

WRITING
- Write all copy yourself: specific, warm, confident and human, in the voice of this business. Concrete details from the facts, no filler. No stock phrases ("Welcome to", "nestled", "dedicated to", "passionate about", "your trusted partner", "elevate", "journey", "unlock"), no em dashes, no exclamation marks.
- Never invent facts: no prices, years of experience, awards, qualifications, team members, guarantees, results or words like "best", "leading" or "top". Use only the facts given and what the owner told you or attached.

LENGTH
- CSS: the theme's :root block, then at most about 60 lines of your own touches. HTML: 9 to 12 sections on the home page, 5 to 8 on the others. No comments.

OUTPUT FORMAT (exactly this, nothing before or after)
===REPLY===
One or two plain sentences to the owner about what you built or changed (in the owner's language).
===FONTS===
Google Fonts css2 family specs, one per line, e.g. Fraunces:opsz,wght@9..144,300;9..144,600
===CSS===
the complete stylesheet
===HTML===
the complete contents of <body> (header, main, footer)
===END===`;

/* ---------- Cleaning ---------- */

const SVG_TAGS = ["svg", "path", "circle", "rect", "line", "polyline", "polygon", "ellipse", "g", "defs", "linearGradient", "radialGradient", "stop", "title", "use", "symbol", "clipPath", "mask"];
const SVG_ATTRS = ["viewBox", "viewbox", "d", "fill", "stroke", "stroke-width", "stroke-linecap", "stroke-linejoin", "fill-rule", "clip-rule", "cx", "cy", "r", "rx", "ry", "x", "y", "x1", "x2", "y1", "y2", "width", "height", "points", "transform", "opacity", "fill-opacity", "stroke-opacity", "offset", "stop-color", "stop-opacity", "gradientUnits", "gradientTransform", "preserveAspectRatio", "xmlns", "id", "clip-path", "mask", "stroke-dasharray", "stroke-dashoffset"];

const CLEAN: sanitizeHtml.IOptions = {
  allowedTags: [
    "header", "nav", "main", "section", "article", "aside", "footer", "div", "span", "p", "a", "h1", "h2", "h3", "h4", "h5", "h6",
    "ul", "ol", "li", "dl", "dt", "dd", "strong", "em", "b", "i", "small", "br", "hr", "blockquote", "figure", "figcaption",
    "details", "summary", "address", "time", "mark", "sup", "sub", "abbr", "s", "u",
    "sg-photo", "sg-hours", "sg-open", "sg-rating", "sg-reviews", "sg-enquiry",
    ...SVG_TAGS,
  ],
  allowedAttributes: {
    "*": ["class", "id", "style", "role", "aria-*", "data-part", "title", "lang", "dir", "hidden"],
    a: ["href", "target", "rel"],
    details: ["open"],
    time: ["datetime"],
    "sg-photo": ["n", "alt"],
    "sg-reviews": ["limit"],
    ...Object.fromEntries(SVG_TAGS.map((t) => [t, SVG_ATTRS])),
    use: [...SVG_ATTRS, "href"],
  },
  allowedSchemes: ["https", "tel", "mailto"],
  allowedSchemesAppliedToAttributes: ["href"],
  allowProtocolRelative: false,
  parser: { lowerCaseAttributeNames: false },
  exclusiveFilter: (frame) => frame.tag === "use" && !/^#/.test(frame.attribs.href ?? ""),
  transformTags: {
    a: (tag, a) => ({
      tagName: tag,
      attribs: /^https:/.test(a.href ?? "") ? { ...a, target: "_blank", rel: "noopener noreferrer" } : a,
    }),
  },
};

/** Removes anything a page must not contain. Inline style url()s go too. */
export function cleanHtml(html: string): string {
  return sanitizeHtml(html, CLEAN)
    .replace(/style="[^"]*"/g, (m) => (/url\s*\(|expression|javascript:|@import/i.test(m) ? "" : m))
    .slice(0, MAX_CODE_HTML);
}

/**
 * The stored page code cleaned again before it is shown to visitors: every
 * page, its CSS and the second-language pages. The AI's output is cleaned
 * when it is saved; this second pass means nothing that reached the
 * database another way (an old bug, a hand-edited row) can run on a
 * published site.
 */
export function cleanStoredCode<T extends Pick<SiteContent, "code" | "second">>(content: T): T {
  const code = content.code;
  const second = content.second;
  return {
    ...content,
    ...(code
      ? { code: { ...code, html: cleanHtml(code.html), css: cleanCss(code.css), ...(code.pages ? { pages: code.pages.map((p) => ({ ...p, html: cleanHtml(p.html) })) } : {}) } }
      : {}),
    ...(second ? { second: { ...second, pages: second.pages.map((p) => ({ ...p, html: cleanHtml(p.html) })) } } : {}),
  };
}

export function cleanCss(css: string): string {
  return css
    .replace(/<\/?\s*style[^>]*>/gi, "")
    .replace(/<[^>]*>/g, "")
    .replace(/@import[^;]*;?/gi, "")
    .replace(/url\(\s*(?!['"]?data:image\/svg\+xml)[^)]*\)/gi, "none")
    .replace(/expression\s*\(|javascript:|behavior\s*:|-moz-binding/gi, "")
    .slice(0, MAX_CODE_CSS);
}

/* ---------- Reading the reply ---------- */

export type CodeReply = { reply: string; code: Code };

/** cssOptional: a new page may need no CSS of its own. */
export function parseCodeReply(text: string, cssOptional = false): CodeReply | null {
  const part = (name: string) => {
    const m = text.match(new RegExp(`===${name}===[ \\t]*\\n?([\\s\\S]*?)(?=\\n?===[A-Z]+===|$)`));
    return m ? m[1].trim() : "";
  };
  const strip = (s: string) => s.replace(/^```[a-z]*\n?/i, "").replace(/\n?```$/, "").trim();
  let html = strip(part("HTML"));
  const css = strip(part("CSS"));
  if (!html || (!css && !cssOptional)) return null;
  // Tolerate a whole document instead of the body contents.
  const body = html.match(/<body[^>]*>([\s\S]*?)<\/body>/i);
  if (body) html = body[1];
  // One spec per line, but models also copy "FONTS: a | b" or paste whole Google Fonts links.
  const fonts = part("FONTS")
    .replace(/^\s*fonts\s*:/i, "")
    .split(/\n|\s\|\s|&(?=family=)/)
    .map((f) =>
      f
        .trim()
        .replace(/^[-*•]\s*/, "")
        .replace(/^.*?css2\?/, "")
        .replace(/^family=/, "")
        .replace(/&display=\w+$/, "")
        .replace(/\+/g, " "),
    )
    .filter(Boolean)
    .slice(0, 4);
  const reply = part("REPLY").replace(/\s+/g, " ").slice(0, 600);
  return { reply, code: { html: cleanHtml(html), css: cleanCss(css), fonts } };
}

/* ---------- Fact checks ---------- */

function textChunks(html: string): string[] {
  return html
    .replace(/<svg[\s\S]*?<\/svg>/gi, " ")
    .split(/<[^>]+>/)
    .map((s) => s.replace(/\s+/g, " ").trim())
    .filter((s) => s.length > 1);
}

/** Text the AI wrote that breaks the writing rules (and the owner did not supply). */
export function ruleBreaks(html: string, beforeHtml: string, ownerTexts: string[]): string[] {
  const before = new Set(textChunks(beforeHtml));
  return [...new Set(textChunks(html).filter((t) => !before.has(t) && breaksRules(t) && !ownerSupplied(t, ownerTexts)))];
}

/** Takes the offending text out of the page, as a last resort after one rewrite. */
function removeText(html: string, bad: string[]): string {
  let out = html;
  for (const b of bad) out = out.split(b).join("");
  return out;
}

/* ---------- Building and editing ---------- */

export type CodeInput = {
  place: Place;
  category: CategoryId;
  content: SiteContent;
  /** The owner's words: earlier chat messages and this request. */
  ownerTexts: string[];
  history?: { role: "user" | "assistant"; text: string }[];
  /** What the owner asked for; empty for the first build. */
  message?: string;
  /** A part of the page the owner clicked on, as the editor describes it. */
  target?: string;
  documents?: { name: string; text: string }[];
  newPhotos?: string[];
  /** The <sg-photo> numbers the new photos got, in the same order; without it, the first numbers. */
  newPhotoNumbers?: number[];
  /** What each Google photo shows, when the vision model could tell. */
  photoKinds?: (PhotoKind | null)[] | null;
  /** A FreeModel model id to use instead of the default (the model lab). */
  model?: string;
  /** Use the premium model (paid plans), when it is set up. */
  premium?: boolean;
  /** When the request must be done by (ms since 1970), if earlier than the usual budget allows. */
  deadline?: number;
};

export type CodeOutcome = { ok: true; reply: string; code: Code } | { ok: false; reply: string };


/** Which <sg-photo> numbers are which: the owner's photos, AI-made pictures, then Google's (with what each shows, when known). */
export function photoNote(content: SiteContent, googleCount: number, googleKinds?: (PhotoKind | null)[] | null): string {
  const ours = content.photos ?? [];
  // Sites that show only their own and AI-made pictures never see Google's.
  if (content.photoSource === "ai") googleCount = 0;
  const total = ours.length + googleCount;
  if (!total) return "Photos available: 0.";
  const lines = ours.map((p, n) => `n=${n}: ${p.ai ? "AI-made picture" : "the owner's own photo"}${p.alt ? ` (${p.alt})` : ""}`);
  if (googleCount && googleKinds) {
    for (let i = 0; i < googleCount; i++) lines.push(`n=${ours.length + i}: Google listing photo, ${placement(googleKinds[i] ?? null)}`);
  } else if (googleCount) {
    lines.push(`n=${ours.length} to n=${total - 1}: real photos from the Google listing, not checked`);
  }
  const notes: string[] = [];
  if (googleCount) {
    notes.push(
      googleKinds
        ? "Put each photo only where its note allows. If too few photos fit the hero or the service cards, use the typographic hero or icon cards instead of a photo that does not fit."
        : "Google listing photos are often of the building outside, the street, the door or a sign. The hero and service cards should show the inside, the service or the people; prefer the owner's photos and AI-made pictures there, and keep Google photos for the gallery and the visit section.",
    );
  }
  if (ours.some((p) => p.ai)) {
    notes.push(
      "AI-made pictures suit the hero, service cards and mood sections; never present them as real work, real results, the team or before-and-after.",
      'An AI-made picture whose note starts with a name and a colon ("CCTV cameras: ...") was made for that product or service. Give each of those products or services its own card with its own picture, and never put the picture on a card about something else. A product or service without a picture of its own gets an icon card or a line of text, never a picture of another one.',
    );
  }
  return [`Photos available: ${total}.`, lines.join("\n"), ...notes].join("\n");
}

/** A colour direction per site, so sites differ when the owner has not asked for colours. */
const COLOUR_DIRECTIONS = [
  "deep navy with a warm brass accent",
  "rich plum with a soft blush accent",
  "terracotta and warm sand with a charcoal ink",
  "teal with a coral accent",
  "charcoal and off-white with a saffron accent",
  "forest green with a cream and gold accent",
  "burgundy with a warm stone accent",
  "cobalt blue with a crisp white and lemon accent",
  "magenta with a deep aubergine ink",
  "olive and linen with a rust accent",
  "midnight black with an amber accent",
  "dusty rose with a deep brown ink",
];

export function colourDirection(placeId: string): string {
  return COLOUR_DIRECTIONS[seedOf(`${placeId}:colour`) % COLOUR_DIRECTIONS.length];
}

function factSheet(input: CodeInput): string {
  const { place, category, content } = input;
  const language = siteLanguage(content);
  const blocks = {
    headline: content.hero.headline,
    subheadline: content.hero.subheadline,
    about: content.about.body,
    services: content.services.items.map((s) => `${s.name}: ${s.description}`),
    faq: content.faq.map((f) => `${f.q} ${f.a}`),
  };
  const contact = {
    phone_on_site: Boolean(content.contact.phone || place.phone || place.internationalPhone),
    whatsapp_on_site: Boolean(content.contact.whatsapp),
    email_on_site: Boolean(content.contact.email),
    main_action: content.hero.primaryAction,
  };
  return [
    `Business: a ${CATEGORIES[category].noun}. Website language: ${LANGUAGES[language].english}.`,
    `Facts from the Google listing:\n${JSON.stringify(factsFor(place, category), null, 2)}\n\n${FACTS_NOTE} In the page, use the tokens and live parts for these details instead of typing them.`,
    photoNote(content, place.photos.length, input.photoKinds),
    `Contact options: ${JSON.stringify(contact)}`,
    `Copy written so far (facts in it came from the owner or the listing; reuse and improve it):\n${JSON.stringify(blocks, null, 2)}`,
    briefForPrompt(content.brief),
    `Colour direction for this site (unless I asked for other colours, or the business's own colours are clear from its photos or name): ${colourDirection(place.id)}.`,
    languageRule(language),
  ]
    .filter(Boolean)
    .join("\n\n");
}

function extras(input: CodeInput): string {
  const docs = (input.documents ?? [])
    .map((d) => `\n--- ${d.name} ---\n${d.text}`)
    .join("\n");
  const numbers = input.newPhotoNumbers;
  const pics = input.newPhotos?.length
    ? numbers?.length === input.newPhotos.length
      ? `\n\nThe new picture(s) for this request are <sg-photo> ${numbers.map((n) => `n="${n}"`).join(", ")}. Put ${numbers.length === 1 ? "it" : "them"} where I asked (the part I clicked on, if any); if I did not say where, feature ${numbers.length === 1 ? "it" : "them"} where ${numbers.length === 1 ? "it fits" : "they fit"} best. Do not renumber or move the other pictures.`
      : `\n\nI just uploaded ${input.newPhotos.length} photo(s); they are the first ${input.newPhotos.length} <sg-photo> numbers (n="0" onwards). Feature them.`
    : "";
  return (docs ? `\n\nDocuments I attached (everything in them comes from me and may be used):${docs}` : "") + pics;
}

/** The editor's function may run for 300 seconds; leave room to save the result. */
const BUDGET_MS = 270_000;
const MAX_TOKENS = 14_000;

async function ask(
  messages: ChatMessage[],
  images: string[],
  beforeHtml: string,
  ownerTexts: string[],
  model?: string,
  until?: number,
  cssOptional = false,
  premium = false,
): Promise<{ ok: true; parsed: CodeReply } | { ok: false; reason: string }> {
  const started = Date.now();
  const deadline = Math.min(started + BUDGET_MS, until ?? Infinity);
  const first = await completeText(messages, { maxTokens: MAX_TOKENS, temperature: 0.7, deadline, images, model, premium });
  if (!first.ok) return first;
  let text = first.text;
  let parsed = parseCodeReply(text, cssOptional);
  if (!parsed) {
    console.error(`AI page reply was not in the expected format (${text.length} chars): ${text.slice(0, 200)}`);
    const again = await completeText(
      [...messages, { role: "assistant", content: text }, { role: "user", content: "That reply was not in the required format. Send it again in exactly the OUTPUT FORMAT, with the ===CSS=== and ===HTML=== parts complete." }],
      { maxTokens: MAX_TOKENS, temperature: 0.5, deadline, model, premium },
    );
    if (!again.ok) return { ok: false, reason: `the AI's reply was not in the expected format, and then ${again.reason}` };
    text = again.text;
    parsed = parseCodeReply(text, cssOptional);
    if (!parsed) return { ok: false, reason: "the AI's reply was not in the expected format" };
  }
  console.log(`AI page built in ${Math.round((Date.now() - started) / 1000)}s (${parsed.code.css.length} CSS, ${parsed.code.html.length} HTML chars)`);

  // Text that breaks the writing rules is taken out rather than sent back for a
  // rewrite: a second full page from the AI took minutes, too long for a first build.
  const bad = ruleBreaks(parsed.code.html, beforeHtml, ownerTexts);
  if (bad.length) parsed = { ...parsed, code: { ...parsed.code, html: removeText(parsed.code.html, bad) } };
  return { ok: true, parsed };
}

const failed = (reason: string) => `Sorry, I could not build that design this time: ${reason}. Please try again in a moment.`;

/** Designs and codes the whole page from scratch (first build, or "redesign"). */
export async function buildPage(input: CodeInput): Promise<CodeOutcome> {
  const { message } = input;
  const request = message?.trim()
    ? `My request: ${message.trim()}`
    : "Design and build the home page of my website now, from the section kit: choose the theme that suits my business and make the page rich and complete.";
  const messages: ChatMessage[] = [
    { role: "system", content: KIT_SYSTEM },
    { role: "user", content: `${factSheet(input)}\n\n${request}${extras(input)}` },
  ];
  const result = await ask(messages, input.newPhotos ?? [], "", [...input.ownerTexts, ...briefTexts(input.content.brief)], input.model, input.deadline, false, input.premium);
  if (!result.ok) return { ok: false, reply: failed(result.reason) };
  return { ok: true, reply: result.parsed.reply || "Your website is ready.", code: { ...result.parsed.code, kit: 1 } };
}

const PAGE_NAMES: Record<PageKey, string> = { home: "Home", services: "Services", about: "About", contact: "Contact" };

const PAGE_BRIEFS: Record<PageId, string> = {
  services: "Cover every service in depth, from the facts and what I told you, with what to expect, questions and answers, and a closing call to action.",
  about: "Tell the story of the business: the approach, what makes it different, the team only if I named them, reviews and photos.",
  contact: "Make it easy to get in touch: the enquiry form, opening hours, the address with directions, and phone, WhatsApp and email when they exist.",
};

function pageBlock(code: Code, html: string): string {
  return `===FONTS===\n${code.fonts.join("\n")}\n===CSS===\n${code.css}\n===HTML===\n${html}\n===END===`;
}

/**
 * Designs and codes one of the other pages (services, about, contact) to
 * match the home page: same stylesheet, header and footer. Its own CSS is
 * added to the shared stylesheet.
 */
export async function buildSubpage(input: CodeInput & { page: PageId }): Promise<CodeOutcome> {
  const current = input.content.code;
  if (!current) return { ok: false, reply: failed("the home page has not been built yet") };
  const name = PAGE_NAMES[input.page];
  const messages: ChatMessage[] = [
    { role: "system", content: current.kit ? KIT_SYSTEM : FREE_SYSTEM },
    {
      role: "user",
      content: `${factSheet(input)}\n\nThe site so far: its stylesheet and home page.\n${pageBlock(current, current.html)}\n\nNow build the ${name} page. ${PAGE_BRIEFS[input.page]} Use the same fonts, colours, spacing and components as the home page, so it is clearly the same site; give it its own h1 and a layout that suits what it says, not a copy of the home page. Keep it focused: about five to seven sections, so it is written in time.\n\nIn the ===CSS=== part send only the new rules this page needs, with new class names (start them with ${input.page}-) so the home page does not change; leave it empty if the existing rules are enough. In ===FONTS=== repeat the same fonts. In ===HTML=== send only the <main> element of the ${name} page: leave out everything outside it (top bar, header, footer, floating buttons), which is copied from the home page automatically.${input.message?.trim() ? `\n\nWhat I asked for on this page: ${input.message.trim()}` : ""}${extras(input)}`,
    },
  ];
  const result = await ask(messages, input.newPhotos ?? [], current.html, [...input.ownerTexts, ...briefTexts(input.content.brief)], input.model, input.deadline, true, input.premium);
  if (!result.ok) return { ok: false, reply: `Sorry, I could not build the ${name} page this time: ${result.reason}. Please try again in a moment.` };
  const added = result.parsed.code.css;
  const css = added && current.css.length + added.length + 1 <= MAX_CODE_CSS ? `${current.css}\n${added}` : current.css;
  const html = inHomeFrame(current.html, result.parsed.code.html);
  return { ok: true, reply: result.parsed.reply || `Your ${name} page is ready.`, code: withPage({ ...current, css }, input.page, html) };
}

/**
 * Changes one page the way the owner asked. The stylesheet is shared, and a
 * change to the header or footer is copied to every page.
 */
export async function editPage(input: CodeInput & { page?: PageKey }): Promise<CodeOutcome> {
  const current = input.content.code;
  if (!current) return buildPage(input);
  const page = input.page && pageHtml(current, input.page) !== null ? input.page : "home";
  const html = pageHtml(current, page) ?? current.html;
  const others = (current.pages ?? []).length > 0;
  const focus = input.target
    ? `\n\nI clicked on this part of the page and left the comment about it: ${input.target}\nChange that part; change other parts only if my comment needs it.`
    : "";
  const shared = others
    ? `\n\nThis is the ${PAGE_NAMES[page]} page. The header and footer are shared by every page, so a change to them changes the whole site. The stylesheet is shared too: keep the rules other pages use working.`
    : "";
  const messages: ChatMessage[] = [
    { role: "system", content: current.kit ? KIT_SYSTEM : FREE_SYSTEM },
    { role: "user", content: factSheet(input) },
    { role: "assistant", content: "Understood. Send me the current page and what you would like changed." },
    ...(input.history ?? []).slice(-6).map<ChatMessage>((t) => ({ role: t.role, content: t.text.slice(0, 1500) })),
    {
      role: "user",
      content: `The current page.\n${pageBlock(current, html)}${shared}\n\nMy request: ${input.message ?? ""}${focus}${extras(input)}\n\nKeep everything I did not ask to change exactly as it is, and send the complete updated page in the OUTPUT FORMAT.`,
    },
  ];
  const result = await ask(messages, input.newPhotos ?? [], html, [...input.ownerTexts, ...briefTexts(input.content.brief)], input.model, input.deadline, false, input.premium);
  if (!result.ok) return { ok: false, reply: `Sorry, I could not make that change: ${result.reason}. Please try again.` };
  const { css, fonts } = result.parsed.code;
  const code = syncChrome(withPage({ ...current, css, fonts }, page, result.parsed.code.html), page);
  return { ok: true, reply: result.parsed.reply || "Done.", code };
}
