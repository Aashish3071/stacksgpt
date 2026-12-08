/**
 * Starting themes for kit pages: a palette and a font pairing each, chosen
 * by a designer to work together. The AI picks the one that suits the
 * business and may shift the colours towards the business's own (its
 * photos, its sign, its trade); everything else stays.
 */
export type KitTheme = { id: string; mood: string; fonts: string[]; vars: Record<string, string> };

export const KIT_THEMES: KitTheme[] = [
  {
    id: "sage-clinic",
    mood: "calm, clean and caring: clinics, dentists, physios, therapists, pharmacies",
    fonts: ["Fraunces:ital,opsz,wght@0,9..144,300..600;1,9..144,300..600", "Inter:wght@400;500;600"],
    vars: { bg: "#f8f7f3", surface: "#ffffff", tint: "#eef0ea", ink: "#1b2320", muted: "#5f6a64", brand: "#2f5d50", "brand-ink": "#ffffff", accent: "#b9774a", dark: "#16231f", "dark-ink": "#eef2ee", "display-weight": "400", radius: "16px" },
  },
  {
    id: "fresh-care",
    mood: "bright, modern and trustworthy: pharmacies, medical stores, family doctors, vets",
    fonts: ["Plus Jakarta Sans:wght@400;500;600;700;800"],
    vars: { bg: "#ffffff", surface: "#ffffff", tint: "#eef6f2", ink: "#0f1f1a", muted: "#55665f", brand: "#0f7a5c", "brand-ink": "#ffffff", accent: "#0f7a5c", dark: "#0c2a22", "dark-ink": "#e8f4ef", display: '"Plus Jakarta Sans",system-ui,sans-serif', body: '"Plus Jakarta Sans",system-ui,sans-serif', "display-weight": "700", "display-track": "-.035em", radius: "18px", "btn-radius": "12px" },
  },
  {
    id: "warm-editorial",
    mood: "warm, personal and crafted: independent shops, cafes, designers, photographers",
    fonts: ["Instrument Serif:ital@0;1", "DM Sans:opsz,wght@9..40,400;9..40,500;9..40,600"],
    vars: { bg: "#f6f0e8", surface: "#fffaf4", tint: "#ede3d6", ink: "#231c16", muted: "#6e6157", brand: "#231c16", "brand-ink": "#f6f0e8", accent: "#b4532a", dark: "#231c16", "dark-ink": "#f6efe6", display: '"Instrument Serif",Georgia,serif', body: '"DM Sans",system-ui,sans-serif', "display-weight": "400", "display-track": "-.015em", radius: "4px", "radius-sm": "4px" },
  },
  {
    id: "quiet-luxury",
    mood: "refined and premium: aesthetics, beauty, spas, interior designers, lawyers",
    fonts: ["Cormorant Garamond:ital,wght@0,400;0,500;1,400", "Manrope:wght@400;500;600"],
    vars: { bg: "#f7f4ef", surface: "#fffdf9", tint: "#efe8de", ink: "#1f1b17", muted: "#6f665d", brand: "#1f1b17", "brand-ink": "#f7f4ef", accent: "#a27b4f", dark: "#1a1714", "dark-ink": "#f3ede4", display: '"Cormorant Garamond",Georgia,serif', body: '"Manrope",system-ui,sans-serif', "display-weight": "500", "display-track": "-.01em", radius: "2px", "radius-sm": "2px", "btn-radius": "2px" },
  },
  {
    id: "blush-studio",
    mood: "soft, friendly and polished: salons, skin clinics, nail and lash studios",
    fonts: ["Playfair Display:ital,wght@0,400;0,600;1,400", "Inter:wght@400;500;600"],
    vars: { bg: "#fbf6f3", surface: "#ffffff", tint: "#f5e8e2", ink: "#2a1f1d", muted: "#76635f", brand: "#7d3f3a", "brand-ink": "#ffffff", accent: "#c0716a", dark: "#2a1d1b", "dark-ink": "#f8ece8", display: '"Playfair Display",Georgia,serif', "display-weight": "400", radius: "20px" },
  },
  {
    id: "bold-modern",
    mood: "confident and energetic: gyms, trades, agencies, schools, car services",
    fonts: ["Archivo:wght@400;500;600;800", "Inter:wght@400;500;600"],
    vars: { bg: "#f4f4f1", surface: "#ffffff", tint: "#e9e9e3", ink: "#111111", muted: "#5c5c57", brand: "#111111", "brand-ink": "#ffffff", accent: "#e4572e", dark: "#111111", "dark-ink": "#f4f4f1", display: '"Archivo",system-ui,sans-serif', "display-weight": "800", "display-case": "uppercase", "display-track": "-.02em", radius: "6px", "radius-sm": "4px", "btn-radius": "6px" },
  },
  {
    id: "heritage-navy",
    mood: "established and dependable: accountants, lawyers, estate agents, tutors",
    fonts: ["Libre Caslon Text:ital,wght@0,400;0,700;1,400", "Source Sans 3:wght@400;500;600"],
    vars: { bg: "#f7f6f2", surface: "#ffffff", tint: "#ecebe4", ink: "#14213d", muted: "#566074", brand: "#14213d", "brand-ink": "#ffffff", accent: "#b08d3c", dark: "#101a30", "dark-ink": "#eef0f5", display: '"Libre Caslon Text",Georgia,serif', body: '"Source Sans 3",system-ui,sans-serif', "display-weight": "400", "display-track": "-.02em", radius: "6px", "btn-radius": "6px" },
  },
  {
    id: "night-table",
    mood: "moody and atmospheric: restaurants, bars, barbers, tattoo studios",
    fonts: ["Bodoni Moda:ital,opsz,wght@0,6..96,400..700;1,6..96,400..700", "Work Sans:wght@400;500;600"],
    vars: { bg: "#141210", surface: "#1d1a17", tint: "#1d1a17", ink: "#f1ebe2", muted: "#b3a99c", line: "rgba(241,235,226,.14)", brand: "#d9a35b", "brand-ink": "#141210", accent: "#d9a35b", dark: "#0c0b0a", "dark-ink": "#f1ebe2", display: '"Bodoni Moda",Georgia,serif', body: '"Work Sans",system-ui,sans-serif', "display-weight": "500", radius: "4px", "btn-radius": "4px" },
  },
];

/** A theme as the :root block the AI starts its CSS with. */
export function themeCss(theme: KitTheme): string {
  return `:root{${Object.entries(theme.vars)
    .map(([k, v]) => `--k-${k}:${v}`)
    .join(";")}}`;
}
