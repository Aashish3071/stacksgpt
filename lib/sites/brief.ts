import type { SiteContent } from "./content";

export type Brief = NonNullable<SiteContent["brief"]>;

export const BRIEF_FIELDS = ["services", "years", "team", "different", "booking", "tone"] as const;
export type BriefField = (typeof BRIEF_FIELDS)[number];

export const EMPTY_BRIEF: Brief = { services: "", years: "", team: "", different: "", booking: "", tone: "" };

const LABELS: Record<BriefField, string> = {
  services: "Services and prices",
  years: "How long they have been open",
  team: "The team",
  different: "What makes them different",
  booking: "Booking link",
  tone: "How the website should feel",
};

/**
 * The brief as the AI reads it. Answers are the owner's own words, so every
 * fact in them may be used; the website text is the owner's too.
 */
export function briefForPrompt(brief: Brief | undefined): string {
  if (!brief) return "";
  const answers = BRIEF_FIELDS.filter((f) => brief[f].trim()).map((f) => `- ${LABELS[f]}: ${brief[f].trim()}`);
  const parts: string[] = [];
  if (answers.length) {
    parts.push(
      `What the owner told us about the business (their own words; you may use every fact here, including prices, years, names and qualifications, written naturally and without changing the facts):\n${answers.join("\n")}`,
    );
  }
  if (brief.website?.text) {
    parts.push(
      `Text from the owner's current website, ${brief.website.url} (their own words; use its facts, such as services, prices, team and history, but write fresh copy rather than copying it, and ignore menus and legal text):\n"""\n${brief.website.text}\n"""`,
    );
  }
  return parts.join("\n\n");
}

/** Texts that count as the owner's own words for the writing rules. */
export function briefTexts(brief: Brief | undefined): string[] {
  if (!brief) return [];
  return [...BRIEF_FIELDS.map((f) => brief[f]).filter(Boolean), ...(brief.website?.text ? [brief.website.text] : [])];
}
