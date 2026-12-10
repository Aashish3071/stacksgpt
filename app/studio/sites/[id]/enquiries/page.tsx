import Link from "next/link";
import { notFound } from "next/navigation";
import { StudioHeader } from "@/components/studio/StudioHeader";
import { EnquiryAlerts } from "@/components/studio/EnquiryAlerts";
import { Icon, WhatsAppIcon } from "@/components/ui/Icon";
import { requireUser } from "@/lib/auth";
import { getBuilder } from "@/lib/i18n/builder/server";
import { getPlace } from "@/lib/places/client";
import { listEnquiries, markEnquiriesRead } from "@/lib/sites/enquiries";
import { siteLanguage } from "@/lib/sites/languages";
import { getOwnedSite } from "@/lib/sites/store";
import { whatsappNumber } from "@/lib/sites/live";
import type { Metadata } from "next";

export async function generateMetadata(): Promise<Metadata> {
  const { b } = await getBuilder();
  return { title: b.enquiries.metaTitle };
}
export const dynamic = "force-dynamic";

const digits = (s: string) => s.replace(/[^\d+]/g, "");

export default async function EnquiriesPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser(`/studio/sites/${id}/enquiries`);
  const site = await getOwnedSite(user.id, id);
  if (!site) notFound();
  const [place, enquiries, { b, locale }] = await Promise.all([
    getPlace(site.placeId, siteLanguage(site.content)).catch(() => null),
    listEnquiries(site.id),
    getBuilder(),
  ]);
  // Opening the page counts as reading them; the ones new until now stay marked for this view.
  if (enquiries.some((e) => !e.read)) await markEnquiriesRead(site.id);
  const t = b.enquiries;
  const hasForm = Boolean(site.content.code?.html.includes("<sg-enquiry")) || Boolean(site.published?.content.code?.html.includes("<sg-enquiry"));

  return (
    <>
      <StudioHeader user={user} />
      <main className="st-wrap st-page enq">
        <Link href="/studio" className="enq-back">
          <Icon name="arrowLeft" size={16} /> {t.back}
        </Link>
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
            <Link href={`/studio/sites/${site.id}/plan`} className="enq-alerts is-locked">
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

        {enquiries.length === 0 ? (
          <div className="st-card enq-empty">
            <Icon name="mail" size={22} />
            <p>{t.empty}</p>
          </div>
        ) : (
          <ul className="enq-list">
            {enquiries.map((e) => {
              const isEmail = /@/.test(e.contact);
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
                  <p className="enq-message">{e.message}</p>
                  <p className="enq-actions">
                    {isEmail ? (
                      <a className="st-btn st-btn-sm" href={`mailto:${e.contact}?subject=${encodeURIComponent(place?.name ?? "")}`}>
                        <Icon name="mail" size={15} /> {t.reply}
                      </a>
                    ) : (
                      <>
                        {/* A phone number: one tap to WhatsApp, with the first line already written. */}
                        {whatsappNumber(e.contact, place?.phone) && (
                          <a
                            className="st-btn st-btn-sm enq-whatsapp"
                            href={`https://wa.me/${whatsappNumber(e.contact, place?.phone)}?text=${encodeURIComponent(
                              t.whatsappHello.replace("{name}", e.name).replace("{business}", place?.name ?? ""),
                            )}`}
                            target="_blank"
                            rel="noreferrer"
                          >
                            <WhatsAppIcon size={15} /> {t.whatsapp}
                          </a>
                        )}
                        <a className="st-btn st-btn-sm st-btn-ghost" href={`tel:${digits(e.contact)}`}>
                          <Icon name="call" size={15} /> {t.call}
                        </a>
                      </>
                    )}
                  </p>
                </li>
              );
            })}
          </ul>
        )}
      </main>
    </>
  );
}
