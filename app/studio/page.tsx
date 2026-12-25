import Link from "@/components/studio/StudioLink";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { CodeFrame } from "@/components/site/CodeFrame";
import { SiteView } from "@/components/site/SiteView";
import { StudioHeader } from "@/components/studio/StudioHeader";
import { Icon } from "@/components/ui/Icon";
import { appPath, isAppHost } from "@/lib/app-host";
import { requireUser } from "@/lib/auth";
import { getPlace } from "@/lib/places/client";
import { missing } from "@/lib/missing";
import type { Place } from "@/lib/places/types";
import { siteLanguage } from "@/lib/sites/languages";
import { siteAddress, siteAddressLabel } from "@/lib/sites/address";
import { SiteMenu } from "@/components/studio/SiteMenu";
import { creditsUsedFor, listSites, type SiteRecord } from "@/lib/sites/store";
import { EMPTY_TOTALS, totalsFor, type Totals } from "@/lib/sites/stats";
import { unreadCounts } from "@/lib/sites/enquiries";
import type { Metadata } from "next";
import type { Builder } from "@/lib/i18n/builder";
import { getBuilder } from "@/lib/i18n/builder/server";
import { choosePath } from "@/lib/billing/intent";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const { b } = await getBuilder();
  return { title: b.dashboard.metaTitle };
}

type T = Builder["dashboard"];
type Count = (n: number, forms: Record<string, string>) => string;

function edited(date: Date, t: T, locale: string): string {
  const minutes = Math.round((Date.now() - date.getTime()) / 60000);
  if (minutes < 1) return t.editedNow;
  if (minutes < 60) return t.editedMinutes.replace("{n}", String(minutes));
  const hours = Math.round(minutes / 60);
  if (hours < 24) return t.editedHours.replace("{n}", String(hours));
  return t.editedOn.replace("{date}", new Intl.DateTimeFormat(locale, { day: "numeric", month: "short", timeZone: "UTC" }).format(date));
}

/** Last 30 days of visits and taps on a live site. */
function StatLine({ totals, t, count }: { totals: Totals; t: T; count: Count }) {
  const parts = [count(totals.views, t.visits), count(totals.calls, t.callTaps), count(totals.directions, t.directionsTaps)];
  if (totals.whatsapp) parts.push(count(totals.whatsapp, t.whatsappTaps));
  if (totals.emails) parts.push(count(totals.emails, t.emailTaps));
  return (
    <p className="st-site-stats" title={t.statsNote}>
      <span>{t.last30}</span> {parts.join(" · ")}
    </p>
  );
}

function PasteBox({ first = false, t }: { first?: boolean; t: T }) {
  return (
    <form action="/studio/new" method="get" className="st-card st-prompt">
      <label htmlFor="q" className="st-prompt-label">
        {first ? t.startWithListing : t.findBusiness}
      </label>
      <p className="st-prompt-sub">{t.pasteSub}</p>
      <div className="st-prompt-row">
        <input id="q" name="q" type="text" required autoComplete="off" maxLength={2000} placeholder={t.pastePlaceholder} />
        <button className="st-btn">
          {t.findButton}
          <Icon name="arrowRight" size={16} />
        </button>
      </div>
    </form>
  );
}

type CardProps = { site: SiteRecord; live: Promise<Place | null>; totals: Totals; unread: number; credits?: { used: number; period: { limit: number } } };

/** One website on the dashboard. Waits for its live listing (name and photos). */
async function SiteCard({ site: s, live, totals, unread, credits }: CardProps) {
  const [place, { locale, b, base, count }] = await Promise.all([live, getBuilder()]);
  const t = b.dashboard;
  const label = s.content.label || null;
  const name = label ?? place?.name ?? t.untitled;
  return (
    <li className="st-site">
      <Link href={`/studio/sites/${s.id}/home`} className="st-site-link" aria-label={t.editSite.replace("{name}", name)} />
      <SiteMenu
        siteId={s.id}
        name={name}
        label={label}
        published={Boolean(s.published)}
        liveUrl={s.published && s.slug ? siteAddress(s.slug) : null}
        addressLabel={s.slug ? siteAddressLabel(s.slug) : null}
      />
      <div className="st-site-thumb" aria-hidden>
        {!place && <span className="st-thumb-missing">{t.previewUnavailable}</span>}
        {place && (
          <div className="st-site-thumb-in" inert>
            {s.content.code ? (
              <CodeFrame className="st-thumb-frame" place={place} content={s.content} title={name} />
            ) : (
              <SiteView place={place} content={s.content} category={s.category} />
            )}
          </div>
        )}
      </div>
      <div className="st-site-body">
        <p className="st-site-name">{name}</p>
        <p className="st-site-kind">
          {base.categories[s.category].label}
          {label && place?.name && label !== place.name ? ` · ${place.name}` : ""}
        </p>
        <p className="st-site-meta">
          {s.published ? (
            <span className="st-badge is-live">
              <span className="st-dot" />
              {t.live}
            </span>
          ) : (
            <span className="st-badge">{t.unpublished}</span>
          )}
          <span>{edited(s.updatedAt, t, locale)}</span>
        </p>
        {s.published && s.slug && <p className="st-site-address">{siteAddressLabel(s.slug)}</p>}
        {s.published &&
          (s.plan.stats ? (
            <Link href={`/studio/sites/${s.id}/stats`} className="st-site-statlink">
              <StatLine totals={totals} t={t} count={count} />
            </Link>
          ) : (
            <Link href={choosePath(s.id, { plan: "starter", interval: "monthly" })} className="st-site-statlink is-locked">
              <Icon name="lock" size={13} />
              {b.plan.statsLocked}
            </Link>
          ))}
        <Link href={`/studio/sites/${s.id}/plan`} className="st-site-plan">
          <span className={`st-plan-chip is-${s.plan.id}`}>{s.plan.name}</span>
          {b.plan.editsLeft
            .replace("{left}", String(Math.max(0, (credits?.period.limit ?? s.plan.editsPerMonth) - (credits?.used ?? 0))))
            .replace("{limit}", String(credits?.period.limit ?? s.plan.editsPerMonth))}
        </Link>
        {(s.published || unread) && (
          <Link href={`/studio/sites/${s.id}/enquiries`} className={`st-site-enquiries ${unread ? "is-new" : ""}`}>
            <Icon name="mail" size={14} />
            {unread ? count(unread, b.enquiries.newCount) : b.enquiries.view}
          </Link>
        )}
      </div>
    </li>
  );
}

export default async function Dashboard({ searchParams }: { searchParams: Promise<{ filter?: string; list?: string }> }) {
  const { filter, list } = await searchParams;
  const activeFilter = filter === "live" || filter === "unpublished" ? filter : "all";
  const user = await requireUser();
  const sites = await listSites(user.id);
  // One business: the owner's home is that business, not a list of one card.
  // ?list=1 is the "All websites" link from that home, so it does not lead straight back.
  if (sites.length === 1 && activeFilter === "all" && !list) {
    redirect(appPath(`/studio/sites/${sites[0].id}/home`, isAppHost((await headers()).get("host") ?? "")));
  }
  // Names and photos are read live from Google; they are not stored. Each card streams in when
  // Google answers for it, so the page never waits, and after 4 seconds it shows without them.
  const places = sites.map((s) =>
    Promise.race([
      getPlace(s.placeId, siteLanguage(s.content)).catch(() => null),
      new Promise<null>((resolve) => setTimeout(() => resolve(null), 4_000)),
    ]),
  );
  const liveCount = sites.filter((site) => site.published).length;
  const [stats, unread, edits] = await Promise.all([
    // Visitor stats are a Starter and Pro feature.
    totalsFor(sites.filter((site) => site.published && site.plan.stats).map((site) => site.id)).catch(missing("visit totals")),
    // Side numbers: if one cannot be read, the page still opens without it.
    unreadCounts(sites.map((site) => site.id)).catch(missing("unread counts")),
    creditsUsedFor(sites),
  ]);
  const { b } = await getBuilder();
  const t = b.dashboard;

  if (sites.length === 0) {
    return (
      <>
        <StudioHeader user={user} />
        <main className="st-wrap st-page">
          <section className="st-empty">
            <h1>{t.emptyTitle}</h1>
            <p className="st-lead">{t.emptyLead}</p>
            <PasteBox first t={t} />
            <ol className="st-empty-steps">
              {t.emptySteps.map((step) => (
                <li key={step.title}>
                  <b>{step.title}</b>
                  {step.text}
                </li>
              ))}
            </ol>
          </section>
        </main>
      </>
    );
  }

  return (
    <>
      <StudioHeader user={user} />
      <main className="st-wrap st-page">
        <div className="st-overview">
          <div className="st-overview-copy">
            <h1>{t.overviewTitle}</h1>
            <p>{t.overviewText}</p>
          </div>
          <PasteBox t={t} />
        </div>

        <div className="st-library-head">
          <h2 className="st-section-title">{t.yourWebsites}</h2>
          <nav className="st-filters" aria-label={t.filterLabel}>
            {([
              ["all", t.filterAll, sites.length],
              ["unpublished", t.filterUnpublished, sites.length - liveCount],
              ["live", t.filterLive, liveCount],
            ] as const).map(([value, label, count]) => (
              <Link key={value} href={value === "all" ? "/studio" : `/studio?filter=${value}`} aria-current={activeFilter === value ? "page" : undefined}>
                {label} <span>{count}</span>
              </Link>
            ))}
          </nav>
        </div>
        {((activeFilter === "live" && liveCount === 0) || (activeFilter === "unpublished" && liveCount === sites.length)) && (
          <p className="st-filter-empty">{activeFilter === "live" ? t.noLive : t.noUnpublished}</p>
        )}
        <ul className="st-sites">
          {sites.map((s, i) => {
            if (activeFilter === "live" && !s.published || activeFilter === "unpublished" && s.published) return null;
            return (
              <Suspense key={s.id} fallback={<li className="st-site st-skel-card" aria-hidden />}>
                <SiteCard
                  site={s}
                  live={places[i]}
                  totals={stats.get(s.id) ?? EMPTY_TOTALS}
                  unread={unread.get(s.id) ?? 0}
                  credits={edits.get(s.id)}
                />
              </Suspense>
            );
          })}
        </ul>
      </main>
    </>
  );
}
