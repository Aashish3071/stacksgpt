/**
 * Curated palettes and font pairs. Owners pick from these; there is no free
 * colour picker, which keeps every site legible and on-brand.
 * Contrast of every palette is checked in tests/builder/theme.test.ts.
 */
import type { BusinessType, Theme } from "./schema";

export type Palette = {
  key: string;
  label: string;
  bg: string;
  surface: string;
  text: string;
  muted: string;
  primary: string;
  onPrimary: string;
  accent: string;
};

export const PALETTES: Record<string, Palette> = {
  "clinical-teal": {
    key: "clinical-teal",
    label: "Clinical teal",
    bg: "#ffffff",
    surface: "#f0f7f7",
    text: "#0f2a2e",
    muted: "#4a6266",
    primary: "#0f6e74",
    onPrimary: "#ffffff",
    accent: "#d7eeee",
  },
  "calm-blue": {
    key: "calm-blue",
    label: "Calm blue",
    bg: "#ffffff",
    surface: "#f1f5fb",
    text: "#14213d",
    muted: "#4b5873",
    primary: "#1d4ed8",
    onPrimary: "#ffffff",
    accent: "#dbe6fb",
  },
  "fresh-mint": {
    key: "fresh-mint",
    label: "Fresh mint",
    bg: "#fbfefc",
    surface: "#eaf7f0",
    text: "#123326",
    muted: "#46604f",
    primary: "#17724a",
    onPrimary: "#ffffff",
    accent: "#cdeedd",
  },
  sage: {
    key: "sage",
    label: "Sage",
    bg: "#fbfaf6",
    surface: "#eef1e8",
    text: "#253025",
    muted: "#56604f",
    primary: "#4d6b4a",
    onPrimary: "#ffffff",
    accent: "#dde5d6",
  },
  "warm-sand": {
    key: "warm-sand",
    label: "Warm sand",
    bg: "#fffcf7",
    surface: "#f6efe4",
    text: "#3a2b1f",
    muted: "#6b5a4a",
    primary: "#8a5a2b",
    onPrimary: "#ffffff",
    accent: "#efe1cc",
  },
  "soft-lavender": {
    key: "soft-lavender",
    label: "Soft lavender",
    bg: "#fdfcff",
    surface: "#f3f0fa",
    text: "#2a2540",
    muted: "#5c5675",
    primary: "#5b4a9e",
    onPrimary: "#ffffff",
    accent: "#e4def5",
  },
  "charcoal-brass": {
    key: "charcoal-brass",
    label: "Charcoal and brass",
    bg: "#fafaf8",
    surface: "#efeeea",
    text: "#1c1c1c",
    muted: "#55534e",
    primary: "#1f1f1f",
    onPrimary: "#f3e2b3",
    accent: "#e9dfc4",
  },
  terracotta: {
    key: "terracotta",
    label: "Terracotta",
    bg: "#fffaf6",
    surface: "#f8ebe2",
    text: "#3b1f14",
    muted: "#6e4c3e",
    primary: "#a3472a",
    onPrimary: "#ffffff",
    accent: "#f2d6c7",
  },
  monochrome: {
    key: "monochrome",
    label: "Monochrome",
    bg: "#ffffff",
    surface: "#f3f3f3",
    text: "#111111",
    muted: "#525252",
    primary: "#111111",
    onPrimary: "#ffffff",
    accent: "#e5e5e5",
  },
};

export type FontPair = { key: string; label: string; heading: string; body: string };

// System font stacks: no web-font download, fast on low-end Android.
const SANS = 'system-ui, -apple-system, "Segoe UI", Roboto, "Noto Sans", Arial, sans-serif';
const SERIF = 'Georgia, "Times New Roman", "Noto Serif", serif';
const ROUNDED = 'ui-rounded, "SF Pro Rounded", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';

export const FONT_PAIRS: Record<string, FontPair> = {
  modern: { key: "modern", label: "Modern", heading: SANS, body: SANS },
  classic: { key: "classic", label: "Classic", heading: SERIF, body: SANS },
  friendly: { key: "friendly", label: "Friendly", heading: ROUNDED, body: SANS },
};

export const PALETTES_BY_TYPE: Record<BusinessType, string[]> = {
  DENTIST: ["clinical-teal", "calm-blue", "fresh-mint"],
  THERAPIST: ["sage", "warm-sand", "soft-lavender"],
  INTERIOR_DESIGNER: ["charcoal-brass", "terracotta", "monochrome"],
};

export const DEFAULT_THEME: Record<BusinessType, Theme> = {
  DENTIST: { palette: "clinical-teal", fontPair: "modern", radius: "soft" },
  THERAPIST: { palette: "sage", fontPair: "classic", radius: "round" },
  INTERIOR_DESIGNER: { palette: "charcoal-brass", fontPair: "classic", radius: "sharp" },
};

export function paletteFor(theme: Theme): Palette {
  return PALETTES[theme.palette] ?? PALETTES["clinical-teal"];
}

export function fontsFor(theme: Theme): FontPair {
  return FONT_PAIRS[theme.fontPair] ?? FONT_PAIRS.modern;
}

export const RADIUS_PX: Record<Theme["radius"], number> = { sharp: 2, soft: 10, round: 20 };

/** CSS custom properties consumed by components/builder/sections. */
export function themeVars(theme: Theme): Record<string, string> {
  const p = paletteFor(theme);
  const f = fontsFor(theme);
  return {
    "--sg-bg": p.bg,
    "--sg-surface": p.surface,
    "--sg-text": p.text,
    "--sg-muted": p.muted,
    "--sg-primary": p.primary,
    "--sg-on-primary": p.onPrimary,
    "--sg-accent": p.accent,
    "--sg-font-heading": f.heading,
    "--sg-font-body": f.body,
    "--sg-radius": `${RADIUS_PX[theme.radius]}px`,
  };
}

// WCAG 2.x relative luminance and contrast ratio.
function channel(c: number) {
  const s = c / 255;
  return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}
function luminance(hex: string) {
  const n = parseInt(hex.replace("#", ""), 16);
  return 0.2126 * channel((n >> 16) & 255) + 0.7152 * channel((n >> 8) & 255) + 0.0722 * channel(n & 255);
}
export function contrastRatio(a: string, b: string) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}
