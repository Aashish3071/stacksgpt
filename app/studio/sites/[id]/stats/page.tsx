import Link from "@/components/studio/StudioLink";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { StudioHeader } from "@/components/studio/StudioHeader";
import { WeeklyEmailToggle } from "@/components/studio/WeeklyEmailToggle";
import { BusinessFrame } from "@/components/studio/BusinessFrame";
import { Icon } from "@/components/ui/Icon";
import { requireUser } from "@/lib/auth";
import { choosePath } from "@/lib/billing/intent";
import { getBuilder } from "@/lib/i18n/builder/server";
import { dailyFor, sumDays, type Totals } from "@/lib/sites/stats";
import { getOwnedSite } from "@/lib/sites/store";

export async function generateMetadata(): Promise<Metadata> {
  const { b } = await getBuilder();
  return { title: b.stats.metaTitle };
}
export const dynamic = "force-dynamic";

const KEYS = ["views", "calls", "directions", "whatsapp", "emails"] as const satisfies readonly (keyof Totals)[];

/** Starter and Pro: visits and taps per day on the live site, last 30 days. */
export default async function StatsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser(`/studio/sites/${id}/stats`);
  const site = await getOwnedSite(user.id, id);
  if (!site) notFound();
  const { b, locale } = await getBuilder();
  const t = b.stats;
  const days = site.plan.stats && site.published ? await dailyFor(site.id, 30) : [];
  const totals = sumDays(days);
  const top = Math.max(1, ...days.map((d) => d.views));
  const label = { views: t.visits, calls: t.calls, directions: t.directions, whatsapp: t.whatsapp, emails: t.emails };
  const day = new Intl.DateTimeFormat(locale, { day: "numeric", month: "short", timeZone: "UTC" });
  const num = new Intl.NumberFormat(locale);

  return (
    <>
      <StudioHeader user={user} />
      <BusinessFrame site={site} userId={user.id}>
      <main className="st-page st-acct st-stats">
        <h1>{t.title}</h1>
        <p className="st-lead st-dom-lead">{t.lead}</p>
        {!site.plan.stats ? (
          <div className="st-card st-dom-card">
            <p>{t.needsStarter}</p>
            <p>
              <Link className="st-btn" href={choosePath(id, { plan: "starter", interval: "monthly" })}>{b.plan.upgradeTo.replace("{plan}", "Starter")}</Link>
            </p>
          </div>
        ) : !site.published ? (
          <p className="st-card st-dom-card">{t.notLive}</p>
        ) : (
          <>
            {site.plan.weeklyEmail ? (
              <WeeklyEmailToggle siteId={site.id} on={site.content.alerts?.weeklyEmail !== false} />
            ) : (
              <Link href={choosePath(site.id, { plan: "pro", interval: "monthly" })} className="enq-alerts is-locked">
                <Icon name="lock" size={16} />
                <span>
                  <b>{b.enquiries.weeklyToggle}</b>
                  <small>{b.enquiries.weeklyLocked}</small>
                </span>
              </Link>
            )}
            <ul className="st-stats-tiles">
              {KEYS.map((k) => (
                <li key={k} className="st-card">
                  <b>{num.format(totals[k])}</b>
                  <span>{label[k]}</span>
                </li>
              ))}
            </ul>
            <figure className="st-card st-stats-chart">
              <figcaption>{t.chartLabel}</figcaption>
              <ol>
                {days.map((d) => (
                  <li key={d.day} title={`${day.format(new Date(`${d.day}T00:00:00Z`))}: ${num.format(d.views)}`}>
                    <span style={{ height: `${Math.round((d.views / top) * 100)}%` }} />
                  </li>
                ))}
              </ol>
              <p className="st-stats-axis">
                <span>{days[0] && day.format(new Date(`${days[0].day}T00:00:00Z`))}</span>
                <span>{days.at(-1) && day.format(new Date(`${days.at(-1)!.day}T00:00:00Z`))}</span>
              </p>
            </figure>
          </>
        )}
      </main>
      </BusinessFrame>
    </>
  );
}
