import "server-only";
import { z } from "zod";
import { completeJson } from "@/lib/ai/freemodel";
import { env } from "@/lib/env";
import { cleanSearches, type Issue, type PageFacts, type Ranking } from "./core";

/**
 * The AI half of the SEO check, on the cheaper FreeModel model
 * (FREEMODEL_SEO_MODEL, else the standard one): which searches customers
 * use, and a plain-language review of the website's content against them
 * and against the businesses Google shows above it. It only works from the
 * facts it is given, so it cannot invent rankings or claims.
 */

export type Business = { name: string; trade: string; area: string | null; city: string | null; rating: number | null; reviews: number };

const SearchesReply = z.object({ searches: z.array(z.string()).max(20) });

export const ReviewSchema = z.object({
  summary: z.string().max(800),
  actions: z
    .array(
      z.object({
        title: z.string().max(120),
        why: z.string().max(400),
        how: z.string().max(400),
        priority: z.enum(["high", "medium", "low"]),
      }),
    )
    .max(6),
  searches: z.array(z.object({ q: z.string().max(80), note: z.string().max(300) })).max(10),
});
export type Review = z.infer<typeof ReviewSchema>;

function parse<T>(raw: string | null, schema: z.ZodType<T>): T | null {
  if (!raw) return null;
  const start = raw.indexOf("{");
  const end = raw.lastIndexOf("}");
  if (start < 0 || end < start) return null;
  try {
    const result = schema.safeParse(JSON.parse(raw.slice(start, end + 1)));
    return result.success ? result.data : null;
  } catch {
    return null;
  }
}

/** Five to eight searches a nearby customer would type to find this kind of business, in the site's language. */
export async function suggestSearches(business: Business, language: string): Promise<string[] | null> {
  const raw = await completeJson(
    [
      {
        role: "system",
        content:
          'SEO_SEARCHES. You suggest the Google searches local customers type to find a kind of business. Reply with JSON only: {"searches": ["..."]}. 5 to 8 short searches, as people really type them, in the language given. Mix the trade with the area or town, "near me", and one or two specific services. Never include the business\'s own name.',
      },
      { role: "user", content: `Business: ${JSON.stringify({ trade: business.trade, area: business.area, town: business.city })}\nLanguage: ${language}` },
    ],
    600,
    0.3,
    [],
    env.seoModel,
  );
  const reply = parse(raw, SearchesReply);
  if (!reply) return null;
  const own = business.name.toLowerCase();
  const list = cleanSearches(reply.searches.filter((q) => !q.toLowerCase().includes(own)));
  return list.length ? list : null;
}

/** The review, in the owner's language, or null when the AI is not available. */
export async function reviewSite(input: { business: Business; pages: PageFacts[]; issues: Issue[]; rankings: Ranking[] | null; language: string }): Promise<Review | null> {
  const facts = {
    business: input.business,
    pages: input.pages.map((p) => ({ path: p.path, title: p.title, description: p.description, h1: p.h1, h2: p.h2, words: p.words, text: p.excerpt.slice(0, 900) })),
    problems_found: input.issues.map((i) => ({ problem: i.code, pages: i.pages, n: i.n })),
    google_positions: input.rankings?.map((r) => ({ search: r.q, web_position: r.web, maps_position: r.maps, shown_above: r.above.map((a) => ({ name: a.title, rating: a.rating, reviews: a.reviews })) })) ?? "not checked",
  };
  const raw = await completeJson(
    [
      {
        role: "system",
        content: `SEO_REVIEW. You are a local SEO adviser writing for a small business owner who knows nothing about SEO. Using ONLY the facts given (never guess numbers, rankings, competitors or facts about the business), reply with JSON only:
{"summary": "2-3 plain sentences: how findable the website is and the single most important thing to do",
 "actions": [{"title": "short imperative", "why": "one sentence, tied to their customers", "how": "one or two sentences they can act on, or a sentence they can paste into the website's AI chat", "priority": "high|medium|low"}],
 "searches": [{"q": "the search, exactly as given", "note": "one sentence: where they show and, if others are above, the visible reason (more reviews, higher rating, the search words in their name) from the facts"}]}
At most 6 actions, most useful first. Cover content gaps against the searches (services or the town not mentioned on the pages), the problems found, and Google reviews when competitors above have more. No jargon: say "page title" not "title tag". Write in ${input.language}.`,
      },
      { role: "user", content: `Facts:\n${JSON.stringify(facts)}` },
    ],
    2500,
    0.3,
    [],
    env.seoModel,
  );
  return parse(raw, ReviewSchema);
}
