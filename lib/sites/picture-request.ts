import "server-only";
import { aiImagesEnabled } from "@/lib/env";
import type { Place } from "@/lib/places/types";
import type { CategoryId, SiteContent } from "./content";
import { MAX_OWNER_PHOTOS } from "./content";
import {
  imageBrief,
  imageFailureReason,
  makeImageResult,
  picturesOnPage,
  picturesToRedo,
  placeNewPhotos,
  redoesPictures,
  wantsImage,
  type ImageFailure,
  type ImageResult,
} from "./images";

/**
 * What a chat message asked of the pictures, once done:
 * - `content`: the site with the new or remade pictures (null if none were made)
 * - `newPhotos` / `numbers`: a NEW picture for the page AI to place
 * - `replaced`: pictures remade in place (same numbers, so the page keeps them where they are)
 * - `note`: what the page AI must know and tell the owner (what was done, and the real reason for any failure)
 * - `pictureOnly`: the message asked only about pictures, and they were all remade, so no page change is needed
 * - `reply`: the owner-facing reply when `pictureOnly`
 */
export type PictureOutcome = {
  content: SiteContent | null;
  newPhotos: string[];
  numbers: number[];
  replaced: number[];
  note: string;
  pictureOnly: boolean;
  reply: string;
};

/** Time pictures may take within a chat request, so the page change keeps the rest. */
const PICTURE_BUDGET_MS = 110_000;

function worst(failures: ImageFailure[]): ImageFailure {
  const order: ImageFailure[] = ["limit", "off", "storage", "rejected", "timeout", "provider"];
  return order.find((f) => failures.includes(f)) ?? "provider";
}

function within<T>(promise: Promise<T>, ms: number, late: T): Promise<T> {
  return Promise.race([promise, new Promise<T>((resolve) => setTimeout(() => resolve(late), ms))]);
}

/**
 * Carries out the picture part of a chat message. "The treatment images
 * are not correct" remakes each picture on the treatment cards, each from
 * its own card's words; "add a photo of our reception" makes one new
 * picture for the page AI to place. Null when the message asks for no picture.
 */
export async function pictureRequest(input: {
  siteId: string;
  place: Place;
  category: CategoryId;
  content: SiteContent;
  message: string;
  /** The page the owner is on (its HTML), to find the pictures it shows. */
  html?: string | null;
  /** What the owner clicked, if anything. */
  context?: string;
}): Promise<PictureOutcome | null> {
  const { siteId, place, category, content, message, html, context } = input;
  if (!aiImagesEnabled || !message || !(wantsImage(message) || (redoesPictures(message) && /\b(image|photo|picture)/i.test(message)))) return null;
  const deadline = Date.now() + PICTURE_BUDGET_MS;

  // Pictures already on the page that the owner wants made again.
  const onPage = html ? picturesOnPage(html).filter((p) => content.photos?.[p.n]) : [];
  const plan = onPage.length && redoesPictures(message)
    ? await within(picturesToRedo({ place, category, request: message, pictures: onPage, context }), 30_000, null)
    : null;
  if (plan && plan.redo.length) {
    const photos = content.photos ?? [];
    const results = await Promise.all(
      plan.redo.map((r) =>
        within(
          makeImageResult(siteId, place, category, content, r.scene, r.n === 0 ? "1536x1024" : "1024x1024", deadline),
          deadline - Date.now(),
          { failed: "timeout" } as ImageResult,
        ).catch((): ImageResult => ({ failed: "provider" })),
      ),
    );
    const made = plan.redo.flatMap((r, i) => {
      const res = results[i];
      return "image" in res ? [{ ...r, image: res.image }] : [];
    });
    const failed = plan.redo.flatMap((r, i) => {
      const res = results[i];
      return "failed" in res ? [{ ...r, failed: res.failed, detail: res.detail }] : [];
    });
    for (const f of failed) console.error(`Picture n=${f.n} (${f.name}) not made: ${f.failed}${f.detail ? ` (${f.detail})` : ""}`);
    const next: SiteContent | null = made.length
      ? { ...content, photos: photos.map((p, i) => made.find((m) => m.n === i)?.image ?? p) }
      : null;
    const names = (list: { name: string; n: number }[]) => list.map((x) => (x.name ? `"${x.name}"` : `picture ${x.n + 1}`)).join(", ");
    const reason = failed.length ? imageFailureReason(worst(failed.map((f) => f.failed))) : "";
    const done = made.length ? `I read each card and made a new picture for ${names(made)}, matching what each one is about.` : "";
    const notDone = failed.length ? `I could not make a new picture for ${names(failed)}: ${reason}.` : "";
    const note = [
      made.length
        ? `\n\nThe pictures <sg-photo> ${made.map((m) => `n="${m.n}"`).join(", ")} have just been remade to match their cards (${names(made)}); they keep their numbers and places. Do not move, swap or renumber any picture.`
        : "",
      failed.length
        ? `\n\nThese pictures could not be remade: ${names(failed)}. Leave them as they are and tell me in your reply exactly this reason: ${reason}.`
        : "",
      made.length ? `\n\nIn your reply, say that you read each card and made a new matching picture for ${names(made)}.` : "",
    ].join("");
    return {
      content: next,
      newPhotos: [],
      numbers: [],
      replaced: made.map((m) => m.n),
      note,
      pictureOnly: !plan.other,
      reply: [done, notDone].filter(Boolean).join("\n\n"),
    };
  }

  // One new picture, placed by the page AI.
  const result = await within(
    imageBrief({ place, category, request: message, context })
      .then((subject) => makeImageResult(siteId, place, category, content, subject, "1536x1024", deadline))
      .catch((): ImageResult => ({ failed: "provider" })),
    PICTURE_BUDGET_MS,
    { failed: "timeout" } as ImageResult,
  );
  if ("failed" in result) {
    console.error(`Requested picture not made: ${result.failed}${result.detail ? ` (${result.detail})` : ""}`);
    const reason = imageFailureReason(result.failed);
    return {
      content: null,
      newPhotos: [],
      numbers: [],
      replaced: [],
      note: `\n\nThe new picture I asked for could not be made. Do not put another existing picture there instead; leave the pictures as they are, do the rest of what I asked, and tell me in your reply that the picture could not be made because ${reason}.`,
      pictureOnly: false,
      reply: `The new picture could not be made: ${reason}.`,
    };
  }
  const placed = placeNewPhotos(content, [result.image]);
  return {
    content: { ...content, photos: placed.photos.slice(0, MAX_OWNER_PHOTOS) },
    newPhotos: [result.image.url],
    numbers: placed.numbers,
    replaced: [],
    note: "",
    pictureOnly: false,
    reply: "",
  };
}
