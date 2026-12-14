"use server";

import { takeDailyQuota } from "@/lib/usage";
import { requireUser } from "@/lib/auth";
import { captureStudio } from "@/lib/posthog-server";
import { aiCopyEnabled } from "@/lib/env";
import { dispatch, isRunning, newJob, translateSteps } from "@/lib/sites/build-job";
import { isLanguage, siteLanguage } from "@/lib/sites/languages";
import { getOwnedSite, updateSiteContent } from "@/lib/sites/store";
import { pagesToTranslate } from "@/lib/sites/translate";

export type LanguageResult = { ok: true } | { ok: false; message: string };

/**
 * Pro plan: translates the site into a second language on the server (one
 * page per step, like a build). Choosing the same language again updates
 * the translation from the current pages.
 */
export async function setSecondLanguageAction(siteId: string, language: string): Promise<LanguageResult> {
  const user = await requireUser();
  if (!aiCopyEnabled) return { ok: false, message: "AI editing is not switched on yet. Please try again later." };
  const site = await getOwnedSite(user.id, String(siteId));
  if (!site) return { ok: false, message: "This website could not be found." };
  if (site.plan.languages < 2) return { ok: false, message: "A second language comes with the Pro plan." };
  if (!isLanguage(language) || language === siteLanguage(site.content)) return { ok: false, message: "Choose a language other than the main one." };
  const pages = pagesToTranslate(site.content);
  if (!pages.length) return { ok: false, message: "Build your website first, then come back to translate it." };
  if (isRunning(site.content.job)) return { ok: false, message: "Your website is still being built. Please try again when it is done." };

  // Each start translates every page with the AI and uses no credit, so one
  // website can only start a few a day (an owner switching back and forth
  // would otherwise run up the AI bill).
  if (!(await takeDailyQuota(`translate:${site.id}`, 4))) return { ok: false, message: "You have translated this website several times today. Please try again tomorrow." };
  const same = site.content.second?.language === language;
  const job = newJob(translateSteps(pages));
  const second = { language, pages: same ? site.content.second!.pages : [] };
  await updateSiteContent(user.id, site.id, { ...site.content, second, job });
  const started = await dispatch({ userId: user.id, siteId: site.id, jobId: job.id, index: 0, attempt: 0 });
  if (!started) {
    await updateSiteContent(user.id, site.id, { ...site.content, second, job: { ...job, done: true } });
    return { ok: false, message: "The translation could not be started. Please try again in a moment." };
  }
  await captureStudio("second_language_started", user, { site_id: site.id, language, pages: pages.length });
  return { ok: true };
}

export async function removeSecondLanguageAction(siteId: string): Promise<LanguageResult> {
  const user = await requireUser();
  const site = await getOwnedSite(user.id, String(siteId));
  if (!site) return { ok: false, message: "This website could not be found." };
  const { second: _gone, ...rest } = site.content;
  const job = site.content.job && site.content.job.steps.some((s) => s.startsWith("tr:")) ? { ...site.content.job, done: true } : site.content.job;
  await updateSiteContent(user.id, site.id, { ...rest, ...(job ? { job } : {}) });
  return { ok: true };
}

/** How far the translation is, for the settings page. */
export async function secondLanguageStatusAction(siteId: string): Promise<{ running: boolean; done: number; total: number } | null> {
  const user = await requireUser();
  const site = await getOwnedSite(user.id, String(siteId));
  if (!site) return null;
  const job = site.content.job;
  const running = Boolean(job && isRunning(job) && job.steps.some((s) => s.startsWith("tr:")));
  return { running, done: site.content.second?.pages.length ?? 0, total: pagesToTranslate(site.content).length };
}
