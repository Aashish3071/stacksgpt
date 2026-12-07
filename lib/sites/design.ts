import {
  FONT_IDS,
  LAYOUT_IDS,
  ORDERABLE_SECTIONS,
  PALETTES,
  SERVICE_STYLES,
  SHAPE_IDS,
  type CategoryId,
  type FontId,
  type LayoutId,
  type OrderableSection,
  type Palette,
  type ServiceStyle,
  type ShapeId,
  type SiteContent,
} from "./content";

/**
 * How a site looks beyond its copy: layout, corner shape, how services are
 * set out, section order, typeface and a brand colour. Pure and client-safe.
 *
 * Two businesses of the same kind should not get the same website, so the
 * structural choices are spread by a hash of the Google place id (stable for
 * one business, different between businesses), and the language model picks
 * the colour, typeface and section order to suit the business itself.
 */

export type Design = {
  accent: string;
  font: FontId;
  layout: LayoutId;
  shape: ShapeId;
  services: ServiceStyle;
  order: OrderableSection[];
};

/** The order older sites were built with; also what the page uses when none is set. */
export const DEFAULT_ORDER: OrderableSection[] = ["about", "services", "reviews", "gallery", "faq"];

/** FNV-1a: small, stable and good enough to spread choices. */
export function hash(text: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

function pick<T>(list: readonly T[], seed: number, salt: number): T {
  return list[hash(`${seed}:${salt}`) % list.length];
}

/* ---------- colour ---------- */

type Hsl = { h: number; s: number; l: number };

export function isHex(value: unknown): value is string {
  return typeof value === "string" && /^#[0-9a-f]{6}$/i.test(value);
}

function hexToRgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function rgbToHex([r, g, b]: [number, number, number]): string {
  return `#${[r, g, b].map((v) => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, "0")).join("")}`;
}

function toHsl(hex: string): Hsl {
  const [r, g, b] = hexToRgb(hex).map((v) => v / 255);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return { h: 0, s: 0, l };
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  const h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return { h: h * 60, s, l };
}

function fromHsl({ h, s, l }: Hsl): string {
  const k = (n: number) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return rgbToHex([f(0) * 255, f(8) * 255, f(4) * 255]);
}

function luminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex).map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrast(a: string, b: string): number {
  const [x, y] = [luminance(a), luminance(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
}

/**
 * A full palette from one brand colour. The button colour is darkened until
 * white text on it is easy to read (WCAG AA, 4.5:1), so any colour the model
 * or owner picks stays legible.
 */
export function paletteFromAccent(accent: string): Palette {
  const base = toHsl(accent);
  const s = Math.min(base.s, 0.78);
  let primary = fromHsl({ h: base.h, s, l: base.l });
  let l = base.l;
  while (contrast(primary, "#ffffff") < 4.6 && l > 0.08) {
    l -= 0.02;
    primary = fromHsl({ h: base.h, s, l });
  }
  const tint = Math.min(s, 0.35);
  return {
    label: "Brand colour",
    primary,
    primaryInk: "#ffffff",
    bg: fromHsl({ h: base.h, s: tint * 0.6, l: 0.975 }),
    surface: "#ffffff",
    soft: fromHsl({ h: base.h, s: tint, l: 0.92 }),
    ink: fromHsl({ h: base.h, s: Math.min(s, 0.3), l: 0.13 }),
    muted: fromHsl({ h: base.h, s: Math.min(s, 0.12), l: 0.38 }),
  };
}

export function resolvePalette(theme: SiteContent["theme"]): Palette {
  return theme.accent && isHex(theme.accent) ? paletteFromAccent(theme.accent) : PALETTES[theme.palette];
}

/* ---------- starting designs ---------- */

/**
 * Hue ranges that suit each kind of business, in degrees. Wide on purpose:
 * the seed picks a point inside, so two dentists rarely share a colour.
 */
const HUES: Record<CategoryId, [number, number]> = {
  dentist: [165, 215],
  doctor: [190, 235],
  physiotherapist: [140, 200],
  therapist: [250, 330],
  veterinarian: [80, 160],
  beauty: [320, 380],
  fitness: [0, 40],
  lawyer: [205, 245],
  accountant: [190, 240],
  interior_designer: [15, 45],
  real_estate: [195, 230],
  trades: [20, 50],
  restaurant: [0, 35],
  education: [35, 60],
  photographer: [0, 360],
  other: [0, 360],
};

const FONTS_FOR: Record<CategoryId, readonly FontId[]> = {
  dentist: ["modern", "friendly", "grotesk"],
  doctor: ["modern", "friendly", "classic"],
  physiotherapist: ["modern", "grotesk", "friendly"],
  therapist: ["classic", "friendly", "modern"],
  veterinarian: ["friendly", "modern", "grotesk"],
  beauty: ["classic", "grotesk", "modern"],
  fitness: ["grotesk", "modern"],
  lawyer: ["classic", "modern"],
  accountant: ["modern", "classic", "grotesk"],
  interior_designer: ["classic", "grotesk"],
  real_estate: ["grotesk", "modern", "classic"],
  trades: ["grotesk", "friendly", "modern"],
  restaurant: ["classic", "grotesk", "friendly"],
  education: ["friendly", "modern", "classic"],
  photographer: ["grotesk", "classic"],
  other: FONT_IDS,
};

/** A different, sensible design for each business. Used before (and instead of) the model. */
export function seededDesign(seedText: string, category: CategoryId): Design {
  const seed = hash(seedText || category);
  const [from, to] = HUES[category];
  const hue = (from + (hash(`${seed}:hue`) % Math.max(1, to - from))) % 360;
  const sat = 0.38 + (hash(`${seed}:sat`) % 30) / 100;
  const light = 0.3 + (hash(`${seed}:light`) % 12) / 100;

  // Keep about first or second: it is what visitors look for after the top.
  const orders: OrderableSection[][] = [
    ["about", "services", "reviews", "gallery", "faq"],
    ["services", "about", "reviews", "gallery", "faq"],
    ["about", "services", "gallery", "reviews", "faq"],
    ["services", "reviews", "about", "gallery", "faq"],
    ["about", "reviews", "services", "faq", "gallery"],
  ];

  return {
    accent: fromHsl({ h: hue, s: sat, l: light }),
    font: pick(FONTS_FOR[category], seed, 1),
    layout: pick(LAYOUT_IDS, seed, 2),
    shape: pick(SHAPE_IDS, seed, 3),
    services: pick(SERVICE_STYLES, seed, 4),
    order: pick(orders, seed, 5),
  };
}

/** Every orderable section exactly once, keeping the given order where valid. */
export function normaliseOrder(order: unknown): OrderableSection[] | null {
  if (!Array.isArray(order)) return null;
  const seen = new Set<OrderableSection>();
  for (const id of order) {
    if ((ORDERABLE_SECTIONS as readonly string[]).includes(id) && !seen.has(id)) seen.add(id);
  }
  if (seen.size < 3) return null;
  for (const id of ORDERABLE_SECTIONS) seen.add(id);
  return [...seen];
}

/**
 * Takes the model's design choices where they are valid and the seeded ones
 * where they are not. Layout, shape and services style always come from the
 * seed: they are what keeps sites from looking alike, and the model tends to
 * pick the same few.
 */
export function mergeDesign(seeded: Design, proposed: unknown): Design {
  const p = (proposed && typeof proposed === "object" ? proposed : {}) as Record<string, unknown>;
  const accent = isHex(p.accent) ? p.accent.toLowerCase() : seeded.accent;
  // Near-grey or near-white colours make weak buttons; keep the seeded one.
  const { s, l } = toHsl(accent);
  return {
    ...seeded,
    accent: s < 0.12 && l > 0.25 ? seeded.accent : l > 0.85 ? seeded.accent : accent,
    font: (FONT_IDS as readonly string[]).includes(p.font as string) ? (p.font as FontId) : seeded.font,
    order: normaliseOrder(p.order) ?? seeded.order,
  };
}

export function applyDesign(content: SiteContent, design: Design): SiteContent {
  return {
    ...content,
    theme: {
      ...content.theme,
      font: design.font,
      accent: design.accent,
      layout: design.layout,
      shape: design.shape,
      services: design.services,
      order: design.order,
    },
  };
}
