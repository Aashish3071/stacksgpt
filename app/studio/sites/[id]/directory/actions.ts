"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { captureStudio } from "@/lib/posthog-server";
import { ListingSchema } from "@/lib/directory/core";
import { saveListing } from "@/lib/directory/store";
import { getOwnedSite } from "@/lib/sites/store";

export type ListingResult = { ok: true } | { ok: false; message: string };

/** Saves the owner's directory profile. Everything in it is what the owner typed or confirmed. */
export async function saveListingAction(siteId: string, input: unknown): Promise<ListingResult> {
  const user = await requireUser();
  const site = await getOwnedSite(user.id, String(siteId));
  if (!site) return { ok: false, message: "This website could not be found." };
  const parsed = ListingSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: "invalid" };
  await saveListing(site.id, parsed.data);
  await captureStudio("directory_listing_saved", user, { site_id: site.id, listed: parsed.data.listed });
  revalidatePath(`/studio/sites/${site.id}/directory`);
  return { ok: true };
}
