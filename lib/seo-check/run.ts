import "server-only";
import { getPlace } from "@/lib/places/client";
import { LANGUAGES, siteLanguage } from "@/lib/sites/languages";
import { publicUrl } from "@/lib/sites/published";
import type { SiteRecord } from "@/lib/sites/store";
import { checkSite, defaultSearches, siteScore } from "./core";
import { crawl } from "./crawl";
import { reviewSite, suggestSearches, type Business } from "./review";
import { rankings } from "./serp";
import { addSeoReport, getSeoSearches, saveSeoSearches } from "./store";

/**
 * Runs one SEO check of a published site and saves the report: reads the
 * live website, checks it, looks up Google positions for the owner's
 * searches (when Serper is set up) and asks the AI for a plain review.
 * Takes about half a minute.
 */

export type RunResult = { ok: true; id: string } | { ok: false; reason: "notLive" | "unreachable" };

const hostOf = (url: string | undefined | null) => {
  try {
    return url ? new URL(/^https?:/.test(url) ? url : `https://${url}`).hostname.toLowerCase().replace(/^www\./, "") : "";
  } catch {
    return "";
  }
};

/** The business as the check describes it, and its searches (made once, then the owner's to edit). */
export async function seoBasics(site: SiteRecord) {
  const lang = siteLanguage(site.published?.content ?? site.content);
  const place = await getPlace(site.placeId, lang).catch(() => null);
  const business: Business = {
    name: place?.name ?? site.content.label ?? "",
    trade: place?.primaryTypeLabel ?? site.category.replace(/_/g, " "),
    area: place?.area ?? null,
    city: place?.city ?? null,
    rating: place?.rating ?? null,
    reviews: place?.ratingCount ?? 0,
  };
  let searches = await getSeoSearches(site.id);
  if (!searches?.length) {
    searches = (await suggestSearches(business, LANGUAGES[lang].english)) ?? defaultSearches(business.trade, business.area, business.city);
    await saveSeoSearches(site.id, searches);
  }
  return { lang, place, business, searches };
}

export async function runSeoCheck(site: SiteRecord, trigger: "owner" | "schedule", language: string): Promise<RunResult> {
  if (!site.published || !site.slug) return { ok: false, reason: "notLive" };
  const domain = site.customDomainVerified && site.plan.customDomain ? site.customDomain : null;
  const url = publicUrl({ slug: site.slug, domain });
  const { lang, place, business, searches } = await seoBasics(site);

  const read = await crawl(url);
  if (!read) return { ok: false, reason: "unreachable" };
  const issues = checkSite(read.pages, read.site, business.area ?? business.city);
  const score = siteScore(issues, read.pages.length);

  const hosts = [hostOf(url), hostOf(domain), hostOf(place?.website)].filter(Boolean);
  const positions = searches.length ? await rankings(searches, { hosts, name: business.name }, place?.country, lang) : null;
  const review = await reviewSite({ business, pages: read.pages, issues, rankings: positions, language });

  const id = await addSeoReport(site.id, {
    trigger,
    score,
    url,
    searches,
    result: { language, pages: read.pages, site: read.site, issues, rankings: positions, review },
  });
  return { ok: true, id };
}
