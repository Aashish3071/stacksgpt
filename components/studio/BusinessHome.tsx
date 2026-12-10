import Link from "next/link";
import { Icon, type IconName } from "@/components/ui/Icon";
import type { Builder } from "@/lib/i18n/builder";

type T = Builder["home"];

type Props = {
  t: T;
  siteId: string;
  name: string;
  planName: string;
  live: { url: string; label: string } | null;
  visits: number;
  showVisits: boolean;
  unread: number;
  listed: boolean;
  countLabel: (n: number, forms: Record<string, string>) => string;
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
}: {
  icon: IconName;
  title: string;
  value: string;
  note?: string;
  href: string;
  action: string;
  locked?: boolean;
  alert?: boolean;
}) {
  return (
    <section className={`bh-card ${alert ? "is-alert" : ""} ${locked ? "is-locked" : ""}`}>
      <p className="bh-card-head">
        <Icon name={icon} size={17} />
        {title}
        {locked && <Icon name="lock" size={14} />}
      </p>
      <p className="bh-value">{value}</p>
      {note && <p className="bh-note">{note}</p>}
      <Link href={href} className="bh-action">
        {action}
        <Icon name="arrowRight" size={15} />
      </Link>
    </section>
  );
}

/** The four cards an owner sees every day, each with one number and one next step. */
export function BusinessHome({ t, siteId, name, planName, live, visits, showVisits, unread, listed, countLabel }: Props) {
  const base = `/studio/sites/${siteId}`;
  const menu: [string, IconName, string][] = [
    [`${base}/directory`, "search", t.menuDirectory],
    [`${base}/domain`, "link", t.menuDomain],
    [`${base}/stats`, "eye", t.menuStats],
    [`${base}/languages`, "globe", t.menuLanguages],
    [`${base}/plan`, "sliders", t.menuPlan],
  ];

  return (
    <main className="st-wrap st-page bh">
      <header className="bh-head">
        <div>
          <p className="bh-eyebrow">
            <Link href="/studio">{t.allWebsites}</Link>
          </p>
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
            <Link href={`${base}/plan`} className="bh-plan">
              {planName}
            </Link>
          </p>
        </div>
      </header>

      <div className="bh-cards">
        <Card
          icon="layout"
          title={t.websiteTitle}
          value={
            live
              ? showVisits
                ? t.websiteVisits.replace("{n}", String(visits))
                : t.live
              : t.websiteNotLive
          }
          note={live ? undefined : t.websiteNotLiveNote}
          href={base}
          action={live ? t.websiteAction : t.websitePublish}
        />
        <Card
          icon="mail"
          title={t.enquiriesTitle}
          alert={unread > 0}
          value={unread > 0 ? countLabel(unread, t.enquiriesNew) : t.enquiriesNone}
          href={`${base}/enquiries`}
          action={t.enquiriesAction}
        />
        <Card
          icon="calendar"
          title={t.bookingsTitle}
          value={t.bookingsOff}
          note={t.bookingsNote}
          locked
          href={`${base}/plan`}
          action={t.bookingsAction}
        />
        <Card
          icon="search"
          title={t.foundTitle}
          value={listed ? t.foundListed : t.foundNotListed}
          note={t.foundNote}
          href={`${base}/directory`}
          action={listed ? t.foundAction : t.foundList}
        />
      </div>

      <nav className="bh-menu" aria-label={t.menuLabel}>
        <p className="bh-menu-title">{t.menuLabel}</p>
        <ul>
          {menu.map(([href, icon, label]) => (
            <li key={href}>
              <Link href={href}>
                <Icon name={icon} size={16} />
                {label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </main>
  );
}
