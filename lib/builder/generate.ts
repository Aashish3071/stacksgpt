/**
 * AI copywriting for previews. Server-only.
 * See docs/SITE_BUILDER_SPEC.md section 8.
 *
 * The model writes only the copy (GeneratedCopySchema). Business facts such as
 * name, phone, address and hours come from Google and are never generated.
 * Output is validated by copy-checks.ts; one corrective retry, then the
 * preset's fact-free fallback copy.
 */
import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { checkCopy, LIMITS, normaliseCopy } from "./copy-checks";
import type { PlaceDetails } from "./places";
import { PRESETS, type Preset } from "./presets";
import { BUSINESS_TYPE_LABELS, GeneratedCopySchema, type BusinessType, type GeneratedCopy } from "./schema";

export const PROMPT_VERSION = "2026-12-04.1";
const MODEL = "claude-opus-5-5";

let client: Anthropic | null = null;
function anthropic() {
  client ??= new Anthropic({ timeout: 60_000, maxRetries: 1 });
  return client;
}

const GLOBAL_RULES = `You write website copy for small local businesses in India: dentists, therapists and interior designers. The owner will review and edit everything you write before it is published.

Hard rules. Breaking any of these makes the copy unusable:
1. Never invent facts. Do not state prices, fees, offers, years of experience, qualifications, degrees, licences, awards, memberships, equipment, brands, insurance or panel tie-ups, team members, numbers of patients, clients or projects, or opening dates.
2. Where a fact would genuinely help and you do not have it, write a placeholder in double square brackets telling the owner what to add, for example [[Add your qualifications]]. Use placeholders sparingly: at most one in the About body and only where needed elsewhere. Never put placeholders in the SEO title or description.
3. No superlatives or comparisons: never "best", "leading", "top", "No. 1", "most trusted", "world-class", "award-winning".
4. No promises of outcomes: never "painless", "guaranteed", "cure", "permanent", "100%".
5. Reviews are provided only so you can understand what people value (for example "explains everything clearly"). Never quote reviews, never name reviewers, never mention ratings or review counts.
6. Write in plain British-Indian English. No em dashes. No emojis. No exclamation marks.
7. Services: list only services that the business category clearly implies or that the description or reviews mention. Describe them in general, factual terms.

Length limits (characters): tagline ${LIMITS.tagline}; hero heading ${LIMITS.heroHeading}; hero subheading ${LIMITS.heroSub}; section headings ${LIMITS.heading}; About body ${LIMITS.aboutBody} (two or three short paragraphs separated by a blank line); ${LIMITS.servicesMin} to ${LIMITS.servicesMax} services, title ${LIMITS.serviceTitle}, description ${LIMITS.serviceDescription}; ${LIMITS.faqMin} to ${LIMITS.faqMax} FAQs, question ${LIMITS.faqQ}, answer ${LIMITS.faqA}; SEO title at most ${LIMITS.seoTitle}, starting with the business name; SEO description between ${LIMITS.seoDescMin} and ${LIMITS.seoDescMax}, saying what the visitor will find on the page.

FAQ answers must not contain facts you were not given. Good FAQ topics: how to book, what to expect at a first visit or session, how to reach the business. If an answer depends on unknown policy, use a placeholder.`;

function systemPrompt(preset: Preset) {
  return `${GLOBAL_RULES}

This business is a ${BUSINESS_TYPE_LABELS[preset.type].toLowerCase()}.
Tone: ${preset.tone}
Additional rules for this type:
${preset.rules.map((r) => `- ${r}`).join("\n")}`;
}

function factsFor(details: PlaceDetails) {
  return {
    businessName: details.name,
    googleCategory: details.typeLabel ?? details.primaryType ?? null,
    locality: details.locality ?? null,
    googleDescription: details.summary ?? null,
    hasPhone: Boolean(details.phone),
    hasOpeningHours: Boolean(details.hours?.length),
    reviewTexts: details.reviews
      .map((r) => r.text?.slice(0, 600))
      .filter((t): t is string => Boolean(t))
      .slice(0, 5),
  };
}

export type GenerateResult = {
  copy: GeneratedCopy;
  source: "ai" | "fallback";
  problems: string[];
  usage?: { input: number; output: number; cacheRead: number };
};

async function callModel(preset: Preset, facts: object, previousProblems: string[]) {
  const userText = [
    "Write the website copy for this business. Facts from its Google profile:",
    JSON.stringify(facts, null, 2),
    previousProblems.length
      ? `Your previous draft was rejected for these reasons. Fix all of them:\n- ${previousProblems.join("\n- ")}`
      : "",
  ]
    .filter(Boolean)
    .join("\n\n");

  const response = await anthropic().beta.messages.parse({
    model: MODEL,
    max_tokens: 6000,
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    output_config: { effort: "medium", format: betaZodOutputFormat(GeneratedCopySchema) },
    system: [{ type: "text", text: systemPrompt(preset), cache_control: { type: "ephemeral" } }],
    messages: [{ role: "user", content: userText }],
  });

  const usage = {
    input: response.usage.input_tokens,
    output: response.usage.output_tokens,
    cacheRead: response.usage.cache_read_input_tokens ?? 0,
  };
  if (response.stop_reason === "refusal" || response.stop_reason === "max_tokens") {
    return { copy: null, usage, reason: `stop_reason ${response.stop_reason}` };
  }
  return { copy: response.parsed_output ?? null, usage, reason: response.parsed_output ? "" : "unparseable output" };
}

export async function generateCopy(details: PlaceDetails, businessType: BusinessType): Promise<GenerateResult> {
  const preset = PRESETS[businessType];
  const fallback = () => normaliseCopy(preset.fallbackCopy(details.name, details.locality));
  if (!process.env.ANTHROPIC_API_KEY) {
    return { copy: fallback(), source: "fallback", problems: ["ANTHROPIC_API_KEY not configured"] };
  }

  const facts = factsFor(details);
  const factText = [details.name, details.summary ?? "", details.locality ?? ""].join(" ");
  const usage = { input: 0, output: 0, cacheRead: 0 };
  let problems: string[] = [];

  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const result = await callModel(preset, facts, problems);
      usage.input += result.usage.input;
      usage.output += result.usage.output;
      usage.cacheRead += result.usage.cacheRead;
      if (!result.copy) {
        problems = [result.reason];
        continue;
      }
      const copy = normaliseCopy(result.copy);
      problems = checkCopy(copy, preset, factText);
      if (problems.length === 0) return { copy, source: "ai", problems: [], usage };
    } catch (e) {
      if (e instanceof Anthropic.APIError) {
        problems = [`API error ${e.status ?? ""}`.trim()];
      } else {
        problems = [e instanceof Error ? e.message : "generation failed"];
      }
      // Transient API failures: the SDK already retried once; don't spend a second attempt.
      break;
    }
  }
  return { copy: fallback(), source: "fallback", problems, usage };
}
