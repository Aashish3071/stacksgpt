import { breaksRules, ownerSupplied } from "./copy";
import type { SiteContent } from "./content";
import { siteLanguage } from "./languages";

/**
 * Checks an AI-edited site against what the owner actually said. Any text
 * the model changed that breaks the writing rules, or any contact detail
 * the owner did not type, is put back the way it was (or, for a new list
 * item, left out).
 */

type Path = (string | number)[];

function strings(value: unknown, path: Path = [], out: [Path, string][] = []): [Path, string][] {
  if (typeof value === "string") out.push([path, value]);
  else if (Array.isArray(value)) value.forEach((v, i) => strings(v, [...path, i], out));
  else if (value && typeof value === "object") {
    for (const [k, v] of Object.entries(value)) strings(v, [...path, k], out);
  }
  return out;
}

function getAt(obj: unknown, path: Path): unknown {
  return path.reduce<unknown>((o, k) => (o == null ? undefined : (o as Record<string | number, unknown>)[k]), obj);
}

function setAt(obj: unknown, path: Path, value: unknown) {
  const parent = getAt(obj, path.slice(0, -1)) as Record<string | number, unknown>;
  parent[path[path.length - 1]] = value;
}

const digits = (s: string) => s.replace(/\D/g, "");

function contactAllowed(path: Path, value: string, ownerTexts: string[]): boolean {
  if (!value.trim()) return true;
  if (path[1] === "email") return ownerTexts.some((t) => t.toLowerCase().includes(value.trim().toLowerCase()));
  // Compare the last 10 digits so "+91 98200 12345" matches "9820012345".
  const want = digits(value).slice(-10);
  return want.length >= 6 && ownerTexts.some((t) => digits(t).includes(want));
}

export function enforceRules(
  before: SiteContent,
  after: SiteContent,
  ownerTexts: string[],
): { content: SiteContent; blocked: boolean } {
  const out = structuredClone(after);
  const removals = new Map<string, Set<number>>();
  let blocked = false;

  for (const [path, value] of strings(after)) {
    // Photo URLs are checked against the owner's uploads in chatEdit.
    // Code is checked as a whole in codegen.ts.
    if (path[0] === "photos" || path[0] === "code") continue;
    const old = getAt(before, path);
    if (old === value) continue;

    const allowed =
      path[0] === "contact"
        ? contactAllowed(path, value, ownerTexts)
        : !breaksRules(value) || ownerSupplied(value, ownerTexts);
    if (allowed) continue;

    blocked = true;
    if (typeof old === "string") {
      setAt(out, path, old);
    } else {
      // A new list item: drop the whole item.
      const index = path.findLastIndex((k) => typeof k === "number");
      const listKey = JSON.stringify(path.slice(0, index));
      if (!removals.has(listKey)) removals.set(listKey, new Set());
      removals.get(listKey)!.add(path[index] as number);
    }
  }

  for (const [listKey, indexes] of removals) {
    const list = getAt(out, JSON.parse(listKey) as Path) as unknown[];
    const kept = list.filter((_, i) => !indexes.has(i));
    list.splice(0, list.length, ...kept);
  }

  // A WhatsApp or enquiry button needs its contact detail.
  if (out.hero.primaryAction === "whatsapp" && !out.contact.whatsapp) out.hero.primaryAction = before.hero.primaryAction;
  if (out.hero.primaryAction === "enquiry" && !out.contact.email) out.hero.primaryAction = before.hero.primaryAction;

  return { content: out, blocked };
}

const PART_LABELS: [keyof SiteContent, string][] = [
  ["theme", "Colours and style"],
  ["hero", "Top of the page"],
  ["about", "About"],
  ["services", "Services"],
  ["faq", "Questions"],
  ["sections", "Sections shown"],
  ["order", "Sections shown"],
  ["contact", "Contact details"],
  ["photos", "Photos"],
  ["code", "Design"],
];

/** Plain labels for the parts of the site that differ. */
export function changedParts(before: SiteContent, after: SiteContent): string[] {
  const parts = [...new Set(PART_LABELS.filter(([k]) => JSON.stringify(before[k]) !== JSON.stringify(after[k])).map(([, label]) => label))];
  if (siteLanguage(before) !== siteLanguage(after)) parts.push("Language");
  return parts;
}
