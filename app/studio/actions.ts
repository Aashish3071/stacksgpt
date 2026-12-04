"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { placesDemoMode } from "@/lib/env";
import { getPlace, PlacesUnavailableError, searchPlaces } from "@/lib/places/client";
import { resolveInput } from "@/lib/places/resolve";
import type { PlaceCandidate } from "@/lib/places/types";
import { suggestCategory } from "@/lib/sites/categories";
import { CATEGORY_IDS, SiteContentSchema, type CategoryId } from "@/lib/sites/content";
import { draftContent } from "@/lib/sites/copy";
import { deleteSite, insertSite, sitesCreatedToday, updateSiteContent } from "@/lib/sites/store";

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

async function describe(placeId: string): Promise<FoundPlace | null> {
  const place = await getPlace(placeId);
  if (!place) return null;
  return {
    id: place.id,
    name: place.name,
    address: place.address,
    typeLabel: place.primaryTypeLabel,
    rating: place.rating,
    ratingCount: place.ratingCount,
    photoUrl: place.photos[0]?.url,
    suggestedCategory: suggestCategory(place.types, place.name),
  };
}

/** Step 1: a pasted link or a typed name becomes one place or a short list. */
export async function lookupAction(input: string): Promise<LookupResult> {
  await requireUser();
  if (typeof input !== "string") return { ok: false, message: "Please paste a link." };

  try {
    const resolved = await resolveInput(input);
    if (resolved.kind === "error") return { ok: false, message: resolved.message };

    if (resolved.kind === "place") {
      const place = await describe(resolved.placeId);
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
      if (place) return { ok: true, demo: placesDemoMode, place };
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
  await requireUser();
  if (typeof placeId !== "string" || placeId.length > 300) return { ok: false, message: "Please choose again." };
  try {
    const place = await describe(placeId);
    return place ? { ok: true, demo: placesDemoMode, place } : { ok: false, message: "That business is no longer available." };
  } catch (error) {
    if (error instanceof PlacesUnavailableError) return { ok: false, message: UNAVAILABLE };
    throw error;
  }
}

/** Step 2: build the first draft and open the editor. */
export async function createSiteAction(placeId: string, category: string): Promise<{ ok: false; message: string }> {
  const user = await requireUser();
  if (!CATEGORY_IDS.includes(category as CategoryId)) return { ok: false, message: "Please choose a type of business." };
  if ((await sitesCreatedToday(user.id)) >= DAILY_SITE_LIMIT) {
    return { ok: false, message: "You have created several websites today. Please try again tomorrow." };
  }

  let place;
  try {
    place = await getPlace(placeId);
  } catch (error) {
    if (error instanceof PlacesUnavailableError) return { ok: false, message: UNAVAILABLE };
    throw error;
  }
  if (!place) return { ok: false, message: "We could not load that business from Google. Please try again." };

  const content = await draftContent(place, category as CategoryId);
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
  const saved = await updateSiteContent(user.id, id, parsed.data, cat);
  if (!saved) return { ok: false, message: "This website could not be found." };
  return { ok: true, savedAt: new Date().toISOString() };
}

export async function deleteSiteAction(id: string): Promise<void> {
  const user = await requireUser();
  await deleteSite(user.id, id);
  revalidatePath("/studio");
  redirect("/studio");
}

