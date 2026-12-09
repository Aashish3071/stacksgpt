import "server-only";
import { z } from "zod";
import { completeJson, extractJson } from "@/lib/ai/freemodel";
import type { Place } from "@/lib/places/types";
import { briefForPrompt, briefTexts } from "./brief";
import type { CategoryId, SeoPage, SeoSettings, SiteContent } from "./content";
import { breaksRules, factsFor, FACTS_NOTE, languageRule, ownerSupplied, soundsGeneric } from "./copy";
import { siteLanguage } from "./languages";
import { clipTo, townOf, type SeoPageKind } from "./seo";

/**
 * The AI writes the SEO set-up: the home page's search title and
 * description, and the text of each service and area page. Pages are
 * written in small batches, at the same time, so each call stays short.
 * Text that breaks the copy rules (invented prices, years, "best"…) is
 * dropped, and that page waits to be written again.
 */

/** Marks the prompt, so the fake model (AI_FAKE=1) knows what to answer. */
export const SEO_MARKER = "LOCAL SEO PAGES";

const SYSTEM = `You write the ${SEO_MARKER} of a small local business's website: one page per service the business offers, and one page per nearby town or neighbourhood it serves, so people searching Google for that service or place find the business.

Write for people first. Mention the service and the place naturally, the way a local business would talk, never as a list of keywords.

Hard rules (a page that breaks one is thrown away):
- Never invent facts: no prices, no years in business, no awards, no team members, qualifications, equipment, brands or opening offers unless the owner wrote them in their brief.
- No superlatives ("best", "leading", "number one", "top-rated"), no guarantees, no promised results, no exclamation marks.
- An area page must never claim the business is located in that area. The business is where its listing says; say it serves people from that area, and how they can get in touch or visit.
- Do not repeat the phone number, address or opening hours in the text: the page shows them itself.
- Do not copy the same sentences from page to page. Each page must be useful on its own.

For each page write:
- "summary": one sentence of 110 to 155 characters. It is the page's description in Google results and its intro line.
- "body": 3 to 5 short paragraphs, 150 to 260 words in all, separated by a blank line. Plain text, no headings, no lists, no markdown.

Reply with JSON only: {"title": "...", "description": "...", "pages": [{"kind": "service" or "area", "name": "...", "summary": "...", "body": "..."}]}.
"title" (under 60 characters: the business name and what it is and where) and "description" (110 to 160 characters) are for the home page; write them only when asked, else leave them "". Keep each page's "kind" and "name" exactly as given, in the same order.`;

const ReplySchema = z.object({
  title: z.string().max(200).optional().default(""),
  description: z.string().max(400).optional().default(""),
  pages: z
    .array(z.object({ kind: z.enum(["service", "area"]), name: z.string().max(120), summary: z.string().max(600), body: z.string().max(6000) }))
    .max(12),
});
type Reply = z.infer<typeof ReplySchema>;

export function parseSeoReply(text: string): Reply | null {
  const parsed = ReplySchema.safeParse(extractJson(text));
  return parsed.success ? parsed.data : null;
}

/** Text the site may use: it keeps to the rules, or the owner wrote the fact it states. */
export function usable(text: string, ownerTexts: string[], min = 1): boolean {
  const t = text.trim();
  if (t.length < min) return false;
  if (soundsGeneric(t)) return false;
  return !breaksRules(t) || ownerSupplied(t, ownerTexts);
}

const BATCH = 5;

type Job = { kind: SeoPageKind; page: SeoPage };

export type SeoWriteResult = { seo: SeoSettings; written: number; failed: number };

/**
 * Writes every page that has no text yet (or all of them with `rewrite`),
 * and the home title and description when the owner has not set them.
 * Returns the new settings; the caller saves them.
 */
export async function writeSeo(input: {
  place: Place;
  category: CategoryId;
  content: SiteContent;
  seo: SeoSettings;
  rewrite?: boolean;
  /** Fill in the home page's title and description too. */
  home?: boolean;
}): Promise<SeoWriteResult> {
  const { place, category, content, rewrite } = input;
  const language = siteLanguage(content);
  const seo: SeoSettings = { ...input.seo, services: [...(input.seo.services ?? [])], areas: [...(input.seo.areas ?? [])] };
  const todo: Job[] = [
    ...seo.services!.filter((p) => rewrite || !p.body).map((page) => ({ kind: "service" as const, page })),
    ...seo.areas!.filter((p) => rewrite || !p.body).map((page) => ({ kind: "area" as const, page })),
  ];
  const wantHome = Boolean(input.home && (!seo.title || !seo.description));
  const batches: Job[][] = [];
  for (let i = 0; i < todo.length; i += BATCH) batches.push(todo.slice(i, i + BATCH));
  if (!batches.length && wantHome) batches.push([]);

  const ownerTexts = briefTexts(content.brief);
  const facts = factsFor(place, category);
  const context = [
    `Facts from the Google listing:\n${JSON.stringify(facts, null, 2)}\n\n${FACTS_NOTE}`,
    briefForPrompt(content.brief),
    `What the website already says (for tone and facts):\n- Headline: ${content.hero.headline}\n- About: ${content.about.body.slice(0, 600)}\n- Services: ${content.services.items.map((s) => `${s.name}: ${s.description}`).join("; ").slice(0, 1200)}`,
    `The business is in: ${townOf(place) ?? place.address ?? "(not on Google)"}`,
  ]
    .filter(Boolean)
    .join("\n\n");

  const replies = await Promise.all(
    batches.map((jobs, i) => {
      const ask = [
        i === 0 && wantHome ? "Write the home page's title and description." : 'Leave "title" and "description" empty.',
        jobs.length ? `Write these pages:\n${JSON.stringify(jobs.map((j) => ({ kind: j.kind, name: j.page.name })))}` : 'Write no pages: "pages" is [].',
      ].join("\n");
      return completeJson(
        [
          { role: "system", content: `${SYSTEM}\n\n${languageRule(language)}` },
          { role: "user", content: `${context}\n\n${ask}` },
        ],
        4000,
        0.6,
      ).then((text) => (text ? parseSeoReply(text) : null));
    }),
  );

  let written = 0;
  let failed = 0;
  replies.forEach((reply, i) => {
    const jobs = batches[i];
    if (i === 0 && wantHome && reply) {
      const title = clipTo(reply.title, 60);
      const description = clipTo(reply.description, 160);
      if (!seo.title && usable(title, ownerTexts, 10)) seo.title = title;
      if (!seo.description && usable(description, ownerTexts, 60)) seo.description = description;
    }
    for (const job of jobs) {
      const got = reply?.pages.find((p) => p.kind === job.kind && p.name.trim().toLowerCase() === job.page.name.toLowerCase());
      const summary = got ? clipTo(got.summary, 160) : "";
      const body = got ? got.body.replace(/\r/g, "").replace(/\n{3,}/g, "\n\n").trim().slice(0, 2400) : "";
      const ok = usable(summary, ownerTexts, 40) && usable(body, ownerTexts, 200);
      const list = job.kind === "service" ? seo.services! : seo.areas!;
      const at = list.findIndex((p) => p.slug === job.page.slug);
      if (at < 0) continue;
      if (ok) {
        list[at] = { ...list[at], summary, body };
        written++;
      } else {
        failed++;
      }
    }
  });
  if (written || seo.title || seo.description) seo.written = new Date().toISOString();
  return { seo, written, failed };
}
