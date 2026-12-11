import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { StudioHeader } from "@/components/studio/StudioHeader";
import { BusinessFrame } from "@/components/studio/BusinessFrame";
import { BookingSetupForm, CancelBooking } from "@/components/studio/BookingSetupForm";
import { EnquiryActions } from "@/components/studio/EnquiryActions";
import { Icon } from "@/components/ui/Icon";
import { requireUser } from "@/lib/auth";
import { getBuilder } from "@/lib/i18n/builder/server";
import { getPlace } from "@/lib/places/client";
import { siteLanguage } from "@/lib/sites/languages";
import { publicUrl } from "@/lib/sites/published";
import { getOwnedSite } from "@/lib/sites/store";
import { BookingSetupSchema, defaultSetup, formatWhen } from "@/lib/tools/booking";
import { getBookingSetup, listBookings, pastBookings, type BookingRecord } from "@/lib/tools/store";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const { b } = await getBuilder();
  return { title: b.bookings.metaTitle };
}

/** Online booking (Starter and Pro): the setup, then the bookings coming up and the last few. */
export default async function BookingsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser(`/studio/sites/${id}/bookings`);
  const site = await getOwnedSite(user.id, id);
  if (!site) notFound();
  const now = new Date();
  const [place, { b, locale }, saved, upcoming, past] = await Promise.all([
    getPlace(site.placeId, siteLanguage(site.content)).catch(() => null),
    getBuilder(),
    site.plan.bookings ? getBookingSetup(site.id).catch(() => null) : Promise.resolve(null),
    site.plan.bookings ? listBookings(site.id, now, 100).catch(() => []) : Promise.resolve([]),
    site.plan.bookings ? pastBookings(site.id, now, 10).catch(() => []) : Promise.resolve([]),
  ]);
  const t = b.bookings;
  const te = b.enquiries;

  // A first setup: the services the website already lists, weekdays 9 to 5, in the listing's time zone.
  const names = site.content.services.items.map((s) => s.name.trim()).filter(Boolean).slice(0, 6);
  const start = defaultSetup(place?.timeZone, names[0] || t.serviceName);
  const initial =
    saved ??
    BookingSetupSchema.parse({ ...start, services: names.length ? names.map((name, i) => ({ id: `s${i + 1}`, name: name.slice(0, 80), minutes: 60 })) : start.services });
  const live = site.published && site.slug ? publicUrl({ slug: site.slug, domain: site.customDomainVerified && site.plan.customDomain ? site.customDomain : null }) : null;

  const row = (bk: BookingRecord, cancelable: boolean) => (
    <li key={bk.id} className={`st-card enq-item bk-item${bk.status === "cancelled" ? " is-cancelled" : ""}`}>
      <div className="enq-item-head">
        <p className="enq-from">
          <b>{formatWhen(bk.startsAt, initial.timeZone, locale)}</b> <span>{bk.service}</span>
        </p>
        {bk.status === "cancelled" && <span className="st-badge">{t.cancelled}</span>}
      </div>
      <p className="enq-message">
        <b>{bk.name}</b> · {bk.contact}
        {bk.note ? `\n${bk.note}` : ""}
      </p>
      <p className="enq-actions">
        <EnquiryActions contact={bk.contact} name={bk.name} business={place?.name ?? ""} businessPhone={place?.phone} t={te} />
        {cancelable && bk.status === "confirmed" && <CancelBooking siteId={site.id} bookingId={bk.id} label={t.cancel} />}
      </p>
    </li>
  );

  return (
    <>
      <StudioHeader user={user} />
      <BusinessFrame site={site} userId={user.id}>
        <main className="st-page enq bk-page">
          <header className="enq-head">
            <div>
              <h1>
                {t.title}
                {place && <span className="enq-name"> · {place.name}</span>}
              </h1>
              <p className="st-lead">{t.lead}</p>
            </div>
            {site.plan.bookings && live && saved?.enabled && (
              <a className="st-btn st-btn-ghost st-btn-sm" href={`${live}/book`} target="_blank" rel="noreferrer">
                <Icon name="external" size={15} /> {t.pageLink}
              </a>
            )}
          </header>

          {!site.plan.bookings ? (
            <Link href={`/studio/sites/${site.id}/plan`} className="enq-alerts is-locked bk-locked">
              <Icon name="lock" size={16} />
              <span>
                <b>{t.locked}</b>
                <small>{t.lockedAction}</small>
              </span>
            </Link>
          ) : (
            <>
              {!site.published && <p className="enq-note">{t.notLive}</p>}
              <BookingSetupForm siteId={site.id} initial={initial} />

              <h2 className="bk-h2">{t.upcoming}</h2>
              {upcoming.length === 0 ? (
                <div className="st-card enq-empty">
                  <Icon name="calendar" size={22} />
                  <p>{t.noUpcoming}</p>
                </div>
              ) : (
                <ul className="enq-list">{upcoming.map((bk) => row(bk, true))}</ul>
              )}
              {past.length > 0 && (
                <>
                  <h2 className="bk-h2">{t.past}</h2>
                  <ul className="enq-list">{past.map((bk) => row(bk, false))}</ul>
                </>
              )}
            </>
          )}
        </main>
      </BusinessFrame>
    </>
  );
}
