"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { captureStudio } from "@/lib/posthog-server";
import { addManualLead, deleteLead, updateLead } from "@/lib/sites/enquiries";
import { getOwnedSite } from "@/lib/sites/store";
import { isLeadStatus } from "@/lib/tools/leads";

/** Moves a lead along. Every plan can do this. */
export async function setLeadStatusAction(siteId: string, id: string, status: string): Promise<boolean> {
  const user = await requireUser();
  const site = await getOwnedSite(user.id, String(siteId));
  if (!site || !isLeadStatus(status)) return false;
  await updateLead(site.id, String(id), { status });
  await captureStudio("lead_status_changed", user, { site_id: site.id, status });
  revalidatePath(`/studio/sites/${site.id}/enquiries`);
  return true;
}

/** Saves the private note on a lead (Starter and Pro). */
export async function saveLeadNoteAction(siteId: string, id: string, note: string): Promise<boolean> {
  const user = await requireUser();
  const site = await getOwnedSite(user.id, String(siteId));
  if (!site?.plan.crm) return false;
  await updateLead(site.id, String(id), { note: String(note) });
  await captureStudio("lead_note_saved", user, { site_id: site.id });
  return true;
}

const ManualLead = z.object({ name: z.string().trim().min(1).max(80), contact: z.string().trim().min(3).max(120), note: z.string().trim().max(1000) });

/** Adds a customer by hand (Starter and Pro). */
export async function addLeadAction(siteId: string, input: unknown): Promise<boolean> {
  const user = await requireUser();
  const site = await getOwnedSite(user.id, String(siteId));
  if (!site?.plan.crm) return false;
  const parsed = ManualLead.safeParse(input);
  if (!parsed.success) return false;
  await addManualLead(site.id, parsed.data);
  await captureStudio("lead_added_manually", user, { site_id: site.id });
  revalidatePath(`/studio/sites/${site.id}/enquiries`);
  return true;
}

/** Deletes a customer record (and its booking) for good. */
export async function deleteLeadAction(siteId: string, id: string): Promise<boolean> {
  const user = await requireUser();
  const site = await getOwnedSite(user.id, String(siteId));
  if (!site) return false;
  await deleteLead(site.id, String(id));
  await captureStudio("lead_deleted", user, { site_id: site.id });
  revalidatePath(`/studio/sites/${site.id}/enquiries`);
  revalidatePath(`/studio/sites/${site.id}/bookings`);
  return true;
}
