import { isCronRequest } from "@/lib/cron";
import { nextCheck } from "@/lib/seo-check/core";
import { runSeoCheck } from "@/lib/seo-check/run";
import { lastChecks, listSeoReports, paidPublishedSiteIds } from "@/lib/seo-check/store";
import { LANGUAGES, siteLanguage } from "@/lib/sites/languages";
import { getSiteForJob } from "@/lib/sites/store";
import { alertError } from "@/lib/monitoring/alert";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

/** Stop starting new checks after this long, so the run ends inside maxDuration. */
const BUDGET_MS = 220_000;

/**
 * The scheduled SEO re-checks, called once a day by Vercel Cron
 * (vercel.json) with CRON_SECRET: every published Starter site once a
 * month and every Pro site once a week, oldest first, as many as fit in
 * one run. The rest are picked up the next day.
 */
export async function GET(req: Request) {
  if (!isCronRequest(req)) return new Response("Unauthorized", { status: 401 });
  const started = Date.now();
  const ids = await paidPublishedSiteIds();
  const last = await lastChecks(ids);
  const due = ids
    .map((id) => ({ id, at: last.get(id) ?? null }))
    .sort((a, b) => (a.at?.getTime() ?? 0) - (b.at?.getTime() ?? 0));
  let ran = 0;
  let skipped = 0;
  for (const { id, at } of due) {
    if (Date.now() - started > BUDGET_MS) break;
    const site = await getSiteForJob(id);
    if (!site?.published || site.plan.seoCheck === "once" || !nextCheck(site.plan.seoCheck, at).allowed) {
      skipped++;
      continue;
    }
    // The owner's language from their last check, else the website's.
    const [previous] = at ? await listSeoReports(id, 1) : [];
    const language = previous?.result.language ?? LANGUAGES[siteLanguage(site.published.content)].english;
    const result = await runSeoCheck(site, "schedule", language).catch(async (error) => {
      console.error(`SEO check failed for ${id}:`, error);
      await alertError("scheduled", error, `Scheduled SEO check for site ${id}`);
      return null;
    });
    if (result?.ok) ran++;
  }
  return Response.json({ ran, skipped, total: ids.length });
}
