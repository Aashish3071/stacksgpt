/**
 * The SEO check, the parts without network or database, so they can be
 * tested: reading a page's HTML into facts, the rule-based checks and the
 * score, and finding the business in Google's results.
 *
 * Plans: Free gets one check, Starter one a month, Pro one a week
 * (lib/plans.ts seoCheck).
 */

export const MAX_SEARCHES = 10;
export const MAX_PAGES = 6;

export type PageFacts = {
  path: string;
  status: number;
  ms: number;
  bytes: number;
  title: string;
  description: string;
  h1: string[];
  h2: string[];
  words: number;
  images: number;
  imagesNoAlt: number;
  noindex: boolean;
  canonical: string | null;
  lang: string | null;
  viewport: boolean;
  localSchema: boolean;
  phoneLink: boolean;
  internalLinks: string[];
  /** The start of the readable text, for the AI's content review. */
  excerpt: string;
};

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", rsquo: "’", lsquo: "‘", rdquo: "”", ldquo: "“", ndash: "–", mdash: "—", hellip: "…" };

function decode(text: string): string {
  return text.replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (m, code: string) => {
    if (code[0] === "#") {
      const n = code[1].toLowerCase() === "x" ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10);
      return Number.isFinite(n) && n > 0 && n < 0x110000 ? String.fromCodePoint(n) : "";
    }
    return ENTITIES[code.toLowerCase()] ?? m;
  });
}

const clean = (s: string) => decode(s.replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim();
const attr = (tag: string, name: string) => tag.match(new RegExp(`\\b${name}\\s*=\\s*("([^"]*)"|'([^']*)'|([^\\s>]+))`, "i"))?.slice(2).find((v) => v !== undefined) ?? null;

/**
 * Facts about one page from its HTML. Published StacksGPT pages are in a
 * declarative shadow root (<template shadowrootmode>), which browsers and
 * Google render as part of the page, so that template is read as content.
 */
export function readPage(html: string, url: URL, status = 200, ms = 0): PageFacts {
  const source = html.replace(/<template\b[^>]*\bshadowrootmode\b[^>]*>/gi, "").replace(/<\/template>/gi, "");
  const head = source.match(/<head\b[\s\S]*?<\/head>/i)?.[0] ?? "";
  const metas = [...source.matchAll(/<meta\b[^>]*>/gi)].map((m) => m[0]);
  const meta = (name: string) => metas.find((m) => (attr(m, "name") ?? attr(m, "property") ?? "").toLowerCase() === name);
  const title = clean(head.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] ?? source.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] ?? "");
  const description = decode(attr(meta("description") ?? "", "content") ?? "").replace(/\s+/g, " ").trim();
  const robots = (attr(meta("robots") ?? "", "content") ?? "").toLowerCase();
  const canonicalTag = [...source.matchAll(/<link\b[^>]*>/gi)].map((m) => m[0]).find((l) => (attr(l, "rel") ?? "").toLowerCase() === "canonical");
  const body = source
    .replace(/<(script|style|noscript|svg|head|iframe|template)\b[\s\S]*?<\/\1>/gi, " ")
    .replace(/<!--[\s\S]*?-->/g, " ");
  const heading = (n: number) => [...body.matchAll(new RegExp(`<h${n}\\b[^>]*>([\\s\\S]*?)<\\/h${n}>`, "gi"))].map((m) => clean(m[1])).filter(Boolean);
  const text = clean(body.replace(/<(br|\/p|\/div|\/h[1-6]|\/li|\/section)\b[^>]*>/gi, " \n "));
  const images = [...body.matchAll(/<img\b[^>]*>/gi)].map((m) => m[0]);
  const links = new Set<string>();
  for (const m of body.matchAll(/<a\b[^>]*\bhref\s*=\s*["']([^"'#]+)/gi)) {
    try {
      const to = new URL(decode(m[1]), url);
      if (to.host === url.host && /^https?:$/.test(to.protocol)) links.add(to.pathname.replace(/\/+$/, "") || "/");
    } catch {
      // Not a web address.
    }
  }
  const jsonLd = [...source.matchAll(/<script\b[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)].map((m) => m[1]).join(" ");
  return {
    path: url.pathname.replace(/\/+$/, "") || "/",
    status,
    ms,
    bytes: html.length,
    title,
    description,
    h1: heading(1),
    h2: heading(2).slice(0, 12),
    words: text ? text.split(/\s+/).filter((w) => /\p{L}/u.test(w)).length : 0,
    images: images.length,
    imagesNoAlt: images.filter((i) => !(attr(i, "alt") ?? "").trim()).length,
    noindex: robots.includes("noindex"),
    canonical: canonicalTag ? attr(canonicalTag, "href") : null,
    lang: attr(source.match(/<html\b[^>]*>/i)?.[0] ?? "", "lang"),
    viewport: Boolean(meta("viewport")),
    localSchema: /"@type"\s*:\s*"(LocalBusiness|[A-Za-z]*(Business|Store|Shop|Restaurant|Clinic|Dentist|Physician|Salon|Service|Agency|Office))"/.test(jsonLd),
    phoneLink: /href\s*=\s*["']tel:/i.test(body),
    internalLinks: [...links].slice(0, 40),
    excerpt: text.slice(0, 1500),
  };
}

/* ---------- Rule-based checks ---------- */

export const ISSUE_CODES = [
  "noindex",
  "titleMissing",
  "titleLength",
  "titleDuplicate",
  "descMissing",
  "descLength",
  "h1Missing",
  "h1Many",
  "thin",
  "imgAlt",
  "noLocalSchema",
  "noPhoneLink",
  "noPlace",
  "slow",
  "noViewport",
  "notHttps",
  "noSitemap",
  "broken",
] as const;
export type IssueCode = (typeof ISSUE_CODES)[number];
export type Severity = "high" | "medium" | "low";

export type Issue = { code: IssueCode; severity: Severity; pages: string[]; n?: number };

const SEVERITY: Record<IssueCode, Severity> = {
  noindex: "high",
  broken: "high",
  titleMissing: "high",
  h1Missing: "medium",
  descMissing: "medium",
  noPlace: "medium",
  noLocalSchema: "medium",
  thin: "medium",
  titleDuplicate: "medium",
  titleLength: "low",
  descLength: "low",
  h1Many: "low",
  imgAlt: "low",
  noPhoneLink: "low",
  slow: "medium",
  noViewport: "high",
  notHttps: "high",
  noSitemap: "low",
};

const WEIGHT: Record<Severity, number> = { high: 18, medium: 8, low: 3 };

export type SiteFacts = { https: boolean; sitemap: boolean };

/** The problems found, worst first. `place` is the town or area customers search for. */
export function checkSite(pages: PageFacts[], site: SiteFacts, place: string | null): Issue[] {
  const found = new Map<IssueCode, Issue>();
  const add = (code: IssueCode, page?: string, n?: number) => {
    const issue = found.get(code) ?? { code, severity: SEVERITY[code], pages: [] };
    if (page && !issue.pages.includes(page)) issue.pages.push(page);
    if (n !== undefined) issue.n = Math.max(issue.n ?? 0, n);
    found.set(code, issue);
  };
  const ok = pages.filter((p) => p.status === 200);
  for (const p of pages) if (p.status !== 200) add("broken", p.path, p.status);
  const titles = new Map<string, string[]>();
  for (const p of ok) {
    if (p.noindex) add("noindex", p.path);
    if (!p.title) add("titleMissing", p.path);
    else if (p.title.length > 60 || p.title.length < 15) add("titleLength", p.path, p.title.length);
    if (p.title) titles.set(p.title.toLowerCase(), [...(titles.get(p.title.toLowerCase()) ?? []), p.path]);
    if (!p.description) add("descMissing", p.path);
    else if (p.description.length > 160 || p.description.length < 70) add("descLength", p.path, p.description.length);
    if (!p.h1.length) add("h1Missing", p.path);
    else if (p.h1.length > 1) add("h1Many", p.path, p.h1.length);
    if (p.words < 150) add("thin", p.path, p.words);
    if (p.imagesNoAlt) add("imgAlt", p.path, p.imagesNoAlt);
    if (p.ms > 2500) add("slow", p.path, p.ms);
    if (!p.viewport) add("noViewport", p.path);
  }
  for (const paths of titles.values()) if (paths.length > 1) for (const path of paths) add("titleDuplicate", path);
  const home = ok.find((p) => p.path === "/") ?? ok[0];
  if (home && !ok.some((p) => p.localSchema)) add("noLocalSchema", home.path);
  if (home && !ok.some((p) => p.phoneLink)) add("noPhoneLink", home.path);
  if (home && place) {
    const where = place.toLowerCase();
    const mentioned = ok.some((p) => `${p.title} ${p.h1.join(" ")} ${p.description}`.toLowerCase().includes(where));
    if (!mentioned) add("noPlace", home.path);
  }
  if (!site.https) add("notHttps");
  if (!site.sitemap) add("noSitemap");
  const order: Severity[] = ["high", "medium", "low"];
  return [...found.values()].sort((a, b) => order.indexOf(a.severity) - order.indexOf(b.severity) || ISSUE_CODES.indexOf(a.code) - ISSUE_CODES.indexOf(b.code));
}

/** 0 to 100: starts at 100 and loses points per problem, by how much it matters. */
export function siteScore(issues: Issue[], pagesRead: number): number {
  if (!pagesRead) return 0;
  const lost = issues.reduce((sum, i) => sum + WEIGHT[i.severity], 0);
  return Math.max(0, Math.min(100, 100 - lost));
}

/* ---------- Google positions ---------- */

export type SerpEntry = { position: number; title: string; link?: string; rating?: number; reviews?: number };
export type Ranking = {
  q: string;
  /** Position in Google's web results (1 is first), or null when not in the top results read. */
  web: number | null;
  /** Position in Google Maps results, or null. */
  maps: number | null;
  /** The businesses above this one (or the top 3 when it is not found). */
  above: SerpEntry[];
};

const host = (link: string) => {
  try {
    return new URL(link).hostname.toLowerCase().replace(/^www\./, "");
  } catch {
    return "";
  }
};

const words = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();

/** True when a result is this business: same website host, or the same name. */
export function isUs(entry: { title: string; link?: string }, us: { hosts: string[]; name: string }): boolean {
  if (entry.link && us.hosts.includes(host(entry.link))) return true;
  const a = words(entry.title);
  const b = words(us.name);
  return Boolean(b) && (a === b || (b.length >= 6 && a.startsWith(b)));
}

export function rankingFor(q: string, web: SerpEntry[], maps: SerpEntry[], us: { hosts: string[]; name: string }): Ranking {
  const w = web.find((e) => isUs(e, us));
  const m = maps.find((e) => isUs(e, us));
  // Competitors: the Maps results above us (local searches are won there), else the web results above.
  const list = maps.length ? maps : web;
  const mine = maps.length ? m : w;
  const above = list.filter((e) => !isUs(e, us) && (!mine || e.position < mine.position)).slice(0, 3);
  return { q, web: w?.position ?? null, maps: m?.position ?? null, above };
}

/* ---------- When a check may run ---------- */

const DAY = 86_400_000;

/**
 * Whether the owner may run a check now, and when the next one is due.
 * Free: one check ever. Starter: every 30 days. Pro: every 7 days.
 */
export function nextCheck(plan: "once" | "monthly" | "weekly", last: Date | null, now = new Date()): { allowed: boolean; due: Date | null } {
  if (!last) return { allowed: true, due: now };
  if (plan === "once") return { allowed: false, due: null };
  const due = new Date(last.getTime() + (plan === "weekly" ? 7 : 30) * DAY);
  return { allowed: due.getTime() <= now.getTime(), due };
}

/** Cleans the owner's list of searches: trimmed, no repeats, at most ten. */
export function cleanSearches(list: string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of list) {
    const q = raw.replace(/\s+/g, " ").trim().slice(0, 80);
    if (q.length < 3 || seen.has(q.toLowerCase())) continue;
    seen.add(q.toLowerCase());
    out.push(q);
    if (out.length >= MAX_SEARCHES) break;
  }
  return out;
}

/** Searches to start with when the AI is not available: the trade, in the area and the town. */
export function defaultSearches(trade: string, area: string | null, city: string | null): string[] {
  const t = trade.toLowerCase();
  return cleanSearches([area ? `${t} ${area}` : "", city ? `${t} ${city}` : "", city ? `${t} near me` : `${t} near me`, area && city ? `${t} in ${area} ${city}` : ""]);
}
