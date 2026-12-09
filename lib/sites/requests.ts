import "server-only";
import { aiFake } from "@/lib/env";
import { completeJson } from "@/lib/ai/freemodel";
import { PAGE_KEYS, type PageKey } from "./pages";

/**
 * One chat message can ask for work on several pages ("new picture for the
 * hygiene card, and create the About and Contact pages"). The editor
 * changes one page per request, so the message is split: the part for the
 * page the owner is looking at is done at once, the rest runs as a
 * background job, one page at a time (lib/sites/build-job.ts).
 */

export type PageTask = { page: PageKey; task: string };
export type SplitRequest = { here: string; others: PageTask[] };

const NAMES: Record<PageKey, RegExp> = {
  home: /\bhome\s*(page|tab)?\b/i,
  services: /\bservices?\b/i,
  about: /\babout(\s+us)?\b/i,
  contact: /\bcontact(\s+us)?\b/i,
};

/** Pages the message names as pages ("the About page", "pages for about and contact"). */
export function namedPages(message: string): PageKey[] {
  const page = /\b(pages?|tabs?)\b/i;
  if (!page.test(message)) return [];
  const sentences = message.split(/(?<=[.!?\n])\s*/);
  const found = new Set<PageKey>();
  for (const s of sentences) {
    if (!page.test(s)) continue;
    for (const key of PAGE_KEYS) {
      // "about" is an ordinary word: only "about page", "about us" or "about" in a list of pages.
      if (key === "about" && !/\babout(\s+us)?\s*(page|tab)|\b(pages?|tabs?)\s+(of|for|like|called)?\s*(the\s+)?about\b|\babout\s*(and|&|,)\s*(contact|services|home)|\b(contact|services|home)\s*(and|&|,)\s*about\b|\babout us\b/i.test(s)) continue;
      if (key === "home" && !/\bhome\s*(page|tab)/i.test(s)) continue;
      if (NAMES[key].test(s)) found.add(key);
    }
  }
  return [...found];
}

/**
 * Splits the message by page. Without other pages named, all of it is for
 * this page. The text model does the splitting; if it cannot, every named
 * page gets the whole message.
 */
export async function splitRequest(message: string, current: PageKey): Promise<SplitRequest> {
  const named = namedPages(message).filter((p) => p !== current);
  if (!named.length) return { here: message, others: [] };
  const fallback: SplitRequest = { here: message, others: named.map((page) => ({ page, task: message })) };
  if (aiFake) return fallback;
  const text = await completeJson(
    [
      {
        role: "system",
        content: `A website has these pages: ${PAGE_KEYS.join(", ")}. The owner is looking at the "${current}" page and sent one message that may ask for work on several pages. Split it into the work for each page, keeping the owner's own words and every detail (pictures, sections, wording). Work that names no page is for the "${current}" page. Asking to create, add or build a page is work for that page. Reply as JSON: {"tasks": [{"page": "home|services|about|contact", "task": "..."}]}, one entry per page that has work.`,
      },
      { role: "user", content: message },
    ],
    800,
    0.2,
  ).catch(() => null);
  try {
    const tasks = text ? (JSON.parse(text.replace(/^```(?:json)?\s*|\s*```$/g, "")) as { tasks?: unknown }).tasks : null;
    if (!Array.isArray(tasks)) return fallback;
    const byPage = new Map<PageKey, string[]>();
    for (const t of tasks) {
      const page = (t as { page?: unknown })?.page;
      const task = (t as { task?: unknown })?.task;
      if (typeof page !== "string" || typeof task !== "string" || !task.trim()) continue;
      const key = page.toLowerCase() as PageKey;
      if (!PAGE_KEYS.includes(key)) continue;
      byPage.set(key, [...(byPage.get(key) ?? []), task.trim().slice(0, 900)]);
    }
    if (!byPage.size) return fallback;
    const here = (byPage.get(current) ?? []).join(" ");
    const others = [...byPage].filter(([p]) => p !== current).map(([page, list]) => ({ page, task: list.join(" ") }));
    return { here, others };
  } catch {
    return fallback;
  }
}
