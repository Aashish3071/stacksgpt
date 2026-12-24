"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { captureStudio } from "@/lib/posthog-server";
import { getLocale } from "@/lib/i18n/server";
import { cleanSearches, nextCheck } from "@/lib/seo-check/core";
import { runSeoCheck } from "@/lib/seo-check/run";
import { listSeoReports, saveSeoSearches } from "@/lib/seo-check/store";
import { isLanguage, LANGUAGES } from "@/lib/sites/languages";
import { getOwnedSite } from "@/lib/sites/store";

export type SeoActionResult = { ok: true } | { ok: false; message: "notFound" | "notLive" | "unreachable" | "notYet" | "invalid" };

/** Runs a check now, when the plan allows one (Free: the first; Starter: monthly; Pro: weekly). */
export async function runSeoCheckAction(siteId: string): Promise<SeoActionResult> {
  const user = await requireUser();
  const site = await getOwnedSite(user.id, String(siteId));
  if (!site) return { ok: false, message: "notFound" };
  if (!site.published) return { ok: false, message: "notLive" };
  const [last] = await listSeoReports(site.id, 1);
  if (!nextCheck(site.plan.seoCheck, last?.createdAt ?? null).allowed) return { ok: false, message: "notYet" };
  const locale = await getLocale();
  const result = await runSeoCheck(site, "owner", isLanguage(locale) ? LANGUAGES[locale].english : "English");
  revalidatePath(`/studio/sites/${site.id}/seo`);
  await captureStudio("seo_check_run", user, { site_id: site.id, plan: site.plan.id, ok: result.ok, ...(result.ok ? {} : { reason: result.reason }) });
  return result.ok ? { ok: true } : { ok: false, message: result.reason };
}

/**
 * The newest report's id. A check can outlast the browser's connection
 * (phones drop a request after about a minute) while the server still
 * finishes it, so the button asks for the report before saying it failed.
 */
export async function latestSeoReportAction(siteId: string): Promise<string | null> {
  const user = await requireUser();
  const site = await getOwnedSite(user.id, String(siteId));
  if (!site) return null;
  const [last] = await listSeoReports(site.id, 1);
  return last?.id ?? null;
}

/** The owner's own list of customer searches, used from the next check on. */
export async function saveSearchesAction(siteId: string, searches: string[]): Promise<SeoActionResult> {
  const user = await requireUser();
  const site = await getOwnedSite(user.id, String(siteId));
  if (!site) return { ok: false, message: "notFound" };
  if (!Array.isArray(searches)) return { ok: false, message: "invalid" };
  const list = cleanSearches(searches.map(String));
  if (!list.length) return { ok: false, message: "invalid" };
  await saveSeoSearches(site.id, list);
  await captureStudio("seo_searches_saved", user, { site_id: site.id, searches: list.length });
  revalidatePath(`/studio/sites/${site.id}/seo`);
  return { ok: true };
}
