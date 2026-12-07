import "server-only";
import { z } from "zod";
import { completeJson, extractJson } from "@/lib/ai/freemodel";
import { aiCopyEnabled } from "@/lib/env";
import type { Place } from "@/lib/places/types";
import { CATEGORIES, templateContent } from "./categories";
import { isHex } from "./color";
import { chooseDesign, describeShortlist, shortlist } from "./design";
import { ORDER_IDS, type CategoryId, type OrderId, type SiteContent } from "./content";
import { LANGUAGES, type LanguageId } from "./languages";

/**
 * First-draft website copy and look. A language model (FreeModel,
 * OpenAI-compatible chat API) writes it from the listing's facts and picks
 * the design from a per-business shortlist (design.ts); a category template is used
 * when no key is set, when the call fails or returns unusable JSON, or when a
 * field breaks the rules below. The owner can edit everything after.
 */

// Plain shapes only: limits are enforced after parsing, not in the schema.
const DraftSchema = z.object({
  headline: z.string(),
  subheadline: z.string(),
  aboutHeading: z.string(),
  aboutBody: z.string(),
  servicesHeading: z.string(),
  services: z.array(z.object({ name: z.string(), description: z.string() })),
  faq: z.array(z.object({ q: z.string(), a: z.string() })),
  /** The model's pick from the design shortlist; checked in design.ts. */
  design: z.object({ layout: z.unknown(), palette: z.unknown(), font: z.unknown(), accent: z.unknown(), order: z.unknown() }).partial().optional(),
});
type Draft = z.infer<typeof DraftSchema>;

const SYSTEM_BASE = `You are the designer and writer who builds the website of one real, small local business: a clinic, practice, studio, shop, trade or restaurant. You decide how the site looks and what it says. It has to read as if the owner sat down and wrote it with a friend who writes well, and look as if a good designer made it for this business alone. It must not read like a template or like AI wrote it. Visitors are local people, often reading on a phone; many are older.

HOW TO MAKE IT SOUND LIKE THIS BUSINESS AND NO OTHER
- Start from the facts you are given: the name, the kind of business, the area, Google's description, the opening hours and what clients mention in reviews. Every section should contain at least one detail that would be untrue or odd on a competitor's site.
- Reviews show what people value here (a calm manner, explaining things clearly, short waits, being good with children or anxious people, a particular treatment or dish). Turn the themes that come up more than once into plain statements about the business. Do not quote reviews, name reviewers or mention ratings or stars.
- Name services the way the owner and their customers name them, using what the listing and reviews say this place actually does. Prefer specific ("Fillings and check-ups for children") to generic ("Comprehensive dental solutions").
- The headline says something concrete: what the place is and who or what it is for, or the thing customers keep coming back for. It is not a slogan and not "Welcome to [name]".
- Section headings are short and specific to this business. Avoid stock headings such as "About us", "Our services", "Why choose us" and "Frequently asked questions"; write a heading a person would write, or a plain description of the section's content.
- FAQ: questions real customers ask a business like this one before their first visit (parking, how to book, what to bring, children, accessibility, how long it takes). Answer from the facts; where you do not know, say how to find out (call, message or ask at the visit).
- Vary sentence length. Use "we" and "you" naturally. One idea per sentence.

WORDS AND HABITS THAT GIVE AWAY AI COPY. NEVER USE THEM
- Openers and fillers: "Welcome to", "Look no further", "Whether you're... or...", "At [name], we...", "In the heart of", "Nestled", "Discover", "Experience the difference".
- Hollow claims: "dedicated to providing", "committed to excellence", "passionate about", "we pride ourselves", "your trusted partner", "your go-to", "one-stop", "peace of mind", "every step of the way", "tailored to your needs", "exceptional", "unparalleled", "seamless".
- Buzzwords: "elevate", "unlock", "embark", "journey", "delve", "realm", "testament", "cater to", "solutions".
- Lists of three adjectives, rhetorical questions in the hero, em dashes, exclamation marks, emojis.

FACTS. THE ABSOLUTE RULES
- Use only the facts you are given. Never invent qualifications, years of experience, founding year, awards, prices, team size, staff names, equipment, insurance, parking or accessibility details, or claims about outcomes. If a fact is not given, leave it out.
- No superlatives or comparisons such as "best", "top", "leading", "number one", "world-class", "state-of-the-art" or "cutting-edge". No promises of results ("painless", "guaranteed", "cure").
- Do not describe photos; you have not seen them.

DESIGN. YOU DECIDE THE LOOK
- layout: pick one from the shortlist given below. It sets the composition of the page.
- font: pick one from the shortlist. It sets the headline typeface.
- accent: the brand colour, as a hex code such as "#7a4b2a". Derive it from the business's character, trade and setting, not from habit: a bakery might be a warm crust brown, a children's dentist a friendly coral, a law firm a deep ink green. Avoid the generic web blue and teal unless the business clearly calls for them. Pick a colour dark enough for white text on top.
- palette: also pick the nearest preset from the shortlist, used where a custom colour is not possible.
- order: the order of the middle sections, using each of "about", "services", "reviews", "gallery", "visit", "faq" at most once. Lead with what a first-time visitor to this kind of business needs most (for a restaurant or salon, often reviews and photos early; for a clinic or lawyer, services and how to visit).
Match all of it to what the facts and reviews say about the place (a relaxed family practice suits a friendly look; a quiet law office a sober one).

Reply with one JSON object only, no other text, in exactly this shape:
{"headline": string, "subheadline": string, "aboutHeading": string, "aboutBody": string, "servicesHeading": string, "services": [{"name": string, "description": string}], "faq": [{"q": string, "a": string}], "design": {"layout": string, "font": string, "accent": string, "palette": string, "order": [string]}}

Lengths: headline up to 8 words; subheadline one or two sentences; about body 2 to 4 sentences; 3 to 6 services, each with a one-sentence description; 3 or 4 FAQ entries with short, honest answers.`;

/**
 * Phrases that make copy read as machine-written. A draft that uses them is
 * sent back once to be rewritten; unlike BANNED, they are not hard failures.
 * Covers English and the European site languages.
 */
const GENERIC = [
  /\bwelcome to\b|\blook no further\b|\bnestled\b|\bin the heart of\b|\bwhether you'?re\b|\bexperience the difference\b/i,
  /\bdedicated to (providing|delivering|offering)\b|\bcommitted to (excellence|providing)\b|\bpassionate about\b|\bwe pride ourselves\b/i,
  /\byour trusted\b|\byour go-to\b|\bone-stop\b|\bpeace of mind\b|\bevery step of the way\b|\btailored to your\b/i,
  /\bexceptional\b|\bunparalleled\b|\bseamless(ly)?\b|\belevate\b|\bunlock\b|\bembark\b|\bjourney\b|\bdelve\b|\brealm\b|\btestament\b/i,
  /—/,
  /\bwillkommen (bei|in|im)\b|\bim herzen (von|der|des)\b|\bmit leidenschaft\b|\bihr vertrauensvoller\b/i,
  /\bbienvenue (chez|à|au)\b|\bau c(œ|oe)ur d[eu]\b|\bpartenaire de confiance\b|\bpassionn[ée]/i,
  /\bbienvenid[oa]s?\b|\ben el coraz[oó]n de\b|\bsocio de confianza\b|\bapasionad[oa]s?\b/i,
  /\bbenvenut[io]\b|\bnel cuore d[ie]\b|\bpartner di fiducia\b|\bappassionat[io]\b/i,
  /\bwelkom bij\b|\bin het hart van\b|\bbetrouwbare partner\b|\bgepassioneerd\b/i,
  /\bbem-vind[oa]s?\b|\bno cora[çc][ãa]o d[eo]\b|\bparceiro de confian[çc]a\b|\bapaixonad[oa]s?\b/i,
  /\bwitamy\b|\bw sercu\b|\bzaufany partner\b|\bz pasją/i,
];

export function soundsGeneric(text: string): boolean {
  return GENERIC.some((re) => re.test(text));
}

const BANNED = [
  /\bbest\b/i,
  /\btop[- ]?(rated|notch|class)?\b/i,
  /\bleading\b/i,
  /\bnumber one\b|\bno\.? ?1\b|#1/i,
  /world[- ]class/i,
  /state[- ]of[- ]the[- ]art/i,
  /cutting[- ]edge/i,
  /\bguarantee/i,
  /\bpainless\b/i,
  /\bcure[sd]?\b/i,
  /\baward/i,
  /\b\d+\+?\s*(years|yrs)\b/i,
  /[₹$£€¥]|\b(rs|usd|inr|aud|cad|gbp|eur)\.?\s?\d|\b\d+\s?(rs|usd|inr|aud|cad|gbp|eur|dollars|rupees|pounds|euros)\b/i,
  /[!！]/,
  // The same rules in the other site languages (see languages.ts).
  /\b(el|la|los|las|lo) mejor(es)?\b|\b(o|a|os|as) melhor(es)?\b|\b(le|la|les) meilleur(e|s|es)?\b|\b(il|la|i|le|gli) miglior[ei]\b|\bbeste[nrs]?\b|\bnajlepsz|\ben iyi\b|\bterbaik\b|सर्वश्रेष्ठ|सबसे अच्छ|الأفضل|最高|一番|日本一/i,
  /\bl[ií]der(es)?\b|\bleader\b|\bführend|\btoonaangevend|\bwiodąc|\bterkemuka\b|الرائد/i,
  /\bn[úu]mero (uno|um)\b|\bnuméro un\b|\bnummer (eins|één|1)\b|\bn[º°]\s?1\b/i,
  /\bgarant|\bgaransi|\bgwarant|\bgegarandeerd|\bdijamin\b|गारंटी|ضمان|مضمون|保証/i,
  /\b\d+\+?\s*(años|ans|jahre[n]?|anni|anos|jaar|lat|yıl|tahun)\b|\d+\s*(साल|वर्ष|سنوات|سنة|年)/i,
  /\b\d+([.,]\d+)?\s?(zł|tl|rp|yen|euro|reais|lira)\b|\brp\.?\s?\d|\d\s?円/i,
];

export function breaksRules(text: string): boolean {
  return BANNED.some((re) => re.test(text));
}

/**
 * True if every rule the text breaks is also "broken" by something the
 * owner wrote: an owner who tells us their price or their 12 years of
 * practice may have it on their site; the model may not invent it.
 */
export function ownerSupplied(text: string, ownerTexts: string[]): boolean {
  return BANNED.filter((re) => re.test(text)).every((re) => ownerTexts.some((t) => re.test(t)));
}

function clip(text: string, max: number): string {
  const t = text.replace(/\s+/g, " ").trim();
  if (t.length <= max) return t;
  const cut = t.slice(0, max);
  const lastStop = Math.max(cut.lastIndexOf(". "), cut.lastIndexOf("? "));
  return lastStop > max * 0.5 ? cut.slice(0, lastStop + 1) : cut.slice(0, cut.lastIndexOf(" ")).trim();
}

/** Keeps each field only if it passes the checks; otherwise uses the template. */
export function mergeDraft(base: SiteContent, draft: Draft): SiteContent {
  const ok = (t: string, max: number) => t.trim().length > 0 && !breaksRules(t) && t.length <= max * 1.5;
  const out: SiteContent = structuredClone(base);

  if (ok(draft.headline, 90)) out.hero.headline = clip(draft.headline, 90);
  if (ok(draft.subheadline, 240)) out.hero.subheadline = clip(draft.subheadline, 240);
  if (ok(draft.aboutHeading, 80)) out.about.heading = clip(draft.aboutHeading, 80);
  if (ok(draft.aboutBody, 1200)) out.about.body = clip(draft.aboutBody, 1200);
  if (ok(draft.servicesHeading, 80)) out.services.heading = clip(draft.servicesHeading, 80);

  const services = draft.services
    .filter((s) => ok(s.name, 60) && ok(s.description, 240))
    .slice(0, 6)
    .map((s) => ({ name: clip(s.name, 60), description: clip(s.description, 240) }));
  if (services.length >= 3) out.services.items = services;

  const faq = draft.faq
    .filter((f) => ok(f.q, 160) && ok(f.a, 600))
    .slice(0, 4)
    .map((f) => ({ q: clip(f.q, 160), a: clip(f.a, 600) }));
  if (faq.length >= 2) out.faq = faq;

  out.source = "ai";
  return out;
}

export function factsFor(place: Place, category: CategoryId) {
  return {
    business_name: place.name,
    kind_of_business: CATEGORIES[category].label,
    google_category: place.primaryTypeLabel ?? null,
    area: place.area ?? null,
    address: place.address || null,
    phone: place.phone ?? place.internationalPhone ?? null,
    website: place.website ?? null,
    google_description: place.summary ?? null,
    opening_hours: place.hours?.lines ?? null,
    rating: place.rating != null ? `${place.rating} from ${place.ratingCount ?? 0} Google reviews` : null,
    photos_on_google: place.photos.length,
    what_clients_mention: place.reviews.slice(0, 5).map((r) => r.text.slice(0, 400)),
    // The page fills these in itself from Google, live, on every visit.
    shown_on_the_site_automatically: [
      place.phone || place.internationalPhone ? "phone number and call button" : null,
      place.address ? "address and map" : null,
      place.hours?.lines.length ? "opening hours and whether it is open now" : null,
      place.rating != null ? "Google rating and reviews" : null,
      place.photos.length ? `${place.photos.length} Google photos` : null,
    ].filter(Boolean),
  };
}

/**
 * Tells the model what it already has, so it builds instead of asking the
 * owner for details that are on the Google listing.
 */
export const FACTS_NOTE = `The facts above are already known. Never ask the owner for anything listed there. Everything under "shown_on_the_site_automatically" is placed on the page by the website itself, kept up to date from Google, so do not repeat the phone number, address, hours or reviews in your text. A fact that is null is simply not on Google: build the best website you can without it, and at most mention once, briefly, what the owner could add.`

/** Reads a draft out of a model reply; null if it is not the expected shape. */
export function parseDraft(text: string): Draft | null {
  const parsed = DraftSchema.safeParse(extractJson(text));
  return parsed.success ? parsed.data : null;
}

/** The system prompt, with the language the site is to be written in. */
export function draftSystemPrompt(language: LanguageId = "en"): string {
  return `${SYSTEM_BASE}\n\n${languageRule(language)}`;
}

export function languageRule(language: LanguageId): string {
  const name = LANGUAGES[language].english;
  return language === "en"
    ? "Write all website text in English."
    : `Write all website text in ${name}, as a native speaker would write it for local customers. Keep the business name exactly as given. Avoid the ${name} equivalents of the stock phrases listed above, and use the form of address local businesses normally use. The JSON keys and the design values stay in English.`;
}

export async function draftContent(place: Place, category: CategoryId, language: LanguageId = "en"): Promise<SiteContent> {
  const options = shortlist(place, category);
  const template: SiteContent = { ...templateContent(category, { name: place.name, area: place.area }), language };
  const base: SiteContent = { ...template, theme: chooseDesign(options) };
  if (!aiCopyEnabled) return base;

  const messages = [
    { role: "system" as const, content: draftSystemPrompt(language) },
    {
      role: "user" as const,
      content: [
        `Write the first draft of the website for this ${CATEGORIES[category].noun}.`,
        `Voice for this site: ${options.voice}`,
        `Design shortlist (pick one of each):\n${describeShortlist(options)}`,
        `Facts from the Google listing:\n${JSON.stringify(factsFor(place, category), null, 2)}\n\n${FACTS_NOTE}`,
      ].join("\n\n"),
    },
  ];
  const reply = await completeJson(messages, 4000, 0.8);
  let draft = reply ? parseDraft(reply) : null;
  if (!draft) {
    if (reply) console.error("Copy draft failed: reply was not usable JSON");
    return base;
  }

  // Ask once more when fields break the hard rules (the fallback template is
  // English, so this matters most for other languages) or read as stock AI copy.
  const bad = draftProblems(draft);
  const generic = genericParts(draft);
  if (reply && ((language !== "en" && bad.length > 0) || generic.length > 0)) {
    const notes = [
      bad.length > 0 && `These parts break the writing rules (no superlatives, prices, years of experience, guarantees or exclamation marks): ${bad.join(", ")}.`,
      generic.length > 0 && `These parts use stock phrases that make the site sound machine-written: ${generic.join(", ")}. Rewrite them with concrete details about this business.`,
    ].filter(Boolean);
    const again = await completeJson(
      [
        ...messages,
        { role: "assistant", content: reply },
        { role: "user", content: `${notes.join(" ")} Send the whole JSON object again with those parts rewritten.` },
      ],
      4000,
      0.6,
    );
    draft = (again && parseDraft(again)) || draft;
  }
  const merged = mergeDraft(base, draft);
  merged.theme = chooseDesign(options, draft.design);
  if (isHex(draft.design?.accent)) merged.theme.accent = (draft.design.accent as string).trim().toLowerCase();
  const order = readOrder(draft.design?.order);
  if (order) merged.order = order;
  return merged;
}

/** Names of the draft fields that read as stock AI copy. */
export function genericParts(draft: Draft): string[] {
  const out: string[] = [];
  const check = (name: string, ...texts: string[]) => texts.some(soundsGeneric) && out.push(name);
  check("headline", draft.headline);
  check("subheadline", draft.subheadline);
  check("aboutHeading", draft.aboutHeading);
  check("aboutBody", draft.aboutBody);
  check("servicesHeading", draft.servicesHeading);
  draft.services.forEach((x, i) => check(`services[${i}]`, x.name, x.description));
  draft.faq.forEach((x, i) => check(`faq[${i}]`, x.q, x.a));
  return out;
}

/** Names of the draft fields that would be replaced by the template. */
export function draftProblems(draft: Draft): string[] {
  const bad = (t: string) => breaksRules(t);
  const out: string[] = [];
  if (bad(draft.headline)) out.push("headline");
  if (bad(draft.subheadline)) out.push("subheadline");
  if (bad(draft.aboutHeading)) out.push("aboutHeading");
  if (bad(draft.aboutBody)) out.push("aboutBody");
  if (bad(draft.servicesHeading)) out.push("servicesHeading");
  draft.services.forEach((x, i) => (bad(x.name) || bad(x.description)) && out.push(`services[${i}]`));
  draft.faq.forEach((x, i) => (bad(x.q) || bad(x.a)) && out.push(`faq[${i}]`));
  return out;
}

/** The model's section order, if it is a usable one: known ids, no repeats. */
export function readOrder(value: unknown): OrderId[] | null {
  if (!Array.isArray(value)) return null;
  const ids = value.filter((v): v is OrderId => (ORDER_IDS as readonly string[]).includes(v as string));
  const unique = [...new Set(ids)];
  return unique.length >= 3 ? unique : null;
}
