/**
 * What each Google listing photo shows, so the AI puts it where it fits.
 * Listings often carry photos of the building outside, the street, the door
 * or a sign; those suit the visit section or the gallery, never the hero or
 * a service card. Pure helpers here; the vision call is in photo-look.ts.
 */

export const PHOTO_KINDS = ["interior", "treatment", "product", "team", "food", "exterior", "entrance", "street", "flyer", "other"] as const;
export type PhotoKind = (typeof PHOTO_KINDS)[number];

const DESCRIBE: Record<PhotoKind, string> = {
  interior: "inside the business (a room, reception or work space)",
  treatment: "the service or work itself (a treatment, equipment in use, finished work)",
  product: "products or equipment, close up",
  team: "people who work there",
  food: "food or drink",
  exterior: "the building from outside",
  entrance: "a door, nameplate or sign",
  street: "a street, car park or road",
  flyer: "a flyer, poster, menu, price list or screenshot with text",
  other: "unclear or unrelated",
};

/** Kinds good enough to lead the page or a service card. */
const FEATURE: readonly PhotoKind[] = ["interior", "treatment", "product", "team", "food"];
/** Kinds that only belong where visitors find the place. */
const VISIT: readonly PhotoKind[] = ["exterior", "entrance", "street"];

export const isFeatureKind = (k: PhotoKind | null | undefined): boolean => Boolean(k && FEATURE.includes(k));

/** Where a photo of this kind may go, for the AI. */
export function placement(kind: PhotoKind | null): string {
  if (!kind) return "not checked: keep it for the gallery or the visit section unless you are sure";
  if (FEATURE.includes(kind)) return `${DESCRIBE[kind]}; fine for the hero, about and service cards`;
  if (VISIT.includes(kind)) return `${DESCRIBE[kind]}; only in the visit/contact section or the gallery, never the hero or a service card`;
  return `${DESCRIBE[kind]}; do not use it`;
}

/** Reads the vision model's answer: {"0":"interior","1":"street",…}. */
export function parseKinds(text: string, count: number): (PhotoKind | null)[] | null {
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start < 0 || end <= start) return null;
  let data: unknown;
  try {
    data = JSON.parse(text.slice(start, end + 1));
  } catch {
    return null;
  }
  if (!data || typeof data !== "object") return null;
  const map = data as Record<string, unknown>;
  const kinds = Array.from({ length: count }, (_, i) => {
    const v = String(map[String(i)] ?? "").toLowerCase().trim();
    return (PHOTO_KINDS as readonly string[]).includes(v) ? (v as PhotoKind) : null;
  });
  return kinds.some(Boolean) ? kinds : null;
}

export const KIND_QUESTION = (business: string, count: number) =>
  `These ${count} photos come from the Google listing of a ${business}, numbered 0 to ${count - 1} in order. For each, say which one word fits best:\n${PHOTO_KINDS.map((k) => `- ${k}: ${DESCRIBE[k]}`).join("\n")}\nReply with JSON only, like {"0":"interior","1":"street"}.`;
