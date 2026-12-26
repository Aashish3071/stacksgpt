"use server";
import { headers } from "next/headers";

import { revalidatePath } from "next/cache";
import { logInfo } from "@/lib/posthog-logs";
import { captureStudio } from "@/lib/posthog-server";
import { redirect, unstable_rethrow } from "next/navigation";
import { getSessionUser, ownerOrNewGuest, requireOwner, requireUser, type CurrentUser } from "@/lib/auth";
import { GUEST_CHAT_LIMIT, GUEST_SITE_LIMIT } from "@/lib/guests";
import { CREDIT_PACKS, CREDIT_PACKS_ON, FREE_WEEKLY_CREDITS, packShare, PLANS, type CreditPeriod, type Plan } from "@/lib/plans";
import { localizeError } from "@/lib/i18n/messages";
import { getLocale } from "@/lib/i18n/server";
import { aiCopyEnabled, aiImagesEnabled, listingVerificationRequired, placesDemoMode } from "@/lib/env";
import { builderEn } from "@/lib/i18n/builder/en";
import { ERR, isListingVerified, verifyByAccountEmail } from "@/lib/ownership/server";
import { imageBrief, imageFailureReason, kindOf, makeImageResult, placeNewPhotos } from "@/lib/sites/images";
import { pictureRequest } from "@/lib/sites/picture-request";
import { lookAtPhotos } from "@/lib/sites/photo-look";
import { getPlace, PlacesUnavailableError, searchPlaces } from "@/lib/places/client";
import { detailsFromPlace } from "@/lib/places/details";
import { isAddressOnly } from "@/lib/places/kind";
import { resolveInput } from "@/lib/places/resolve";
import { createOwnBusiness, getOwnPlace, updateOwnBusiness } from "@/lib/places/own";
import { isOwnPlaceId, OwnBusinessInput } from "@/lib/places/own-shared";
import type { PlaceCandidate } from "@/lib/places/types";
import { suggestCategory } from "@/lib/sites/categories";
import { CATEGORY_IDS, MAX_OWNER_PHOTOS, restoreDesign, SiteContentSchema, withExtraEdits, type CategoryId, type SiteContent } from "@/lib/sites/content";
import { removeDomain } from "@/lib/domains/vercel";
import { gatewayFor, paddle } from "@/lib/billing/config";
import { subscriptionRenews } from "@/lib/billing/events";
import { getSubscription } from "@/lib/billing/paddle";
import { isLanguage, siteLanguage } from "@/lib/sites/languages";
import { draftContent } from "@/lib/sites/copy";
import { siteAddress, slugProblem } from "@/lib/sites/address";
import { chatEdit, isTarget } from "@/lib/sites/chat";
import { editPage } from "@/lib/sites/codegen";
import { hideCallFromMessage, phoneFromMessage, whatsappFromMessage } from "@/lib/sites/whatsapp";
import { isPageId, isPageKey, pageHtml, type PageKey } from "@/lib/sites/pages";

const PAGE_LABELS: Record<PageKey, string> = { home: "Home", services: "Services", about: "About", contact: "Contact" };
import { dispatch, isRunning, newJob, pageTasksJob, stepsFor } from "@/lib/sites/build-job";
import { splitRequest } from "@/lib/sites/requests";
import { BRIEF_FIELDS } from "@/lib/sites/brief";
import { readWebsite } from "@/lib/sites/website";
import { takeDailyQuota } from "@/lib/usage";
import { changedParts } from "@/lib/sites/rules";
import { documentText, isImage, isOwnUpload, readAttachments } from "@/lib/uploads";
import { deleteFiles, deleteLater } from "@/lib/blob-cleanup";
import { isChatDocument } from "@/lib/blob-files";
import { buildHome, buildOnePage, DAILY_CHAT_LIMIT, prepareImages, type ChatActionResult } from "@/lib/sites/build-steps";
import {
  addMessages,
  chatMessagesToday,
  creditsUsed,
  spendPackCredits,
  deleteSite,
  domainsOf,
  renameSite,
  getMessageSnapshot,
  getVersionAfter,
  getOwnedSite,
  insertSite,
  listMessages,
  publishSite,
  saveSiteDetails,
  sitesCreatedToday,
  slugTaken,
  unpublishSite,
  updateSiteContent,
  type MessageRecord,
  type SiteRecord,
} from "@/lib/sites/store";
import { ListingSchema } from "@/lib/directory/core";
import { getOwnListing, saveListing, setListed, suggestedListing } from "@/lib/directory/store";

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
  | { ok: false; message: string; signUp?: true };

const GUEST_LIMIT = "You have tried a few websites today. Create a free account to build yours.";
const GUEST_BUSY = "Lots of people are trying StacksGPT right now. Create a free account to build your website.";
const GUEST_ONE_SITE = "Save your first website to build another one. It is free.";
const GUEST_CHAT = "You have used the free credits in your preview. Save your website to get 10 more credits. It is free.";

/**
 * AI credits a site has used and its period, as this owner sees them. A
 * guest's preview has GUEST_CHAT_LIMIT credits (the first build is free on
 * top), so the count, the check and the counter in the editor all use that
 * limit instead of the Free plan's first week.
 */
async function siteCredits(site: SiteRecord, user: CurrentUser): Promise<{ used: number; period: CreditPeriod }> {
  const { used, period } = await creditsUsed(site);
  return user.isAnonymous ? { used, period: { ...period, limit: Math.min(period.limit, GUEST_CHAT_LIMIT) } } : { used, period };
}

/** What to tell an owner whose AI credits are used up. */
function outOfCreditsFor(user: CurrentUser, plan: Plan, period: CreditPeriod): string {
  return user.isAnonymous ? GUEST_CHAT : outOfCredits(plan, period);
}

/** What to tell an owner whose AI credits for this period are used up. */
function outOfCredits(plan: Plan, period: CreditPeriod): string {
  const when = period.resets.toISOString().slice(0, 10);
  return plan.id === "free"
    ? `You have used this week's ${period.limit} free AI credits. You get ${FREE_WEEKLY_CREDITS} more on ${when}, or upgrade your plan at stacksgpt.com/pricing for ${PLANS.starter.editsPerMonth} a month.`
    : `You have used this month's ${period.limit} AI credits on the ${plan.name} plan. They refill on ${when}, or see the plans at stacksgpt.com/pricing for more.`;
}

/**
 * Visitors start without an account: the first lookup makes them a guest
 * (lib/guests.ts), unless too many guests started from their address or
 * overall today, when they are asked to sign up.
 */
async function owner(): Promise<{ user: CurrentUser } | { ok: false; message: string; signUp: true }> {
  const result = await ownerOrNewGuest();
  if ("user" in result) return result;
  return { ok: false, message: result.blocked === "ip" ? GUEST_LIMIT : GUEST_BUSY, signUp: true };
}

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

/**
 * Business searches one person can make a day: 10, signed in or not. Each
 * costs a Google Places call, and the whole service shares one daily cap, so
 * one visitor with a script must not use it up for everyone. Picking a
 * business from the list (a cheaper details call) has its own, larger
 * allowance, so every search can be followed by a pick.
 */
const DAILY_LOOKUPS = 10;
const GUEST_DAILY_LOOKUPS = 10;
const DAILY_PICKS = 30;
const TOO_MANY_LOOKUPS = "You have searched for a lot of businesses today. Please try again tomorrow.";

async function lookupAllowed(user: CurrentUser): Promise<boolean> {
  return takeDailyQuota(`lookup:${user.id}`, user.isAnonymous ? GUEST_DAILY_LOOKUPS : DAILY_LOOKUPS);
}

async function pickAllowed(user: CurrentUser): Promise<boolean> {
  return takeDailyQuota(`pick:${user.id}`, DAILY_PICKS);
}

/** Step 1: a pasted link or a typed name becomes one place or a short list. */
export async function lookupAction(input: string): Promise<LookupResult> {
  const result = await lookup(input);
  await captureStudio("business_lookup", await getSessionUser().catch(() => null), {
    input_kind: typeof input === "string" && /^https?:\/\//i.test(input.trim()) ? "link" : "name",
    outcome: result.ok ? ("place" in result ? "one_business" : "list") : "error",
    ...(result.ok ? {} : { error: result.message }),
  });
  return localized(result);
}

async function lookup(input: string): Promise<LookupResult> {
  const who = await owner();
  if (!("user" in who)) return who;
  if (typeof input !== "string") return { ok: false, message: "Please paste a link." };
  if (!(await lookupAllowed(who.user))) return { ok: false, message: TOO_MANY_LOOKUPS, ...(who.user.isAnonymous ? { signUp: true as const } : {}) };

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
    // A name (typed, or in a link that only names the place) always shows the
    // list, even with one match or a map position, so the owner picks the
    // right business. Only a link that points at one exact place (above)
    // skips it. Picking a business from a list never guesses.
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
  const result = await choosePlace(placeId);
  await captureStudio("business_picked", await getSessionUser().catch(() => null), { outcome: result.ok ? "ok" : "error" });
  return localized(result);
}

async function choosePlace(placeId: string): Promise<LookupResult> {
  const who = await owner();
  if (!("user" in who)) return who;
  if (typeof placeId !== "string" || placeId.length > 300) return { ok: false, message: "Please choose again." };
  if (!(await pickAllowed(who.user))) return { ok: false, message: TOO_MANY_LOOKUPS, ...(who.user.isAnonymous ? { signUp: true as const } : {}) };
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
export async function createSiteAction(placeId: string, category: string, language: string = "en"): Promise<{ ok: false; message: string; signUp?: true }> {
  return localized(await createSite(placeId, category, language));
}

async function createSite(placeId: string, category: string, language: string): Promise<{ ok: false; message: string; signUp?: true }> {
  const who = await owner();
  if (!("user" in who)) return who;
  const { user } = who;
  if (!CATEGORY_IDS.includes(category as CategoryId)) return { ok: false, message: "Please choose a type of business." };
  if (!isLanguage(language)) return { ok: false, message: "Please choose a language." };
  if (user.isAnonymous && (await sitesCreatedToday(user.id)) >= GUEST_SITE_LIMIT) {
    return { ok: false, message: GUEST_ONE_SITE, signUp: true };
  }
  if ((await sitesCreatedToday(user.id)) >= DAILY_SITE_LIMIT) {
    return { ok: false, message: "You have created several websites today. Please try again tomorrow." };
  }

  // Only Google listings here; described businesses come through createOwnSiteAction.
  if (isOwnPlaceId(placeId)) return { ok: false, message: "Please search again." };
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
  await captureStudio("site_created", user, { site_id: id, category, language, source: "google_listing", is_guest: Boolean(user.isAnonymous) });
  logInfo("Site created from a Google listing", { site_id: String(id), category, language });
  revalidatePath("/studio");
  redirect(`/studio/sites/${id}`);
}

/**
 * "Describe your business": for a business with no Google listing, the
 * owner types its details and the site is built from them (the AI makes
 * every picture). Goes to the editor like a Google listing does.
 */
export async function createOwnSiteAction(details: unknown, category: string, language: string = "en"): Promise<{ ok: false; message: string; signUp?: true }> {
  return localized(await createOwnSite(details, category, language));
}

async function createOwnSite(details: unknown, category: string, language: string): Promise<{ ok: false; message: string; signUp?: true }> {
  const parsed = OwnBusinessInput.safeParse(details);
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message ?? "Please check the details." };
  const who = await owner();
  if (!("user" in who)) return who;
  const { user } = who;
  if (!CATEGORY_IDS.includes(category as CategoryId)) return { ok: false, message: "Please choose a type of business." };
  if (!isLanguage(language)) return { ok: false, message: "Please choose a language." };
  if (user.isAnonymous && (await sitesCreatedToday(user.id)) >= GUEST_SITE_LIMIT) {
    return { ok: false, message: GUEST_ONE_SITE, signUp: true };
  }
  if ((await sitesCreatedToday(user.id)) >= DAILY_SITE_LIMIT) {
    return { ok: false, message: "You have created several websites today. Please try again tomorrow." };
  }
  const placeId = await createOwnBusiness(user.id, parsed.data);
  const place = await getOwnPlace(placeId);
  if (!place) return { ok: false, message: "Something went wrong. Please try again." };
  const content = await draftContent(place, category as CategoryId, language);
  const id = await insertSite({ userId: user.id, placeId, category: category as CategoryId, content });
  await captureStudio("site_created", user, { site_id: id, category, language, source: "described_business", is_guest: Boolean(user.isAnonymous) });
  logInfo("Site created from a described business", { site_id: String(id), category, language });
  revalidatePath("/studio");
  redirect(`/studio/sites/${id}`);
}

/** Saves the details of a business the owner described (no Google listing). */
export async function saveOwnDetailsAction(siteId: string, details: unknown): Promise<{ ok: true } | { ok: false; message: string }> {
  const user = await requireOwner();
  const site = await getOwnedSite(user.id, String(siteId));
  if (!site || !isOwnPlaceId(site.placeId)) return { ok: false, message: "This website could not be found." };
  const parsed = OwnBusinessInput.safeParse(details);
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message ?? "Please check the details." };
  const before = await getPlace(site.placeId).catch(() => null);
  if (!(await updateOwnBusiness(user.id, site.placeId, parsed.data))) return { ok: false, message: "This website could not be found." };
  // A new number here replaces one typed in the editor.
  if (site.content.contact.phone && before && (parsed.data.phone ?? "") !== (before.phone ?? "")) {
    await updateSiteContent(user.id, site.id, { ...site.content, contact: { ...site.content.contact, phone: "" } });
  }
  revalidatePath(`/studio/sites/${site.id}`);
  return { ok: true };
}

export type SaveResult = { ok: true; savedAt: string } | { ok: false; message: string };

export async function saveSiteAction(id: string, content: unknown, category?: string): Promise<SaveResult> {
  const user = await requireOwner();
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
  // The same goes for the translated pages (second language), which only the translation job writes.
  const { code, photos, photoSource, logo, job, pageEdits, label, second } = current.content;
  // The Studio name is set from the dashboard; an editor left open must not undo it.
  // The WhatsApp button comes with Starter and Pro.
  const contact = current.plan.whatsappButton ? parsed.data.contact : { ...parsed.data.contact, whatsapp: current.content.contact.whatsapp };
  const next: SiteContent = { ...parsed.data, contact, code, photos, photoSource, logo, job, pageEdits, label, second };
  const saved = await updateSiteContent(user.id, id, next, cat);
  if (!saved) return { ok: false, message: "This website could not be found." };
  return { ok: true, savedAt: new Date().toISOString() };
}

/* ---------- Managing a website (dashboard menu, editor settings) ---------- */

/**
 * What deleting a site would mean. "renews": a subscription will
 * charge again, so the site cannot be deleted until it is cancelled.
 * "unknown": the subscription could not be checked, so it is not deleted
 * either. Otherwise it can go; paidUntil warns that paid time is lost.
 */
export type DeleteCheck =
  | { ok: true; live: boolean; domain: string | null; paidUntil: string | null }
  | { ok: false; reason: "renews" | "unknown"; portal: boolean }
  | { ok: false; reason: "missing" };

async function deleteCheck(userId: string, id: string): Promise<DeleteCheck> {
  const site = await getOwnedSite(userId, String(id));
  if (!site) return { ok: false, reason: "missing" };
  const portal = Boolean(site.paddleCustomerId && paddle.apiKey);
  // Cancelling clears it, so one that is still here renews.
  if (site.razorpaySubscriptionId) return { ok: false, reason: "renews", portal };
  if (site.paddleSubscriptionId) {
    if (!paddle.apiKey) return { ok: false, reason: "unknown", portal };
    try {
      if (subscriptionRenews(await getSubscription(site.paddleSubscriptionId))) return { ok: false, reason: "renews", portal };
    } catch (error) {
      console.error("deleteCheck", error);
      return { ok: false, reason: "unknown", portal };
    }
  }
  const paidUntil = site.plan.id !== "free" && site.planUntil && site.planUntil.getTime() > Date.now() ? site.planUntil.toISOString() : null;
  return { ok: true, live: Boolean(site.published), domain: site.customDomain, paidUntil };
}

export async function deleteCheckAction(id: string): Promise<DeleteCheck> {
  const user = await requireUser();
  return deleteCheck(user.id, id);
}

/** Deletes the site after checking again that nobody will be charged for it. Redirects to the dashboard. */
export async function deleteSiteAction(id: string): Promise<DeleteCheck> {
  const started = Date.now();
  const user = await requireUser();
  const check = await deleteCheck(user.id, id);
  if (!check.ok) return check;
  const checked = Date.now() - started;
  // Release the owner's own domain so it can be used elsewhere (a site with none, such as an unpublished one, skips this).
  await Promise.all((await domainsOf(user.id, id)).map((domain) => removeDomain(domain).catch(() => {})));
  await deleteSite(user.id, id);
  await captureStudio("site_deleted", user, { site_id: String(id), was_live: check.live, had_paid_time: check.paidUntil !== null });
  console.log(`deleteSite: check ${checked}ms, total ${Date.now() - started}ms`);
  revalidatePath("/studio");
  redirect("/studio");
}

/** The owner's private name for the site in Studio. Empty clears it, so the Google name shows again. */
export async function renameSiteAction(id: string, name: string): Promise<{ ok: boolean }> {
  const user = await requireUser();
  const label = String(name ?? "").replace(/\s+/g, " ").trim().slice(0, 60);
  const ok = await renameSite(user.id, String(id), label || null);
  if (ok) revalidatePath("/studio");
  return { ok };
}


/* ---------- Publishing ---------- */

export type PublishState = { slug: string; url: string; publishedAt: string; content: SiteContent; category: CategoryId };
export type PublishActionResult = { ok: true; state: PublishState } | { ok: false; message: string; needsVerification?: boolean };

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
export async function publishAction(siteId: string, slug: string, directory?: boolean): Promise<PublishActionResult> {
  const user = await requireUser();
  const clean = String(slug ?? "").trim().toLowerCase();
  const problem = slugProblem(clean);
  if (problem) return { ok: false, message: problem };
  if (await slugTaken(clean, siteId)) return { ok: false, message: "That address is already taken. Try adding your area." };

  // Only someone who runs the business on the listing may put a site for it online.
  const owned = await getOwnedSite(user.id, siteId);
  if (!owned) return { ok: false, message: "This website could not be found." };
  if (owned.suspended) return { ok: false, message: builderEn.errors.suspended };
  if (listingVerificationRequired && !(await isListingVerified(user.id, owned.placeId))) {
    const place = await getPlace(owned.placeId).catch(() => null);
    if (!place || !(await verifyByAccountEmail(user, place))) {
      return { ok: false, message: ERR.needed, needsVerification: true };
    }
  }

  const result = await publishSite(user.id, siteId, clean);
  if (!result.ok) {
    if (result.reason === "suspended") return { ok: false, message: builderEn.errors.suspended };
    return { ok: false, message: result.reason === "taken" ? "That address was just taken. Please choose another." : "This website could not be found." };
  }
  const site = await getOwnedSite(user.id, siteId);
  if (!site?.published) return { ok: false, message: "This website could not be found." };
  // The business's basic facts, confirmed by publishing, so the site stays up when Google fails.
  await saveDetailsOnPublish(site).catch((e) => console.error("Saving business details failed:", e));
  // First publish: the owner ticked (or unticked) "List my business in the directory".
  if (directory !== undefined) await listOnFirstPublish(site, directory).catch((e) => console.error("Directory listing failed:", e));
  await captureStudio("site_published_server", user, {
    site_id: site.id,
    first_publish: !owned.published,
    directory_ticked: directory ?? null,
    plan: site.plan.id,
    custom_domain: Boolean(site.customDomainVerified && site.customDomain),
  });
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

/**
 * Saves the business's name, address, phone, website and opening hours from
 * the live listing with the site. The publish panel says so; the owner
 * confirms them by publishing, as with the directory profile. Kept as they
 * were when Google cannot be reached. A described business (own_) already
 * keeps its own details.
 */
async function saveDetailsOnPublish(site: SiteRecord): Promise<void> {
  if (isOwnPlaceId(site.placeId)) return;
  const place = await getPlace(site.placeId, siteLanguage(site.content)).catch(() => null);
  const details = place ? detailsFromPlace(place) : null;
  if (details) await saveSiteDetails(site.id, details);
}

/**
 * Creates the directory profile when the owner publishes with the box
 * ticked, from the live listing (name, town, country) and the site's own
 * headline. The owner confirmed it by publishing, and can change it on the
 * Directory listing page. Unticked: an earlier profile is switched off.
 */
async function listOnFirstPublish(site: SiteRecord, listed: boolean): Promise<void> {
  const existing = await getOwnListing(site.id);
  if (existing) {
    if (existing.listed !== listed) await setListed(site.id, listed);
    return;
  }
  if (!listed) return;
  const place = await getPlace(site.placeId, siteLanguage(site.content)).catch(() => null);
  if (!place) return;
  const { exists: _exists, ...suggestion } = suggestedListing(place, site.published?.content.hero.subheadline);
  const parsed = ListingSchema.safeParse(suggestion);
  // Without a town or country the owner fills them in on the Directory listing page.
  if (parsed.success) await saveListing(site.id, parsed.data);
}

export async function unpublishAction(siteId: string): Promise<{ ok: true }> {
  const user = await requireUser();
  await unpublishSite(user.id, siteId);
  await captureStudio("site_unpublished", user, { site_id: String(siteId) });
  revalidatePath("/studio");
  return { ok: true };
}

/* ---------- Chat with the AI editor ---------- */

const UNREADABLE = "I could not read one of the documents. Please try a PDF, Word or text file with selectable text.";
const MAX_MESSAGE = 1000;

export type { ChatActionResult };

/**
 * What arrived for this site since the editor last heard from the server:
 * new messages (with an AI reply among them) and the saved content. Lets
 * the editor recover a reply after its connection dropped mid-request.
 */
/** The credit packs this owner would pay for, priced in their currency. */
async function creditPacksFor(email: string): Promise<{ credits: number; price: string }[]> {
  const [h, locale] = await Promise.all([headers(), getLocale()]);
  const { currency } = gatewayFor(h.get("x-vercel-ip-country"), locale, email);
  const money = new Intl.NumberFormat(locale, { style: "currency", currency, currencyDisplay: "narrowSymbol", maximumFractionDigits: 0 });
  return CREDIT_PACKS.flatMap((p) => (p.price[currency] ? [{ credits: p.credits, price: money.format(p.price[currency]!) }] : []));
}

/** The site's AI credit use in its current period, for the line above the chat box. */
export async function creditsAction(
  siteId: string,
): Promise<{
  used: number;
  limit: number;
  resets: string;
  next: { plan: "starter" | "pro"; name: string; limit: number } | null;
  /** Credit packs priced in the owner's currency (none where there is no price), and whether they can be bought yet. */
  packs: { credits: number; price: string }[];
  packsOn: boolean;
  /** Pack credits not used yet; they are used after `limit`. */
  extra: number;
  /** A guest's preview: `limit` is the preview's credits, and saving the site gives more. */
  guest: boolean;
} | null> {
  try {
    const user = await requireOwner();
    const site = await getOwnedSite(user.id, String(siteId));
    if (!site) return null;
    const { used, period } = await siteCredits(site, user);
    // The plan to offer when they run out: Free goes to Starter, Starter to Pro. Guests save their site first.
    const to = user.isAnonymous ? null : site.plan.id === "free" ? "starter" : site.plan.id === "starter" ? "pro" : null;
    return {
      used: Math.min(used, period.limit),
      limit: period.limit,
      resets: period.resets.toISOString(),
      next: to ? { plan: to, name: PLANS[to].name, limit: PLANS[to].editsPerMonth } : null,
      packs: await creditPacksFor(user.email),
      packsOn: CREDIT_PACKS_ON,
      extra: site.creditBalance,
      guest: Boolean(user.isAnonymous),
    };
  } catch {
    return null;
  }
}

export async function recoverAction(siteId: string, knownIds: string[]): Promise<ChatActionResult | null> {
  const user = await requireOwner();
  const site = await getOwnedSite(user.id, String(siteId));
  if (!site) return null;
  const known = new Set(Array.isArray(knownIds) ? knownIds.map(String) : []);
  const fresh = (await listMessages(site.id, 20)).filter((m) => !known.has(m.id));
  if (!fresh.some((m) => m.role === "assistant")) return null;
  return { ok: true, messages: fresh, content: site.content };
}

const chatsRunning = new Set<string>();

export async function chatAction(siteId: string, message: string, target?: string, files?: unknown, page?: string): Promise<ChatActionResult> {
  // One AI message at a time per website on this server. The credit check
  // runs before the AI answers, so messages sent together would all pass it
  // and go past the plan's credits. (The daily request and AI caps still
  // bound what could be spent across servers.)
  const key = String(siteId);
  if (chatsRunning.has(key)) return { ok: false, message: "Your last message is still being worked on. Please wait for the reply first." };
  chatsRunning.add(key);
  let result: ChatActionResult;
  try {
    result = await safely("chatAction", () => chatInner(siteId, message, target, files, page));
  } finally {
    chatsRunning.delete(key);
  }
  // Documents are read once. After a message that worked they are deleted, so a
  // PDF or price list never stays at a public address. On a failed message they
  // are kept, because the chat offers to send them again. Photos are kept: they
  // may be on the website.
  if (result.ok) deleteChatDocuments(files, String(siteId));
  return result;
}

function deleteChatDocuments(files: unknown, siteId: string): void {
  const urls = readAttachments(files, siteId)
    .filter((a) => !isImage(a) && isChatDocument(decodeURIComponent(new URL(a.url).pathname.slice(1)), a.contentType))
    .map((a) => a.url);
  if (urls.length) deleteLater(() => deleteFiles(urls), "chat documents");
}

async function chatInner(siteId: string, message: string, target?: string, files?: unknown, page?: string): Promise<ChatActionResult> {
  const started = Date.now();
  const user = await requireOwner();
  const attached = readAttachments(files, String(siteId));
  const typed = typeof message === "string" ? message.trim() : "";
  // A message with only files still asks the AI to use them.
  const text = typed || (attached.length ? "Please use the files I attached." : "");
  if (!text) return { ok: false, message: "Type what you would like to change." };
  if (text.length > MAX_MESSAGE) return { ok: false, message: `Please keep it under ${MAX_MESSAGE} characters.` };
  if (!aiCopyEnabled) return { ok: false, message: "AI editing is not switched on yet. Please try again later." };

  const site = await getOwnedSite(user.id, siteId);
  if (!site) return { ok: false, message: "This website could not be found." };
  if (user.isAnonymous && (await chatMessagesToday(user.id)) >= GUEST_CHAT_LIMIT) return { ok: false, message: GUEST_CHAT };
  if ((await chatMessagesToday(user.id)) >= DAILY_CHAT_LIMIT) {
    return { ok: false, message: "You have sent a lot of requests today. Please try again tomorrow." };
  }
  const { used: editsUsed, period } = await siteCredits(site, user);
  // Pack credits count after the plan's own: the limit for this message is both together.
  const allowed = period.limit + site.creditBalance;
  if (editsUsed >= allowed) {
    await captureStudio("credits_ran_out", user, { site_id: site.id, plan: site.plan.id, is_guest: Boolean(user.isAnonymous) });
    return { ok: false, message: outOfCreditsFor(user, site.plan, period) };
  }

  let place;
  try {
    place = await getPlace(site.placeId, siteLanguage(site.content));
  } catch (error) {
    if (error instanceof PlacesUnavailableError) return { ok: false, message: UNAVAILABLE };
    throw error;
  }
  if (!place) return { ok: false, message: "We could not load your Google listing. Please try again." };

  // Asked for a WhatsApp button: its number is a setting, which the page AI cannot save.
  const whatsapp = site.content.code && site.plan.whatsappButton ? whatsappFromMessage(typed, site.content, place) : undefined;
  if (whatsapp) {
    site.content = { ...site.content, contact: { ...site.content.contact, whatsapp } };
    await updateSiteContent(user.id, site.id, site.content);
  }
  // So is the number customers call.
  const phone = site.content.code ? phoneFromMessage(typed, place) : undefined;
  if (phone && phone !== site.content.contact.phone) {
    site.content = { ...site.content, contact: { ...site.content.contact, phone } };
    await updateSiteContent(user.id, site.id, site.content);
  }
  const phoneNote = phone ? `\n\n(My call number is saved as ${phone} now, and {{phone}} and {{call_href}} already show it on every page: never type the number into the code.)` : "";
  // The call button is a setting too. It only goes when WhatsApp takes its place.
  const hideCall = site.content.code && site.plan.whatsappButton && site.content.contact.whatsapp.trim() ? hideCallFromMessage(typed) : undefined;
  if (hideCall !== undefined && hideCall !== Boolean(site.content.contact.hideCall)) {
    site.content = { ...site.content, contact: { ...site.content.contact, hideCall: hideCall || undefined } };
    await updateSiteContent(user.id, site.id, site.content);
  }
  const callNote =
    hideCall === undefined
      ? ""
      : hideCall
        ? "\n\n(The call button is already taken off every page by itself: the round floating one is gone. Only change a call button inside the page if my message is about that one.)"
        : "\n\n(The floating call button is already back on every page by itself: do not build a floating one.)";
  const whatsappNote = whatsapp
    ? "\n\n(My WhatsApp number is saved now, and every page already gets a round floating WhatsApp button by itself: do not build one, in the hero or anywhere else, unless my message names a place in the page for it. Then use {{whatsapp_href}} with data-part=\"whatsapp\" on that link. Do not say a number is missing.)"
    : /whats\s?app/i.test(typed) && (!site.plan.whatsappButton || !site.content.contact.whatsapp.trim())
      ? `\n\n(${site.plan.whatsappButton ? "There is no WhatsApp number for my website" : "My Free plan has no WhatsApp button"}, so do not add a WhatsApp button or link; tell me ${site.plan.whatsappButton ? "to add my number in the editor's settings first" : "that the WhatsApp button comes with the Starter plan"}.)`
      : "";

  // Photos go on the site straight away (newest first); documents are read for the AI.
  const images = attached.filter(isImage).map((a) => a.url);
  const known = new Set((site.content.photos ?? []).map((p) => p.url));
  const fresh = images.filter((url) => !known.has(url));
  const added: { url: string; alt?: string; ai?: boolean }[] = fresh.map((url) => ({ url }));
  const clicked = typeof target === "string" && target.trim() ? target.slice(0, 800) : undefined;
  const current: PageKey = isPageKey(page) ? page : "home";
  // A message with work for other pages too: this page's part now, the rest
  // in a background job (one page after another), so nothing asked is dropped.
  const asked = site.content.code && typed && !isRunning(site.content.job) ? await splitRequest(typed, current) : { here: typed, others: [] };
  // Each page a message changes uses one edit; this message is one. Pages past the plan's edits are left out.
  const freeEdits = Math.max(0, allowed - editsUsed - 1);
  const pagesOnly = asked.others.length > 0 && !asked.here.trim() && images.length === 0;
  const fits = Math.min(asked.others.length, freeEdits + (pagesOnly ? 1 : 0));
  const split = { here: asked.here, others: asked.others.slice(0, fits) };
  const overLimit = asked.others.slice(fits).map((o) => o.page);
  const charged = Math.max(0, split.others.length - (pagesOnly ? 1 : 0));
  const hereText = asked.others.length ? asked.here : typed;
  // Pictures the message asks for: a new one ("make a picture of our
  // reception"), or the ones already on the page remade to match their own
  // cards ("the treatment images are not correct").
  const pictures = images.length === 0 && hereText
    ? await pictureRequest({
        siteId: site.id,
        place,
        category: site.category,
        content: site.content,
        message: hereText,
        html: site.content.code ? pageHtml(site.content.code, current) : null,
        context: clicked,
      })
    : null;
  const imageNote = pictures?.note ?? "";
  // Pictures remade in place keep their numbers and places; a new one is left for the page AI to place.
  const withPictures = pictures?.content ?? site.content;
  for (const url of pictures?.newPhotos ?? []) {
    const photo = withPictures.photos?.find((p) => p.url === url);
    if (photo && !added.some((a) => a.url === url)) {
      added.push(photo);
      fresh.push(url);
    }
  }
  // On AI-coded pages new pictures go at the end, so the pictures already on
  // the pages keep their numbers. Older block sites show the first photo as the hero.
  const placed = added.length && withPictures.code ? placeNewPhotos(withPictures, added) : null;
  const withPhotos: SiteContent = placed
    ? { ...withPictures, photos: placed.photos.slice(0, MAX_OWNER_PHOTOS) }
    : added.length
      ? { ...withPictures, photos: [...added, ...(withPictures.photos ?? [])].slice(0, MAX_OWNER_PHOTOS) }
      : withPictures;
  // True when the pictures alone changed, so the change is saved even if the page AI does nothing.
  const photosChanged = fresh.length > 0 || (pictures?.replaced.length ?? 0) > 0;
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
    const job = split.others.length ? { ...pageTasksJob(split.others), ...(charged ? { charged } : {}) } : null;
    const otherNames = split.others.map((o) => PAGE_LABELS[o.page]).join(" and ");
    const laterNote = job
      ? `\n\n(The rest of my message, for the ${otherNames} page${split.others.length > 1 ? "s" : ""}, is being done right after this, page by page. Do only the part for this page, and do not tell me the other pages need separate requests.)`
      : overLimit.length
        ? `\n\n(Do only the part of my message for this page. The part for the ${overLimit.map((p) => PAGE_LABELS[p]).join(" and ")} page${overLimit.length > 1 ? "s" : ""} will not be done now; do not say it was.)`
        : "";
    // Nothing to code: only the other pages change, or the message was only
    // about pictures already on the page and they have been remade in place.
    const onlyPictures = Boolean(pictures?.pictureOnly) && !asked.others.length && !documents.length;
    const onlyOthers = asked.others.length > 0 && !asked.here.trim() && !fresh.length && !documents.length;
    const coded = onlyPictures || onlyOthers
      ? null
      : await editPage({
      premium: site.plan.premiumModel,
      place,
      category: site.category,
      content: withPhotos,
      ownerTexts,
      history,
      message: (asked.others.length ? asked.here || text : text) + imageNote + whatsappNote + callNote + phoneNote + laterNote,
      target: clicked,
      documents,
      newPhotos: fresh,
      newPhotoNumbers: placed?.numbers,
      photoKinds: site.content.photoSource === "ai" ? null : await lookAtPhotos(place, kindOf(place, site.category)),
      deadline: started + 265_000,
      page: current,
    });
    const changedPage = coded?.ok ? { ...withPhotos, code: coded.code } : photosChanged ? withPhotos : null;
    // The job is saved with this page's change and started after it, so the two never overwrite each other.
    const next = job ? { ...withExtraEdits(changedPage ?? site.content, charged, period.key), job } : changedPage;
    if (next) await updateSiteContent(user.id, site.id, next);
    const queued = job ? await dispatch({ userId: user.id, siteId: site.id, jobId: job.id, index: 0, attempt: 0 }) : false;
    const pagesWord = `the ${otherNames} page${split.others.length > 1 ? "s" : ""}`;
    const later = !job ? "" : queued ? `Next I am working on ${pagesWord}; you will see ${split.others.length > 1 ? "each one" : "it"} here when ready.` : `I could not start on ${pagesWord}. Please ask for ${split.others.length > 1 ? "them" : "it"} again in a moment.`;
    // Page edits for pages that could not be started are not used.
    if (job && !queued) await updateSiteContent(user.id, site.id, { ...withExtraEdits(next ?? site.content, -charged, period.key), job: { ...job, done: true } });
    const limitNote = overLimit.length
      ? `I did not change the ${overLimit.map((p) => PAGE_LABELS[p]).join(" and ")} page${overLimit.length > 1 ? "s" : ""}: each page a message changes uses one AI credit. ${outOfCreditsFor(user, site.plan, period)}`
      : "";
    const whatsappReply = whatsapp ? `Your website now has a WhatsApp button on every page, using ${whatsapp}. If that is not your WhatsApp number, change it in the editor's settings. Press Update to put it live.` : "";
    const reply = [coded?.ok === false && whatsapp ? "" : coded?.reply || pictures?.reply, whatsappReply, later, limitNote].filter(Boolean).join("\n\n");
    const names = attached.map((a) => a.name).join(", ");
    const unread = attached.filter((a) => !isImage(a)).length - documents.length;
    const messages = await addMessages(site.id, [
      { role: "user", text: names ? `${text}\n\n📎 ${names}` : text },
      {
        role: "assistant",
        text: reply + (unread > 0 ? `\n\n${UNREADABLE}` : ""),
        changed: changedPage ? changedParts(site.content, changedPage) : [],
        contentBefore: changedPage ? site.content : null,
      },
    ]);
    // This message and the pages queued after it; what goes past the plan's credits comes out of packs.
    await spendPackCredits(site.id, packShare(editsUsed, period.limit, 1 + (queued ? charged : 0)));
    await captureStudio("ai_edit_completed", user, { site_id: site.id, plan: site.plan.id, page: current, attachments: attached.length, other_pages: split.others.length, via: clicked ? "comment" : "chat" });
    return { ok: true, messages, content: next ?? (whatsapp ? site.content : null), ...(queued ? { followBuild: true } : {}) };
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
  await spendPackCredits(site.id, packShare(editsUsed, period.limit, 1));
  await captureStudio("ai_edit_completed", user, { site_id: site.id, plan: site.plan.id, page: "home", attachments: attached.length, other_pages: 0, via: clicked ? "comment" : "chat" });
  return { ok: true, messages, content: next };
}

/** Puts the site back to how it was before an AI change. */
export async function undoChatAction(siteId: string, messageId: string): Promise<ChatActionResult> {
  const user = await requireOwner();
  const site = await getOwnedSite(user.id, siteId);
  if (!site) return { ok: false, message: "This website could not be found." };
  const snapshot = await getMessageSnapshot(site.id, String(messageId));
  if (!snapshot) return { ok: false, message: "That change can no longer be undone." };

  const restored = restoreDesign(snapshot, site.content);
  await updateSiteContent(user.id, site.id, restored);
  const messages = await addMessages(site.id, [
    {
      role: "assistant",
      text: "Done. I have put your website back to how it was before that change.",
      changed: changedParts(site.content, restored),
      contentBefore: site.content,
    },
  ]);
  await captureStudio("ai_edit_undone", user, { site_id: site.id });
  return { ok: true, messages, content: restored };
}

/** An earlier version of the site (right after that AI change), to preview before restoring it. */
export async function previewVersionAction(siteId: string, messageId: string): Promise<{ ok: true; content: SiteContent } | { ok: false; message: string }> {
  const user = await requireOwner();
  const site = await getOwnedSite(user.id, String(siteId));
  if (!site) return { ok: false, message: "This website could not be found." };
  const version = await getVersionAfter(site.id, String(messageId));
  if (!version) return { ok: false, message: "That version can no longer be restored." };
  return { ok: true, content: restoreDesign(version, site.content) };
}

/**
 * Puts the whole site back to how it was right after an earlier AI change.
 * Free (no AI edit used), and the restore itself can be undone.
 */
export async function restoreVersionAction(siteId: string, messageId: string): Promise<ChatActionResult> {
  const user = await requireOwner();
  const site = await getOwnedSite(user.id, String(siteId));
  if (!site) return { ok: false, message: "This website could not be found." };
  const version = await getVersionAfter(site.id, String(messageId));
  if (!version) return { ok: false, message: "That version can no longer be restored." };
  const restored = restoreDesign(version, site.content);
  await updateSiteContent(user.id, site.id, restored);
  const messages = await addMessages(site.id, [
    {
      role: "assistant",
      text: "Done. I have put your website back to that earlier version. You can undo this if you change your mind.",
      changed: changedParts(site.content, restored),
      contentBefore: site.content,
    },
  ]);
  await captureStudio("version_restored", user, { site_id: site.id });
  return { ok: true, messages, content: restored };
}

/**
 * The AI designs and codes the whole page (first build, or a fresh
 * redesign). Takes a minute or two; the editor shows progress meanwhile.
 */
export async function buildDesignAction(siteId: string, request?: string): Promise<ChatActionResult> {
  return safely("buildDesignAction", async () => buildHome((await requireOwner()).id, String(siteId), request));
}

/**
 * The AI designs and codes one of the other pages (services, about,
 * contact) to match the home page. The editor asks for them one at a time
 * after the home page is built, each in its own request.
 */
export async function buildSubpageAction(siteId: string, page: string): Promise<ChatActionResult> {
  return safely("buildSubpageAction", async () => buildOnePage((await requireOwner()).id, String(siteId), page));
}

/* ---------- Building on the server ---------- */

export type BuildState = { steps: string[]; next: number; running: boolean };
export type BuildStatus = { ok: true; build: BuildState | null; messages: MessageRecord[]; content: SiteContent } | { ok: false; message: string };

function stateOf(job: SiteContent["job"]): BuildState | null {
  return job ? { steps: job.steps, next: job.next, running: isRunning(job) } : null;
}

/**
 * Starts building the site on the server: pictures, the home page and the
 * other pages (or one page, `page`). The editor then follows the build with
 * buildStatusAction; closing it or losing the connection does not stop it.
 */
export async function startBuildAction(siteId: string, request?: string, page?: string): Promise<{ ok: true } | { ok: false; message: string }> {
  const user = await requireOwner();
  if (!aiCopyEnabled) return { ok: false, message: "AI editing is not switched on yet. Please try again later." };
  const site = await getOwnedSite(user.id, String(siteId));
  if (!site) return { ok: false, message: "This website could not be found." };
  if (isRunning(site.content.job)) return { ok: true };
  // A guest's first build is free; a redesign counts as one of their AI edits.
  if (user.isAnonymous && site.content.code && (await chatMessagesToday(user.id)) >= GUEST_CHAT_LIMIT) return { ok: false, message: GUEST_CHAT };
  if ((await chatMessagesToday(user.id)) >= DAILY_CHAT_LIMIT) {
    return { ok: false, message: "You have sent a lot of requests today. Please try again tomorrow." };
  }
  const one = typeof page === "string" && isPageId(page) ? page : undefined;
  if (one && !site.content.code) return { ok: false, message: "Build the home page first." };
  const message = typeof request === "string" ? request.trim().slice(0, MAX_MESSAGE) : "";
  // The first build and a missing page are free. A redesign of a built site
  // uses one AI credit, like a chat message, and is refused without one.
  const redesign = Boolean(site.content.code) && !one;
  let base = site.content;
  if (redesign) {
    const { used, period } = await siteCredits(site, user);
    if (used >= period.limit + site.creditBalance) return { ok: false, message: outOfCreditsFor(user, site.plan, period) };
    // A request in words is counted as a chat message when the build saves it;
    // the Redesign button sends none, so it is counted here.
    if (!message) {
      base = withExtraEdits(site.content, 1, period.key);
      await spendPackCredits(site.id, packShare(used, period.limit, 1));
    }
  }
  const job = newJob(stepsFor(one), message || undefined);
  await updateSiteContent(user.id, site.id, { ...base, job });
  const started = await dispatch({ userId: user.id, siteId: site.id, jobId: job.id, index: 0, attempt: 0 });
  if (!started) {
    await updateSiteContent(user.id, site.id, { ...site.content, job: { ...job, done: true } });
    return { ok: false, message: "The build could not be started. Please try again in a moment." };
  }
  await captureStudio("build_started", user, {
    site_id: site.id,
    kind: one ? "one_page" : redesign ? "redesign" : "first_build",
    page: one ?? null,
    with_request: Boolean(message),
    is_guest: Boolean(user.isAnonymous),
  });
  return { ok: true };
}

/**
 * Where the build is, with the messages and content the editor has not
 * seen yet. A build that stopped moving (a lost step) is started again from
 * the step it was on, at most twice.
 */
export async function buildStatusAction(siteId: string, knownIds: string[]): Promise<BuildStatus> {
  const user = await requireOwner();
  const site = await getOwnedSite(user.id, String(siteId));
  if (!site) return { ok: false, message: "This website could not be found." };
  let job = site.content.job;
  if (job && !job.done && !isRunning(job) && Date.now() - job.at < 30 * 60_000) {
    const attempt = job.attempt + 1;
    job = attempt > 2 ? { ...job, done: true, at: Date.now() } : { ...job, attempt, at: Date.now() };
    await updateSiteContent(user.id, site.id, { ...site.content, job });
    if (!job.done) await dispatch({ userId: user.id, siteId: site.id, jobId: job.id, index: job.next, attempt: job.attempt });
  }
  const known = new Set(Array.isArray(knownIds) ? knownIds.map(String) : []);
  const messages = (await listMessages(site.id, 20)).filter((m) => !known.has(m.id));
  return { ok: true, build: stateOf(job), messages, content: { ...site.content, job } };
}

/* ---------- Business brief ---------- */

export type BriefResult = { ok: true; content: SiteContent; websiteRead: boolean } | { ok: false; message: string };

/**
 * Saves the owner's answers to the questions asked before the first build,
 * and reads their current website (the address they give, or the one on
 * Google) so the AI can use the facts on it. All answers are optional.
 */
export async function saveBriefAction(siteId: string, answers: Record<string, unknown>, websiteUrl?: string): Promise<BriefResult> {
  const user = await requireOwner();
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
  await captureStudio("brief_saved", user, { site_id: site.id, answered: Object.values(parsed.data).filter((v) => typeof v === "string" && v.trim()).length, website_read: Boolean(website) });
  return { ok: true, content: next, websiteRead: Boolean(website) };
}

/* ---------- AI pictures ---------- */

/**
 * Before a first build (or a redesign of a site that has none yet), makes
 * the pictures the site is missing: always a hero, up to three in all. Runs
 * as its own request so the design step keeps its full time.
 */
export async function prepareImagesAction(siteId: string): Promise<{ ok: true; added: number; content: SiteContent | null } | { ok: false; message: string }> {
  const user = await requireOwner();
  return prepareImages(user.id, String(siteId));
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
export async function swapImageAction(siteId: string, target: string, change: { upload?: string; describe?: string; context?: string }): Promise<ImageSwapResult> {
  const user = await requireOwner();
  const site = await getOwnedSite(user.id, String(siteId));
  if (!site) return { ok: false, message: "This website could not be found." };
  const upload = change?.upload;
  if (upload !== undefined && !isOwnUpload(upload, site.id)) return { ok: false, message: "That file could not be used. Please upload it again." };

  if (target === "logo") {
    if (!upload) return { ok: false, message: "Please upload your logo." };
    const next: SiteContent = { ...site.content, logo: { url: upload } };
    await updateSiteContent(user.id, site.id, next);
    await captureStudio("logo_uploaded", user, { site_id: site.id });
    return { ok: true, content: next };
  }

  const photos = site.content.photos ?? [];
  const index = photos.findIndex((p) => p.url === target);
  if (index < 0) return { ok: false, message: "This picture comes from your Google listing. Ask in chat to use another picture here." };
  let replacement: NonNullable<SiteContent["photos"]>[number];
  let charge: { used: number; limit: number; key: string } | null = null;
  if (upload) {
    replacement = { url: upload, alt: photos[index].alt };
  } else {
    if (!aiImagesEnabled) return { ok: false, message: "AI pictures are not switched on yet." };
    // A new AI picture uses one AI credit, like a chat message.
    if (user.isAnonymous && (await chatMessagesToday(user.id)) >= GUEST_CHAT_LIMIT) return { ok: false, message: GUEST_CHAT };
    const { used, period } = await siteCredits(site, user);
    if (used >= period.limit + site.creditBalance) return { ok: false, message: outOfCreditsFor(user, site.plan, period) };
    charge = { used, limit: period.limit, key: period.key };
    const place = await getPlace(site.placeId, siteLanguage(site.content)).catch(() => null);
    if (!place) return { ok: false, message: "We could not load your Google listing. Please try again." };
    const describe = typeof change?.describe === "string" ? change.describe.trim().slice(0, 300) : "";
    const context = typeof change?.context === "string" ? change.context.trim().slice(0, 600) : "";
    const current = photos[index].alt ?? "";
    // The owner's words, the section the picture is in and what it shows now become one clear scene.
    const subject = describe || context
      ? await imageBrief({ place, category: site.category, request: describe || "Make a new picture that fits this section better.", context, current })
      : current || "a welcoming detail of the business";
    const made = await makeImageResult(site.id, place, site.category, site.content, subject, index === 0 ? "1536x1024" : "1024x1024");
    if ("failed" in made) {
      console.error(`Swap picture not made: ${made.failed}${made.detail ? ` (${made.detail})` : ""}`);
      return { ok: false, message: `The new picture could not be made: ${imageFailureReason(made.failed)}.` };
    }
    replacement = made.image;
  }
  const swapped: SiteContent = { ...site.content, photos: photos.map((p, i) => (i === index ? replacement : p)) };
  const next = charge ? withExtraEdits(swapped, 1, charge.key) : swapped;
  await updateSiteContent(user.id, site.id, next);
  if (charge) await spendPackCredits(site.id, packShare(charge.used, charge.limit, 1));
  await captureStudio("picture_swapped", user, { site_id: site.id, how: upload ? "upload" : "ai" });
  return { ok: true, content: next };
}

/* ---------- Enquiries ---------- */

/** Switches the email for each new enquiry on or off. Takes effect at once, without publishing. */
export async function setEnquiryEmailsAction(siteId: string, on: boolean): Promise<boolean> {
  const user = await requireUser();
  const site = await getOwnedSite(user.id, String(siteId));
  if (!site || !site.plan.alerts) return false;
  return updateSiteContent(user.id, site.id, { ...site.content, alerts: { ...site.content.alerts, enquiryEmails: Boolean(on) } });
}

/** Switches the Monday summary email on or off (Pro). */
export async function setWeeklyEmailAction(siteId: string, on: boolean): Promise<boolean> {
  const user = await requireUser();
  const site = await getOwnedSite(user.id, String(siteId));
  if (!site || !site.plan.weeklyEmail) return false;
  return updateSiteContent(user.id, site.id, { ...site.content, alerts: { enquiryEmails: site.content.alerts?.enquiryEmails !== false, weeklyEmail: Boolean(on) } });
}
