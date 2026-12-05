import "server-only";
import { z } from "zod";
import { aiCopyEnabled, env } from "@/lib/env";
import type { Place } from "@/lib/places/types";
import { CATEGORIES, templateContent } from "./categories";
import type { CategoryId, SiteContent } from "./content";

/**
 * First-draft website copy. A language model (FreeModel, OpenAI-compatible
 * chat API) writes it from the listing's facts; a category template is used
 * when no key is set, when the call fails or returns unusable JSON, or when a
 * field breaks the rules below. The owner can edit everything after.
 */

const TIMEOUT_MS = 60_000;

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

/** Pulls the JSON object out of a reply, tolerating code fences or stray text. */
export function parseDraft(text: string): Draft | null {
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start < 0 || end <= start) return null;
  try {
    const parsed = DraftSchema.safeParse(JSON.parse(text.slice(start, end + 1)));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

type ChatResponse = { choices?: { message?: { content?: string | null }; finish_reason?: string }[] };

async function complete(user: string, jsonMode: boolean): Promise<Response> {
  return fetch(`${env.freemodelBaseUrl}/chat/completions`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${env.freemodelApiKey}`,
    },
    body: JSON.stringify({
      model: env.freemodelModel,
      max_tokens: 4000,
      temperature: 0.4,
      messages: [
        { role: "system", content: SYSTEM },
        { role: "user", content: user },
      ],
      ...(jsonMode ? { response_format: { type: "json_object" } } : {}),
    }),
    signal: AbortSignal.timeout(TIMEOUT_MS),
    cache: "no-store",
  });
}

export async function draftContent(place: Place, category: CategoryId): Promise<SiteContent> {
  const base = templateContent(category, { name: place.name, area: place.area });
  if (!aiCopyEnabled) return base;

  const user = `Write the first draft of the website for this ${CATEGORIES[category].noun}.\n\nFacts from the Google listing:\n${JSON.stringify(factsFor(place, category), null, 2)}`;
  try {
    let res = await complete(user, true);
    // Some models reject JSON mode; the prompt already asks for JSON.
    if (res.status === 400) res = await complete(user, false);
    if (!res.ok) {
      console.error(`Copy draft failed (${res.status}): ${(await res.text()).slice(0, 300)}`);
      return base;
    }
    const data = (await res.json()) as ChatResponse;
    const choice = data.choices?.[0];
    const draft = choice?.finish_reason === "length" ? null : parseDraft(choice?.message?.content ?? "");
    if (!draft) {
      console.error("Copy draft failed: reply was not usable JSON");
      return base;
    }
    return mergeDraft(base, draft);
  } catch (error) {
    console.error("Copy draft failed:", error);
    return base;
  }
}
