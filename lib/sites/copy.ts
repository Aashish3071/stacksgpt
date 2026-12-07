import "server-only";
import { z } from "zod";
import { completeJson, extractJson } from "@/lib/ai/freemodel";
import { aiCopyEnabled } from "@/lib/env";
import type { Place } from "@/lib/places/types";
import { CATEGORIES, templateContent } from "./categories";
import { FONT_IDS, ORDERABLE_SECTIONS, type CategoryId, type SiteContent } from "./content";
import { applyDesign, mergeDesign, seededDesign, type Design } from "./design";
import { LANGUAGES, type LanguageId } from "./languages";

/**
 * First-draft website copy. A language model (FreeModel, OpenAI-compatible
 * chat API) writes it from the listing's facts; a category template is used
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
  /** Optional: checked field by field in mergeDesign, never trusted as a whole. */
  design: z.unknown().optional(),
});
type Draft = z.infer<typeof DraftSchema>;

const SYSTEM_BASE = `You write the first version of a website for one real, local small business: a clinic, a therapy practice, a studio, a shop, a trade. The owner will publish it under their own name, so it has to read as if they, or a good local copywriter who met them, wrote it. Their visitors are neighbours, often reading on a phone.

Voice
- Write like the owner talking to a neighbour: plain, warm, specific, a little understated. Vary sentence length. Use "we" or "I" to match how a business of this size would speak.
- Ground every line in this business. Use what the facts give you: the area or street, the kind of practice, what clients keep mentioning in reviews (without quoting them), the opening pattern. A sentence that could sit on any other business's website should be cut or made specific.
- Prefer concrete nouns and verbs to adjectives. Say what happens at a first visit, what people bring, how to reach them.

Sounding written by a person, not a tool
- Never use these words or patterns: "welcome to", "nestled", "elevate", "seamless", "journey", "tailored", "unlock", "empower", "delve", "dive into", "whether you're", "look no further", "in today's", "fast-paced", "one-stop", "passionate about", "we pride ourselves", "committed to providing", "strive", "exceptional", "unparalleled", "dedicated team", "testament", "realm", "embark", "your trusted partner", "peace of mind", "go-to".
- No em dashes or en dashes. No lists of three adjectives. No rhetorical questions in headlines. No headline that starts with the business name.
- Headlines are short and plain, the way a sign in the window would read.

Truth
- Use only the facts you are given. Never invent qualifications, years of experience, awards, prices, team size or names, equipment, insurance, parking or claims about outcomes. If a fact is missing, leave it out or tell people to call and ask.
- No superlatives or comparisons ("best", "top", "leading", "number one", "world-class", "state-of-the-art", "cutting-edge"). No promises ("painless", "guaranteed", "cure"). No exclamation marks, no emojis.
- Reviews are there only so you understand what clients value. Do not quote them, name reviewers or mention ratings.

Design
You also choose how the site looks, so it fits this business and does not look like every other site:
- "accent": one brand colour as "#rrggbb", mid to deep in tone (white text must be readable on it). Choose it from the business itself: its kind, its area, the feel clients describe. Avoid default corporate blue and generic teal unless the business clearly calls for them. A starting suggestion is given; keep it only if nothing better fits.
- "font": one of ${FONT_IDS.map((f) => `"${f}"`).join(", ")}. "modern" is a clean sans serif, "classic" a book serif (calm, established), "grotesk" a sharper sans (bold, contemporary), "friendly" a rounded, very legible sans (approachable, good for older readers).
- "order": the five middle sections in the order this business's visitors need them, using each of ${ORDERABLE_SECTIONS.map((s) => `"${s}"`).join(", ")} once. Put first what someone choosing this kind of business looks for first.

Reply with one JSON object only, no other text, in exactly this shape:
{"headline": string, "subheadline": string, "aboutHeading": string, "aboutBody": string, "servicesHeading": string, "services": [{"name": string, "description": string}], "faq": [{"q": string, "a": string}], "design": {"accent": string, "font": string, "order": [string]}}

Lengths: headline up to 8 words; subheadline one or two sentences; about body 2 to 4 sentences; 3 to 6 services, each with a one-sentence description, named the way this business would name them; 3 or 4 FAQ entries a real visitor would ask, with short, honest answers that point people to call or ask when a detail is unknown.`;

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

/**
 * Phrases that make copy read as machine-written. Unlike BANNED these are not
 * untrue, so a draft that uses them is sent back once for a rewrite rather
 * than replaced by the template. English only: the other languages rely on
 * the instructions.
 */
const AI_TELLS = [
  /\bwelcome to\b/i,
  /\bnestled\b/i,
  /\belevat(e|es|ed|ing)\b/i,
  /\bseamless(ly)?\b/i,
  /\bjourney\b/i,
  /\btailored\b/i,
  /\bunlock/i,
  /\bempower/i,
  /\bdelve|\bdive into\b/i,
  /\bwhether you('| a)re\b/i,
  /\blook no further\b/i,
  /\bin today's\b/i,
  /\bfast-paced\b/i,
  /\bone-stop\b/i,
  /\bpassionate about\b/i,
  /\bpride ourselves\b/i,
  /\bcommitted to (providing|delivering|offering)\b/i,
  /\bstrive\b/i,
  /\bexceptional\b/i,
  /\bunparalleled\b/i,
  /\bdedicated team\b/i,
  /\btestament\b/i,
  /\brealm\b/i,
  /\bembark/i,
  /\btrusted partner\b/i,
  /\bpeace of mind\b/i,
  /\bgo-to\b/i,
  /[\u2013\u2014]/,
];

export function soundsGenerated(text: string): boolean {
  return AI_TELLS.some((re) => re.test(text));
}

/** Dashes read as machine-written; a comma does the same job. */
export function tidy(text: string): string {
  return text.replace(/\s*[\u2013\u2014]\s*/g, ", ").replace(/,\s*,/g, ",");
}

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
  const t = tidy(text).replace(/\s+/g, " ").trim();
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
    google_description: place.summary ?? null,
    other_google_types: place.types.slice(0, 8),
    opening_hours: place.hours?.lines ?? null,
    has_own_photos: place.photos.length > 0,
    what_clients_mention: place.reviews.slice(0, 5).map((r) => r.text.slice(0, 400)),
  };
}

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
    : `Write all website text in ${name}, as a native speaker would write it for local customers. Keep the business name exactly as given. The JSON keys stay in English.`;
}

export async function draftContent(place: Place, category: CategoryId, language: LanguageId = "en"): Promise<SiteContent> {
  const seeded = seededDesign(place.id || place.name, category);
  const base: SiteContent = applyDesign({ ...templateContent(category, { name: place.name, area: place.area }), language }, seeded);
  if (!aiCopyEnabled) return base;

  const messages = [
    { role: "system" as const, content: draftSystemPrompt(language) },
    {
      role: "user" as const,
      content: `Write the first version of the website for this ${CATEGORIES[category].noun}.\n\nFacts from the Google listing:\n${JSON.stringify(factsFor(place, category), null, 2)}\n\nStarting design suggestion (change the accent, font or order if something else suits this business better):\n${JSON.stringify(designHint(seeded))}`,
    },
  ];
  // A little warmer than editing, so drafts for similar businesses differ.
  const reply = await completeJson(messages, 4000, 0.8);
  let draft = reply ? parseDraft(reply) : null;
  if (!draft) {
    if (reply) console.error("Copy draft failed: reply was not usable JSON");
    return base;
  }

  // Ask once more for parts that break the rules or read as machine-written,
  // rather than fall back to the (generic, English) template for them.
  const bad = draftProblems(draft);
  if (bad.length > 0 && reply) {
    const again = await completeJson(
      [
        ...messages,
        { role: "assistant", content: reply },
        {
          role: "user",
          content: `These parts break the writing rules (superlatives, prices, years of experience, guarantees, exclamation marks, dashes, or stock phrases such as "welcome to", "journey", "tailored", "seamless"): ${bad.join(", ")}. Send the whole JSON object again with those parts rewritten in plain, specific words.`,
        },
      ],
      4000,
      0.7,
    );
    draft = (again && parseDraft(again)) || draft;
  }
  return applyDesign(mergeDraft(base, draft), mergeDesign(seeded, draft.design));
}

/** What the model is shown of the seeded design: the parts it may change. */
function designHint(d: Design) {
  return { accent: d.accent, font: d.font, order: d.order };
}

/** Names of the draft fields that would be replaced by the template. */
export function draftProblems(draft: Draft): string[] {
  const bad = (t: string) => breaksRules(t) || soundsGenerated(t);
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
