import type { Place } from "@/lib/places/types";
import { FONT_IDS, LAYOUT_IDS, PALETTE_IDS, type CategoryId, type FontId, type LayoutId, type PaletteId } from "./content";

/**
 * Picks how a new site looks. Two businesses of the same kind should not get
 * the same page, so each listing gets its own shortlist of layouts, colours
 * and typefaces (seeded by its Google place ID, so it is stable for that
 * business), and the language model picks from the shortlist what suits the
 * business's character. Without the model, the first of each is used.
 */

/** Colours that suit each kind of business, most fitting first. */
const PALETTES_FOR: Record<CategoryId, PaletteId[]> = {
  dentist: ["teal", "blue", "ink", "sage", "plum"],
  doctor: ["blue", "teal", "ink", "sage"],
  physiotherapist: ["sage", "teal", "olive", "blue", "ochre"],
  therapist: ["plum", "sage", "rose", "clay", "olive"],
  veterinarian: ["sage", "olive", "teal", "ochre", "clay"],
  beauty: ["rose", "plum", "clay", "charcoal", "ochre"],
  fitness: ["charcoal", "ink", "clay", "olive", "blue"],
  lawyer: ["ink", "charcoal", "blue", "olive"],
  accountant: ["ink", "blue", "charcoal", "teal"],
  interior_designer: ["charcoal", "clay", "olive", "ochre", "rose"],
  real_estate: ["ink", "charcoal", "blue", "clay"],
  trades: ["ochre", "ink", "charcoal", "clay", "blue"],
  restaurant: ["clay", "ochre", "olive", "rose", "charcoal"],
  education: ["blue", "ochre", "sage", "plum", "teal"],
  photographer: ["charcoal", "ink", "clay", "rose"],
  other: [...PALETTE_IDS],
};

export const LAYOUT_NOTES: Record<LayoutId, string> = {
  split: "headline beside a photo; calm and familiar",
  cover: "a full-width photo behind the headline; confident, for places with a strong photo",
  editorial: "centred headline over a wide photo, ruled lists; quiet and considered, like a magazine",
  cards: "soft tinted page with rounded cards; friendly and approachable",
};

export const FONT_NOTES: Record<FontId, string> = {
  modern: "clean sans-serif headings",
  classic: "serif headings; established, personal",
  grotesk: "compact bold sans-serif headings; direct, contemporary",
};

/** Writing voices. Each site gets one, so the copy does not all sound alike. */
export const VOICES = [
  "Plain and direct: say what the business does and how to get in touch, nothing more. Short declarative sentences.",
  "Warm and neighbourly: write the way the owner would talk to a regular customer at the counter.",
  "Calm and precise: measured, reassuring, specific about what happens when someone visits or calls.",
  "Practical and down to earth: lead with what people come for and what they can expect, in everyday words.",
] as const;

export type Design = { layout: LayoutId; palette: PaletteId; font: FontId };
export type DesignShortlist = { layouts: LayoutId[]; palettes: PaletteId[]; fonts: FontId[]; voice: string };

/** FNV-1a; stable across runs so the same listing gets the same shortlist. */
export function seedOf(text: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h >>> 0;
}

function rotate<T>(list: readonly T[], by: number): T[] {
  const n = by % list.length;
  return [...list.slice(n), ...list.slice(0, n)];
}

/** Which layouts work with the photos the listing has. */
export function layoutsFor(photoCount: number): LayoutId[] {
  if (photoCount === 0) return ["editorial", "cards"];
  if (photoCount < 3) return ["split", "editorial", "cards"];
  return [...LAYOUT_IDS];
}

export function shortlist(place: Pick<Place, "id" | "photos">, category: CategoryId): DesignShortlist {
  const seed = seedOf(place.id);
  const layouts = rotate(layoutsFor(place.photos.length), seed).slice(0, 2);
  const palettes = rotate(PALETTES_FOR[category], seed >>> 4).slice(0, 3);
  const fonts = rotate(FONT_IDS, seed >>> 9).slice(0, 2);
  const voice = VOICES[(seed >>> 13) % VOICES.length];
  return { layouts, palettes, fonts, voice };
}

/** Takes the model's choice where it is on the shortlist; otherwise the first option. */
export function chooseDesign(list: DesignShortlist, choice?: Partial<Record<keyof Design, unknown>> | null): Design {
  const pick = <T extends string>(options: T[], value: unknown): T =>
    options.includes(value as T) ? (value as T) : options[0];
  return {
    layout: pick(list.layouts, choice?.layout),
    palette: pick(list.palettes, choice?.palette),
    font: pick(list.fonts, choice?.font),
  };
}

/** The shortlist as the model sees it. */
export function describeShortlist(list: DesignShortlist): string {
  return [
    `layout: ${list.layouts.map((l) => `"${l}" (${LAYOUT_NOTES[l]})`).join(" or ")}`,
    `palette: ${list.palettes.map((p) => `"${p}"`).join(", ")}`,
    `font: ${list.fonts.map((f) => `"${f}" (${FONT_NOTES[f]})`).join(" or ")}`,
  ].join("\n");
}
