import "server-only";
import { aiCopyEnabled, aiImagesEnabled } from "@/lib/env";
import { getPlace, PlacesUnavailableError } from "@/lib/places/client";
import { imagesToMake, kindOf, makeImage, makeImageResult, pictureAlt, type MadeImage } from "@/lib/sites/images";
import { mismatchedPictures, pictureSpots, planPictures, putPicture } from "@/lib/sites/picture-plan";
import { pictureRequest } from "@/lib/sites/picture-request";
import type { Place } from "@/lib/places/types";
import { lookAtPhotos } from "@/lib/sites/photo-look";
import { MAX_CODE_CSS, MAX_OWNER_PHOTOS, type PageId, type SiteContent } from "@/lib/sites/content";
import type { Code } from "@/lib/sites/custom";
import { LANGUAGES, siteLanguage } from "@/lib/sites/languages";
import { buildPage, buildSubpage, editPage } from "@/lib/sites/codegen";
import { isPageId, pageHtml, withPage, type PageKey } from "@/lib/sites/pages";
import { pagesToTranslate, translatePage } from "@/lib/sites/translate";
import { changedParts } from "@/lib/sites/rules";
import { addMessages, chatMessagesToday, getOwnedSite, listMessages, updateSiteContent, type MessageRecord } from "@/lib/sites/store";

/**
 * The steps of building a site with the AI: pictures, the home page and
 * each other page. Each fits in one function call (Vercel stops a call at
 * 300 seconds). Called by the editor's actions and by the background
 * build (app/api/build), which runs them one after another on the server.
 */

export type ChatActionResult =
  | { ok: true; messages: MessageRecord[]; content: SiteContent | null; /** Other pages are being changed in a background job: follow it. */ followBuild?: boolean }
  | { ok: false; message: string };

export const DAILY_CHAT_LIMIT = 150;
const MAX_MESSAGE = 1000;
const UNAVAILABLE = "Google Maps lookups are not available right now. Please try again in a few minutes.";

/**
 * Designs and codes the home page (first build or redesign). `quiet`: a
 * failure adds no message (it will be retried). `planned`: the content to
 * design from when pictures are still being made side by side (see
 * buildStart): it already lists them, so the page leaves room for each.
 * `started`: when this function call began, if work was done before this.
 */
export async function buildHome(userId: string, siteId: string, request?: string, quiet = false, planned?: SiteContent, started = Date.now()): Promise<ChatActionResult> {
  if (!aiCopyEnabled) return { ok: false, message: "AI editing is not switched on yet. Please try again later." };
  const site = await getOwnedSite(userId, String(siteId));
  if (!site) return { ok: false, message: "This website could not be found." };
  if ((await chatMessagesToday(userId)) >= DAILY_CHAT_LIMIT) {
    return { ok: false, message: "You have sent a lot of requests today. Please try again tomorrow." };
  }
  let place;
  try {
    place = await getPlace(site.placeId, siteLanguage(site.content));
  } catch (error) {
    if (error instanceof PlacesUnavailableError) return { ok: false, message: UNAVAILABLE };
    throw error;
  }
  if (!place) return { ok: false, message: "We could not load your Google listing. Please try again." };

  const message = typeof request === "string" ? request.trim().slice(0, MAX_MESSAGE) : "";
  const history = (await listMessages(site.id, 12)).map((m) => ({ role: m.role, text: m.text }));
  const ownerTexts = [...history.filter((m) => m.role === "user").map((m) => m.text), message];
  const design = planned ?? site.content;
  const photoKinds = design.photoSource === "ai" ? null : await lookAtPhotos(place, kindOf(place, site.category));
  const built = await buildPage({ place, category: site.category, content: design, ownerTexts, message, photoKinds, deadline: started + 265_000, premium: site.plan.premiumModel });
  // Saved into the site as it is now: pictures may have been saved meanwhile.
  const next = built.ok ? await writeLatest(userId, site.id, (fresh) => ({ ...fresh, code: built.code })) : null;
  if (!next && quiet) return { ok: true, messages: [], content: null };
  const messages = await addMessages(site.id, [
    ...(message ? [{ role: "user" as const, text: message }] : []),
    {
      role: "assistant",
      text: built.reply,
      changed: next ? changedParts(site.content, next) : [],
      contentBefore: next ? site.content : null,
    },
  ]);
  return { ok: true, messages, content: next };
}


const siteWrites = new Map<string, Promise<unknown>>();

/**
 * Changes the site as it is stored now, one write at a time per site on
 * this server, so work running side by side (pages, or pictures and the
 * home page) never overwrites what another part saved. `change` returns
 * null to save nothing.
 */
async function writeLatest(userId: string, siteId: string, change: (fresh: SiteContent) => SiteContent | null): Promise<SiteContent | null> {
  const run = (siteWrites.get(siteId) ?? Promise.resolve()).catch(() => undefined).then(async () => {
    const fresh = await getOwnedSite(userId, siteId);
    const next = fresh ? change(fresh.content) : null;
    if (!next) return null;
    await updateSiteContent(userId, siteId, next);
    return next;
  });
  siteWrites.set(siteId, run);
  try {
    return await run;
  } finally {
    if (siteWrites.get(siteId) === run) siteWrites.delete(siteId);
  }
}

/**
 * Saves one built page into the site as stored now (another page may have
 * been saved meanwhile): its HTML, plus the CSS rules it added to `before`.
 */
async function savePage(userId: string, siteId: string, before: SiteContent, built: Code, page: PageId): Promise<SiteContent | null> {
  return writeLatest(userId, siteId, (fresh) => {
    const base = fresh.code ?? before.code;
    const html = pageHtml(built, page);
    if (!base || html === null) return null;
    const oldCss = before.code?.css ?? "";
    const added = built.css.startsWith(oldCss) ? built.css.slice(oldCss.length) : "";
    const css = added && base.css.length + added.length <= MAX_CODE_CSS ? base.css + added : base.css;
    return { ...fresh, code: withPage({ ...base, css }, page, html) };
  });
}

/** Designs and codes one of the other pages to match the home page. */
export async function buildOnePage(userId: string, siteId: string, page: string, quiet = false, request?: string): Promise<ChatActionResult> {
  const started = Date.now();
  if (!aiCopyEnabled) return { ok: false, message: "AI editing is not switched on yet. Please try again later." };
  if (!isPageId(page)) return { ok: false, message: "That page could not be found." };
  const site = await getOwnedSite(userId, String(siteId));
  if (!site) return { ok: false, message: "This website could not be found." };
  if (!site.content.code) return { ok: false, message: "Build the home page first." };
  if (pageHtml(site.content.code, page) !== null) return { ok: true, messages: [], content: null };
  if ((await chatMessagesToday(userId)) >= DAILY_CHAT_LIMIT) {
    return { ok: false, message: "You have sent a lot of requests today. Please try again tomorrow." };
  }
  let place;
  try {
    place = await getPlace(site.placeId, siteLanguage(site.content));
  } catch (error) {
    if (error instanceof PlacesUnavailableError) return { ok: false, message: UNAVAILABLE };
    throw error;
  }
  if (!place) return { ok: false, message: "We could not load your Google listing. Please try again." };

  const history = (await listMessages(site.id, 12)).map((m) => ({ role: m.role, text: m.text }));
  const ownerTexts = history.filter((m) => m.role === "user").map((m) => m.text);
  const photoKinds = site.content.photoSource === "ai" ? null : await lookAtPhotos(place, kindOf(place, site.category));
  const asked = request?.trim().slice(0, MAX_MESSAGE) || undefined;
  // A picture the owner asked for on this page is made first, so the page can use it.
  const picture = asked ? await requestedImage(site.id, place, site.category, site.content, asked) : null;
  const content = picture?.content ?? site.content;
  const built = await buildSubpage({
    place,
    category: site.category,
    content,
    ownerTexts: asked ? [...ownerTexts, asked] : ownerTexts,
    page,
    photoKinds,
    deadline: started + 265_000,
    premium: site.plan.premiumModel,
    message: asked ? asked + (picture?.note ?? "") : undefined,
    newPhotos: picture?.newPhotos,
    newPhotoNumbers: picture?.numbers,
  });
  // Pages can be built side by side ("pages" build step): merge this page into
  // the site as it is now, one write at a time, so they don't overwrite each other.
  const next = built.ok ? await savePage(userId, site.id, content, built.code, page) : null;
  if (!next && quiet) return { ok: true, messages: [], content: null };
  const messages = await addMessages(site.id, [
    {
      role: "assistant",
      text: built.reply,
      changed: next ? changedParts(site.content, next) : [],
      contentBefore: next ? site.content : null,
    },
  ]);
  return { ok: true, messages, content: next };
}


/**
 * A picture the owner asked for in chat ("make a picture of our treatment
 * room"), or the pictures already on that page remade to match their own
 * cards ("the treatment images are not correct"): made within the
 * guardrails. New pictures go at the end of the photos, so pictures already
 * on the pages keep their numbers; remade ones keep theirs. Null when the
 * message asks for no picture. `note` tells the page AI what happened, with
 * the real reason when a picture could not be made.
 */
export async function requestedImage(
  siteId: string,
  place: Place,
  category: Parameters<typeof makeImage>[2],
  content: SiteContent,
  message: string,
  context?: string,
  html?: string | null,
): Promise<{ content: SiteContent | null; newPhotos: string[]; numbers: number[]; note: string } | null> {
  const outcome = await pictureRequest({ siteId, place, category, content, message, context, html });
  if (!outcome) return null;
  return { content: outcome.content, newPhotos: outcome.newPhotos, numbers: outcome.numbers, note: outcome.note };
}

/**
 * Carries out the owner's request on one page, as a step of a background
 * job: the part of a chat message meant for another page. A page that does
 * not exist yet is built, with the request.
 */
export async function editOnePage(userId: string, siteId: string, page: PageKey, request: string, quiet = false): Promise<ChatActionResult> {
  const started = Date.now();
  if (!aiCopyEnabled) return { ok: false, message: "AI editing is not switched on yet. Please try again later." };
  const site = await getOwnedSite(userId, String(siteId));
  if (!site?.content.code) return { ok: false, message: "This website could not be found." };
  if (page !== "home" && pageHtml(site.content.code, page) === null) return buildOnePage(userId, siteId, page, quiet, request);
  if ((await chatMessagesToday(userId)) >= DAILY_CHAT_LIMIT) {
    return { ok: false, message: "You have sent a lot of requests today. Please try again tomorrow." };
  }
  let place;
  try {
    place = await getPlace(site.placeId, siteLanguage(site.content));
  } catch (error) {
    if (error instanceof PlacesUnavailableError) return { ok: false, message: UNAVAILABLE };
    throw error;
  }
  if (!place) return { ok: false, message: "We could not load your Google listing. Please try again." };
  const asked = request.trim().slice(0, MAX_MESSAGE);
  const picture = await requestedImage(site.id, place, site.category, site.content, asked, undefined, pageHtml(site.content.code, page));
  const content = picture?.content ?? site.content;
  const history = (await listMessages(site.id, 12)).map((m) => ({ role: m.role, text: m.text }));
  const coded = await editPage({
    premium: site.plan.premiumModel,
    place,
    category: site.category,
    content,
    ownerTexts: [...history.filter((m) => m.role === "user").map((m) => m.text), asked],
    history,
    message: asked + (picture?.note ?? ""),
    newPhotos: picture?.newPhotos,
    newPhotoNumbers: picture?.numbers,
    photoKinds: site.content.photoSource === "ai" ? null : await lookAtPhotos(place, kindOf(place, site.category)),
    deadline: started + 265_000,
    page,
  });
  const next = coded.ok ? { ...content, code: coded.code } : picture?.content ?? null;
  if (next) await updateSiteContent(userId, site.id, next);
  if (!coded.ok && quiet) return { ok: true, messages: [], content: null };
  const messages = await addMessages(site.id, [
    {
      role: "assistant",
      text: coded.reply,
      changed: next ? changedParts(site.content, next) : [],
      contentBefore: next ? site.content : null,
    },
  ]);
  return { ok: true, messages, content: next };
}

type ImagePlan = { site: NonNullable<Awaited<ReturnType<typeof getOwnedSite>>>; place: Place; firstBuild: boolean; planned: SiteContent; subjects: string[] };

/** Which pictures a build should make, or null when pictures are off or the listing can't be read. */
async function planImages(userId: string, siteId: string, request?: string): Promise<ImagePlan | null> {
  if (!aiImagesEnabled) return null;
  const site = await getOwnedSite(userId, String(siteId));
  if (!site) return null;
  const place = await getPlace(site.placeId, siteLanguage(site.content)).catch(() => null);
  if (!place) return null;
  // A build or redesign moves the site to AI-made pictures (and the owner's own), never Google's.
  const firstBuild = site.content.photoSource !== "ai";
  const planned: SiteContent = firstBuild ? { ...site.content, photoSource: "ai" } : site.content;
  const count = imagesToMake(planned, place.photos.length);
  return { site, place, firstBuild, planned, subjects: count ? await planPictures({ place, category: site.category, content: site.content, count, request }) : [] };
}

/**
 * Makes the planned pictures, a few at a time, and adds them to the site.
 * `keepSlots`: the home page is being designed at the same time with a
 * number for each planned picture, so a picture that could not be made is
 * stood in for by one that was, and every number still shows a picture
 * (checkPictures then remakes it if it sits on a card it does not fit).
 */
async function makePlannedImages(userId: string, siteId: string, plan: ImagePlan, keepSlots: boolean, started = Date.now()): Promise<{ ok: true; added: number; content: SiteContent | null }> {
  const { site, place, subjects } = plan;
  // A few at a time: the image service turns away bursts (429).
  const made: (MadeImage | null)[] = new Array(subjects.length).fill(null);
  let nextIndex = 0;
  const worker = async () => {
    while (nextIndex < subjects.length && Date.now() - started < 200_000) {
      const i = nextIndex++;
      // Pictures still unfinished near the time limit are dropped, so the request ends in time.
      made[i] = await Promise.race([
        makeImage(site.id, place, site.category, site.content, subjects[i], i === 0 ? "1536x1024" : "1024x1024").catch(() => null),
        new Promise<null>((resolve) => setTimeout(() => resolve(null), Math.max(0, started + 250_000 - Date.now()))),
      ]);
    }
  };
  await Promise.all(Array.from({ length: IMAGE_WORKERS }, worker));
  const pictures = made.filter((m): m is MadeImage => m !== null);
  // With no pictures at all, the site falls back to the Google listing's photos.
  if (!pictures.length) return { ok: true, added: 0, content: null };
  const add = keepSlots ? made.map((m, i) => m ?? pictures[i % pictures.length]) : pictures;
  const next = await writeLatest(userId, site.id, (fresh) => ({
    ...fresh,
    ...(plan.firstBuild ? { photoSource: "ai" as const } : {}),
    photos: [...(fresh.photos ?? []), ...add].slice(0, MAX_OWNER_PHOTOS),
  }));
  return { ok: true, added: pictures.length, content: next };
}

/** Pictures made at once: the image service turns away bigger bursts (429). */
const IMAGE_WORKERS = 3;

/** Makes the pictures a site is missing before a build, and moves it to AI pictures. */
export async function prepareImages(userId: string, siteId: string): Promise<{ ok: true; added: number; content: SiteContent | null } | { ok: false; message: string }> {
  const plan = await planImages(userId, siteId);
  if (!plan) return { ok: true, added: 0, content: null };
  if (!plan.subjects.length) {
    if (!plan.firstBuild) return { ok: true, added: 0, content: null };
    await updateSiteContent(userId, plan.site.id, plan.planned);
    return { ok: true, added: 0, content: plan.planned };
  }
  return makePlannedImages(userId, siteId, plan, false);
}

/**
 * The start of a build: the pictures and the home page side by side, in
 * one call. The home page used to wait for every picture (two to four
 * minutes); now it is designed from the planned pictures (what each will
 * show) while they are made, and they appear on it as they are saved.
 */
export async function buildStart(userId: string, siteId: string, request?: string, quiet = false): Promise<ChatActionResult> {
  const started = Date.now();
  const plan = await planImages(userId, siteId, request).catch((error) => {
    console.error("Planning pictures failed:", error);
    return null;
  });
  if (!plan?.subjects.length) {
    if (plan?.firstBuild) await updateSiteContent(userId, plan.site.id, plan.planned);
    return buildHome(userId, siteId, request, quiet, undefined, started);
  }
  const forDesign: SiteContent = {
    ...plan.planned,
    photos: [...(plan.planned.photos ?? []), ...plan.subjects.map((s) => ({ url: PENDING_PHOTO_URL, alt: pictureAlt(s), ai: true }))].slice(0, MAX_OWNER_PHOTOS),
  };
  const [, home] = await Promise.all([
    makePlannedImages(userId, siteId, plan, true, started).catch((error) => console.error("Pictures failed:", error)),
    buildHome(userId, siteId, request, quiet, forDesign, started),
  ]);
  return home;
}

/** Stands in for a picture still being made; only the AI sees it, it is never saved. */
const PENDING_PHOTO_URL = "https://stacksgpt.com/pending-picture";

/**
 * The end of a build: reads every card against its picture and remakes the
 * ones that show something else (a CCTV card with a picture of an office),
 * so the owner does not have to ask. Changes nothing when all fit.
 */
export async function checkPictures(userId: string, siteId: string): Promise<number> {
  const started = Date.now();
  if (!aiImagesEnabled) return 0;
  const site = await getOwnedSite(userId, siteId);
  if (!site || site.content.photoSource !== "ai") return 0;
  const spots = pictureSpots(site.content);
  if (!spots.length) return 0;
  const place = await getPlace(site.placeId, siteLanguage(site.content)).catch(() => null);
  if (!place) return 0;
  const fixes = await mismatchedPictures(place, site.category, spots);
  let next = 0;
  let fixed = 0;
  const worker = async () => {
    // None is started that could not finish inside this function call.
    while (next < fixes.length && Date.now() - started < 150_000) {
      const fix = fixes[next++];
      const result = await makeImageResult(site.id, place, site.category, site.content, fix.subject, "1024x1024", started + 180_000);
      if ("failed" in result) {
        console.error(`Picture check: could not remake "${fix.subject.slice(0, 80)}": ${result.failed}`);
        continue;
      }
      if (await writeLatest(userId, site.id, (fresh) => putPicture(fresh, fix, result.image))) fixed++;
    }
  };
  await Promise.all(Array.from({ length: IMAGE_WORKERS }, worker));
  console.log(`Picture check: ${spots.length} pictures, ${fixes.length} did not fit their card, ${fixed} remade`);
  return fixed;
}


/**
 * Translates one page into the site's second language (Pro plan) and saves
 * it. "stop" when translating cannot go on (no second language, plan
 * lapsed, AI off); "failed" when this try did not work (it is retried).
 */
export async function translateOne(userId: string, siteId: string, page: PageKey): Promise<"done" | "failed" | "stop"> {
  const started = Date.now();
  if (!aiCopyEnabled) return "stop";
  const site = await getOwnedSite(userId, siteId);
  const second = site?.content.second;
  if (!site || !second || site.plan.languages < 2) return "stop";
  const html = site.content.code ? pageHtml(site.content.code, page) : null;
  if (html === null) return "done";
  const result = await translatePage(html, siteLanguage(site.content), second.language, started + 265_000);
  if (!result.ok) {
    console.error(`Translating ${page} failed: ${result.reason}`);
    return "failed";
  }
  // Read again: the owner may have changed or removed the language meanwhile.
  const now = await getOwnedSite(userId, siteId);
  if (!now?.content.second || now.content.second.language !== second.language) return "stop";
  const pages = [...now.content.second.pages.filter((p) => p.id !== page), { id: page, html: result.html }];
  await updateSiteContent(userId, siteId, { ...now.content, second: { ...now.content.second, pages } });
  const all = pagesToTranslate(now.content);
  if (all[all.length - 1] === page) {
    const done = all.filter((p) => pages.some((x) => x.id === p)).length;
    const name = LANGUAGES[second.language].english;
    await addMessages(siteId, [
      {
        role: "assistant",
        text: done === all.length
          ? `Your website is now also in ${name}. Visitors can switch language at the bottom of each page.`
          : `${done} of ${all.length} pages are now in ${name}. The others stay in the main language for now; choose "Update translation" to try them again.`,
        changed: [],
        contentBefore: null,
      },
    ]);
  }
  return "done";
}
