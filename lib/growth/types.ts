/**
 * Words of the SEO landing pages: industry pages (/for/dentists), comparison
 * pages (/alternatives/zarla) and the free local SEO check (/tools/…).
 * Every language has the same shape; tests/growth-pages.test.ts checks it.
 * `{name}`-style holes are filled by `fill()` from lib/i18n/messages.
 */

export const INDUSTRY_SLUGS = ["dentists", "physiotherapists", "hair-salons", "plumbers", "electricians", "restaurants"] as const;
export type IndustrySlug = (typeof INDUSTRY_SLUGS)[number];

export const COMPETITOR_SLUGS = ["zarla", "wix", "squarespace"] as const;
export type CompetitorSlug = (typeof COMPETITOR_SLUGS)[number];

export const TOOL_SLUGS = ["local-seo-check"] as const;
export type ToolSlug = (typeof TOOL_SLUGS)[number];

/** The checks the free tool runs. Their words are in GrowthCopy.tool.checks. */
export const CHECK_IDS = [
  "gbpFound",
  "gbpWebsite",
  "gbpHours",
  "gbpPhotos",
  "gbpReviews",
  "gbpPhone",
  "siteReachable",
  "https",
  "title",
  "description",
  "h1",
  "mobile",
  "schema",
  "tapToCall",
  "city",
  "words",
  "imageAlt",
  "socialPreview",
] as const;
export type CheckId = (typeof CHECK_IDS)[number];

type Seo = {
  /** Under 60 characters. */
  title: string;
  /** 110 to 160 characters. */
  description: string;
};

type Faq = { q: string; a: string };

export type IndustryCopy = Seo & {
  /** "Dentists": the hub card and breadcrumbs. */
  name: string;
  kicker: string;
  h1: string;
  lead: string;
  /** What goes wrong for this trade today, three short cards. */
  pains: { title: string; text: string }[];
  /** Things customers type into Google or ask ChatGPT. */
  searches: string[];
  /** What a site for this trade covers, a line each. */
  covers: string[];
  faq: Faq[];
};

/** A yes/no/partly cell, with a short note. */
export type Cell = { mark: "yes" | "no" | "part"; text: string };

export type CompetitorCopy = Seo & {
  name: string;
  h1: string;
  lead: string;
  /** Rows of the comparison table: [topic, StacksGPT, competitor]. */
  rows: { topic: string; us: Cell; them: Cell }[];
  differentTitle: string;
  different: { title: string; text: string }[];
  /** An honest list of when the competitor fits better. */
  pickThemTitle: string;
  pickThem: string[];
  faq: Faq[];
  /** "Prices and features checked on 9 December 2026 …" */
  checked: string;
};

export type GrowthCopy = {
  ui: {
    breadcrumbHome: string;
    menuIndustries: string;
    menuAlternatives: string;
    menuTools: string;
    startPlaceholder: string;
    startLabel: string;
    startButton: string;
    startNote: string;
    checkLink: string;
    problemKicker: string;
    problemTitle: string;
    searchesKicker: string;
    searchesTitle: string;
    searchesText: string;
    coversTitle: string;
    featuresKicker: string;
    featuresTitle: string;
    features: { title: string; text: string }[];
    stepsTitle: string;
    steps: { title: string; text: string }[];
    priceKicker: string;
    priceTitle: string;
    priceText: string;
    priceFree: string;
    priceFreeText: string;
    priceStarter: string;
    priceStarterText: string;
    pricePro: string;
    priceProText: string;
    perMonth: string;
    priceLink: string;
    honestTitle: string;
    honest: string[];
    faqTitle: string;
    sharedFaq: Faq[];
    closingTitle: string;
    closingText: string;
    tableTopic: string;
    otherIndustries: string;
    otherAlternatives: string;
    industriesHub: Seo & { h1: string; lead: string };
    alternativesHub: Seo & { h1: string; lead: string };
    toolsHub: Seo & { h1: string; lead: string };
    yes: string;
    no: string;
    partly: string;
  };
  industries: Record<IndustrySlug, IndustryCopy>;
  competitors: Record<CompetitorSlug, CompetitorCopy>;
  tool: Seo & {
    name: string;
    kicker: string;
    h1: string;
    lead: string;
    nameLabel: string;
    namePlaceholder: string;
    cityLabel: string;
    cityPlaceholder: string;
    websiteLabel: string;
    websitePlaceholder: string;
    websiteHint: string;
    button: string;
    checking: string;
    needInput: string;
    badWebsite: string;
    tooMany: string;
    unavailable: string;
    resultTitle: string;
    /** "{passed} of {total} checks passed" */
    score: string;
    googleGroup: string;
    websiteGroup: string;
    /** "We checked {name}, {address}" */
    foundAs: string;
    checkedSite: string;
    fixTitle: string;
    allGood: string;
    ctaTitle: string;
    ctaText: string;
    ctaButton: string;
    privacy: string;
    whatTitle: string;
    what: string[];
    faq: Faq[];
    checks: Record<CheckId, { label: string; pass: string; fail: string }>;
  };
};
