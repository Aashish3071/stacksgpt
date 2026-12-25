import Link from "@/components/studio/StudioLink";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { StudioHeader } from "@/components/studio/StudioHeader";
import { BusinessFrame } from "@/components/studio/BusinessFrame";
import { RunSeoCheck, SeoSearches } from "@/components/studio/SeoControls";
import { Icon } from "@/components/ui/Icon";
import { requireUser } from "@/lib/auth";
import { getBuilder } from "@/lib/i18n/builder/server";
import { nextCheck } from "@/lib/seo-check/core";
import { seoBasics } from "@/lib/seo-check/run";
import { serpEnabled } from "@/lib/seo-check/serp";
import { getSeoSearches, listSeoReports } from "@/lib/seo-check/store";
import { getOwnedSite } from "@/lib/sites/store";
import { choosePath } from "@/lib/billing/intent";

export const dynamic = "force-dynamic";
// A check (read the site, Google positions, the AI's review) runs in the button's server action.
// Slow AI replies can take a minute each, so leave room for the report to be saved.
export const maxDuration = 300;

export async function generateMetadata(): Promise<Metadata> {
  const { b } = await getBuilder();
  return { title: b.seo.metaTitle };
}

/** The SEO check: the latest report, what to do first, Google positions, and the searches to track. */
export default async function SeoPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser(`/studio/sites/${id}/seo`);
  const site = await getOwnedSite(user.id, id);
  if (!site) notFound();
  const [{ b, locale }, reports, saved] = await Promise.all([
    getBuilder(),
    listSeoReports(site.id, 12).catch(() => []),
    site.published ? getSeoSearches(site.id).catch(() => null) : null,
  ]);
  const t = b.seo;
  const report = reports[0];
  // Searches are made once (by the AI, else from the trade and town), then the owner edits them.
  const searches = site.published ? (saved?.length ? saved : (await seoBasics(site).catch(() => null))?.searches ?? report?.searches ?? []) : [];
  const { allowed, due } = nextCheck(site.plan.seoCheck, report?.createdAt ?? null);
  const date = (d: Date) => d.toLocaleDateString(locale, { day: "numeric", month: "long", year: "numeric" });
  const r = report?.result;

  return (
    <>
      <StudioHeader user={user} />
      <BusinessFrame site={site} userId={user.id}>
        <main className="st-page enq seo-page">
          <header className="enq-head">
            <div>
              <h1>{t.title}</h1>
              <p className="st-lead">{t.lead}</p>
            </div>
          </header>

          {!site.published ? (
            <p className="enq-note">{t.notLive}</p>
          ) : (
            <section className="st-card seo-top">
              {report ? (
                <div className="seo-score">
                  <span className={`seo-ring ${report.score >= 80 ? "is-good" : report.score >= 55 ? "is-ok" : "is-bad"}`} style={{ ["--p" as string]: `${report.score}` }}>
                    <b>{report.score}</b>
                  </span>
                  <div>
                    <p className="seo-score-label">{t.scoreOf.replace("{n}", String(report.score))}</p>
                    <p className="st-note">{t.pagesRead.replace("{n}", String(r!.pages.length)).replace("{date}", date(report.createdAt))}</p>
                  </div>
                </div>
              ) : null}
              <div className="seo-when">
                {allowed ? (
                  <RunSeoCheck siteId={site.id} lastReport={report?.id ?? null} label={t.run} />
                ) : site.plan.seoCheck === "once" ? (
                  <Link href={choosePath(site.id, { plan: "starter", interval: "monthly" })} className="enq-alerts is-locked">
                    <Icon name="lock" size={16} />
                    <span>
                      <b>{t.freeUsed}</b>
                      <small>{t.upgrade}</small>
                    </span>
                  </Link>
                ) : (
                  due && (
                    <p className="st-note">
                      {t.nextOn.replace("{date}", date(due))} {t.nextAuto}
                    </p>
                  )
                )}
              </div>
            </section>
          )}

          {r?.review && (
            <section className="st-card seo-block">
              <h2>{t.summaryTitle}</h2>
              <p>{r.review.summary}</p>
              {r.review.actions.length > 0 && (
                <>
                  <h3>{t.actionsTitle}</h3>
                  <ol className="seo-actions">
                    {r.review.actions.map((a, i) => (
                      <li key={i}>
                        <span className={`seo-pri is-${a.priority}`}>{t[a.priority]}</span>
                        <b>{a.title}</b>
                        <p>{a.why}</p>
                        <p className="seo-how">{a.how}</p>
                      </li>
                    ))}
                  </ol>
                </>
              )}
            </section>
          )}

          {site.published && (
            <section className="st-card seo-block">
              <h2>{t.positionsTitle}</h2>
              {r?.rankings?.length ? (
                <ul className="seo-ranks">
                  {r.rankings.map((k) => {
                    const note = r.review?.searches.find((s) => s.q.toLowerCase() === k.q.toLowerCase())?.note;
                    return (
                      <li key={k.q}>
                        <p className="seo-q">“{k.q}”</p>
                        <p className="seo-pos">
                          <span>
                            {t.maps}: <b>{k.maps ? `#${k.maps}` : t.notFound}</b>
                          </span>
                          <span>
                            {t.web}: <b>{k.web ? `#${k.web}` : t.notFound}</b>
                          </span>
                        </p>
                        {k.above.length > 0 && <p className="st-note">{t.aboveYou.replace("{names}", k.above.map((a) => a.title + (a.reviews ? ` (${a.rating ?? "–"}★, ${a.reviews})` : "")).join(", "))}</p>}
                        {note && <p className="seo-note">{note}</p>}
                      </li>
                    );
                  })}
                </ul>
              ) : (
                !serpEnabled() && <p className="st-note">{t.noSerp}</p>
              )}
              <h3>{t.searchesTitle}</h3>
              <p className="st-note">{t.searchesLead}</p>
              <SeoSearches siteId={site.id} initial={searches} />
            </section>
          )}

          {r && (
            <section className="st-card seo-block">
              <h2>{t.issuesTitle}</h2>
              {r.issues.length === 0 ? (
                <p className="seo-ok">
                  <Icon name="check" size={16} /> {t.allGood}
                </p>
              ) : (
                <ul className="seo-issues">
                  {r.issues.map((i) => (
                    <li key={i.code} className={`is-${i.severity}`}>
                      <b>{t.issues[i.code].title}</b>
                      <p>{t.issues[i.code].fix}</p>
                      {i.pages.length > 0 && <p className="st-note">{t.pages.replace("{pages}", i.pages.join(", "))}</p>}
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )}

          {reports.length > 1 && (
            <section className="st-card seo-block">
              <h2>{t.history}</h2>
              <ul className="seo-history">
                {reports.slice(1).map((x) => (
                  <li key={x.id}>
                    <span>{date(x.createdAt)}</span>
                    <b>{t.scoreOf.replace("{n}", String(x.score))}</b>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </main>
      </BusinessFrame>
    </>
  );
}
