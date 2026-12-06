import "server-only";
import { z } from "zod";
import { completeJson, extractJson } from "@/lib/ai/freemodel";
import { aiCopyEnabled } from "@/lib/env";
import type { Place } from "@/lib/places/types";
import { CATEGORIES, templateContent } from "./categories";
import type { CategoryId, SiteContent } from "./content";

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
});
type Draft = z.infer<typeof DraftSchema>;

const SYSTEM = `You write website copy for small local businesses worldwide: clinics, therapy practices and design studios. The owners are busy professionals and their visitors are often older adults reading on a phone.

Write in plain, warm English. Short sentences. No jargon, no marketing clichés, no exclamation marks, no emojis.

Use only the facts you are given. Never invent qualifications, years of experience, awards, prices, team size, equipment, insurance, or claims about outcomes. If a fact is not given, leave it out rather than guess.

Do not use superlatives or comparisons such as "best", "top", "leading", "number one", "world-class", "state-of-the-art" or "cutting-edge". Do not promise results ("painless", "guaranteed", "cure").

Reviews are provided only so you understand what clients value. Do not quote them, name reviewers, or mention ratings.

Reply with one JSON object only, no other text, in exactly this shape:
{"headline": string, "subheadline": string, "aboutHeading": string, "aboutBody": string, "servicesHeading": string, "services": [{"name": string, "description": string}], "faq": [{"q": string, "a": string}]}

Lengths: headline up to 8 words; subheadline one or two sentences; about body 2 to 4 sentences; 3 to 6 services, each with a one-sentence description; 3 or 4 FAQ entries with short, honest answers that point people to call or ask when a detail is unknown.`;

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
  /!/,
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
    google_description: place.summary ?? null,
    opening_hours: place.hours?.lines ?? null,
    what_clients_mention: place.reviews.slice(0, 5).map((r) => r.text.slice(0, 400)),
  };
}

/** Reads a draft out of a model reply; null if it is not the expected shape. */
export function parseDraft(text: string): Draft | null {
  const parsed = DraftSchema.safeParse(extractJson(text));
  return parsed.success ? parsed.data : null;
}

export async function draftContent(place: Place, category: CategoryId): Promise<SiteContent> {
  const base = templateContent(category, { name: place.name, area: place.area });
  if (!aiCopyEnabled) return base;

  const reply = await completeJson([
    { role: "system", content: SYSTEM },
    {
      role: "user",
      content: `Write the first draft of the website for this ${CATEGORIES[category].noun}.\n\nFacts from the Google listing:\n${JSON.stringify(factsFor(place, category), null, 2)}`,
    },
  ]);
  const draft = reply ? parseDraft(reply) : null;
  if (!draft) {
    if (reply) console.error("Copy draft failed: reply was not usable JSON");
    return base;
  }
  return mergeDraft(base, draft);
}
