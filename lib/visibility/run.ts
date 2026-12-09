import "server-only";
import { randomBytes } from "node:crypto";
import { and, desc, eq, inArray, isNotNull } from "drizzle-orm";
import { z } from "zod";
import { completeJson, extractJson } from "@/lib/ai/freemodel";
import { getDb, schema } from "@/lib/db";
import { getPlace } from "@/lib/places/client";
import type { Place } from "@/lib/places/types";
import { activePlan } from "@/lib/plans";
import { siteAddress } from "@/lib/sites/address";
import { CATEGORIES } from "@/lib/sites/categories";
import { SiteContentSchema, type CategoryId, type SiteContent } from "@/lib/sites/content";
import { LANGUAGES, siteLanguage } from "@/lib/sites/languages";
import {
  buildQuestions,
  ENGINES,
  fallbackMoves,
  mentions,
  monthlyDue,
  placeAmong,
  type Facts,
  type NextMove,
  type Question,
  type VisibilityAnswer,
} from "./core";
import { ask, engineSetup } from "./engines";

export type VisibilityReport = {
  id: string;
  status: "running" | "done" | "failed";
  trigger: string;
  answers: VisibilityAnswer[];
  moves: NextMove[];
  mentioned: number;
  total: number;
  createdAt: Date;
  finishedAt: Date | null;
};

type Row = typeof schema.visibilityReport.$inferSelect;

function toReport(r: Row): VisibilityReport {
  return {
    id: r.id,
    status: r.status as VisibilityReport["status"],
    trigger: r.trigger,
    answers: (r.answers as VisibilityAnswer[]) ?? [],
    moves: (r.moves as NextMove[]) ?? [],
    mentioned: r.mentioned,
    total: r.total,
    createdAt: r.createdAt,
    finishedAt: r.finishedAt,
  };
}

/** A site's checks, newest first. */
export async function listReports(siteId: string, limit = 12): Promise<VisibilityReport[]> {
  const rows = await getDb()
    .select()
    .from(schema.visibilityReport)
    .where(eq(schema.visibilityReport.siteId, siteId))
    .orderBy(desc(schema.visibilityReport.createdAt))
    .limit(limit);
  return rows.map(toReport);
}

/** The latest finished check per site. */
export async function latestDone(siteIds: string[]): Promise<Map<string, VisibilityReport>> {
  const out = new Map<string, VisibilityReport>();
  if (!siteIds.length) return out;
  const rows = await getDb()
    .select()
    .from(schema.visibilityReport)
    .where(and(inArray(schema.visibilityReport.siteId, siteIds), eq(schema.visibilityReport.status, "done")))
    .orderBy(desc(schema.visibilityReport.createdAt));
  for (const r of rows) if (!out.has(r.siteId)) out.set(r.siteId, toReport(r));
  return out;
}

/** True when at least one AI service can be asked. */
export function visibilityEnabled(): boolean {
  return ENGINES.some((e) => engineSetup(e) !== null);
}

/** What the questions need to know about the business, from the live listing and the site. */
export function factsFor(place: Place, category: CategoryId, content: SiteContent, slug: string | null, domain: string | null): Facts {
  const kind = place.primaryTypeLabel || CATEGORIES[category]?.label.split(" or ")[0] || "business";
  return {
    name: place.name,
    city: place.city,
    area: place.area,
    country: place.country,
    kind,
    services: content.services.items.map((s) => s.name).filter(Boolean).slice(0, 2),
    domains: [slug ? siteAddress(slug) : "", domain ?? "", place.website ?? ""].filter(Boolean),
  };
}

const Translated = z.object({ questions: z.array(z.string().min(3).max(300)).length(3) });

/** Customers ask in their own language, so the questions follow the site's. */
async function inLanguage(questions: Question[], language: string): Promise<Question[]> {
  if (language === "en") return questions;
  const name = LANGUAGES[language as keyof typeof LANGUAGES]?.english ?? language;
  const reply = await completeJson(
    [
      { role: "system", content: `Translate each question into ${name}, as a local customer would naturally ask it. Keep business names unchanged. Reply as JSON: {"questions": ["...", "...", "..."]}` },
      { role: "user", content: JSON.stringify({ questions: questions.map((q) => q.text) }) },
    ],
    800,
    0.2,
  );
  const parsed = Translated.safeParse(reply ? extractJson(reply) : null);
  return parsed.success ? questions.map((q, i) => ({ ...q, text: parsed.data.questions[i] })) : questions;
}

const Analysis = z.object({
  answers: z.array(z.object({ named: z.array(z.string().max(120)).max(15) })),
  moves: z.array(z.object({ title: z.string().min(3).max(90), why: z.string().min(3).max(320) })).min(1).max(3),
});

/**
 * Reads the answers: which businesses each one named, in order, and the
 * two or three most useful next moves. Falls back to plain rules.
 */
async function analyse(f: Facts, answers: { question: string; engine: string; text: string; sources: string[] }[]): Promise<{ named: string[][]; moves: NextMove[] | null }> {
  const reply = await completeJson(
    [
      {
        role: "system",
        content: [
          "You help a small local business owner understand what AI assistants say when customers ask for a business like theirs.",
          "For each answer, list the business names it recommends or mentions, in the order they appear (only real business names, not websites like Yelp or Google, not generic words).",
          "Then give 2 or 3 next moves: concrete steps this owner can take this month so AI assistants find and recommend them, based on what the answers show (who was named, which websites were cited, whether they were named).",
          "Write for someone who knows nothing about SEO: plain words, no jargon. Never promise results, rankings or more customers. Each move: a short title (max 10 words) and why (1 or 2 sentences).",
          'Reply as JSON: {"answers": [{"named": ["..."]}, ...one per answer in order], "moves": [{"title": "...", "why": "..."}]}',
        ].join("\n"),
      },
      { role: "user", content: JSON.stringify({ business: { name: f.name, kind: f.kind, city: f.city ?? null }, answers }) },
    ],
    2000,
    0.2,
  );
  const parsed = Analysis.safeParse(reply ? extractJson(reply) : null);
  if (!parsed.success || parsed.data.answers.length !== answers.length) return { named: answers.map(() => []), moves: null };
  return { named: parsed.data.answers.map((a) => a.named), moves: parsed.data.moves };
}

/** Asks every question of every service and reads the answers. Never throws. */
export async function collectAnswers(f: Facts, language: string, timeZone?: string): Promise<{ answers: VisibilityAnswer[]; moves: NextMove[] }> {
  const questions = await inLanguage(buildQuestions(f), language);
  const engines = ENGINES.filter((e) => engineSetup(e) !== null);
  const where = { country: f.country, city: f.city, timeZone };
  const jobs = engines.flatMap((engine) => questions.map((question) => ({ engine, question })));
  const replies = await Promise.all(jobs.map((j) => ask(j.engine, j.question.text, where)));
  const ok = replies.map((r, i) => ({ r, j: jobs[i] })).filter((x) => x.r.ok);
  const { named, moves } = ok.length
    ? await analyse(
        f,
        ok.map(({ r, j }) => ({ question: j.question.text, engine: j.engine, text: r.ok ? r.text.slice(0, 4000) : "", sources: r.ok ? r.sources.map((s) => s.url).slice(0, 8) : [] })),
      )
    : { named: [], moves: null };
  let k = 0;
  const answers: VisibilityAnswer[] = replies.map((r, i) => {
    const { engine, question } = jobs[i];
    if (!r.ok) return { engine, model: r.model, live: r.live, question, answer: "", sources: [], mentioned: false, position: null, named: [], error: r.reason };
    const list = named[k++] ?? [];
    const { position, others } = placeAmong(f.name, list);
    const mentioned = position !== null || mentions(f, r.text, r.sources);
    return { engine, model: r.model, live: r.live, question, answer: r.text.slice(0, 8000), sources: r.sources, mentioned, position, named: others, ...(r.searchWidget ? { searchWidget: r.searchWidget } : {}) };
  });
  return { answers, moves: moves ?? fallbackMoves(answers) };
}

/**
 * Runs a check for a site and saves it. Returns the report, or null when
 * the site is gone or no AI service is set up. The "running" row stops a
 * second check starting while one is in progress.
 */
export async function runCheck(siteId: string, trigger: "owner" | "monthly"): Promise<VisibilityReport | null> {
  if (!visibilityEnabled()) return null;
  const db = getDb();
  const [row] = await db.select().from(schema.site).where(eq(schema.site.id, siteId)).limit(1);
  if (!row) return null;
  const content = SiteContentSchema.parse(row.content);
  const language = siteLanguage(content);
  const place = await getPlace(row.placeId, language).catch(() => null);
  if (!place) return null;
  const id = `vis_${randomBytes(9).toString("base64url")}`;
  await db.insert(schema.visibilityReport).values({ id, siteId, trigger, status: "running" });
  try {
    const facts = factsFor(place, row.category as CategoryId, content, row.publishedAt ? row.slug : null, row.customDomainVerifiedAt ? row.customDomain : null);
    const { answers, moves } = await collectAnswers(facts, language, place.timeZone);
    const answered = answers.filter((a) => a.answer);
    const status = answered.length ? "done" : "failed";
    const [saved] = await db
      .update(schema.visibilityReport)
      .set({ status, answers, moves: answered.length ? moves : [], mentioned: answered.filter((a) => a.mentioned).length, total: answered.length, finishedAt: new Date() })
      .where(eq(schema.visibilityReport.id, id))
      .returning();
    return toReport(saved);
  } catch (error) {
    console.error("Visibility check failed:", error);
    await db.update(schema.visibilityReport).set({ status: "failed", finishedAt: new Date() }).where(eq(schema.visibilityReport.id, id));
    return null;
  }
}

/**
 * Published Starter and Pro sites whose monthly check is due, the longest
 * waiting first.
 */
export async function sitesDueMonthly(limit: number, now = new Date()): Promise<string[]> {
  const db = getDb();
  const sites = await db
    .select({ id: schema.site.id, plan: schema.site.plan, planUntil: schema.site.planUntil })
    .from(schema.site)
    .where(and(isNotNull(schema.site.publishedAt), inArray(schema.site.plan, ["starter", "pro"])));
  const eligible = sites.filter((s) => activePlan(s, now).visibility === "monthly");
  if (!eligible.length) return [];
  const rows = await db
    .select({ siteId: schema.visibilityReport.siteId, createdAt: schema.visibilityReport.createdAt, status: schema.visibilityReport.status })
    .from(schema.visibilityReport)
    .where(inArray(schema.visibilityReport.siteId, eligible.map((s) => s.id)))
    .orderBy(desc(schema.visibilityReport.createdAt));
  const last = new Map<string, Date>();
  const running = new Set<string>();
  for (const r of rows) {
    if (r.status === "running" && now.getTime() - r.createdAt.getTime() < 10 * 60_000) running.add(r.siteId);
    if (r.status === "done" && !last.has(r.siteId)) last.set(r.siteId, r.createdAt);
  }
  return eligible
    .filter((s) => !running.has(s.id) && monthlyDue(activePlan(s, now), last.get(s.id) ?? null, now))
    .sort((a, b) => (last.get(a.id)?.getTime() ?? 0) - (last.get(b.id)?.getTime() ?? 0))
    .slice(0, limit)
    .map((s) => s.id);
}
