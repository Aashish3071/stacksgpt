import "server-only";
import { aiCopyEnabled } from "@/lib/env";
import { getPlace } from "@/lib/places/client";
import type { SeoSettings } from "./content";
import { siteLanguage } from "./languages";
import { seoPagesFrom, suggestedServices } from "./seo";
import { writeSeo } from "./seo-copy";
import { getOwnedSite, saveSeo, type SiteRecord } from "./store";

/** How many times a day the AI may write one site's SEO pages. */
export const SEO_RUNS_PER_DAY = 6;

const today = () => new Date().toISOString().slice(0, 10);

export function runsLeft(seo: SeoSettings | undefined): number {
  const used = seo?.runs?.day === today() ? seo.runs.n : 0;
  return Math.max(0, SEO_RUNS_PER_DAY - used);
}

/**
 * The starting set-up for a site that has none: a service page for each
 * service the site lists (when the plan has service pages). Area pages
 * start empty: only the owner knows where their customers come from.
 */
export function startingSeo(site: SiteRecord): SeoSettings {
  const seo = site.content.seo ?? {};
  if (seo.services || !site.plan.servicePages) return seo;
  return { ...seo, services: seoPagesFrom(suggestedServices(site.content)) };
}

export type RunResult = { ok: true; seo: SeoSettings; written: number; failed: number } | { ok: false; reason: "missing" | "off" | "limit" | "google" };

/**
 * Lets the AI write what is missing (or everything, with `rewrite`) and
 * saves it to the draft and the live site. Free sites get the home page's
 * title and description only.
 */
export async function runSeo(userId: string, siteId: string, rewrite = false): Promise<RunResult> {
  if (!aiCopyEnabled) return { ok: false, reason: "off" };
  const site = await getOwnedSite(userId, siteId);
  if (!site) return { ok: false, reason: "missing" };
  const seo = startingSeo(site);
  if (runsLeft(seo) <= 0) return { ok: false, reason: "limit" };
  const place = await getPlace(site.placeId, siteLanguage(site.content)).catch(() => null);
  if (!place) return { ok: false, reason: "google" };

  const pages: SeoSettings = site.plan.servicePages
    ? { ...seo, areas: (seo.areas ?? []).slice(0, site.plan.areaPages) }
    : { ...seo, services: [], areas: [] };
  const result = await writeSeo({ place, category: site.category, content: site.content, seo: pages, rewrite, home: true });
  // Pages a lower plan cannot show are kept as they were, for when the owner upgrades.
  const next: SeoSettings = {
    ...result.seo,
    services: site.plan.servicePages ? result.seo.services : seo.services,
    areas: site.plan.servicePages ? [...(result.seo.areas ?? []), ...(seo.areas ?? []).slice(site.plan.areaPages)] : seo.areas,
    runs: { day: today(), n: (seo.runs?.day === today() ? seo.runs.n : 0) + 1 },
  };
  await saveSeo(userId, site.id, next);
  return { ok: true, seo: next, written: result.written, failed: result.failed };
}

/** After the first publish: set up search for the owner, unless it was already done. */
export async function autoSeo(userId: string, siteId: string): Promise<void> {
  const site = await getOwnedSite(userId, siteId);
  if (!site?.published || site.content.seo?.written) return;
  const result = await runSeo(userId, siteId);
  if (!result.ok && result.reason !== "off") console.error(`Automatic SEO set-up skipped (${result.reason})`);
}
