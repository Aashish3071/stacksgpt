import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { StudioHeader } from "@/components/studio/StudioHeader";
import { requireUser } from "@/lib/auth";
import { REPORT_REASONS, type ReportReason } from "@/lib/sites/reports";
import { adminSiteUrl, isAdmin, openReports, suspendedSites, type AdminSite } from "@/lib/sites/takedown";
import { dismissAction, restoreAction, suspendAction } from "./actions";
import { SuspendForm } from "./SuspendForm";
import "./reports.css";

/** Reports and takedowns, for the accounts in ADMIN_EMAILS. English only: no customer sees it. */

export const metadata: Metadata = { title: "Reports" };
export const dynamic = "force-dynamic";

const when = (d: Date) => new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(d);

function SiteLine({ site, slug }: { site: AdminSite | null; slug: string }) {
  if (!site) return <p className="adm-site">{slug} <span className="st-badge">No such website</span></p>;
  const url = adminSiteUrl(site);
  return (
    <>
      <p className="adm-site">
        {url ? (
          <a href={url} target="_blank" rel="noreferrer">
            {slug}
          </a>
        ) : (
          slug
        )}{" "}
        <span className={`st-badge ${site.published && !site.suspendedAt ? "is-live" : ""}`}>{site.suspendedAt ? "Offline" : site.published ? "Live" : "Not published"}</span>
      </p>
      <p className="st-hint">
        {[site.customDomain, `Owner: ${site.ownerEmail}`, `Plan: ${site.plan}`].filter(Boolean).join(" · ")}
      </p>
    </>
  );
}

export default async function AdminPage() {
  const user = await requireUser("/studio/reports");
  if (!isAdmin(user)) notFound();
  const [reports, offline] = await Promise.all([openReports(), suspendedSites()]);

  return (
    <>
      <StudioHeader user={user} />
      <main className="st-wrap st-page st-narrow adm">
        <h1>Reports</h1>
        <p className="st-lead">Taking a website offline works at once, on its StacksGPT address, its own domain and the directory. You can put it back at any time.</p>

        <section className="st-card adm-card">
          <h2>Take a website offline</h2>
          <SuspendForm />
        </section>

        <h2>Open reports ({reports.length})</h2>
        {reports.length === 0 && <p className="st-hint">No open reports.</p>}
        <ul className="adm-list">
          {reports.map((r) => {
            const reason = REPORT_REASONS[r.reason as ReportReason] ?? r.reason;
            return (
              <li key={r.id} className="st-card adm-card">
                <SiteLine site={r.site} slug={r.slug} />
                <p>
                  <b>{reason}</b>
                </p>
                {r.details && <p className="adm-details">{r.details}</p>}
                <p className="st-hint">
                  {when(r.createdAt)} · {r.email ? <a href={`mailto:${r.email}`}>{r.email}</a> : "No email address given"}
                </p>
                <div className="adm-actions">
                  {r.site && !r.site.suspendedAt && (
                    <form action={suspendAction}>
                      <input type="hidden" name="site" value={r.site.id} />
                      <input type="hidden" name="reason" value={`Report: ${reason}`} />
                      <button className="st-btn st-btn-danger st-btn-sm">Take offline</button>
                    </form>
                  )}
                  <form action={dismissAction}>
                    <input type="hidden" name="report" value={r.id} />
                    <button className="st-btn st-btn-ghost st-btn-sm">Dismiss</button>
                  </form>
                </div>
              </li>
            );
          })}
        </ul>

        <h2>Offline websites ({offline.length})</h2>
        {offline.length === 0 && <p className="st-hint">None.</p>}
        <ul className="adm-list">
          {offline.map((s) => (
            <li key={s.id} className="st-card adm-card">
              <SiteLine site={s} slug={s.slug ?? s.id} />
              <p className="st-hint">
                Since {when(s.suspendedAt!)}
                {s.suspendedReason ? ` · ${s.suspendedReason}` : ""}
              </p>
              <form action={restoreAction}>
                <input type="hidden" name="site" value={s.id} />
                <button className="st-btn st-btn-ghost st-btn-sm">Put back online</button>
              </form>
            </li>
          ))}
        </ul>
      </main>
    </>
  );
}
