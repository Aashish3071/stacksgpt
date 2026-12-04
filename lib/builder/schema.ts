/**
 * The site document: the single source of truth for every StacksGPT Sites
 * page. Templates render it, the editor edits it, the AI fills the copy.
 * See docs/SITE_BUILDER_SPEC.md section 6.
 */
import { z } from "zod";

export const BUSINESS_TYPES = ["DENTIST", "THERAPIST", "INTERIOR_DESIGNER"] as const;
export type BusinessType = (typeof BUSINESS_TYPES)[number];
export const BusinessTypeSchema = z.enum(BUSINESS_TYPES);

export const BUSINESS_TYPE_LABELS: Record<BusinessType, string> = {
  DENTIST: "Dentist",
  THERAPIST: "Therapist",
  INTERIOR_DESIGNER: "Interior designer",
};

export const CTA_KEYS = ["call", "whatsapp", "book", "enquire", "directions"] as const;
export const CtaKeySchema = z.enum(CTA_KEYS);
export type CtaKey = z.infer<typeof CtaKeySchema>;

export const ImageRefSchema = z.discriminatedUnion("kind", [
  // Live Google photo, shown only on unclaimed previews (never stored).
  z.object({ kind: z.literal("google"), photoName: z.string().min(1) }),
  // Owner-uploaded or GBP-imported image stored in BuilderAsset.
  z.object({ kind: z.literal("asset"), assetId: z.string().min(1) }),
]);
export type ImageRef = z.infer<typeof ImageRefSchema>;

const base = { id: z.string().min(1), visible: z.boolean(), heading: z.string() };

export const SectionSchema = z.discriminatedUnion("type", [
  z.object({
    ...base,
    type: z.literal("hero"),
    subheading: z.string(),
    cta: CtaKeySchema,
    imageRef: ImageRefSchema.optional(),
  }),
  z.object({
    ...base,
    type: z.literal("services"),
    items: z.array(
      z.object({ title: z.string(), description: z.string(), price: z.string().optional() }),
    ),
  }),
  z.object({ ...base, type: z.literal("about"), body: z.string(), imageRef: ImageRefSchema.optional() }),
  z.object({
    ...base,
    type: z.literal("team"),
    members: z.array(
      z.object({
        name: z.string(),
        role: z.string(),
        bio: z.string().optional(),
        imageRef: ImageRefSchema.optional(),
      }),
    ),
  }),
  z.object({
    ...base,
    type: z.literal("gallery"),
    images: z.array(ImageRefSchema),
    layout: z.enum(["grid", "masonry"]),
  }),
  z.object({ ...base, type: z.literal("reviews"), source: z.literal("google-live") }),
  z.object({
    ...base,
    type: z.literal("faq"),
    items: z.array(z.object({ q: z.string(), a: z.string() })),
  }),
  z.object({ ...base, type: z.literal("hoursMap") }),
  z.object({
    ...base,
    type: z.literal("contact"),
    formEnabled: z.boolean(),
    consentText: z.string(),
  }),
  z.object({ ...base, type: z.literal("ctaBand"), cta: CtaKeySchema }),
]);
export type Section = z.infer<typeof SectionSchema>;
export type SectionType = Section["type"];
export type SectionOf<T extends SectionType> = Extract<Section, { type: T }>;

export const DayHoursSchema = z.object({
  day: z.number().int().min(0).max(6), // 0 = Sunday, as in the Places API
  open: z.string().regex(/^\d{2}:\d{2}$/),
  close: z.string().regex(/^\d{2}:\d{2}$/),
});
export type DayHours = z.infer<typeof DayHoursSchema>;

export const ThemeSchema = z.object({
  palette: z.string().min(1),
  fontPair: z.string().min(1),
  radius: z.enum(["sharp", "soft", "round"]),
});
export type Theme = z.infer<typeof ThemeSchema>;

export const SiteDocumentSchema = z.object({
  schemaVersion: z.literal(1),
  businessType: BusinessTypeSchema,
  templateKey: z.string().min(1),
  theme: ThemeSchema,
  business: z.object({
    // Facts. Only Google data or the owner may fill these; never the AI,
    // except `tagline`, which is an editable AI draft.
    name: z.string().min(1),
    tagline: z.string().optional(),
    phone: z.string().optional(),
    whatsapp: z.string().optional(),
    email: z.string().optional(),
    address: z.string().optional(),
    locality: z.string().optional(),
    mapsUrl: z.string().optional(),
    placeId: z.string().min(1),
    location: z.object({ lat: z.number(), lng: z.number() }).optional(),
    hours: z.array(DayHoursSchema).optional(),
    rating: z.number().optional(),
    ratingCount: z.number().int().optional(),
  }),
  seo: z.object({ title: z.string(), description: z.string() }),
  sections: z.array(SectionSchema),
});
export type SiteDocument = z.infer<typeof SiteDocumentSchema>;

/**
 * The part of a site the AI writes. Lengths are enforced afterwards by
 * copy-checks.ts rather than in this schema, so structured output stays
 * simple and a near-miss is trimmed or regenerated instead of failing.
 */
export const GeneratedCopySchema = z.object({
  tagline: z.string(),
  hero: z.object({ heading: z.string(), subheading: z.string() }),
  about: z.object({ heading: z.string(), body: z.string() }),
  services: z.object({
    heading: z.string(),
    items: z.array(z.object({ title: z.string(), description: z.string() })),
  }),
  faq: z.object({
    heading: z.string(),
    items: z.array(z.object({ q: z.string(), a: z.string() })),
  }),
  ctaBand: z.object({ heading: z.string() }),
  seo: z.object({ title: z.string(), description: z.string() }),
});
export type GeneratedCopy = z.infer<typeof GeneratedCopySchema>;

/** What an unclaimed preview stores: our own output only, no Google content. */
export const PreviewPayloadSchema = z.object({
  copy: GeneratedCopySchema,
  theme: ThemeSchema,
  copySource: z.enum(["ai", "fallback"]),
});
export type PreviewPayload = z.infer<typeof PreviewPayloadSchema>;

/** `[[Add your qualification]]` style gaps the owner must fill before publishing. */
export const PLACEHOLDER_RE = /\[\[([^\]]{1,80})\]\]/g;

export function findPlaceholders(doc: SiteDocument): string[] {
  const found = new Set<string>();
  const scan = (value: unknown) => {
    if (typeof value === "string") {
      for (const m of value.matchAll(PLACEHOLDER_RE)) found.add(m[1].trim());
    } else if (Array.isArray(value)) value.forEach(scan);
    else if (value && typeof value === "object") Object.values(value).forEach(scan);
  };
  scan(doc.sections);
  scan(doc.business.tagline);
  scan(doc.seo);
  return [...found];
}
