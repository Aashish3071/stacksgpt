/* eslint-disable @next/next/no-img-element -- listing photos come from our proxy */
import Link from "next/link";
import { StudioHeader } from "@/components/studio/StudioHeader";
import { requireUser } from "@/lib/auth";
import { getPlace } from "@/lib/places/client";
import { CATEGORIES } from "@/lib/sites/categories";
import { siteAddressLabel } from "@/lib/sites/address";
import { PALETTES } from "@/lib/sites/content";
import { listSites } from "@/lib/sites/store";

export const metadata = { title: "Your websites" };
export const dynamic = "force-dynamic";

function PasteBox({ big = false }: { big?: boolean }) {
  return (
    <form
      action="/studio/new"
      method="get"
      className={`st-prompt ${big ? "is-big" : ""}`}
    >
      <label htmlFor="q" className="st-prompt-label">
        {big
          ? "Paste your Google Maps link to begin"
          : "Make a website for another business"}
      </label>
      <div className="st-prompt-row">
        <input
          id="q"
          name="q"
          type="text"
          required
          autoComplete="off"
          placeholder="maps.app.goo.gl/… or your business name and area"
        />
        <button className="st-btn">Build my website</button>
      </div>
    </form>
  );
}

function when(date: Date): string {
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
    timeZone: "Asia/Kolkata",
  }).format(date);
}

export default async function Dashboard() {
  const user = await requireUser();
  const sites = await listSites(user.id);
  // Names and photos are read live from Google; they are not stored.
  const places = await Promise.all(
    sites.map((s) => getPlace(s.placeId).catch(() => null)),
  );

  return (
    <>
      <StudioHeader user={user} />
      <main className="st-wrap st-page">
        <div className="st-page-head">
          <div>
            <p className="st-eyebrow">Your websites</p>
            <h1>
              {sites.length
                ? `Welcome back, ${user.name.split(" ")[0]}`
                : "Let's build your website"}
            </h1>
          </div>
        </div>

        {sites.length === 0 ? (
          <section className="st-empty">
            <div className="st-empty-steps">
              <div>
                <span className="st-step-num">1</span>
                <p>
                  <b>Paste your Google Maps link</b>
                  <br />
                  or type your business name
                </p>
              </div>
              <div>
                <span className="st-step-num">2</span>
                <p>
                  <b>Choose your kind of business</b>
                  <br />
                  so the design suits it
                </p>
              </div>
              <div>
                <span className="st-step-num">3</span>
                <p>
                  <b>Ask for changes in your own words</b>
                  <br />
                  then put it online in one click
                </p>
              </div>
            </div>
            <PasteBox big />
          </section>
        ) : (
          <>
            <PasteBox />
            <ul className="st-sites">
              {sites.map((s, i) => {
                const place = places[i];
                const palette = PALETTES[s.content.theme.palette];
                return (
                  <li key={s.id}>
                    <Link href={`/studio/sites/${s.id}`} className="st-site">
                      <div
                        className="st-site-thumb"
                        style={{ background: palette.soft }}
                      >
                        {place?.photos[0] ? (
                          <img src={place.photos[0].url} alt="" />
                        ) : null}
                        <span
                          className="st-site-swatch"
                          style={{ background: palette.primary }}
                        />
                      </div>
                      <div className="st-site-body">
                        <p className="st-site-name">
                          {place?.name ?? "Your website"}
                        </p>
                        <p className="st-site-meta">
                          {CATEGORIES[s.category].label}
                        </p>
                        <p className="st-site-meta">
                          {s.published ? (
                            <span className="st-badge is-live">Live</span>
                          ) : (
                            <span className="st-badge">Draft</span>
                          )}{" "}
                          Edited {when(s.updatedAt)}
                        </p>
                        {s.published && s.slug && (
                          <p className="st-site-address">
                            {siteAddressLabel(s.slug)}
                          </p>
                        )}
                      </div>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </main>
    </>
  );
}
