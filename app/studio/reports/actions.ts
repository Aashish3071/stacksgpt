"use server";

import { revalidatePath } from "next/cache";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { parseSiteAddress } from "@/lib/sites/site-address";
import { dismissReport, isAdmin, restoreSite, siteByAddress, suspendSite } from "@/lib/sites/takedown";

export type AdminState = { ok: boolean; message: string } | null;

/** Every action checks for itself: actions can be called without opening the page. */
async function requireAdmin() {
  const user = await requireUser("/studio/reports");
  if (!isAdmin(user)) notFound();
  return user;
}

function refresh() {
  revalidatePath("/studio/reports");
  // The directory's addresses in our sitemap are otherwise rebuilt hourly.
  revalidatePath("/sitemap.xml");
}

/** Takes the website at the typed address offline. */
export async function suspendByAddressAction(_prev: AdminState, form: FormData): Promise<AdminState> {
  const admin = await requireAdmin();
  const address = parseSiteAddress(String(form.get("address") ?? ""));
  const site = address ? await siteByAddress(address) : null;
  if (!site) return { ok: false, message: "No website has that address. Check the spelling, or paste its link." };
  const name = site.slug ?? site.customDomain ?? site.id;
  if (site.suspendedAt) return { ok: false, message: `${name} is already offline.` };
  await suspendSite(site.id, String(form.get("reason") ?? ""));
  console.info(`[takedown] ${admin.id} suspended ${site.id}`);
  refresh();
  return { ok: true, message: `${name} is offline now.` };
}

export async function suspendAction(form: FormData): Promise<void> {
  const admin = await requireAdmin();
  const id = String(form.get("site") ?? "");
  if (await suspendSite(id, String(form.get("reason") ?? ""))) console.info(`[takedown] ${admin.id} suspended ${id}`);
  refresh();
}

export async function restoreAction(form: FormData): Promise<void> {
  const admin = await requireAdmin();
  const id = String(form.get("site") ?? "");
  await restoreSite(id);
  console.info(`[takedown] ${admin.id} restored ${id}`);
  refresh();
}

export async function dismissAction(form: FormData): Promise<void> {
  await requireAdmin();
  await dismissReport(String(form.get("report") ?? ""));
  refresh();
}
