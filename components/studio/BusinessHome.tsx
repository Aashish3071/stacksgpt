import Link from "@/components/studio/StudioLink";
import type { ReactNode } from "react";
import { Icon, type IconName } from "@/components/ui/Icon";
import type { Builder } from "@/lib/i18n/builder";
import type { Totals } from "@/lib/sites/stats";
import { choosePath } from "@/lib/billing/intent";
import { EnquiryActions } from "./EnquiryActions";
import { Tour, TourReplay, type TourStep } from "./Tour";

type T = Builder["home"];

export type HomeEnquiry = { id: string; name: string; contact: string; message: string; read: boolean; at: string };

/** What Google shows for the business: its rating, nothing yet, or no Google listing at all. */
export type GoogleState =
  | { kind: "listed"; rating: number | null; reviews: number; reviewUrl: string | null }
  | { kind: "own" }
  /** Google says the listing is gone; the site shows the details saved at publish. */
  | { kind: "missing" }
  | { kind: "unknown" };

type Props = {
  t: T;
  /** Texts of the first-time tour. */
  tour: Builder["tour"];
  te: Builder["enquiries"];
  siteId: string;
  name: string;
  businessPhone: string | null;
  planName: string;
  live: { url: string; label: string } | null;
  /** This week's counts; null when visitor stats are not on this plan. */
  week: Totals | null;
  unread: number;
  enquiries: HomeEnquiry[];
  /** The "found on Google" card (FoundCard), streamed in when Google answers. */
  found: ReactNode;
  /** The business's place in the public directory: not live yet, turned off, or listed with this week's page views. */
  directory: { state: "notLive" } | { state: "off" } | { state: "listed"; views: number; city: string; url: string };
  /** Online booking: not on this plan, not switched on, or on with what is coming up. */
  bookings: { state: "locked" } | { state: "off" } | { state: "on"; upcoming: number; next: string | null };
  /** SEO check: not run yet, or the latest score and the best Maps position. */
  seo: { score: number; maps: { n: number; q: string } | null } | null;
  /** The one upgrade nudge, with a reason from the owner's own numbers; null when there is none. */
  upgrade: { title: string; text: string; /** Per month, the interval the button opens. */ price: string; /** The yearly offer, opening the yearly checkout. */ yearly: { text: string; href: string }; note: string | null; href: string; action: string } | null;
  /** The plan has the WhatsApp button but the website does not show it yet. */
  whatsapp: { title: string; value: string; note: string; action: string } | null;
  countLabel: (n: number, forms: Record<string, string>) => string;
  formatTime: (iso: string) => string;
};

function Card({
  icon,
  title,
  value,
  note,
  href,
  action,
  locked = false,
  alert = false,
  external = false,
  tour,
  children,
}: {
  icon: IconName;
  title: string;
  value: string;
  note?: string;
  href: string;
  action: string;
  locked?: boolean;
  alert?: boolean;
  /** Opens a page outside the Studio (directory, WhatsApp, Google) in a new tab. */
  external?: boolean;
  /** Name the first-time tour points at. */
  tour?: string;
  children?: ReactNode;
}) {
  return (
    <section className={`bh-card ${alert ? "is-alert" : ""} ${locked ? "is-locked" : ""}`} data-tour={tour}>
      <p className="bh-card-head">
        <Icon name={icon} size={17} />
        {title}
        {locked && <Icon name="lock" size={14} />}
      </p>
      <p className="bh-value">{value}</p>
      {note && <p className="bh-note">{note}</p>}
      {children}
      {external ? (
        <a href={href} className="bh-action" target="_blank" rel="noreferrer">
          {action}
          <Icon name="arrowRight" size={15} />
        </a>
      ) : (
        <Link href={href} className="bh-action">
          {action}
          <Icon name="arrowRight" size={15} />
        </Link>
      )}
    </section>
  );
}

const fill = (s: string, values: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (m, k) => (k in values ? String(values[k]) : m));

/** What Google shows for the business. On its own because it waits for Google's live answer. */
export async function FoundCard({ t, siteId, name, google: state }: { t: T; siteId: string; name: string; google: Promise<GoogleState> }) {
  const google = await state;
  const base = `/studio/sites/${siteId}`;
  const found =
    google.kind === "own"
      ? { value: t.foundOwn, note: t.foundOwnNote, href: "https://business.google.com/create", action: t.foundOwnAction, external: true }
      : google.kind === "missing"
        ? { value: t.foundMissing, note: t.foundMissingNote, href: "https://business.google.com/", action: t.foundMissingAction, external: true }
        : google.kind === "listed"
        ? {
            value: google.rating && google.reviews ? fill(t.foundRating, { rating: google.rating.toFixed(1) }) : t.foundNoReviews,
            note: google.reviews ? fill(t.foundReviews, { count: google.reviews }) : t.foundNoReviewsNote,
            // One tap: WhatsApp opens with the review link already written, ready to send to a happy customer.
            href: google.reviewUrl
              ? `https://wa.me/?text=${encodeURIComponent(fill(t.foundAskText, { business: name, link: google.reviewUrl }))}`
              : `${base}/directory`,
            action: google.reviewUrl ? t.foundAsk : t.dirSee,
            external: Boolean(google.reviewUrl),
          }
        : null;
  if (!found) return null;
  return <Card icon="search" title={t.foundTitle} value={found.value} note={found.note} href={found.href} action={found.action} external={found.external} />;
}

/** The cards an owner sees every day, each with one real number and one next step. */
export function BusinessHome(props: Props) {
  const { t, te, siteId, name, planName, live, week, unread, enquiries, directory, bookings, seo, upgrade, countLabel } = props;
  const base = `/studio/sites/${siteId}`;
  const tt = props.tour;
  const tourSteps: TourStep[] = [
    { title: tt.homeWelcomeTitle, text: tt.homeWelcomeText },
    { target: "home-website", title: tt.homeWebsiteTitle, text: tt.homeWebsiteText },
    { target: "home-enquiries", title: tt.homeEnquiriesTitle, text: tt.homeEnquiriesText },
    { target: "home-directory", title: tt.homeDirTitle, text: tt.homeDirText },
    { target: "home-seo", title: tt.homeSeoTitle, text: tt.homeSeoText },
    { target: "menu", title: tt.homeMenuTitle, text: tt.homeMenuText },
    { target: "plan", title: tt.homePlanTitle, text: tt.homePlanText },
  ];

  const website = !live
    ? { value: t.websiteNotLive, note: t.websiteNotLiveNote }
    : week
      ? {
          value: fill(t.websiteVisits, { n: week.views }),
          note: fill(t.websiteTaps, { calls: week.calls, whatsapp: week.whatsapp, directions: week.directions }),
        }
      : { value: t.live, note: t.websiteFreeNote };

  return (
    <main className="st-page bh">
      <header className="bh-head">
        <h1>{name}</h1>
        <p className="bh-sub">
          {live ? (
            <>
              <span className="st-badge is-live">
                <span className="st-dot" />
                {t.live}
              </span>
              <a href={live.url} target="_blank" rel="noreferrer">
                {live.label}
              </a>
            </>
          ) : (
            <span className="st-badge">{t.notLive}</span>
          )}
          <Link href={`${base}/plan`} className="bh-plan" data-tour="plan">
            {planName}
          </Link>
        </p>
        <TourReplay id="home" label={tt.replay} />
      </header>
      <Tour id="home" steps={tourSteps} ready labels={tt} />

      {upgrade && (
        <section className="bh-up" aria-label={upgrade.title}>
          <p className="bh-up-title">{upgrade.title}</p>
          <p>{upgrade.text}</p>
          <div className="bh-up-row">
            <Link href={upgrade.href} className="st-btn st-btn-sm">
              {upgrade.action}
            </Link>
            <span className="bh-up-price">{upgrade.price}</span>
            <Link href={upgrade.yearly.href} className="bh-up-yearly">
              {upgrade.yearly.text}
            </Link>
          </div>
          {upgrade.note && <p className="bh-note">{upgrade.note}</p>}
        </section>
      )}

      <div className="bh-cards">
        <Card
          icon="layout"
          tour="home-website"
          title={t.websiteTitle}
          value={website.value}
          note={website.note}
          href={base}
          action={live ? t.websiteAction : t.websitePublish}
        />
        {props.whatsapp && <Card icon="whatsapp" {...props.whatsapp} href={`${base}?whatsapp=1`} />}

        <section className={`bh-card bh-enq ${unread > 0 ? "is-alert" : ""}`} data-tour="home-enquiries">
          <p className="bh-card-head">
            <Icon name="mail" size={17} />
            {t.enquiriesTitle}
          </p>
          <p className="bh-value">{unread > 0 ? countLabel(unread, t.enquiriesNew) : t.enquiriesNone}</p>
          {enquiries.length > 0 && (
            <ul className="bh-enq-list">
              {enquiries.map((e) => (
                <li key={e.id} className={e.read ? "" : "is-new"}>
                  <p className="bh-enq-from">
                    <span className="bh-enq-dot" aria-label={e.read ? undefined : te.isNew} />
                    <b>{e.name}</b>
                    <time dateTime={e.at}>{props.formatTime(e.at)}</time>
                  </p>
                  <p className="bh-enq-msg">{e.message}</p>
                  <p className="enq-actions">
                    <EnquiryActions contact={e.contact} name={e.name} business={name} businessPhone={props.businessPhone} t={te} />
                  </p>
                </li>
              ))}
            </ul>
          )}
          <Link href={`${base}/enquiries`} className="bh-action">
            {t.enquiriesAction}
            <Icon name="arrowRight" size={15} />
          </Link>
        </section>

        {props.found}

        <Card
          icon="globe"
          tour="home-directory"
          title={t.dirTitle}
          value={
            directory.state === "listed"
              ? t.dirViews.replace("{n}", String(directory.views))
              : directory.state === "off"
                ? t.dirNotListed
                : t.dirNotLive
          }
          note={
            directory.state === "listed"
              ? t.dirListedNote.replace("{city}", directory.city)
              : directory.state === "off"
                ? t.dirNotListedNote
                : t.dirNotLiveNote
          }
          href={directory.state === "listed" ? directory.url : directory.state === "off" ? `${base}/directory` : base}
          external={directory.state === "listed"}
          action={directory.state === "listed" ? t.dirSee : directory.state === "off" ? t.dirList : t.dirPublish}
        />

        <Card
          icon="search"
          tour="home-seo"
          title={t.seoTitle}
          value={seo ? t.seoScore.replace("{n}", String(seo.score)) : t.seoNone}
          note={seo ? (seo.maps ? t.seoMaps.replace("{n}", String(seo.maps.n)).replace("{q}", seo.maps.q) : t.seoNote) : t.seoNoneNote}
          href={`${base}/seo`}
          action={seo ? t.seoSee : t.seoRun}
        />

        {bookings.state === "locked" ? (
          <Card icon="calendar" title={t.bookingsTitle} value={t.bookingsOff} note={t.bookingsNote} locked href={choosePath(siteId, { plan: "pro", interval: "monthly" })} action={t.bookingsAction} />
        ) : bookings.state === "off" ? (
          <Card icon="calendar" title={t.bookingsTitle} value={t.bookingsSetUp} note={t.bookingsSetUpNote} href={`${base}/bookings`} action={t.bookingsSetUpAction} />
        ) : (
          <Card
            icon="calendar"
            title={t.bookingsTitle}
            value={countLabel(bookings.upcoming, t.bookingsUpcoming)}
            note={bookings.next ? t.bookingsNext.replace("{when}", bookings.next) : t.bookingsNone}
            href={`${base}/bookings`}
            action={t.bookingsManage}
          />
        )}
      </div>
    </main>
  );
}
