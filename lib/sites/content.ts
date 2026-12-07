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

export const PALETTE_IDS = ["teal", "blue", "plum", "sage", "clay", "charcoal"] as const;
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
};

/** Heading typefaces. "modern" and "classic" are the originals; older sites use only those. */
export const FONT_IDS = ["modern", "classic", "grotesk", "friendly"] as const;
export type FontId = (typeof FONT_IDS)[number];

/** How the top of the page is laid out. Older sites have none and use "split". */
export const LAYOUT_IDS = ["split", "banner", "centered", "editorial"] as const;
export type LayoutId = (typeof LAYOUT_IDS)[number];

/** Corner style of buttons, cards and photos. */
export const SHAPE_IDS = ["soft", "round", "square"] as const;
export type ShapeId = (typeof SHAPE_IDS)[number];

/** How the services list is set out. */
export const SERVICE_STYLES = ["lines", "cards", "numbered"] as const;
export type ServiceStyle = (typeof SERVICE_STYLES)[number];

/** Sections whose order on the page can change. Hours and map always follow them. */
export const ORDERABLE_SECTIONS = ["about", "services", "reviews", "gallery", "faq"] as const;
export type OrderableSection = (typeof ORDERABLE_SECTIONS)[number];

export const ACTIONS = ["call", "whatsapp", "directions", "enquiry"] as const;
export type PrimaryAction = (typeof ACTIONS)[number];

export const SECTION_IDS = ["about", "services", "reviews", "gallery", "hours", "location", "faq"] as const;
export type SectionId = (typeof SECTION_IDS)[number];

const text = (max: number) => z.string().trim().max(max);

export const SiteContentSchema = z.object({
  version: z.literal(1),
  theme: z.object({
    palette: z.enum(PALETTE_IDS),
    font: z.enum(FONT_IDS),
    /** A brand colour (#rrggbb). When set it replaces the palette's colours. */
    accent: z
      .string()
      .regex(/^#[0-9a-fA-F]{6}$/)
      .optional(),
    layout: z.enum(LAYOUT_IDS).optional(),
    shape: z.enum(SHAPE_IDS).optional(),
    services: z.enum(SERVICE_STYLES).optional(),
    order: z.array(z.enum(ORDERABLE_SECTIONS)).max(ORDERABLE_SECTIONS.length).optional(),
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
