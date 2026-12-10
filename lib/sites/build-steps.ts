import "server-only";
import { aiCopyEnabled, aiImagesEnabled } from "@/lib/env";
import { getPlace, PlacesUnavailableError } from "@/lib/places/client";
import { imageBrief, imagesToMake, kindOf, makeImage, placeNewPhotos, plannedSubjects, wantsImage, type MadeImage } from "@/lib/sites/images";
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

/** Designs and codes the home page (first build or redesign). `quiet`: a failure adds no message (it will be retried). */
export async function buildHome(userId: string, siteId: string, request?: string, quiet = false): Promise<ChatActionResult> {
  const started = Date.now();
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
  const photoKinds = site.content.photoSource === "ai" ? null : await lookAtPhotos(place, kindOf(place, site.category));
  const built = await buildPage({ place, category: site.category, content: site.content, ownerTexts, message, photoKinds, deadline: started + 265_000, premium: site.plan.premiumModel });
  const next = built.ok ? { ...site.content, code: built.code } : null;
  if (next) await updateSiteContent(userId, site.id, next);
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


const pageWrites = new Map<string, Promise<unknown>>();

/**
 * Saves one built page into the site as stored now (another page may have
 * been saved meanwhile): its HTML, plus the CSS rules it added to `before`.
 */
async function savePage(userId: string, siteId: string, before: SiteContent, built: Code, page: PageId): Promise<SiteContent | null> {
  const run = (pageWrites.get(siteId) ?? Promise.resolve()).catch(() => undefined).then(async () => {
    const fresh = await getOwnedSite(userId, siteId);
    const base = fresh?.content.code ?? before.code;
    const html = pageHtml(built, page);
    if (!fresh || !base || html === null) return null;
    const oldCss = before.code?.css ?? "";
    const added = built.css.startsWith(oldCss) ? built.css.slice(oldCss.length) : "";
    const css = added && base.css.length + added.length <= MAX_CODE_CSS ? base.css + added : base.css;
    const next: SiteContent = { ...fresh.content, code: withPage({ ...base, css }, page, html) };
    await updateSiteContent(userId, siteId, next);
    return next;
  });
  pageWrites.set(siteId, run);
  try {
    return await run;
  } finally {
    if (pageWrites.get(siteId) === run) pageWrites.delete(siteId);
  }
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
 * room"): made within the guardrails and added at the end of the photos, so
 * pictures already on the pages keep their numbers. Null when the message
 * asks for no picture. `note` tells the page AI when the picture failed.
 */
export async function requestedImage(
  siteId: string,
  place: Place,
  category: Parameters<typeof makeImage>[2],
  content: SiteContent,
  message: string,
  context?: string,
): Promise<{ content: SiteContent | null; newPhotos: string[]; numbers: number[]; note: string } | null> {
  if (!aiImagesEnabled || !wantsImage(message)) return null;
  // At most 80 seconds, so the page change keeps most of its time.
  const made = await Promise.race([
    imageBrief({ place, category, request: message, context })
      .then((subject) => makeImage(siteId, place, category, content, subject))
      .catch(() => null),
    new Promise<null>((resolve) => setTimeout(() => resolve(null), 80_000)),
  ]);
  if (!made) {
    return {
      content: null,
      newPhotos: [],
      numbers: [],
      note: "\n\nThe new picture I asked for could not be made this time. Do not put another existing picture there instead; leave the pictures as they are, do the rest of what I asked, and tell me in your reply that the picture could not be made and to try again.",
    };
  }
  const placed = placeNewPhotos(content, [made]);
  return { content: { ...content, photos: placed.photos.slice(0, MAX_OWNER_PHOTOS) }, newPhotos: [made.url], numbers: placed.numbers, note: "" };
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
  const picture = await requestedImage(site.id, place, site.category, site.content, asked);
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

/** Makes the pictures a site is missing before a build, and moves it to AI pictures. */
export async function prepareImages(userId: string, siteId: string): Promise<{ ok: true; added: number; content: SiteContent | null } | { ok: false; message: string }> {
  const started = Date.now();
  if (!aiImagesEnabled) return { ok: true, added: 0, content: null };
  const site = await getOwnedSite(userId, String(siteId));
  if (!site) return { ok: false, message: "This website could not be found." };
  const place = await getPlace(site.placeId, siteLanguage(site.content)).catch(() => null);
  if (!place) return { ok: true, added: 0, content: null };
  // A build or redesign moves the site to AI-made pictures (and the owner's own), never Google's.
  const firstBuild = site.content.photoSource !== "ai";
  const planned: SiteContent = firstBuild ? { ...site.content, photoSource: "ai" } : site.content;
  const count = imagesToMake(planned, place.photos.length);
  if (!count) {
    if (!firstBuild) return { ok: true, added: 0, content: null };
    await updateSiteContent(userId, site.id, planned);
    return { ok: true, added: 0, content: planned };
  }
  const subjects = plannedSubjects(site.category, site.content, count);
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
  await Promise.all([worker(), worker(), worker()]);
  const pictures = made.filter((m): m is MadeImage => m !== null);
  // With no pictures at all, the site falls back to the Google listing's photos.
  if (!pictures.length) return { ok: true, added: 0, content: null };
  const own = site.content.photos ?? [];
  const next: SiteContent = { ...planned, photos: [...own, ...pictures].slice(0, MAX_OWNER_PHOTOS) };
  await updateSiteContent(userId, site.id, next);
  return { ok: true, added: pictures.length, content: next };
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
