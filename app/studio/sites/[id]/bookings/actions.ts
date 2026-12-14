"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { captureStudio } from "@/lib/posthog-server";
import { BookingSetupSchema } from "@/lib/tools/booking";
import { cancelBooking, saveBookingSetup } from "@/lib/tools/store";
import { getOwnedSite } from "@/lib/sites/store";

export type BookingResult = { ok: true } | { ok: false; message: string };

/** Saves the owner's booking setup (Starter and Pro). */
export async function saveBookingSetupAction(siteId: string, input: unknown): Promise<BookingResult> {
  const user = await requireUser();
  const site = await getOwnedSite(user.id, String(siteId));
  if (!site) return { ok: false, message: "notFound" };
  if (!site.plan.bookings) return { ok: false, message: "plan" };
  const parsed = BookingSetupSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: "invalid" };
  // Ranges within a day must not overlap.
  for (const day of parsed.data.hours) {
    const sorted = [...day].sort((a, b) => a.from.localeCompare(b.from));
    if (sorted.some((r, i) => i > 0 && r.from < sorted[i - 1].to)) return { ok: false, message: "invalid" };
  }
  await saveBookingSetup(site.id, parsed.data);
  await captureStudio("booking_setup_saved", user, { site_id: site.id, plan: site.plan.id });
  revalidatePath(`/studio/sites/${site.id}/bookings`);
  return { ok: true };
}

export async function cancelBookingAction(siteId: string, bookingId: string): Promise<BookingResult> {
  const user = await requireUser();
  const site = await getOwnedSite(user.id, String(siteId));
  if (!site) return { ok: false, message: "notFound" };
  await cancelBooking(site.id, String(bookingId));
  await captureStudio("booking_cancelled", user, { site_id: site.id });
  revalidatePath(`/studio/sites/${site.id}/bookings`);
  return { ok: true };
}
