import type { Palette } from "./content";

/**
 * Builds a full palette from one brand colour the AI (or the owner) picks.
 * Pure and client-safe. The main colour is darkened until white text on it
 * is readable (WCAG AA, 4.5:1), so any hex the model sends is safe to use.
 */

export function isHex(value: unknown): value is string {
  return typeof value === "string" && /^#[0-9a-f]{6}$/i.test(value.trim());
}

type Rgb = [number, number, number];

function toRgb(hex: string): Rgb {
  const n = parseInt(hex.trim().slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function toHex([r, g, b]: Rgb): string {
  return `#${[r, g, b].map((v) => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, "0")).join("")}`;
}

function mix(a: Rgb, b: Rgb, amount: number): Rgb {
  return [0, 1, 2].map((i) => a[i] * (1 - amount) + b[i] * amount) as Rgb;
}

function luminance([r, g, b]: Rgb): number {
  const c = [r, g, b].map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}

export function contrast(a: string, b: string): number {
  const [x, y] = [luminance(toRgb(a)), luminance(toRgb(b))].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}

const WHITE: Rgb = [255, 255, 255];
const BLACK: Rgb = [12, 12, 14];

export function paletteFromAccent(accent: string): Palette {
  let primary = toRgb(accent);
  for (let i = 0; i < 20 && contrast(toHex(primary), "#ffffff") < 4.5; i++) primary = mix(primary, BLACK, 0.08);
  const base = toRgb(accent);
  return {
    label: "Brand colour",
    primary: toHex(primary),
    primaryInk: "#ffffff",
    bg: toHex(mix(WHITE, base, 0.05)),
    surface: "#ffffff",
    soft: toHex(mix(WHITE, base, 0.16)),
    ink: toHex(mix(BLACK, base, 0.14)),
    muted: toHex(mix([88, 88, 92], base, 0.18)),
  };
}
