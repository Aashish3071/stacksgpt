/**
 * Post-generation checks on AI copy. The model is told these rules; this file
 * enforces them, because a site that claims "painless, guaranteed results" or
 * "15 years of experience" it never had is the worst thing we could ship.
 * See docs/SITE_BUILDER_SPEC.md section 8.
 */
import type { Preset } from "./presets";
import { PLACEHOLDER_RE, type GeneratedCopy } from "./schema";

const GLOBAL_BANNED = [
  "best",
  "no. 1",
  "no.1",
  "number one",
  "#1",
  "most trusted",
  "top-rated",
  "top rated",
  "leading",
  "world-class",
  "world class",
  "guaranteed",
  "100%",
  "cheapest",
  "award-winning",
];

/** Patterns that usually mean an invented fact. */
const INVENTED_FACT_PATTERNS: [RegExp, string][] = [
  [/\b\d+\s*\+?\s*(?:years?|yrs)\b/i, "years of experience"],
  [/\b\d[\d,]*\s*\+?\s*(?:patients|clients|projects|families|smiles|homes|customers|sessions)\b/i, "a count of clients or projects"],
  [/(?:₹|\brs\.?\s*\d|\binr\b|\$)/i, "a price"],
  [/\b\d+\s*%/, "a percentage"],
  [/\b(?:bds|mds|ph\.?d|m\.?phil|rci|msc|m\.?a\.?|fellowship)\b/i, "a qualification"],
];

export const LIMITS = {
  tagline: 80,
  heroHeading: 70,
  heroSub: 180,
  heading: 60,
  aboutBody: 1200,
  serviceTitle: 60,
  serviceDescription: 220,
  servicesMin: 2,
  servicesMax: 8,
  faqMin: 2,
  faqMax: 6,
  faqQ: 120,
  faqA: 400,
  seoTitle: 60,
  seoDescMin: 110,
  seoDescMax: 160,
};

function stripPlaceholders(text: string) {
  return text.replace(PLACEHOLDER_RE, " ");
}

function escapeRe(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function wordRe(word: string) {
  // Whole-word match that also works for tokens like "no.1" or "#1".
  return new RegExp(`(?:^|[^\\p{L}\\p{N}])${escapeRe(word)}(?=$|[^\\p{L}\\p{N}])`, "iu");
}

/** House style: no em dashes; tidy whitespace. Applied to every string. */
export function normaliseText(text: string) {
  return text
    .replace(/\s*—\s*/g, ", ")
    .replace(/\s*–\s*/g, " to ")
    .replace(/\s+/g, " ")
    .trim();
}

export function normaliseCopy(copy: GeneratedCopy): GeneratedCopy {
  const n = normaliseText;
  return {
    tagline: n(copy.tagline),
    hero: { heading: n(copy.hero.heading), subheading: n(copy.hero.subheading) },
    about: { heading: n(copy.about.heading), body: copy.about.body.split(/\n{2,}/).map(n).join("\n\n") },
    services: {
      heading: n(copy.services.heading),
      items: copy.services.items.map((i) => ({ title: n(i.title), description: n(i.description) })),
    },
    faq: { heading: n(copy.faq.heading), items: copy.faq.items.map((i) => ({ q: n(i.q), a: n(i.a) })) },
    ctaBand: { heading: n(copy.ctaBand.heading) },
    seo: { title: n(copy.seo.title), description: n(copy.seo.description) },
  };
}

/**
 * Returns a list of human-readable problems. Empty means the copy may be used.
 * `facts` is text the owner or Google supplied; numbers that appear there
 * (e.g. a year in the business name) are not treated as invented.
 */
export function checkCopy(copy: GeneratedCopy, preset: Preset, facts = ""): string[] {
  const problems: string[] = [];
  const banned = [...GLOBAL_BANNED, ...preset.bannedWords];
  const factText = facts.toLowerCase();

  const fields: [string, string, number?][] = [
    ["tagline", copy.tagline, LIMITS.tagline],
    ["hero heading", copy.hero.heading, LIMITS.heroHeading],
    ["hero subheading", copy.hero.subheading, LIMITS.heroSub],
    ["about heading", copy.about.heading, LIMITS.heading],
    ["about body", copy.about.body, LIMITS.aboutBody],
    ["services heading", copy.services.heading, LIMITS.heading],
    ["faq heading", copy.faq.heading, LIMITS.heading],
    ["call-to-action heading", copy.ctaBand.heading, LIMITS.heading],
    ["SEO title", copy.seo.title, LIMITS.seoTitle],
    ["SEO description", copy.seo.description, LIMITS.seoDescMax],
  ];
  copy.services.items.forEach((s, i) => {
    fields.push([`service ${i + 1} title`, s.title, LIMITS.serviceTitle]);
    fields.push([`service ${i + 1} description`, s.description, LIMITS.serviceDescription]);
  });
  copy.faq.items.forEach((f, i) => {
    fields.push([`FAQ ${i + 1} question`, f.q, LIMITS.faqQ]);
    fields.push([`FAQ ${i + 1} answer`, f.a, LIMITS.faqA]);
  });

  for (const [label, value, max] of fields) {
    if (!value.trim()) {
      problems.push(`${label} is empty`);
      continue;
    }
    if (max && value.length > max) problems.push(`${label} is ${value.length} characters (max ${max})`);
    const text = stripPlaceholders(value);
    for (const word of banned) {
      if (wordRe(word).test(text) && !factText.includes(word)) {
        problems.push(`${label} uses the banned word "${word}"`);
      }
    }
    for (const [re, what] of INVENTED_FACT_PATTERNS) {
      const m = text.match(re);
      if (m && !factText.includes(m[0].toLowerCase())) {
        problems.push(`${label} states ${what} ("${m[0]}") that was not supplied`);
      }
    }
  }

  if (copy.seo.description.length < LIMITS.seoDescMin) {
    problems.push(`SEO description is ${copy.seo.description.length} characters (min ${LIMITS.seoDescMin})`);
  }
  if (PLACEHOLDER_RE.test(copy.seo.title) || PLACEHOLDER_RE.test(copy.seo.description)) {
    problems.push("SEO fields must not contain placeholders");
  }
  PLACEHOLDER_RE.lastIndex = 0;

  const n = copy.services.items.length;
  if (n < LIMITS.servicesMin || n > LIMITS.servicesMax) {
    problems.push(`${n} services (expected ${LIMITS.servicesMin} to ${LIMITS.servicesMax})`);
  }
  const f = copy.faq.items.length;
  if (f < LIMITS.faqMin || f > LIMITS.faqMax) {
    problems.push(`${f} FAQs (expected ${LIMITS.faqMin} to ${LIMITS.faqMax})`);
  }

  return problems;
}
