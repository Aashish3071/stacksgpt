/**
 * The AI visibility check: what ChatGPT and Google's AI answer when people
 * ask for a business like the owner's, whether they name the owner, who
 * they name instead, and what to do next. This file is the pure part
 * (questions, name matching, scheduling), so it can be tested without the
 * AI services; lib/visibility/run.ts does the asking.
 */
import type { Plan } from "@/lib/plans";

export const ENGINES = ["chatgpt", "google"] as const;
export type EngineId = (typeof ENGINES)[number];

export const ENGINE_NAMES: Record<EngineId, string> = { chatgpt: "ChatGPT", google: "Google AI" };

export type QuestionKind = "recommend" | "service" | "brand";
export type Question = { kind: QuestionKind; text: string };

export type Source = { url: string; title: string };

/** One question put to one AI service, and its answer word for word. */
export type VisibilityAnswer = {
  engine: EngineId;
  /** The model that answered, e.g. "gpt-6.2-astra". */
  model: string;
  /** True when the AI searched the web live; false when it answered from its own training. */
  live: boolean;
  question: Question;
  /** The answer as the AI gave it. Empty when the call failed. */
  answer: string;
  sources: Source[];
  /** Whether the answer (or a cited link) names this business. */
  mentioned: boolean;
  /** Where this business came among the businesses named, from 1; null when not named. */
  position: number | null;
  /** Other businesses the answer named, in order. */
  named: string[];
  /** Why there is no answer, when the call failed. */
  error?: string;
  /** Google's required "Search suggestions" widget (HTML), for grounded Google answers. */
  searchWidget?: string;
};

export type NextMove = { title: string; why: string };

export type Facts = {
  name: string;
  city?: string;
  area?: string;
  country?: string;
  /** What the business is, in plain words: "dentist", "hair salon". */
  kind: string;
  /** Up to two of its services, by name. */
  services: string[];
  /** Web addresses of this business: its StacksGPT site, own domain, the website on its listing. */
  domains: string[];
};

/** Where the business is, for questions: "Marylebone, London", or "London". */
function placeOf(f: Facts): string {
  if (f.area && f.city && f.area.toLowerCase() !== f.city.toLowerCase()) return `${f.area}, ${f.city}`;
  return f.city ?? f.area ?? "";
}

/**
 * The three questions a customer might ask an AI: a recommendation, a
 * specific service, and the business by name. Written in English; other
 * languages are translated before asking (lib/visibility/run.ts).
 */
export function buildQuestions(f: Facts): Question[] {
  const where = placeOf(f);
  const near = where ? ` in ${where}` : " near me";
  const kind = f.kind.toLowerCase();
  const service = f.services[0]?.trim();
  return [
    { kind: "recommend", text: `Can you recommend a good ${kind}${near}?` },
    service
      ? { kind: "service", text: `I need ${service.toLowerCase()}${near}. Who should I go to?` }
      : { kind: "service", text: `Who is the best ${kind}${near}, and why?` },
    { kind: "brand", text: `What can you tell me about ${f.name}${f.city ? ` in ${f.city}` : ""}? Are they a good choice?` },
  ];
}

const SUFFIXES = /\b(the|ltd|limited|llc|inc|gmbh|sarl|sas|srl|spa|bv|plc|co|company|and|&)\b/g;

/** A name reduced for matching: "The Smile Park Ltd." → "smile park". */
export function nameKey(name: string): string {
  return name
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[’'`]/g, "")
    .replace(/[^\p{L}\p{N}&]+/gu, " ")
    .replace(SUFFIXES, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** "https://www.smilepark.co.uk/about" → "smilepark.co.uk". */
export function hostOf(url: string): string | null {
  try {
    return new URL(url.includes("://") ? url : `https://${url}`).hostname.replace(/^www\./, "").toLowerCase();
  } catch {
    return null;
  }
}

/** True when `text` names the business, or a cited link is one of its addresses. */
export function mentions(f: Pick<Facts, "name" | "domains">, text: string, sources: Source[] = []): boolean {
  const key = nameKey(f.name);
  if (key.length >= 3 && ` ${nameKey(text)} `.includes(` ${key} `)) return true;
  const hosts = f.domains.map(hostOf).filter((h): h is string => Boolean(h));
  if (hosts.length === 0) return false;
  const lower = text.toLowerCase();
  if (hosts.some((h) => lower.includes(h))) return true;
  return sources.some((s) => {
    const h = hostOf(s.url);
    return Boolean(h && hosts.some((own) => h === own || h.endsWith(`.${own}`)));
  });
}

/** True when a named business is this one (the AI may shorten or extend the name). */
export function sameBusiness(name: string, named: string): boolean {
  const a = nameKey(name);
  const b = nameKey(named);
  if (!a || !b) return false;
  return a === b || (a.length >= 4 && ` ${b} `.includes(` ${a} `)) || (b.length >= 4 && ` ${a} `.includes(` ${b} `));
}

/**
 * Splits the businesses an answer named into "this one" and the others:
 * returns this business's place in the list (from 1) and the rest.
 */
export function placeAmong(name: string, named: string[]): { position: number | null; others: string[] } {
  const seen = new Set<string>();
  const unique = named.map((n) => n.trim()).filter((n) => n && !seen.has(nameKey(n)) && seen.add(nameKey(n)));
  const index = unique.findIndex((n) => sameBusiness(name, n));
  return { position: index >= 0 ? index + 1 : null, others: unique.filter((n) => !sameBusiness(name, n)).slice(0, 10) };
}

/** Other businesses named most often across all answers, most first. */
export function topCompetitors(answers: Pick<VisibilityAnswer, "named">[], limit = 5): { name: string; count: number }[] {
  const counts = new Map<string, { name: string; count: number }>();
  for (const a of answers) {
    for (const n of new Set(a.named.map((x) => x.trim()).filter(Boolean))) {
      const key = nameKey(n);
      const entry = counts.get(key) ?? { name: n, count: 0 };
      entry.count += 1;
      counts.set(key, entry);
    }
  }
  return [...counts.values()].sort((x, y) => y.count - x.count || x.name.localeCompare(y.name)).slice(0, limit);
}

/**
 * Next moves when the AI could not write them: plain, checkable steps.
 * They never promise a result.
 */
export function fallbackMoves(answers: VisibilityAnswer[], hasStats: { reviews?: number } = {}): NextMove[] {
  const ok = answers.filter((a) => a.answer);
  const moves: NextMove[] = [];
  const brand = ok.filter((a) => a.question.kind === "brand");
  const generic = ok.filter((a) => a.question.kind !== "brand");
  if (brand.length && brand.every((a) => !a.mentioned)) {
    moves.push({
      title: "Make your business easy for AI to find by name",
      why: "When asked about you by name, the AI could not say much. Keep your Google Business Profile complete, with the same name, address and phone number as your website.",
    });
  }
  if (generic.length && generic.every((a) => !a.mentioned)) {
    moves.push({
      title: "Ask happy customers for a Google review",
      why: "The businesses the AI recommended are the ones it finds talked about online. Recent reviews that mention your services and area help it find you.",
    });
  }
  const sourceHosts = new Set(ok.flatMap((a) => a.sources.map((s) => hostOf(s.url) ?? "")).filter(Boolean));
  if (sourceHosts.size) {
    moves.push({
      title: "Check the sites the AI used",
      why: `The answers drew on ${[...sourceHosts].slice(0, 3).join(", ")}. Make sure your business is listed there with correct details.`,
    });
  }
  moves.push({
    title: "Describe each service and area on your website",
    why: "Clear pages that say what you do and where you do it give the AI something to quote. Ask the AI editor to add a section for each main service.",
  });
  void hasStats;
  return moves.slice(0, 3);
}

const DAY = 86_400_000;
/** How often the monthly check runs. */
export const MONTHLY_DAYS = 30;

export type RunCheck =
  | { ok: true }
  | { ok: false; reason: "running" | "used" | "wait"; nextAt?: Date };

/**
 * May the owner run a check from the Studio now? Free has one check;
 * Starter runs its first one and then gets the monthly check; Pro can also
 * check again a week after the last one.
 */
export function canRunNow(plan: Pick<Plan, "visibility" | "visibilityRecheckDays">, last: { status: string; createdAt: Date } | null, now = new Date()): RunCheck {
  if (!last) return { ok: true };
  // A check that has not finished after 5 minutes has failed; let the owner try again.
  if (last.status === "running" && now.getTime() - last.createdAt.getTime() < 5 * 60_000) return { ok: false, reason: "running" };
  if (last.status === "failed" || last.status === "running") return { ok: true };
  if (plan.visibilityRecheckDays !== null) {
    const nextAt = new Date(last.createdAt.getTime() + plan.visibilityRecheckDays * DAY);
    return nextAt <= now ? { ok: true } : { ok: false, reason: "wait", nextAt };
  }
  if (plan.visibility === "monthly") return { ok: false, reason: "wait", nextAt: new Date(last.createdAt.getTime() + MONTHLY_DAYS * DAY) };
  return { ok: false, reason: "used" };
}

/** Is the scheduled monthly check due for a site whose last finished check was at `lastAt`? */
export function monthlyDue(plan: Pick<Plan, "visibility">, lastAt: Date | null, now = new Date()): boolean {
  if (plan.visibility !== "monthly") return false;
  return !lastAt || now.getTime() - lastAt.getTime() >= (MONTHLY_DAYS - 0.5) * DAY;
}

/** Is a weekly report due, given when the last one was sent? Half a day of slack, since the job runs daily. */
export function weeklyDue(lastAt: Date | null, now = new Date()): boolean {
  return !lastAt || now.getTime() - lastAt.getTime() >= 6.5 * DAY;
}
