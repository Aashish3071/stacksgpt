import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { z } from "zod";
import { aiCopyEnabled } from "@/lib/env";
import type { Place } from "@/lib/places/types";
import { CATEGORIES, templateContent } from "./categories";
import type { CategoryId, SiteContent } from "./content";

/**
 * First-draft website copy. Claude writes it from the listing's facts; a
 * category template is used when no key is set, when the model declines, or
 * when a field breaks the rules below. The owner can edit everything after.
 */

const MODEL = "claude-opus-5-5";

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

const SYSTEM = `You write website copy for small local businesses in India: clinics, therapy practices and design studios. The owners are busy professionals and their visitors are often older adults reading on a phone.

Write in plain, warm Indian English. Short sentences. No jargon, no marketing clichés, no exclamation marks, no emojis.

Use only the facts you are given. Never invent qualifications, years of experience, awards, prices, team size, equipment, insurance, or claims about outcomes. If a fact is not given, leave it out rather than guess.

Do not use superlatives or comparisons such as "best", "top", "leading", "number one", "world-class", "state-of-the-art" or "cutting-edge". Do not promise results ("painless", "guaranteed", "cure").

Reviews are provided only so you understand what clients value. Do not quote them, name reviewers, or mention ratings.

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
  /₹|\brs\.?\s?\d|\binr\b/i,
  /!/,
];

export function breaksRules(text: string): boolean {
  return BANNED.some((re) => re.test(text));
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

function factsFor(place: Place, category: CategoryId) {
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

let client: Anthropic | null = null;

export async function draftContent(place: Place, category: CategoryId): Promise<SiteContent> {
  const base = templateContent(category, { name: place.name, area: place.area });
  if (!aiCopyEnabled) return base;

  client ??= new Anthropic({ timeout: 60_000, maxRetries: 1 });
  try {
    const response = await client.beta.messages.parse({
      model: MODEL,
      max_tokens: 4000,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      system: SYSTEM,
      output_config: { effort: "medium", format: betaZodOutputFormat(DraftSchema) },
      messages: [
        {
          role: "user",
          content: `Write the first draft of the website for this ${CATEGORIES[category].noun}.\n\nFacts from the Google listing:\n${JSON.stringify(factsFor(place, category), null, 2)}`,
        },
      ],
    });

    if (response.stop_reason === "refusal" || !response.parsed_output) return base;
    return mergeDraft(base, response.parsed_output);
  } catch (error) {
    if (error instanceof Anthropic.APIError) {
      console.error(`Copy draft failed (${error.status}): ${error.message}`);
    } else {
      console.error("Copy draft failed:", error);
    }
    return base;
  }
}
