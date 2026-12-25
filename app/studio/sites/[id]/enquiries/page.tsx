import Link from "@/components/studio/StudioLink";
import { notFound } from "next/navigation";
import { StudioHeader } from "@/components/studio/StudioHeader";
import { BusinessFrame } from "@/components/studio/BusinessFrame";
import { EnquiryAlerts } from "@/components/studio/EnquiryAlerts";
import { Icon } from "@/components/ui/Icon";
import { EnquiryActions } from "@/components/studio/EnquiryActions";
import { AddLead } from "@/components/studio/AddLead";
import { LeadControls } from "@/components/studio/LeadControls";
import { isOpen } from "@/lib/tools/leads";
import { requireUser } from "@/lib/auth";
import { getBuilder } from "@/lib/i18n/builder/server";
import { businessFacts } from "@/lib/places/facts";
import { listEnquiries, markEnquiriesRead } from "@/lib/sites/enquiries";
import { hasEnquiryForm } from "@/lib/sites/pages";
import { getOwnedSite } from "@/lib/sites/store";
import type { Metadata } from "next";
import { choosePath } from "@/lib/billing/intent";

export async function generateMetadata(): Promise<Metadata> {
  const { b } = await getBuilder();
  return { title: b.enquiries.metaTitle };
}
export const dynamic = "force-dynamic";

export default async function EnquiriesPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ show?: string }> }) {
  const { id } = await params;
  const { show } = await searchParams;
  const user = await requireUser(`/studio/sites/${id}/enquiries`);
  const site = await getOwnedSite(user.id, id);
  if (!site) notFound();
  const [place, enquiries, { b, locale }] = await Promise.all([
    businessFacts(site),
    listEnquiries(site.id),
    getBuilder(),
  ]);
  // Opening the page counts as reading them; the ones new until now stay marked for this view.
  if (enquiries.some((e) => !e.read)) await markEnquiriesRead(site.id);
  const t = b.enquiries;
  const filter = show === "open" || show === "won" || show === "lost" ? show : "all";
  const shown = enquiries.filter((e) => (filter === "all" ? true : filter === "open" ? isOpen(e.status) : e.status === filter));
  const crm = site.plan.crm;
  const base = `/studio/sites/${site.id}/enquiries`;
  const sources: Record<string, string> = { booking: t.srcBooking, manual: t.srcManual };
  const hasForm = hasEnquiryForm(site.content.code) || hasEnquiryForm(site.published?.content.code);

  return (
    <>
      <StudioHeader user={user} />
      <BusinessFrame site={site} userId={user.id}>
      <main className="st-page enq">
        <header className="enq-head">
          <div>
            <h1>
              {t.title}
              {place && <span className="enq-name"> · {place.name}</span>}
            </h1>
            <p className="st-lead">{t.lead}</p>
          </div>
          {site.plan.alerts ? (
            <EnquiryAlerts siteId={site.id} on={site.content.alerts?.enquiryEmails !== false} email={user.email} />
          ) : (
            <Link href={choosePath(site.id, { plan: "starter", interval: "monthly" })} className="enq-alerts is-locked">
              <Icon name="lock" size={16} />
              <span>
                <b>{t.emailToggle}</b>
                <small>{t.alertsLocked}</small>
              </span>
            </Link>
          )}
        </header>

        {!site.published && <p className="enq-note">{t.notLive}</p>}
        {site.published && !hasForm && <p className="enq-note">{t.noForm}</p>}

        <div className="enq-filters">
          {([["all", t.filterAll, ""], ["open", t.filterOpen, "?show=open"], ["won", t.st_won, "?show=won"], ["lost", t.st_lost, "?show=lost"]] as const).map(([key, label, query]) => (
            <Link key={key} href={`${base}${query}`} className={filter === key ? "is-on" : ""}>
              {label}
            </Link>
          ))}
          {crm ? <AddLead siteId={site.id} /> : <small className="enq-source">{t.crmLocked}</small>}
        </div>

        {shown.length === 0 ? (
          <div className="st-card enq-empty">
            <Icon name="mail" size={22} />
            <p>{t.empty}</p>
          </div>
        ) : (
          <ul className="enq-list">
            {shown.map((e) => {
              return (
                <li key={e.id} className={`st-card enq-item ${e.read ? "" : "is-new"}`}>
                  <div className="enq-item-head">
                    <p className="enq-from">
                      <b>{e.name}</b> <span>{e.contact}</span>
                    </p>
                    {!e.read && <span className="st-badge is-live">{t.isNew}</span>}
                    <time dateTime={e.createdAt.toISOString()}>
                      {e.createdAt.toLocaleString(locale, { dateStyle: "medium", timeStyle: "short" })}
                    </time>
                  </div>
                  {sources[e.source] && <p className="enq-source">{sources[e.source]}</p>}
                  <p className="enq-message">{e.message}</p>
                  <LeadControls siteId={site.id} id={e.id} status={e.status} note={e.note} canNote={crm} />
                  <p className="enq-actions">
                    <EnquiryActions contact={e.contact} name={e.name} business={place?.name ?? ""} businessPhone={place?.phone} t={t} />
                  </p>
                </li>
              );
            })}
          </ul>
        )}
      </main>
      </BusinessFrame>
    </>
  );
}
