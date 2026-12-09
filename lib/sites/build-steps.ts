import "server-only";
import { aiCopyEnabled, aiImagesEnabled } from "@/lib/env";
import { getPlace, PlacesUnavailableError } from "@/lib/places/client";
import { imagesToMake, kindOf, makeImage, plannedSubjects, type MadeImage } from "@/lib/sites/images";
import { lookAtPhotos } from "@/lib/sites/photo-look";
import { MAX_OWNER_PHOTOS, type SiteContent } from "@/lib/sites/content";
import { LANGUAGES, siteLanguage } from "@/lib/sites/languages";
import { buildPage, buildSubpage } from "@/lib/sites/codegen";
import { isPageId, pageHtml, type PageKey } from "@/lib/sites/pages";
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
  | { ok: true; messages: MessageRecord[]; content: SiteContent | null }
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
  const built = await buildPage({ place, category: site.category, content: site.content, ownerTexts, message, photoKinds, deadline: started + 265_000 });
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


/** Designs and codes one of the other pages to match the home page. */
export async function buildOnePage(userId: string, siteId: string, page: string, quiet = false): Promise<ChatActionResult> {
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
  const built = await buildSubpage({ place, category: site.category, content: site.content, ownerTexts, page, photoKinds, deadline: started + 265_000 });
  const next = built.ok ? { ...site.content, code: built.code } : null;
  if (next) await updateSiteContent(userId, site.id, next);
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
