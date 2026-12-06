import Link from "next/link";
import { SiteView } from "@/components/site/SiteView";
import { StudioHeader } from "@/components/studio/StudioHeader";
import { Icon } from "@/components/ui/Icon";
import { requireUser } from "@/lib/auth";
import { getPlace } from "@/lib/places/client";
import { siteAddressLabel } from "@/lib/sites/address";
import { CATEGORIES } from "@/lib/sites/categories";
import { listSites } from "@/lib/sites/store";

export const metadata = { title: "Your websites" };
export const dynamic = "force-dynamic";

function edited(date: Date): string {
  const minutes = Math.round((Date.now() - date.getTime()) / 60000);
  if (minutes < 1) return "Edited just now";
  if (minutes < 60) return `Edited ${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `Edited ${hours} hr ago`;
  return `Edited ${new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", timeZone: "Asia/Kolkata" }).format(date)}`;
}

function PasteBox({ first = false }: { first?: boolean }) {
  return (
    <form action="/studio/new" method="get" className="st-card st-prompt">
      <label htmlFor="q" className="st-prompt-label">
        {first ? "Start with your Google listing" : "New website"}
      </label>
      <p className="st-prompt-sub">Paste your Google Maps link, or type the business name and area.</p>
      <div className="st-prompt-row">
        <input id="q" name="q" type="text" required autoComplete="off" placeholder="maps.app.goo.gl/… or Smile Studio Dental, Andheri" />
        <button className="st-btn">
          Build website
          <Icon name="arrowRight" size={16} />
        </button>
      </div>
    </form>
  );
}

export default async function Dashboard() {
  const user = await requireUser();
  const sites = await listSites(user.id);
  // Names and photos are read live from Google; they are not stored.
  const places = await Promise.all(sites.map((s) => getPlace(s.placeId).catch(() => null)));
  const firstName = user.name.split(" ")[0];

  if (sites.length === 0) {
    return (
      <>
        <StudioHeader user={user} />
        <main className="st-wrap st-page">
          <section className="st-empty">
            <h1>Let&apos;s build your website</h1>
            <p className="st-lead">
              We read your Google listing, write a first draft, and you change anything by simply asking.
            </p>
            <PasteBox first />
            <ol className="st-empty-steps">
              <li>
                <b>Find your listing</b>
                Paste the link from Google Maps, or search by name.
              </li>
              <li>
                <b>Review the draft</b>
                Your timings, photos and reviews are already in.
              </li>
              <li>
                <b>Ask for changes</b>
                Then put it online with your own web address.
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
        <div className="st-page-head">
          <div>
            <h1>Welcome back, {firstName}</h1>
            <p>
              {sites.length} {sites.length === 1 ? "website" : "websites"}
              {sites.some((s) => s.published) ? `, ${sites.filter((s) => s.published).length} live` : ""}
            </p>
          </div>
        </div>

        <PasteBox />

        <h2 className="st-section-title">Your websites</h2>
        <ul className="st-sites">
          {sites.map((s, i) => {
            const place = places[i];
            const name = place?.name ?? "Your website";
            return (
              <li key={s.id} className="st-site">
                <Link href={`/studio/sites/${s.id}`} className="st-site-link" aria-label={`Edit ${name}`} />
                <div className="st-site-thumb" aria-hidden>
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
                      <span className="st-badge">Draft</span>
                    )}
                    <span>{edited(s.updatedAt)}</span>
                  </p>
                  {s.published && s.slug && <p className="st-site-address">{siteAddressLabel(s.slug)}</p>}
                </div>
              </li>
            );
          })}
        </ul>
      </main>
    </>
  );
}
