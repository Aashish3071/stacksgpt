"use server";

import { revalidatePath } from "next/cache";
import { redirect, unstable_rethrow } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { localizeError } from "@/lib/i18n/messages";
import { getLocale } from "@/lib/i18n/server";
import { aiCopyEnabled, aiImagesEnabled, placesDemoMode } from "@/lib/env";
import { imageSubject, imagesToMake, kindOf, makeImage, plannedSubjects, wantsImage, type MadeImage } from "@/lib/sites/images";
import { lookAtPhotos } from "@/lib/sites/photo-look";
import { getPlace, PlacesUnavailableError, searchPlaces } from "@/lib/places/client";
import { isAddressOnly } from "@/lib/places/kind";
import { resolveInput } from "@/lib/places/resolve";
import type { PlaceCandidate } from "@/lib/places/types";
import { suggestCategory } from "@/lib/sites/categories";
import { CATEGORY_IDS, MAX_OWNER_PHOTOS, SiteContentSchema, type CategoryId, type SiteContent } from "@/lib/sites/content";
import { removeDomain } from "@/lib/domains/vercel";
import { isLanguage, siteLanguage } from "@/lib/sites/languages";
import { draftContent } from "@/lib/sites/copy";
import { siteAddress, slugProblem } from "@/lib/sites/address";
import { chatEdit, isTarget } from "@/lib/sites/chat";
import { buildPage, buildSubpage, editPage } from "@/lib/sites/codegen";
import { isPageId, isPageKey, pageHtml } from "@/lib/sites/pages";
import { BRIEF_FIELDS } from "@/lib/sites/brief";
import { readWebsite } from "@/lib/sites/website";
import { changedParts } from "@/lib/sites/rules";
import { documentText, isImage, isOwnUpload, readAttachments } from "@/lib/uploads";
import {
  addMessages,
  chatMessagesToday,
  deleteSite,
  domainsOf,
  getMessageSnapshot,
  getOwnedSite,
  insertSite,
  listMessages,
  publishSite,
  sitesCreatedToday,
  slugTaken,
  unpublishSite,
  updateSiteContent,
  type MessageRecord,
} from "@/lib/sites/store";

const DAILY_SITE_LIMIT = 10;

export type FoundPlace = {
  id: string;
  name: string;
  address: string;
  typeLabel?: string;
  rating?: number;
  ratingCount?: number;
  photoUrl?: string;
  suggestedCategory: CategoryId | null;
};

export type LookupResult =
  | { ok: true; demo: boolean; place: FoundPlace }
  | { ok: true; demo: boolean; candidates: PlaceCandidate[] }
  | { ok: false; message: string };

const UNAVAILABLE = "Google Maps lookups are not available right now. Please try again in a few minutes.";

const NOT_BUSINESS =
  "That is a street address, not a business listing. Search for your business by name, or open its listing on Google Maps and share that link.";

/** A place for the confirm step; "address" when Google only knows it as an address. */
async function describe(placeId: string): Promise<FoundPlace | "address" | null> {
  const place = await getPlace(placeId);
  if (!place) return null;
  if (isAddressOnly(place.types)) return "address";
  return {
    id: place.id,
    name: place.name,
    address: place.address,
    typeLabel: place.primaryTypeLabel,
    rating: place.rating,
    ratingCount: place.ratingCount,
    photoUrl: place.photos[0]?.url,
    suggestedCategory: suggestCategory(place.types, place.name, place.primaryType),
  };
}

/** A failed step's message in the owner's language. */
async function localized<T extends { ok: boolean }>(result: T): Promise<T> {
  if (result.ok || !("message" in result) || typeof result.message !== "string") return result;
  return { ...result, message: localizeError(result.message, await getLocale()) };
}

/** Step 1: a pasted link or a typed name becomes one place or a short list. */
export async function lookupAction(input: string): Promise<LookupResult> {
  return localized(await lookup(input));
}

async function lookup(input: string): Promise<LookupResult> {
  await requireUser();
  if (typeof input !== "string") return { ok: false, message: "Please paste a link." };

  try {
    const resolved = await resolveInput(input);
    if (resolved.kind === "error") return { ok: false, message: resolved.message };

    if (resolved.kind === "place") {
      const place = await describe(resolved.placeId);
      if (place === "address") return { ok: false, message: NOT_BUSINESS };
      return place
        ? { ok: true, demo: placesDemoMode, place }
        : { ok: false, message: "We could not find that business on Google. Try typing its name and area." };
    }

    const candidates = await searchPlaces(resolved.query, resolved.near);
    if (candidates.length === 0) {
      return { ok: false, message: "No matching business found. Try adding the area or city to the name." };
    }
    if (candidates.length === 1 || (resolved.near && !placesDemoMode)) {
      const place = await describe(candidates[0].id);
      if (place === "address") {
        if (candidates.length === 1) return { ok: false, message: NOT_BUSINESS };
      } else if (place) return { ok: true, demo: placesDemoMode, place };
    }
    return { ok: true, demo: placesDemoMode, candidates };
  } catch (error) {
    if (error instanceof PlacesUnavailableError) {
      console.error(error.message);
      return { ok: false, message: UNAVAILABLE };
    }
    throw error;
  }
}

/** Step 1b: the owner picked one business from the list. */
export async function choosePlaceAction(placeId: string): Promise<LookupResult> {
  return localized(await choosePlace(placeId));
}

async function choosePlace(placeId: string): Promise<LookupResult> {
  await requireUser();
  if (typeof placeId !== "string" || placeId.length > 300) return { ok: false, message: "Please choose again." };
  try {
    const place = await describe(placeId);
    if (place === "address") return { ok: false, message: NOT_BUSINESS };
    return place ? { ok: true, demo: placesDemoMode, place } : { ok: false, message: "That business is no longer available." };
  } catch (error) {
    if (error instanceof PlacesUnavailableError) return { ok: false, message: UNAVAILABLE };
    throw error;
  }
}

/** Step 2: build the first draft and open the editor. */
export async function createSiteAction(placeId: string, category: string, language: string = "en"): Promise<{ ok: false; message: string }> {
  return localized(await createSite(placeId, category, language));
}

async function createSite(placeId: string, category: string, language: string): Promise<{ ok: false; message: string }> {
  const user = await requireUser();
  if (!CATEGORY_IDS.includes(category as CategoryId)) return { ok: false, message: "Please choose a type of business." };
  if (!isLanguage(language)) return { ok: false, message: "Please choose a language." };
  if ((await sitesCreatedToday(user.id)) >= DAILY_SITE_LIMIT) {
    return { ok: false, message: "You have created several websites today. Please try again tomorrow." };
  }

  let place;
  try {
    place = await getPlace(placeId, language);
  } catch (error) {
    if (error instanceof PlacesUnavailableError) return { ok: false, message: UNAVAILABLE };
    throw error;
  }
  if (!place) return { ok: false, message: "We could not load that business from Google. Please try again." };
  if (isAddressOnly(place.types)) return { ok: false, message: NOT_BUSINESS };

  const content = await draftContent(place, category as CategoryId, language);
  const id = await insertSite({ userId: user.id, placeId: place.id, category: category as CategoryId, content });
  revalidatePath("/studio");
  redirect(`/studio/sites/${id}`);
}

export type SaveResult = { ok: true; savedAt: string } | { ok: false; message: string };

export async function saveSiteAction(id: string, content: unknown, category?: string): Promise<SaveResult> {
  const user = await requireUser();
  const parsed = SiteContentSchema.safeParse(content);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return { ok: false, message: `Not saved: ${issue?.path.join(" › ") || "content"} – ${issue?.message ?? "invalid"}` };
  }
  const cat = category && CATEGORY_IDS.includes(category as CategoryId) ? (category as CategoryId) : undefined;
  // The AI-coded page and the owner's photos only change through the AI and
  // uploads, where they are checked; the browser's copy of them is ignored.
  const current = await getOwnedSite(user.id, String(id));
  if (!current) return { ok: false, message: "This website could not be found." };
  const next: SiteContent = { ...parsed.data, code: current.content.code, photos: current.content.photos };
  const saved = await updateSiteContent(user.id, id, next, cat);
  if (!saved) return { ok: false, message: "This website could not be found." };
  return { ok: true, savedAt: new Date().toISOString() };
}

export async function deleteSiteAction(id: string): Promise<void> {
  const user = await requireUser();
  // Release the owner's own domain so it can be used elsewhere.
  for (const domain of await domainsOf(user.id, id)) await removeDomain(domain).catch(() => {});
  await deleteSite(user.id, id);
  revalidatePath("/studio");
  redirect("/studio");
}


/* ---------- Publishing ---------- */

export type PublishState = { slug: string; url: string; publishedAt: string; content: SiteContent; category: CategoryId };
export type PublishActionResult = { ok: true; state: PublishState } | { ok: false; message: string };

export async function checkSlugAction(siteId: string, slug: string): Promise<{ ok: boolean; message?: string }> {
  await requireUser();
  const clean = String(slug ?? "").trim().toLowerCase();
  const problem = slugProblem(clean);
  if (problem) return { ok: false, message: problem };
  if (await slugTaken(clean, siteId)) return { ok: false, message: "That address is already taken. Try adding your area." };
  return { ok: true };
}


/**
 * Runs an AI action so an unexpected error comes back as a message the
 * owner can read (and shows in Vercel's logs), instead of a bare failure.
 */
async function safely(name: string, action: () => Promise<ChatActionResult>): Promise<ChatActionResult> {
  try {
    return await action();
  } catch (error) {
    unstable_rethrow(error);
    const detail = error instanceof Error ? `${error.name}: ${error.message}` : String(error);
    console.error(`[${name}] failed:`, error);
    return { ok: false, message: `Something went wrong on our side (${detail.slice(0, 160)}). Please try again.` };
  }
}

/** Publishes the saved draft. The editor saves any pending changes first. */
export async function publishAction(siteId: string, slug: string): Promise<PublishActionResult> {
  const user = await requireUser();
  const clean = String(slug ?? "").trim().toLowerCase();
  const problem = slugProblem(clean);
  if (problem) return { ok: false, message: problem };
  if (await slugTaken(clean, siteId)) return { ok: false, message: "That address is already taken. Try adding your area." };

  const result = await publishSite(user.id, siteId, clean);
  if (!result.ok) {
    return { ok: false, message: result.reason === "taken" ? "That address was just taken. Please choose another." : "This website could not be found." };
  }
  const site = await getOwnedSite(user.id, siteId);
  if (!site?.published) return { ok: false, message: "This website could not be found." };
  revalidatePath("/studio");
  return {
    ok: true,
    state: {
      slug: clean,
      url: site.customDomainVerified && site.customDomain ? `https://${site.customDomain}` : siteAddress(clean),
      publishedAt: site.published.at.toISOString(),
      content: site.published.content,
      category: site.published.category,
    },
  };
}

export async function unpublishAction(siteId: string): Promise<{ ok: true }> {
  const user = await requireUser();
  await unpublishSite(user.id, siteId);
  revalidatePath("/studio");
  return { ok: true };
}

/* ---------- Chat with the AI editor ---------- */

const DAILY_CHAT_LIMIT = 150;
const UNREADABLE = "I could not read one of the documents. Please try a PDF, Word or text file with selectable text.";
const MAX_MESSAGE = 1000;

export type ChatActionResult =
  | { ok: true; messages: MessageRecord[]; content: SiteContent | null }
  | { ok: false; message: string };

/**
 * What arrived for this site since the editor last heard from the server:
 * new messages (with an AI reply among them) and the saved content. Lets
 * the editor recover a reply after its connection dropped mid-request.
 */
export async function recoverAction(siteId: string, knownIds: string[]): Promise<ChatActionResult | null> {
  const user = await requireUser();
  const site = await getOwnedSite(user.id, String(siteId));
  if (!site) return null;
  const known = new Set(Array.isArray(knownIds) ? knownIds.map(String) : []);
  const fresh = (await listMessages(site.id, 20)).filter((m) => !known.has(m.id));
  if (!fresh.some((m) => m.role === "assistant")) return null;
  return { ok: true, messages: fresh, content: site.content };
}

export async function chatAction(siteId: string, message: string, target?: string, files?: unknown, page?: string): Promise<ChatActionResult> {
  return safely("chatAction", () => chatInner(siteId, message, target, files, page));
}

async function chatInner(siteId: string, message: string, target?: string, files?: unknown, page?: string): Promise<ChatActionResult> {
  const started = Date.now();
  const user = await requireUser();
  const attached = readAttachments(files, String(siteId));
  const typed = typeof message === "string" ? message.trim() : "";
  // A message with only files still asks the AI to use them.
  const text = typed || (attached.length ? "Please use the files I attached." : "");
  if (!text) return { ok: false, message: "Type what you would like to change." };
  if (text.length > MAX_MESSAGE) return { ok: false, message: `Please keep it under ${MAX_MESSAGE} characters.` };
  if (!aiCopyEnabled) return { ok: false, message: "AI editing is not switched on yet. Please try again later." };

  const site = await getOwnedSite(user.id, siteId);
  if (!site) return { ok: false, message: "This website could not be found." };
  if ((await chatMessagesToday(user.id)) >= DAILY_CHAT_LIMIT) {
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

  // Photos go on the site straight away (newest first); documents are read for the AI.
  const images = attached.filter(isImage).map((a) => a.url);
  const known = new Set((site.content.photos ?? []).map((p) => p.url));
  const fresh = images.filter((url) => !known.has(url));
  const added: { url: string; alt?: string; ai?: boolean }[] = fresh.map((url) => ({ url }));
  // "Make a picture of our reception": the image model makes it, within the guardrails.
  if (aiImagesEnabled && images.length === 0 && wantsImage(typed)) {
    const subject = imageSubject(typed);
    // At most a minute, so the page change keeps most of its time.
    const made = await Promise.race([
      makeImage(site.id, place, site.category, site.content, subject).catch(() => null),
      new Promise<null>((resolve) => setTimeout(() => resolve(null), 60_000)),
    ]);
    if (made) {
      added.unshift(made);
      fresh.unshift(made.url);
    }
  }
  const withPhotos: SiteContent = added.length
    ? { ...site.content, photos: [...added, ...(site.content.photos ?? [])].slice(0, MAX_OWNER_PHOTOS) }
    : site.content;
  const documents = (
    await Promise.all(
      attached.filter((a) => !isImage(a)).map(async (a) => {
        const body = await documentText(a);
        return body ? { name: a.name, text: body } : null;
      }),
    )
  ).filter((d): d is { name: string; text: string } => d !== null);

  const history = (await listMessages(site.id, 12)).map((m) => ({ role: m.role, text: m.text }));
  if (withPhotos.code) {
    const ownerTexts = [...history.filter((m) => m.role === "user").map((m) => m.text), text, ...documents.map((d) => d.text)];
    const coded = await editPage({
      place,
      category: site.category,
      content: withPhotos,
      ownerTexts,
      history,
      message: text,
      target: typeof target === "string" && target.trim() ? target.slice(0, 800) : undefined,
      documents,
      newPhotos: fresh,
      photoKinds: site.content.photoSource === "ai" ? null : await lookAtPhotos(place, kindOf(place, site.category)),
      deadline: started + 265_000,
      page: isPageKey(page) ? page : "home",
    });
    const next = coded.ok ? { ...withPhotos, code: coded.code } : fresh.length ? withPhotos : null;
    if (next) await updateSiteContent(user.id, site.id, next);
    const names = attached.map((a) => a.name).join(", ");
    const unread = attached.filter((a) => !isImage(a)).length - documents.length;
    const messages = await addMessages(site.id, [
      { role: "user", text: names ? `${text}\n\n📎 ${names}` : text },
      {
        role: "assistant",
        text: coded.reply + (unread > 0 ? `\n\n${UNREADABLE}` : ""),
        changed: next ? changedParts(site.content, next) : [],
        contentBefore: next ? site.content : null,
      },
    ]);
    return { ok: true, messages, content: next };
  }
  const outcome = await chatEdit({
    place,
    category: site.category,
    content: withPhotos,
    history,
    message: text,
    target: isTarget(target) ? target : undefined,
    documents,
    newPhotos: fresh,
  });

  // Uploaded photos stay even when the AI changed nothing else.
  const next = outcome.ok && outcome.content ? outcome.content : fresh.length ? withPhotos : null;
  if (next) await updateSiteContent(user.id, site.id, next);
  const names = attached.map((a) => a.name).join(", ");
  const unread = attached.filter((a) => !isImage(a)).length - documents.length;
  const messages = await addMessages(site.id, [
    { role: "user", text: names ? `${text}\n\n📎 ${names}` : text },
    {
      role: "assistant",
      text: outcome.reply + (unread > 0 ? `\n\n${UNREADABLE}` : ""),
      changed: next ? changedParts(site.content, next) : [],
      contentBefore: next ? site.content : null,
    },
  ]);
  return { ok: true, messages, content: next };
}

/** Puts the site back to how it was before an AI change. */
export async function undoChatAction(siteId: string, messageId: string): Promise<ChatActionResult> {
  const user = await requireUser();
  const site = await getOwnedSite(user.id, siteId);
  if (!site) return { ok: false, message: "This website could not be found." };
  const snapshot = await getMessageSnapshot(site.id, String(messageId));
  if (!snapshot) return { ok: false, message: "That change can no longer be undone." };

  await updateSiteContent(user.id, site.id, snapshot);
  const messages = await addMessages(site.id, [
    {
      role: "assistant",
      text: "Done. I have put your website back to how it was before that change.",
      changed: changedParts(site.content, snapshot),
      contentBefore: site.content,
    },
  ]);
  return { ok: true, messages, content: snapshot };
}

/**
 * The AI designs and codes the whole page (first build, or a fresh
 * redesign). Takes a minute or two; the editor shows progress meanwhile.
 */
export async function buildDesignAction(siteId: string, request?: string): Promise<ChatActionResult> {
  return safely("buildDesignAction", () => buildDesignInner(siteId, request));
}

async function buildDesignInner(siteId: string, request?: string): Promise<ChatActionResult> {
  const started = Date.now();
  const user = await requireUser();
  if (!aiCopyEnabled) return { ok: false, message: "AI editing is not switched on yet. Please try again later." };
  const site = await getOwnedSite(user.id, String(siteId));
  if (!site) return { ok: false, message: "This website could not be found." };
  if ((await chatMessagesToday(user.id)) >= DAILY_CHAT_LIMIT) {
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
  if (next) await updateSiteContent(user.id, site.id, next);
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

/**
 * The AI designs and codes one of the other pages (services, about,
 * contact) to match the home page. The editor asks for them one at a time
 * after the home page is built, each in its own request.
 */
export async function buildSubpageAction(siteId: string, page: string): Promise<ChatActionResult> {
  return safely("buildSubpageAction", () => buildSubpageInner(siteId, page));
}

async function buildSubpageInner(siteId: string, page: string): Promise<ChatActionResult> {
  const started = Date.now();
  const user = await requireUser();
  if (!aiCopyEnabled) return { ok: false, message: "AI editing is not switched on yet. Please try again later." };
  if (!isPageId(page)) return { ok: false, message: "That page could not be found." };
  const site = await getOwnedSite(user.id, String(siteId));
  if (!site) return { ok: false, message: "This website could not be found." };
  if (!site.content.code) return { ok: false, message: "Build the home page first." };
  if (pageHtml(site.content.code, page) !== null) return { ok: true, messages: [], content: null };
  if ((await chatMessagesToday(user.id)) >= DAILY_CHAT_LIMIT) {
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
  if (next) await updateSiteContent(user.id, site.id, next);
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

/* ---------- Business brief ---------- */

export type BriefResult = { ok: true; content: SiteContent; websiteRead: boolean } | { ok: false; message: string };

/**
 * Saves the owner's answers to the questions asked before the first build,
 * and reads their current website (the address they give, or the one on
 * Google) so the AI can use the facts on it. All answers are optional.
 */
export async function saveBriefAction(siteId: string, answers: Record<string, unknown>, websiteUrl?: string): Promise<BriefResult> {
  const user = await requireUser();
  const site = await getOwnedSite(user.id, String(siteId));
  if (!site) return { ok: false, message: "This website could not be found." };
  const fields = Object.fromEntries(BRIEF_FIELDS.map((f) => [f, typeof answers?.[f] === "string" ? answers[f] : ""]));
  const parsed = SiteContentSchema.shape.brief.unwrap().omit({ website: true }).safeParse(fields);
  if (!parsed.success) return { ok: false, message: "Some answers are too long. Please shorten them." };

  let website = site.content.brief?.website;
  const wanted = typeof websiteUrl === "string" ? websiteUrl.trim().slice(0, 500) : "";
  const place = wanted ? null : await getPlace(site.placeId, siteLanguage(site.content)).catch(() => null);
  const address = wanted || place?.website || "";
  if (address && address !== website?.url) website = (await readWebsite(address).catch(() => null)) ?? undefined;
  if (!address) website = undefined;

  const next: SiteContent = { ...site.content, brief: { ...parsed.data, ...(website ? { website } : {}) } };
  await updateSiteContent(user.id, site.id, next);
  return { ok: true, content: next, websiteRead: Boolean(website) };
}

/* ---------- AI pictures ---------- */

/**
 * Before a first build (or a redesign of a site that has none yet), makes
 * the pictures the site is missing: always a hero, up to three in all. Runs
 * as its own request so the design step keeps its full time.
 */
export async function prepareImagesAction(siteId: string): Promise<{ ok: true; added: number; content: SiteContent | null } | { ok: false; message: string }> {
  const started = Date.now();
  const user = await requireUser();
  if (!aiImagesEnabled) return { ok: true, added: 0, content: null };
  const site = await getOwnedSite(user.id, String(siteId));
  if (!site) return { ok: false, message: "This website could not be found." };
  const place = await getPlace(site.placeId, siteLanguage(site.content)).catch(() => null);
  if (!place) return { ok: true, added: 0, content: null };
  // A build or redesign moves the site to AI-made pictures (and the owner's own), never Google's.
  const firstBuild = site.content.photoSource !== "ai";
  const planned: SiteContent = firstBuild ? { ...site.content, photoSource: "ai" } : site.content;
  const count = imagesToMake(planned, place.photos.length);
  if (!count) {
    if (!firstBuild) return { ok: true, added: 0, content: null };
    await updateSiteContent(user.id, site.id, planned);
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
  await updateSiteContent(user.id, site.id, next);
  return { ok: true, added: pictures.length, content: next };
}

/* ---------- Swapping one picture, or the logo ---------- */

export type ImageSwapResult = { ok: true; content: SiteContent } | { ok: false; message: string };

/**
 * Replaces one picture on the site, or sets the logo, without the AI
 * rewriting the page: every place that shows that picture changes at once.
 * `target` is the picture's current address (it must be one of the site's
 * own pictures) or "logo". `upload` is a file the owner uploaded; without
 * it, the AI makes a new picture, from `describe` when given.
 */
export async function swapImageAction(siteId: string, target: string, change: { upload?: string; describe?: string }): Promise<ImageSwapResult> {
  const user = await requireUser();
  const site = await getOwnedSite(user.id, String(siteId));
  if (!site) return { ok: false, message: "This website could not be found." };
  const upload = change?.upload;
  if (upload !== undefined && !isOwnUpload(upload, site.id)) return { ok: false, message: "That file could not be used. Please upload it again." };

  if (target === "logo") {
    if (!upload) return { ok: false, message: "Please upload your logo." };
    const next: SiteContent = { ...site.content, logo: { url: upload } };
    await updateSiteContent(user.id, site.id, next);
    return { ok: true, content: next };
  }

  const photos = site.content.photos ?? [];
  const index = photos.findIndex((p) => p.url === target);
  if (index < 0) return { ok: false, message: "This picture comes from your Google listing. Ask in chat to use another picture here." };
  let replacement: NonNullable<SiteContent["photos"]>[number];
  if (upload) {
    replacement = { url: upload, alt: photos[index].alt };
  } else {
    if (!aiImagesEnabled) return { ok: false, message: "AI pictures are not switched on yet." };
    const place = await getPlace(site.placeId, siteLanguage(site.content)).catch(() => null);
    if (!place) return { ok: false, message: "We could not load your Google listing. Please try again." };
    const describe = typeof change?.describe === "string" ? change.describe.trim().slice(0, 300) : "";
    const subject = describe ? imageSubject(describe) : photos[index].alt || "a welcoming detail of the business";
    const made = await makeImage(site.id, place, site.category, site.content, subject, index === 0 ? "1536x1024" : "1024x1024");
    if (!made) return { ok: false, message: "Sorry, the new picture could not be made. Please try again." };
    replacement = made;
  }
  const next: SiteContent = { ...site.content, photos: photos.map((p, i) => (i === index ? replacement : p)) };
  await updateSiteContent(user.id, site.id, next);
  return { ok: true, content: next };
}

/* ---------- Enquiries ---------- */

/** Switches the email for each new enquiry on or off. Takes effect at once, without publishing. */
export async function setEnquiryEmailsAction(siteId: string, on: boolean): Promise<boolean> {
  const user = await requireUser();
  const site = await getOwnedSite(user.id, String(siteId));
  if (!site) return false;
  return updateSiteContent(user.id, site.id, { ...site.content, alerts: { enquiryEmails: Boolean(on) } });
}
