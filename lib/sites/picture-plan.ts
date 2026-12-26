import "server-only";
import { aiFake } from "@/lib/env";
import { completeJson } from "@/lib/ai/freemodel";
import type { Place } from "@/lib/places/types";
import { briefForPrompt } from "./brief";
import { MAX_OWNER_PHOTOS, type CategoryId, type SiteContent } from "./content";
import { kindOf, photoOnly, picturesOnPage, plannedSubjects, type MadeImage } from "./images";
import { builtPages, pageHtml, withPage, type PageKey } from "./pages";

/**
 * Which pictures a site gets, and whether each one ended up where it
 * belongs. Pictures are made while the home page is still being designed,
 * so both work from the same plan: one picture per product or service the
 * business really has, named after it ("CCTV cameras: a white dome
 * camera…"). Once the pages exist, `mismatchedPictures` reads each card
 * against its picture and names the ones to make again.
 */

/** What makes a picture relevant, for every prompt that writes a scene. */
const SCENE_RULES =
  "Each scene must be recognisable at a glance without its caption. For something the business sells, the product itself is large and in focus in the middle of the frame, with no people (CCTV cameras: a white dome camera and a bullet camera mounted on a shop wall; desktop computers: a tower PC with monitor, keyboard and mouse on a counter; laptop screens: an open laptop with its screen panel being replaced, hands only). For a service, show the work itself being done, with the tool, part or object it is about clearly in view. Never a generic scene: no people walking, standing about, chatting, sitting in a room or using a phone, no empty offices, no plants-and-furniture shots, unless that is what the business sells. Always a real photograph, never an illustration, diagram, icon or text; no brand names, no needles, blood or injuries.";

function readJson(text: string | null): Record<string, unknown> | null {
  if (!text) return null;
  try {
    const value: unknown = JSON.parse(text.replace(/^\s*```(?:json)?\s*|\s*```\s*$/g, ""));
    return value && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

const str = (value: unknown, max: number) => (typeof value === "string" ? value.replace(/\s+/g, " ").trim().slice(0, max) : "");

/** "CCTV cameras: a white dome camera…". The name says which card the picture is for. */
function named(name: string, scene: string): string {
  const clean = photoOnly(scene);
  return name ? `${name.replace(/:/g, " ").trim()}: ${clean}` : clean;
}

/** The planned pictures in a model reply, or null when it has too few to use. */
export function parsePlan(text: string | null, count: number): string[] | null {
  const list = readJson(text)?.pictures;
  if (!Array.isArray(list)) return null;
  const out: string[] = [];
  for (const item of list) {
    const { for: name, scene } = (item ?? {}) as { for?: unknown; scene?: unknown };
    const words = str(scene, 360);
    if (words.length < 15) continue;
    const subject = named(str(name, 60), words);
    if (!out.includes(subject)) out.push(subject);
  }
  return out.length >= Math.min(count, 2) ? out.slice(0, count) : null;
}

/** The services on the first draft; the "other" template's are placeholders ("Visit us"), not services. */
function draftServices(category: CategoryId, content: SiteContent): SiteContent["services"]["items"] {
  return content.source === "template" && category === "other" ? [] : content.services?.items ?? [];
}

/**
 * The pictures for a first build, hero first, planned from what this
 * business sells or does. Falls back to its services with the category's
 * own scenes when the text model does not answer within `ms`.
 */
export async function planPictures(input: {
  place: Place;
  category: CategoryId;
  content: SiteContent;
  count: number;
  /** What the owner asked for in chat, if anything. */
  request?: string;
  ms?: number;
}): Promise<string[]> {
  const { place, category, content, count } = input;
  const services = draftServices(category, content);
  const fallback = plannedSubjects(category, content, count, services.map((s) => s.name));
  if (aiFake || count < 1) return fallback;
  const facts = [
    `Business: ${place.name}, a ${kindOf(place, category)}${place.area ? ` in ${place.area}` : ""}.`,
    place.summary ? `Google's description: ${place.summary}` : "",
    place.reviews.length ? `What customers mention:\n${place.reviews.slice(0, 5).map((r) => `- ${r.text.slice(0, 300)}`).join("\n")}` : "",
    services.length ? `Services on the first draft of the website:\n${services.map((s) => `- ${s.name}: ${s.description}`).join("\n")}` : "",
    briefForPrompt(content.brief).slice(0, 5000),
    input.request?.trim() ? `The owner's request: ${input.request.trim().slice(0, 600)}` : "",
    `Number of pictures: ${count}`,
  ].filter(Boolean).join("\n\n");
  const ask = completeJson(
    [
      {
        role: "system",
        content: `You plan the photographs for a small business website, before the page is designed. From the facts, first work out what this business actually sells or does. Then brief exactly the number of pictures asked for, in this order: 1) the hero, one strong picture that shows the main thing the business sells or does; 2) one picture for each main product or service, most important first, using the owner's own words for it where they gave them; 3) only when products and services run out, details of the work, the stock or the inside of the premises. Never invent a product or service the facts do not suggest.\n\n${SCENE_RULES}\n\n"for" is the short name of the product or service as it would head its card, in the language of the facts; leave it empty for the hero and for general pictures. "scene" is one or two plain English sentences. Every scene is different. Reply as JSON: {"pictures": [{"for": "", "scene": "..."}, {"for": "CCTV cameras", "scene": "..."}]}`,
      },
      { role: "user", content: facts },
    ],
    3000,
    0.4,
  ).catch(() => null);
  let timer: ReturnType<typeof setTimeout> | undefined;
  const late = new Promise<null>((resolve) => (timer = setTimeout(() => resolve(null), input.ms ?? 30_000)));
  const plan = parsePlan(await Promise.race([ask, late]), count);
  clearTimeout(timer);
  if (!plan) {
    console.error("Picture plan was not usable; using the services on the draft");
    return fallback;
  }
  // A short plan is topped up, so the site still gets a full set.
  return [...plan, ...fallback.slice(1).filter((s) => !plan.includes(s))].slice(0, count);
}

/* ---------- Checking the pictures on the finished pages ---------- */

const PHOTO_TAG = /(<sg-photo\b[^>]*?\bn=["']?)(\d+)/g;

/** One place on a page that shows an AI-made picture: the `at`th picture there (from 0), number `n`. */
export type PictureSpot = { page: PageKey; at: number; n: number; section: string; card: string; shows: string };
export type PictureFix = { spots: PictureSpot[]; subject: string };

/** Pictures remade after a build, at most. */
const MAX_FIXES = 4;

/** Every AI-made picture on the built pages, with the words next to it. The owner's own photos are never questioned. */
export function pictureSpots(content: SiteContent): PictureSpot[] {
  const code = content.code;
  if (!code) return [];
  return builtPages(code).flatMap((page) =>
    picturesOnPage(pageHtml(code, page) ?? "", true).flatMap((p, at) => {
      const photo = content.photos?.[p.n];
      return photo?.ai ? [{ page, at, n: p.n, section: p.section, card: p.card, shows: photo.alt ?? "" }] : [];
    }),
  );
}

/** Which pictures do not show what their card is about, each with a scene that does. Empty when all fit or the model cannot say. */
export async function mismatchedPictures(place: Place, category: CategoryId, spots: PictureSpot[]): Promise<PictureFix[]> {
  if (aiFake || !spots.length) return [];
  const list = spots
    .map((s, i) => `${i + 1}. ${s.page} page${s.section ? `, section "${s.section}"` : ""}\n   words next to it: ${s.card || "(none)"}\n   the picture shows: ${s.shows || "(unknown)"}`)
    .join("\n");
  const text = await completeJson(
    [
      {
        role: "system",
        content: `You check the pictures on a finished small business website. For each numbered picture you get the words next to it (usually its card's heading and text; they may run on into the next part) and what the picture shows. List only the pictures that sit on a card or section about one specific product or service while showing something else, for example a card "CCTV cameras" with a picture of an office or of laptops. Pictures in the hero, the gallery, and about or contact sections are fine as they are, and so is any picture that reasonably fits its card. For each one that is wrong, brief ONE new photograph. When several pictures are wrong for the same product or service, give them one shared photograph. At most ${MAX_FIXES}.\n\n${SCENE_RULES}\n\nReply as JSON: {"fix": [{"pictures": [3, 9], "for": "CCTV cameras", "scene": "..."}]}, or {"fix": []} when every picture fits.`,
      },
      { role: "user", content: `Business: ${place.name}, a ${kindOf(place, category)}.\n\n${list}` },
    ],
    3000,
    0.2,
  ).catch(() => null);
  return parseFixes(text, spots);
}

export function parseFixes(text: string | null, spots: PictureSpot[]): PictureFix[] {
  const list = readJson(text)?.fix;
  if (!Array.isArray(list)) return [];
  const taken = new Set<number>();
  const fixes: PictureFix[] = [];
  for (const item of list) {
    const { pictures, for: name, scene } = (item ?? {}) as { pictures?: unknown; for?: unknown; scene?: unknown };
    const words = str(scene, 360);
    if (!Array.isArray(pictures) || words.length < 15) continue;
    const wrong = [...new Set(pictures.map((p) => Number(p) - 1))].filter((i) => spots[i] && !taken.has(i));
    if (!wrong.length) continue;
    wrong.forEach((i) => taken.add(i));
    fixes.push({ spots: wrong.map((i) => spots[i]), subject: named(str(name, 60), words) });
  }
  return fixes.slice(0, MAX_FIXES);
}

/**
 * Puts a new picture in the given spots only. The same picture number can
 * be right on another card, so the number is changed at that spot, not the
 * picture behind it. Null when the page has changed or there is no room.
 */
export function putPicture(content: SiteContent, fix: PictureFix, image: MadeImage): SiteContent | null {
  const photos = [...(content.photos ?? [])];
  const renumber = (number: number) => {
    let code = content.code;
    for (const { page, at, n } of fix.spots) {
      const html = code ? pageHtml(code, page) : null;
      if (!code || html === null) return null;
      let i = 0;
      let done = false;
      const next = html.replace(PHOTO_TAG, (tag, head: string, was: string) => {
        if (i++ !== at || Number(was) !== n) return tag;
        done = true;
        return head + number;
      });
      if (!done) return null;
      code = withPage(code, page, next);
    }
    return code;
  };
  let number = photos.length;
  if (number >= MAX_OWNER_PHOTOS) {
    // Full: take the place of an AI-made picture no page shows once these spots have moved on.
    const left = JSON.stringify([renumber(MAX_OWNER_PHOTOS) ?? null, content.second ?? null]);
    const shown = new Set([...left.matchAll(/<sg-photo\b[^>]*?\bn=\\?["']?(\d+)/g)].map((m) => Number(m[1])));
    number = photos.findIndex((p, i) => p.ai && !shown.has(i));
    if (number < 0) return null;
  }
  const code = renumber(number);
  if (!code) return null;
  photos[number] = image;
  return { ...content, photos, code };
}
