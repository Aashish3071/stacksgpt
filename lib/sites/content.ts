import { z } from "zod";
import { LANGUAGE_IDS } from "./languages";

/** Shared by the server (validation) and the editor (types). No secrets here. */

export const CATEGORY_IDS = [
  "dentist",
  "doctor",
  "physiotherapist",
  "therapist",
  "veterinarian",
  "beauty",
  "fitness",
  "lawyer",
  "accountant",
  "interior_designer",
  "real_estate",
  "trades",
  "restaurant",
  "education",
  "photographer",
  "other",
] as const;
export type CategoryId = (typeof CATEGORY_IDS)[number];

export const PALETTE_IDS = ["teal", "blue", "plum", "sage", "clay", "charcoal", "ink", "olive", "rose", "ochre"] as const;
export type PaletteId = (typeof PALETTE_IDS)[number];

export type Palette = {
  label: string;
  primary: string;
  primaryInk: string;
  bg: string;
  surface: string;
  soft: string;
  ink: string;
  muted: string;
};

export const PALETTES: Record<PaletteId, Palette> = {
  teal: { label: "Calm teal", primary: "#0f766e", primaryInk: "#ffffff", bg: "#f6fbfa", surface: "#ffffff", soft: "#dcf1ee", ink: "#0b2f2c", muted: "#4d6662" },
  blue: { label: "Trust blue", primary: "#2453d4", primaryInk: "#ffffff", bg: "#f6f8fd", surface: "#ffffff", soft: "#e2eafc", ink: "#101b33", muted: "#4e5b74" },
  plum: { label: "Soft plum", primary: "#6d5ba8", primaryInk: "#ffffff", bg: "#faf8fd", surface: "#ffffff", soft: "#ebe6f5", ink: "#2a2440", muted: "#615a75" },
  sage: { label: "Sage green", primary: "#4f7a5f", primaryInk: "#ffffff", bg: "#f7f9f5", surface: "#ffffff", soft: "#e2ebe1", ink: "#1f2b22", muted: "#58665b" },
  clay: { label: "Warm clay", primary: "#b5562f", primaryInk: "#ffffff", bg: "#fbf7f2", surface: "#ffffff", soft: "#f3e4d7", ink: "#2a221d", muted: "#6b5d53" },
  charcoal: { label: "Charcoal", primary: "#26241f", primaryInk: "#ffffff", bg: "#f7f6f3", surface: "#ffffff", soft: "#e9e6df", ink: "#1b1a17", muted: "#5f5b52" },
  ink: { label: "Deep ink", primary: "#1f3a5f", primaryInk: "#ffffff", bg: "#f5f7fa", surface: "#ffffff", soft: "#dfe6ef", ink: "#0f1b2b", muted: "#4b5868" },
  olive: { label: "Olive", primary: "#56652a", primaryInk: "#ffffff", bg: "#f8f8f1", surface: "#ffffff", soft: "#e7e9d4", ink: "#22261a", muted: "#5c6150" },
  rose: { label: "Dusty rose", primary: "#9e4357", primaryInk: "#ffffff", bg: "#fcf6f6", surface: "#ffffff", soft: "#f3e0e3", ink: "#2e1d21", muted: "#6b5559" },
  ochre: { label: "Ochre", primary: "#8a5d0c", primaryInk: "#ffffff", bg: "#fcf9f1", surface: "#ffffff", soft: "#f3e8cf", ink: "#2a2216", muted: "#66594a" },
};

/**
 * Page layouts. Each one arranges the same sections differently, so two
 * businesses of the same kind do not get the same-looking page.
 * split: text beside a photo. cover: a full-width photo behind the headline.
 * editorial: a centred headline over a wide photo, ruled lists.
 * cards: soft tinted page with rounded cards.
 */
export const LAYOUT_IDS = ["split", "cover", "editorial", "cards"] as const;
export type LayoutId = (typeof LAYOUT_IDS)[number];

/** Heading typefaces: modern (Inter), classic (Source Serif), grotesk (Schibsted Grotesk). */
export const FONT_IDS = ["modern", "classic", "grotesk"] as const;
export type FontId = (typeof FONT_IDS)[number];

export const ACTIONS = ["call", "whatsapp", "directions", "enquiry"] as const;
export type PrimaryAction = (typeof ACTIONS)[number];

export const SECTION_IDS = ["about", "services", "reviews", "gallery", "hours", "location", "faq"] as const;
export type SectionId = (typeof SECTION_IDS)[number];

export const MAX_OWNER_PHOTOS = 12;
export const MAX_CODE_HTML = 150_000;
export const MAX_CODE_CSS = 80_000;

/** The pages of an AI-coded site besides the home page, in menu order. */
export const PAGE_IDS = ["services", "about", "contact"] as const;
export type PageId = (typeof PAGE_IDS)[number];

/** Sections whose order the AI can change. Header, hero, closing call and footer stay fixed. */
export const ORDER_IDS = ["about", "services", "reviews", "gallery", "visit", "faq"] as const;
export type OrderId = (typeof ORDER_IDS)[number];
export const DEFAULT_ORDER: OrderId[] = [...ORDER_IDS];

const text = (max: number) => z.string().trim().max(max);

/**
 * One SEO page: a service, or a town or neighbourhood the business serves.
 * The owner gives the name; the AI writes the summary (also the page's
 * search description) and the body (paragraphs split by blank lines).
 * Empty text means "not written yet", and such a page is not shown.
 */
export const SeoPageSchema = z.object({
  name: text(60).min(1),
  slug: z.string().max(70),
  summary: text(200),
  body: text(2400),
});
export type SeoPage = z.infer<typeof SeoPageSchema>;

export const SeoSchema = z.object({
  /** The home page's title and description in search results. Missing: made from the listing. */
  title: text(70).optional(),
  description: text(170).optional(),
  services: z.array(SeoPageSchema).max(12).optional(),
  areas: z.array(SeoPageSchema).max(10).optional(),
  /** When the AI last wrote the pages (ISO time). */
  written: z.string().max(30).optional(),
  /** How many times the AI wrote them today ("2026-12-09"), for the daily limit. */
  runs: z.object({ day: z.string().max(10), n: z.number().int().min(0).max(1000) }).optional(),
});
export type SeoSettings = z.infer<typeof SeoSchema>;

export const SiteContentSchema = z.object({
  version: z.literal(1),
  theme: z.object({
    palette: z.enum(PALETTE_IDS),
    font: z.enum(FONT_IDS),
    /** Missing on older sites, which use "split". */
    layout: z.enum(LAYOUT_IDS).optional(),
    /** A brand colour the AI picked ("#1f6f5c"); overrides the palette when set. */
    accent: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional(),
  }),
  hero: z.object({
    headline: text(90).min(1),
    subheadline: text(240),
    primaryAction: z.enum(ACTIONS),
  }),
  about: z.object({ heading: text(80), body: text(1200) }),
  services: z.object({
    heading: text(80),
    items: z.array(z.object({ name: text(60).min(1), description: text(240) })).max(12),
  }),
  faq: z.array(z.object({ q: text(160).min(1), a: text(600) })).max(8),
  /**
   * Photos the owner attached in chat (stored in our Blob store, not
   * Google's). Shown before the Google listing photos; the first one leads
   * the page.
   */
  photos: z
    // `ai`: made by the image model, not a real photo of the business.
    .array(z.object({ url: z.url().max(500), alt: text(140).optional(), ai: z.boolean().optional() }))
    .max(MAX_OWNER_PHOTOS)
    .optional(),
  /**
   * "ai": the site shows only the pictures in `photos` (AI-made, or the
   * owner's own), never the Google listing's, whose street and stair shots
   * landed in the wrong places. Older sites leave it unset and still show
   * Google photos after their own.
   */
  photoSource: z.literal("ai").optional(),
  /**
   * The build running on the server (app/api/build): its steps in order,
   * the next one to run, and when it last moved. The editor follows it, so
   * a phone that locks or loses its connection does not stop the build.
   */
  job: z
    .object({
      id: z.string().max(40),
      steps: z.array(z.string().max(20)).max(8),
      next: z.number().int().min(0).max(8),
      attempt: z.number().int().min(0).max(3),
      at: z.number(),
      done: z.boolean().optional(),
      request: z.string().max(1000).optional(),
      /** For "edit:<page>" steps: the owner's request for that page, in step order. */
      tasks: z.array(z.string().max(1000)).max(8).optional(),
      /** Whether each step was done and checked, in step order (filled as the job runs). */
      results: z.array(z.boolean()).max(8).optional(),
      /** Extra edits this job used (see pageEdits); given back for tasks that could not be done. */
      charged: z.number().int().min(0).max(8).optional(),
    })
    .optional(),
  /**
   * Edits used this month beyond the chat messages themselves: a message
   * that changes several pages uses one edit per page (the message counts
   * one). Changed only on the server.
   */
  pageEdits: z.object({ month: z.string().max(7), n: z.number().int().min(0).max(10000) }).optional(),
  /**
   * The owner's private name for this website in Studio (the dashboard), for
   * telling several sites apart. Never shown on the website itself, which
   * always uses the business name from Google.
   */
  label: text(60).optional(),
  /** The owner's own logo (our Blob store). Without one, the site shows the name only, never a made-up mark. */
  logo: z.object({ url: z.url().max(500) }).optional(),
  /**
   * The page the AI designed and coded itself (HTML and CSS, sanitised on
   * save; see lib/sites/codegen.ts). When set, it is shown instead of the
   * building-block layout. Live Google parts are placeholders filled in on
   * each view (lib/sites/custom.ts), so no listing content is stored.
   */
  code: z
    .object({
      html: z.string().max(MAX_CODE_HTML),
      css: z.string().max(MAX_CODE_CSS),
      fonts: z.array(z.string().max(80)).max(4),
      /**
       * The other pages (html is the home page). They share the CSS, and
       * their header and footer are copies of the home page's.
       */
      /** 1: built from the section kit (lib/sites/kit), whose CSS is added when it is shown. */
      kit: z.literal(1).optional(),
      pages: z
        .array(z.object({ id: z.enum(PAGE_IDS), html: z.string().max(MAX_CODE_HTML) }))
        .max(PAGE_IDS.length)
        .optional(),
    })
    .optional(),
  /**
   * Pro plan: the site in a second language. Each page's HTML translated by
   * the AI (same CSS and layout); pages not translated yet show in the main
   * language. Shown at /{language}/… on the published site.
   */
  second: z
    .object({
      language: z.enum(LANGUAGE_IDS),
      pages: z
        .array(z.object({ id: z.enum(["home", ...PAGE_IDS]), html: z.string().max(MAX_CODE_HTML) }))
        .max(PAGE_IDS.length + 1),
    })
    .optional(),
  /** The order of the page's middle sections, as the AI arranged them. Missing means the default. */
  order: z.array(z.enum(ORDER_IDS)).max(ORDER_IDS.length).optional(),
  sections: z.object(Object.fromEntries(SECTION_IDS.map((id) => [id, z.boolean()])) as Record<SectionId, z.ZodBoolean>),
  contact: z.object({
    /** Owner-entered numbers and email. Empty means "use the Google listing". */
    phone: text(20).regex(/^[+\d\s()-]*$/, "Use digits, spaces and + only"),
    whatsapp: text(20).regex(/^[+\d\s()-]*$/, "Use digits, spaces and + only"),
    email: z.union([z.literal(""), z.email().max(120)]),
  }),
  /** The language the site is written in. Missing on older sites, which are English. */
  language: z.enum(LANGUAGE_IDS).optional(),
  /** Whether the first draft came from the language model or from the category template. */
  source: z.enum(["ai", "template"]),
  /**
   * What the owner told us before the first build (all optional), and the
   * text of their current website. These are the owner's own facts, so
   * prices, years and team names from here may appear on the site.
   */
  brief: z
    .object({
      services: text(1500),
      years: text(120),
      team: text(800),
      different: text(800),
      booking: text(300),
      tone: text(160),
      website: z.object({ url: z.string().max(500), title: text(200), text: z.string().max(8000) }).optional(),
    })
    .optional(),
  /**
   * Search set-up: titles, descriptions, and the service and area pages
   * (lib/sites/seo.ts). Saved to the draft and the live site at once, since
   * it is not a design change the owner needs to review first.
   */
  seo: SeoSchema.optional(),
  /** Emails to the owner. Missing means on. */
  alerts: z.object({ enquiryEmails: z.boolean() }).optional(),
  /**
   * Set only on test sites made in the model lab (/studio/lab), which are
   * hidden from the dashboard. Which model built it, how long it took, and
   * the owner's blind score.
   */
  lab: z
    .object({
      run: z.string().max(40),
      benchmark: z.string().max(120),
      model: z.string().max(80),
      status: z.enum(["waiting", "built", "failed"]),
      seconds: z.number().min(0).max(1000).optional(),
      reason: z.string().max(300).optional(),
      score: z.number().int().min(1).max(10).optional(),
      note: z.string().max(500).optional(),
    })
    .optional(),
});

export type SiteContent = z.infer<typeof SiteContentSchema>;

export const SECTION_LABELS: Record<SectionId, string> = {
  about: "About",
  services: "Services",
  reviews: "Google reviews",
  gallery: "Photos",
  hours: "Opening hours",
  location: "Map and address",
  faq: "Questions",
};

export const ACTION_LABELS: Record<PrimaryAction, string> = {
  call: "Call button",
  whatsapp: "WhatsApp button",
  directions: "Directions button",
  enquiry: "Enquiry by email",
};

/** "2026-12": the month that monthly edit counts belong to (UTC). */
export function editMonth(now = new Date()): string {
  return now.toISOString().slice(0, 7);
}

/** Extra page edits used this month (see pageEdits). */
export function extraEdits(content: SiteContent, now = new Date()): number {
  return content.pageEdits?.month === editMonth(now) ? content.pageEdits.n : 0;
}

/** Content with `delta` extra page edits added this month (never below zero). */
export function withExtraEdits(content: SiteContent, delta: number, now = new Date()): SiteContent {
  const n = Math.max(0, extraEdits(content, now) + delta);
  return { ...content, pageEdits: { month: editMonth(now), n } };
}
