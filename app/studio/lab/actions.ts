"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { aiCopyEnabled } from "@/lib/env";
import { canUseLab, isModelId, MAX_LAB_MODELS } from "@/lib/lab";
import { getPlace, searchPlaces } from "@/lib/places/client";
import { suggestCategory } from "@/lib/sites/categories";
import { buildPage } from "@/lib/sites/codegen";
import type { SiteContent } from "@/lib/sites/content";
import { draftContent } from "@/lib/sites/copy";
import { siteLanguage } from "@/lib/sites/languages";
import { deleteSite, getOwnedSite, insertSite, listLabSites, updateSiteContent } from "@/lib/sites/store";

type Fail = { ok: false; message: string };

async function labUser() {
  const user = await requireUser("/studio/lab");
  return canUseLab(user) ? user : null;
}

/**
 * Finds one test business on Google, writes its first draft once, and adds
 * one waiting test site per model, so every model starts from the same copy.
 */
export async function prepareLabAction(run: string, benchmark: string, models: string[]): Promise<{ ok: true; ids: string[] } | Fail> {
  const user = await labUser();
  if (!user) return { ok: false, message: "The model lab is not switched on for this account." };
  if (!aiCopyEnabled) return { ok: false, message: "No FreeModel key is set." };
  const query = String(benchmark).trim().slice(0, 120);
  const picked = [...new Set(models.map(String))].filter(isModelId).slice(0, MAX_LAB_MODELS);
  if (!query || picked.length === 0 || !/^[\w-]{4,40}$/.test(run)) return { ok: false, message: "Choose at least one model and one business." };

  const [found] = await searchPlaces(query).catch(() => []);
  if (!found) return { ok: false, message: `Google found nothing for "${query}".` };
  const place = await getPlace(found.id, "en").catch(() => null);
  if (!place) return { ok: false, message: `Could not load "${query}" from Google.` };
  const category = suggestCategory(place.types, place.name, place.primaryType) ?? "other";
  const base = await draftContent(place, category, "en");

  const ids: string[] = [];
  for (const model of picked) {
    const content: SiteContent = { ...base, lab: { run, benchmark: query, model, status: "waiting" } };
    ids.push(await insertSite({ userId: user.id, placeId: place.id, category, content }));
  }
  return { ok: true, ids };
}

/** Builds one test site with its model. Takes up to about four and a half minutes. */
export async function buildLabAction(siteId: string): Promise<{ ok: true; status: "built" | "failed"; seconds: number; reason?: string } | Fail> {
  const user = await labUser();
  if (!user) return { ok: false, message: "The model lab is not switched on for this account." };
  const site = await getOwnedSite(user.id, String(siteId));
  const lab = site?.content.lab;
  if (!site || !lab) return { ok: false, message: "This test site could not be found." };
  const place = await getPlace(site.placeId, siteLanguage(site.content)).catch(() => null);
  if (!place) return { ok: false, message: "Could not load the business from Google." };

  const started = Date.now();
  const built = await buildPage({ place, category: site.category, content: site.content, ownerTexts: [], model: lab.model });
  const seconds = Math.round((Date.now() - started) / 1000);
  const next: SiteContent = built.ok
    ? { ...site.content, code: built.code, lab: { ...lab, status: "built", seconds, reason: undefined } }
    : { ...site.content, lab: { ...lab, status: "failed", seconds, reason: built.reply.slice(0, 300) } };
  await updateSiteContent(user.id, site.id, next);
  return built.ok ? { ok: true, status: "built", seconds } : { ok: true, status: "failed", seconds, reason: next.lab?.reason };
}

/** Saves the owner's blind score (1 to 10) and an optional note. */
export async function scoreLabAction(siteId: string, score: number, note: string): Promise<{ ok: true } | Fail> {
  const user = await labUser();
  if (!user) return { ok: false, message: "The model lab is not switched on for this account." };
  const site = await getOwnedSite(user.id, String(siteId));
  if (!site?.content.lab) return { ok: false, message: "This test site could not be found." };
  const value = Math.round(Number(score));
  if (!(value >= 1 && value <= 10)) return { ok: false, message: "Scores go from 1 to 10." };
  await updateSiteContent(user.id, site.id, {
    ...site.content,
    lab: { ...site.content.lab, score: value, note: String(note ?? "").trim().slice(0, 500) || undefined },
  });
  return { ok: true };
}

/** Deletes every test site of one run. */
export async function deleteLabRunAction(run: string): Promise<void> {
  const user = await labUser();
  if (!user) return;
  for (const site of await listLabSites(user.id)) {
    if (site.content.lab?.run === run) await deleteSite(user.id, site.id);
  }
  revalidatePath("/studio/lab");
}

