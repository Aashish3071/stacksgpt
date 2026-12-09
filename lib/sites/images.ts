import "server-only";
import { randomBytes } from "node:crypto";
import { put } from "@vercel/blob";
import { aiFake, env } from "@/lib/env";
import { reserveServiceCall } from "@/lib/usage";
import { downloadPublic, parseWebsiteUrl } from "./website";
import type { Place } from "@/lib/places/types";
import { CATEGORIES } from "./categories";
import type { CategoryId, SiteContent } from "./content";
import { isFeatureKind, type PhotoKind } from "./photo-kinds";
import { completeJson } from "@/lib/ai/freemodel";
import { MAX_OWNER_PHOTOS } from "./content";

/**
 * AI-made pictures for a site (FreeModel's image model). Guardrails keep
 * them about this business: every prompt is built from the business type,
 * its own services and area, never free-form; each category lists what may
 * and may not be shown; a vision model checks each picture before use.
 * Pictures are kept in our Blob store, since the image service's links
 * expire, and are marked `ai` so they never pass as real photos.
 */

export type MadeImage = { url: string; alt: string; ai: true };
type Size = "1536x1024" | "1024x1024" | "1024x1536";

type Subjects = { show: string[]; avoid: string };

const COMMON_AVOID =
  "no text, letters, numbers, signs, logos, brand names or watermarks; no celebrities; no close-up portraits staring into the camera; nothing gory, no medical results or before-and-after comparisons; not an illustration, vector, cartoon, icon, diagram, infographic, anatomical drawing or 3D render";

/**
 * Words that turn a picture into a drawing. Owners say "image" and mean a
 * photo; a request for "ligaments" must not become an anatomy diagram.
 */
const DRAWING_WORDS = /\b(vector|illustrat\w*|cartoon\w*|clip ?art|icon\w*|diagram\w*|infographic\w*|drawings?(?! room)|sketch\w*|3d render\w*|anatomical|anatomy)\b/gi;

export function photoOnly(subject: string): string {
  return subject
    .replace(DRAWING_WORDS, "")
    .replace(/\s{2,}/g, " ")
    .replace(/(^|\s)(an?|the)\s+(of|showing|with)\s+/gi, "$1")
    .replace(/\s+([,.])/g, "$1")
    .trim();
}

/** What each kind of business may show, and what it must not. */
const SUBJECTS: Record<CategoryId, Subjects> = {
  dentist: { show: ["a bright, modern dental treatment room with a dental chair and soft daylight", "a calm, minimal clinic reception with plants and natural wood", "dental instruments neatly arranged on a clean tray, close-up"], avoid: "no close-ups of teeth or mouths, no needles, no blood" },
  doctor: { show: ["a bright, modern consultation room with a desk and examination couch", "a calm clinic waiting area with plants", "a stethoscope resting on a tidy desk beside a notebook"], avoid: "no injuries, needles or procedures" },
  physiotherapist: { show: ["a bright physiotherapy studio with a treatment table", "exercise bands, foam roller and weights neatly arranged on a wooden floor", "a calm treatment room with soft daylight"], avoid: "no injuries or pained expressions" },
  therapist: { show: ["a calm counselling room with two armchairs, plants and soft window light", "a quiet, warm corner with a lamp, books and a cup of tea", "a peaceful view through a window onto greenery"], avoid: "no distressed or crying people" },
  veterinarian: { show: ["a friendly, healthy dog sitting in a bright, modern vet clinic", "a relaxed cat on a clean examination table", "a calm clinic reception with a pet bed and plants"], avoid: "no surgery, injured animals or needles" },
  beauty: { show: ["an elegant, softly lit salon interior with styling chairs and mirrors", "premium skincare bottles and fresh towels arranged on stone", "a calm treatment room with a massage bed and candles"], avoid: "no before-and-after skin results, no faces in close-up" },
  fitness: { show: ["a modern gym interior with racks of weights and dramatic light", "a bright studio with yoga mats laid out on a wooden floor", "kettlebells and a towel on a gym floor, close-up"], avoid: "no faces, no body-shaming imagery" },
  lawyer: { show: ["a refined office with bookshelves, a wooden desk and warm light", "a meeting table with documents and a fountain pen", "a city view from a calm, modern office window"], avoid: "no gavels or courtroom clichés" },
  accountant: { show: ["a tidy desk with a laptop, documents and a coffee cup in daylight", "a bright, modern office with plants", "a calculator and notebook on a clean desk, close-up"], avoid: "no piles of cash" },
  interior_designer: { show: ["a beautifully styled living room with natural textures and soft daylight", "fabric, wood and stone material samples arranged on a table", "an elegant dining area with statement lighting"], avoid: "no clutter, no distorted furniture" },
  real_estate: { show: ["a bright, airy modern home interior with large windows", "the exterior of an attractive house at golden hour", "a stylish kitchen with an island and pendant lights"], avoid: "no real addresses or house numbers" },
  trades: { show: ["professional tools neatly arranged on a workbench", "a freshly finished modern kitchen or bathroom", "a craftsperson's hands at work, close-up, no face"], avoid: "no branded tools, no unsafe working" },
  restaurant: { show: ["a beautifully plated dish on a table with warm, moody light", "a warm, inviting restaurant interior with set tables", "fresh ingredients arranged on a wooden counter"], avoid: "no dishes or cuisines that do not match the business" },
  education: { show: ["a bright, welcoming classroom or study space with books", "a desk with notebooks, pencils and a laptop in daylight", "a library corner with comfortable seating"], avoid: "no children's faces" },
  photographer: { show: ["a professional camera on a table in a softly lit studio", "a photo studio with lighting equipment and a backdrop", "printed photographs spread on a wooden table"], avoid: "no famous photographs" },
  other: { show: ["a welcoming, modern interior suited to this business, in soft daylight", "a tidy, attractive detail of the workplace", "a calm, premium space with plants and natural materials"], avoid: "" },
};

function mood(content: SiteContent): string {
  const tone = content.brief?.tone?.trim();
  return tone ? `${tone.toLowerCase()} mood` : "calm, premium mood";
}

export function kindOf(place: Place, category: CategoryId): string {
  const label = CATEGORIES[category].label.toLowerCase();
  return place.primaryTypeLabel && category !== "other" ? `${place.primaryTypeLabel.toLowerCase()} (${label})` : place.primaryTypeLabel?.toLowerCase() ?? label;
}

/** The prompt for one picture. `subject` comes from our list or from the owner's request. */
export function imagePrompt(place: Place, category: CategoryId, content: SiteContent, subject: string): string {
  const cat = SUBJECTS[category] ?? SUBJECTS.other;
  const where = place.area ? ` in ${place.area}` : "";
  const avoid = [COMMON_AVOID, cat.avoid].filter(Boolean).join("; ");
  return [
    `A real photograph, as a professional photographer would shoot it for the website of a business of this kind: ${kindOf(place, category)}${where}.`,
    `Subject: ${photoOnly(subject)}.`,
    "People, when the subject has them, look natural and at ease, mid-action and absorbed in what they are doing, with real skin texture and realistic hands.",
    `Style: ${mood(content)}, premium commercial lifestyle photography, shot on a full-frame camera with a 35mm or 50mm lens, soft natural window light, shallow depth of field, true-to-life colours with refined grading, clean uncluttered composition.`,
    `Rules: ${avoid}.`,
  ].join(" ");
}

/**
 * The pictures to make for a first build: the hero first, then the
 * business's own services (one picture each, for service cards), then
 * more views of the place for the about section and gallery.
 */
export function plannedSubjects(category: CategoryId, content: SiteContent, count: number, services: string[] = []): string[] {
  const [hero, ...rest] = (SUBJECTS[category] ?? SUBJECTS.other).show;
  // Services the owner named, or the ones the listing suggests.
  const named = (content.brief?.services ?? "")
    .split("\n")
    .map((s) => s.replace(/[-–:]?\s*[£$€₹]\s?\d.*$/, "").trim())
    .filter((s) => s.length > 2 && s.length < 60);
  const serviceShots = [...new Set([...named, ...services])]
    .slice(0, 3)
    .map((s) => `"${s}" being provided: the professional at work with a client in a bright, premium setting, the moment that best shows this service`);
  const list = [
    hero,
    ...serviceShots,
    ...rest,
    // Kit pages use more pictures than each list has: the same place from other angles.
    "the same kind of space seen from a different angle, wide shot, natural light",
    "an inviting detail of the space, close-up, shallow depth of field",
    "a welcoming entrance area inside the premises, soft daylight, no signs",
    "a calm seating or waiting area with natural materials and plants",
    "textures and materials of the space in close-up, warm light, abstract and refined",
  ];
  return list.slice(0, count);
}

const ASK_FOR_IMAGE = /\b(generate|create|make|design|add|new|another|replace|change|swap)\b[^.?!]{0,60}\b(image|images|photo|photos|picture|pictures|illustration|visual|hero image|background)\b|\b(image|photo|picture) of\b/i;

/** "Add a photo of our calm reception" → "our calm reception". */
export function imageSubject(message: string): string {
  const cleaned = message
    .replace(/\s+/g, " ")
    .trim()
    .replace(/^(please\s+|can you\s+|could you\s+)*/i, "")
    .replace(/^(generate|create|make|design|add|put|use|replace .{0,40}? with|change .{0,40}? to|swap .{0,40}? for)\s+(me\s+)?(a|an|the|some|another)?\s*(new\s+)?(hero\s+|background\s+)?(image|photo|picture|illustration|visual)s?\s*(of|showing|with|for)?\s*/i, "")
    .replace(/[.?!]+$/, "");
  return (cleaned || message).slice(0, 300);
}

/** True when the owner asks in chat for a picture to be made. */
export function wantsImage(message: string): boolean {
  return ASK_FOR_IMAGE.test(message) && !/\b(remove|delete|hide|no) (the )?(image|photo|picture)s?\b/i.test(message);
}

/**
 * Turns the owner's request into one concrete scene for a photographer.
 * "Generate a treatment related image" for a physio, on the services
 * section, becomes "a physiotherapist working on a client's shoulder on a
 * treatment table…" instead of a vague prompt that the image model draws as
 * a diagram. `context` is the text near the picture (its section or card);
 * `current` is what the picture there shows now. Falls back to the owner's
 * words when the text model is unavailable.
 */
export async function imageBrief(input: {
  place: Place;
  category: CategoryId;
  request: string;
  context?: string;
  current?: string;
}): Promise<string> {
  const fallback = photoOnly(imageSubject(input.request)) || input.current || "a welcoming detail of the business";
  if (aiFake) return fallback;
  const facts = [
    `Business: ${input.place.name}, a ${kindOf(input.place, input.category)}${input.place.area ? ` in ${input.place.area}` : ""}.`,
    input.context ? `Where the picture goes on the website: ${input.context.slice(0, 600)}` : "",
    input.current ? `What the picture there shows now: ${input.current.slice(0, 200)}` : "",
    `The owner's request: ${input.request.slice(0, 600)}`,
  ].filter(Boolean).join("\n");
  const text = await completeJson(
    [
      {
        role: "system",
        content:
          'You brief a commercial photographer for a small business website. From the owner\'s request and where the picture goes, describe ONE real photograph that clearly shows this business and that part of the page: who is in it, what they are doing, the setting and the key objects, in one or two plain sentences. Be concrete and true to the business (for a physiotherapist\'s "treatment" picture: a physiotherapist treating a client\'s knee or shoulder on a treatment table, not a diagram). Always a real photo of people, places or things: never an illustration, diagram, anatomy, icon or text. If the owner asks to fix or change a picture without saying how, make it fit the section better. Reply as JSON: {"scene": "..."}',
      },
      { role: "user", content: facts },
    ],
    400,
    0.5,
  ).catch(() => null);
  try {
    const scene = text ? (JSON.parse(text.replace(/^```(?:json)?\s*|\s*```$/g, "")) as { scene?: unknown }).scene : null;
    if (typeof scene === "string" && scene.trim().length > 10) return photoOnly(scene.trim()).slice(0, 400);
  } catch {
    // Not JSON: use the owner's words.
  }
  return fallback;
}

/**
 * Where new pictures go in content.photos. Pages refer to pictures by
 * number (<sg-photo n="3">), so existing numbers must not move: new ones are
 * added at the end, or, when the list is full, take the place of a picture
 * no page shows. Returns the photos and the numbers the new ones got.
 */
export function placeNewPhotos(
  content: SiteContent,
  added: NonNullable<SiteContent["photos"]>,
): { photos: NonNullable<SiteContent["photos"]>; numbers: number[] } {
  const photos = [...(content.photos ?? [])];
  const shown = new Set<number>();
  for (const m of JSON.stringify([content.code ?? null, content.second ?? null]).matchAll(/<sg-photo\b[^>]*?\bn=\\?["']?(\d+)/g)) shown.add(Number(m[1]));
  const numbers: number[] = [];
  for (const photo of added) {
    if (photos.some((p) => p.url === photo.url)) {
      numbers.push(photos.findIndex((p) => p.url === photo.url));
      continue;
    }
    let n = photos.length < MAX_OWNER_PHOTOS ? photos.length : photos.findIndex((p, i) => !shown.has(i) && !numbers.includes(i));
    // Every picture is in use: the last one makes room.
    if (n < 0) n = photos.length - 1;
    photos[n] = photo;
    numbers.push(n);
    shown.add(n);
  }
  return { photos, numbers };
}

/* ---------- Calling the image model ---------- */

type ImageResponse = { data?: { url?: string; b64_json?: string }[] };

const MAX_IMAGE_BYTES = 10_000_000;

type GeminiResponse = { candidates?: { content?: { parts?: { inlineData?: { data?: string }; inline_data?: { data?: string } }[] } }[] };

/** Google's Gemini image model ("Nano Banana"), when GEMINI_API_KEY is set. */
async function requestGeminiImage(prompt: string, size: Size): Promise<Buffer | null> {
  if (!(await reserveServiceCall("images"))) return null;
  const aspectRatio = size === "1536x1024" ? "3:2" : size === "1024x1536" ? "2:3" : "1:1";
  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(env.geminiImageModel)}:generateContent`, {
    method: "POST",
    headers: { "content-type": "application/json", "x-goog-api-key": env.geminiApiKey ?? "" },
    body: JSON.stringify({
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      generationConfig: { responseModalities: ["IMAGE"], imageConfig: { aspectRatio } },
    }),
    signal: AbortSignal.timeout(90_000),
    cache: "no-store",
  });
  if (!res.ok) {
    console.error(`Gemini image request failed (${res.status}): ${(await res.text()).slice(0, 200)}`);
    return null;
  }
  const parts = ((await res.json()) as GeminiResponse).candidates?.[0]?.content?.parts ?? [];
  const data = parts.map((p) => p.inlineData?.data ?? p.inline_data?.data).find(Boolean);
  if (!data || data.length > Math.ceil(MAX_IMAGE_BYTES / 3) * 4) return null;
  return Buffer.from(data, "base64");
}

async function requestImage(prompt: string, size: Size): Promise<Buffer | null> {
  if (env.geminiApiKey) return requestGeminiImage(prompt, size);
  const maxBytes = MAX_IMAGE_BYTES;
  const call = async (body: Record<string, unknown>) => {
    if (!(await reserveServiceCall("images"))) return new Response(null, { status: 429 });
    return fetch(`${env.freemodelBaseUrl}/images/generations`, {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${env.freemodelApiKey}` },
      body: JSON.stringify({ model: env.freemodelImageModel, prompt, n: 1, ...body }),
      signal: AbortSignal.timeout(90_000),
      cache: "no-store",
    });
  };
  let res = await call({ size });
  // Some models take no size, or other sizes.
  if (res.status === 400) res = await call({});
  if (!res.ok) {
    console.error(`Image model request failed (${res.status})`);
    return null;
  }
  const item = ((await res.json()) as ImageResponse).data?.[0];
  if (item?.b64_json) {
    if (item.b64_json.length > Math.ceil(maxBytes / 3) * 4) return null;
    const bytes = Buffer.from(item.b64_json, "base64");
    return bytes.length <= maxBytes ? bytes : null;
  }
  if (item?.url) {
    const url = parseWebsiteUrl(item.url);
    const img = url?.protocol === "https:" ? await downloadPublic(url, maxBytes, 30_000, "image/*") : null;
    return img?.status === 200 && img.body.length ? img.body : null;
  }
  return null;
}

function imageType(bytes: Buffer): { type: string; ext: string } {
  if (bytes[0] === 0xff && bytes[1] === 0xd8) return { type: "image/jpeg", ext: "jpg" };
  if (bytes.subarray(0, 4).toString("ascii") === "RIFF") return { type: "image/webp", ext: "webp" };
  return { type: "image/png", ext: "png" };
}

/**
 * Asks a vision model whether the picture fits. Returns null when the model
 * cannot see pictures, so the check is skipped rather than guessed.
 */
async function looksRight(url: string, business: string, subject: string): Promise<boolean | null> {
  try {
    if (!(await reserveServiceCall("ai"))) return null;
    const res = await fetch(`${env.freemodelBaseUrl}/chat/completions`, {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${env.freemodelApiKey}` },
      body: JSON.stringify({
        model: env.freemodelModel,
        max_tokens: 20,
        temperature: 0,
        messages: [
          {
            role: "user",
            content: [
              {
                type: "text",
                text: `This picture is for the website of a ${business}. It should show: ${subject}. Answer YES only if all of these are true: it looks like a real photograph (not an illustration, vector, cartoon, diagram, anatomy drawing or 3D render); it clearly shows that subject and fits that business; it shows no readable text, logos or anything disturbing. Otherwise answer NO. Reply with one word.`,
              },
              { type: "image_url", image_url: { url } },
            ],
          },
        ],
      }),
      signal: AbortSignal.timeout(30_000),
      cache: "no-store",
    });
    if (!res.ok) return null;
    const answer = ((await res.json()) as { choices?: { message?: { content?: string } }[] }).choices?.[0]?.message?.content ?? "";
    if (/\byes\b/i.test(answer)) return true;
    if (/\bno\b/i.test(answer)) return false;
    return null;
  } catch {
    return null;
  }
}

/** Makes one picture and keeps it in the Blob store; null if it fails or does not fit. */
export async function makeImage(
  siteId: string,
  place: Place,
  category: CategoryId,
  content: SiteContent,
  subject: string,
  size: Size = "1536x1024",
): Promise<MadeImage | null> {
  const alt = photoOnly(subject).replace(/,? close-up$/, "").slice(0, 140);
  if (aiFake) {
    const demo = ["dental-1", "interior-2", "therapy-3"][Math.floor(Math.random() * 3)];
    return { url: `${env.appUrl}/demo/${demo}.svg`, alt, ai: true };
  }
  const prompt = imagePrompt(place, category, content, subject);
  if (!(env.freemodelApiKey || env.geminiApiKey) || !(env.blobToken || env.blobStoreId)) return null;
  for (let attempt = 0; attempt < 2; attempt++) {
    const bytes = await requestImage(attempt ? `${prompt} It must be an ordinary real photograph of exactly this subject, simple and clearly about this business.` : prompt, size).catch((error) => {
      console.error("Image request failed:", error);
      return null;
    });
    if (!bytes || bytes.length < 1000) continue;
    const { type, ext } = imageType(bytes);
    const blob = await put(`sites/${siteId}/ai-${randomBytes(6).toString("hex")}.${ext}`, bytes, {
      access: "public",
      contentType: type,
      // Without a token the SDK signs in with Vercel OIDC and BLOB_STORE_ID.
      ...(env.blobToken ? { token: env.blobToken } : {}),
    }).catch((error) => {
      console.error("Could not keep the AI image:", error);
      return null;
    });
    if (!blob) return null;
    const fits = await looksRight(blob.url, kindOf(place, category), subject);
    if (fits === false) {
      console.error(`AI image did not fit (${subject}); trying again`);
      continue;
    }
    return { url: blob.url, alt, ai: true };
  }
  return null;
}

/** How many pictures a site without Google photos starts with. */
export const AI_SET = 8;

/**
 * How many pictures a first build makes: always a hero, and enough to show
 * about six good pictures in all. Google photos of the street or the
 * building outside do not count, since they cannot lead the page.
 */
export function imagesToMake(content: SiteContent, googlePhotos: number, googleKinds?: (PhotoKind | null)[] | null): number {
  // A site that shows no Google photos gets a full set: hero, services and gallery.
  if (content.photoSource === "ai") return Math.max(0, AI_SET - (content.photos ?? []).length);
  const own = (content.photos ?? []).filter((p) => !p.ai).length;
  if ((content.photos ?? []).some((p) => p.ai)) return 0;
  if (own >= 4) return 0;
  // Unchecked, assume about half of a listing's photos are of the outside.
  const usable = googleKinds ? googleKinds.slice(0, googlePhotos).filter(isFeatureKind).length : Math.floor(googlePhotos / 2);
  return Math.min(5, Math.max(1, 6 - own - usable));
}
