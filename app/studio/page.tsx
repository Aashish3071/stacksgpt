import Link from "next/link";
import { SiteView } from "@/components/site/SiteView";
import { StudioHeader } from "@/components/studio/StudioHeader";
import { Icon } from "@/components/ui/Icon";
import { requireUser } from "@/lib/auth";
import { getPlace } from "@/lib/places/client";
import { siteLanguage } from "@/lib/sites/languages";
import { siteAddressLabel } from "@/lib/sites/address";
import { CATEGORIES } from "@/lib/sites/categories";
import { listSites } from "@/lib/sites/store";
import { EMPTY_TOTALS, totalsFor, type Totals } from "@/lib/sites/stats";

export const metadata = { title: "Your websites" };
export const dynamic = "force-dynamic";

function edited(date: Date): string {
  const minutes = Math.round((Date.now() - date.getTime()) / 60000);
  if (minutes < 1) return "Edited just now";
  if (minutes < 60) return `Edited ${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `Edited ${hours} hr ago`;
  return `Edited ${new Intl.DateTimeFormat("en", { day: "numeric", month: "short", timeZone: "UTC" }).format(date)}`;
}

function plural(n: number, one: string, many: string): string {
  return `${n.toLocaleString("en")} ${n === 1 ? one : many}`;
}

/** Last 30 days of visits and taps on a live site. */
function StatLine({ totals }: { totals: Totals }) {
  const parts = [
    plural(totals.views, "visit", "visits"),
    plural(totals.calls, "call tap", "call taps"),
    plural(totals.directions, "directions tap", "directions taps"),
  ];
  if (totals.whatsapp) parts.push(plural(totals.whatsapp, "WhatsApp tap", "WhatsApp taps"));
  if (totals.emails) parts.push(plural(totals.emails, "email tap", "email taps"));
  return (
    <p className="st-site-stats" title="Counted without cookies. Visits from search engines and link previews are left out.">
      <span>Last 30 days</span> {parts.join(" · ")}
    </p>
  );
}

function PasteBox({ first = false }: { first?: boolean }) {
  return (
    <form action="/studio/new" method="get" className="st-card st-prompt">
      <label htmlFor="q" className="st-prompt-label">
        {first ? "Start with your Google listing" : "Find your business"}
      </label>
      <p className="st-prompt-sub">Paste your Google Maps link, or type the business name and area.</p>
      <div className="st-prompt-row">
        <input id="q" name="q" type="text" required autoComplete="off" maxLength={2000} placeholder="Google Maps link or business name and city" />
        <button className="st-btn">
          Find my business
          <Icon name="arrowRight" size={16} />
        </button>
      </div>
    </form>
  );
}

export default async function Dashboard({ searchParams }: { searchParams: Promise<{ filter?: string }> }) {
  const { filter } = await searchParams;
  const activeFilter = filter === "live" || filter === "unpublished" ? filter : "all";
  const user = await requireUser();
  const sites = await listSites(user.id);
  // Names and photos are read live from Google; they are not stored.
  const places = await Promise.all(sites.map((s) => getPlace(s.placeId, siteLanguage(s.content)).catch(() => null)));
  const liveCount = sites.filter((site) => site.published).length;
  const stats = await totalsFor(sites.filter((site) => site.published).map((site) => site.id));

  if (sites.length === 0) {
    return (
      <>
        <StudioHeader user={user} />
        <main className="st-wrap st-page">
          <section className="st-empty">
            <h1>Which business is yours?</h1>
            <p className="st-lead">
              Start with your Google Maps listing. Your website stays private until you publish.
            </p>
            <PasteBox first />
            <ol className="st-empty-steps">
              <li>
                <b>Find your listing</b>
                Paste the link from Google Maps, or search by name.
              </li>
              <li>
                <b>Preview your website</b>
                Check your hours, photos and reviews.
              </li>
              <li>
                <b>Ask for changes</b>
                Edit in your own words, then publish when you’re ready.
              </li>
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
            <h1>Which business are you building for?</h1>
            <p>Start with a Google listing. Make the website yours.</p>
          </div>
          <PasteBox />
        </div>

        <div className="st-library-head">
          <h2 className="st-section-title">Your websites</h2>
          <nav className="st-filters" aria-label="Filter websites">
            {([
              ["all", "All", sites.length],
              ["unpublished", "Unpublished", sites.length - liveCount],
              ["live", "Live", liveCount],
            ] as const).map(([value, label, count]) => (
              <Link key={value} href={value === "all" ? "/studio" : `/studio?filter=${value}`} aria-current={activeFilter === value ? "page" : undefined}>
                {label} <span>{count}</span>
              </Link>
            ))}
          </nav>
        </div>
        {((activeFilter === "live" && liveCount === 0) || (activeFilter === "unpublished" && liveCount === sites.length)) && (
          <p className="st-filter-empty">No {activeFilter} websites yet.</p>
        )}
        <ul className="st-sites">
          {sites.map((s, i) => {
            if (activeFilter === "live" && !s.published || activeFilter === "unpublished" && s.published) return null;
            const place = places[i];
            const name = place?.name ?? "Your website";
            return (
              <li key={s.id} className="st-site">
                <Link href={`/studio/sites/${s.id}`} className="st-site-link" aria-label={`Edit ${name}`} />
                <div className="st-site-thumb" aria-hidden>
                  {!place && <span className="st-thumb-missing">Preview unavailable</span>}
                  {place && (
                    <div className="st-site-thumb-in" inert>
                      <SiteView place={place} content={s.content} category={s.category} />
                    </div>
                  )}
                </div>
                <div className="st-site-body">
                  <p className="st-site-name">{name}</p>
                  <p className="st-site-kind">{CATEGORIES[s.category].label}</p>
                  <p className="st-site-meta">
                    {s.published ? (
                      <span className="st-badge is-live">
                        <span className="st-dot" />
                        Live
                      </span>
                    ) : (
                      <span className="st-badge">Unpublished</span>
                    )}
                    <span>{edited(s.updatedAt)}</span>
                  </p>
                  {s.published && s.slug && <p className="st-site-address">{siteAddressLabel(s.slug)}</p>}
                  {s.published && <StatLine totals={stats.get(s.id) ?? EMPTY_TOTALS} />}
                </div>
              </li>
            );
          })}
        </ul>
      </main>
    </>
  );
}
