/* eslint-disable @next/next/no-img-element -- photos come from our own proxy at many sizes */
import { Fragment, type CSSProperties, type ReactNode } from "react";
import { parsePhoneNumberFromString } from "libphonenumber-js/min";
import { Icon, WhatsAppIcon } from "@/components/ui/Icon";
import type { Place } from "@/lib/places/types";
import { CATEGORIES } from "@/lib/sites/categories";
import type { CategoryId, OrderableSection, SiteContent } from "@/lib/sites/content";
import { DEFAULT_ORDER, resolvePalette } from "@/lib/sites/design";
import { CLOSED_WORDS, fill, LANGUAGES, SITE_TEXT, siteLanguage } from "@/lib/sites/languages";

/**
 * The website an owner gets. Pure and client-safe: the editor renders it for
 * the live preview, the dashboard for thumbnails, and the server for
 * published sites. Layout responds to its own width (container queries),
 * not the window, so previews at any size show the real layout.
 */

type Props = {
  place: Place;
  content: SiteContent;
  category: CategoryId;
  /** Set on the published site, where visitors get a "Report this website" link. */
  slug?: string;
};

const MAIN_SITE = (process.env.NEXT_PUBLIC_SITE_URL || "https://stacksgpt.com").replace(/\/+$/, "");

function digits(phone: string): string {
  return phone.replace(/[^\d+]/g, "");
}

function whatsappNumber(raw: string, listingPhone?: string): string | undefined {
  if (!raw.trim()) return undefined;
  const country = listingPhone ? parsePhoneNumberFromString(listingPhone)?.country : undefined;
  const number = parsePhoneNumberFromString(raw.replace(/^00/, "+"), country);
  return number?.isPossible() ? number.number.slice(1) : undefined;
}

function directionsUrl(place: Place): string {
  if (place.demo) return "https://www.google.com/maps";
  const params = new URLSearchParams({
    api: "1",
    query: place.name,
    query_place_id: place.id,
  });
  return `https://www.google.com/maps/search/?${params}`;
}

function splitHours(line: string): [string, string] {
  const i = line.indexOf(":");
  return i > 0 ? [line.slice(0, i), line.slice(i + 1).trim()] : [line, ""];
}

function sameDay(a: string, b: string | null): boolean {
  return b !== null && a.trim().toLocaleLowerCase() === b.toLocaleLowerCase();
}

function todayHours(place: Place, today: string | null): string | null {
  const line = today ? place.hours?.lines.find((l) => sameDay(splitHours(l)[0], today)) : undefined;
  return line ? splitHours(line)[1] : null;
}

function Stars({ value, size = 15, label }: { value: number; size?: number; label: string }) {
  return (
    <span className="sg-stars" role="img" aria-label={fill(label, { value: value.toFixed(1) })}>
      {[0, 1, 2, 3, 4].map((i) => (
        <svg key={i} width={size} height={size} viewBox="0 0 20 20" aria-hidden>
          <path
            d="M10 1.8l2.4 5.1 5.6.6-4.2 3.8 1.2 5.5L10 14l-5 2.8 1.2-5.5L2 7.5l5.6-.6z"
            fill={i < Math.round(value) ? "#f5a623" : "#e2e4e8"}
          />
        </svg>
      ))}
    </span>
  );
}

type ActionLink = {
  key: string;
  label: string;
  href: string;
  icon: ReactNode;
  external?: boolean;
};

function ActionA({ a, className }: { a: ActionLink; className: string }) {
  return (
    <a className={className} href={a.href} {...(a.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
      {a.icon}
      <span>{a.label}</span>
    </a>
  );
}

export function SiteView({ place, content, category, slug }: Props) {
  const palette = resolvePalette(content.theme);
  const theme = content.theme;
  // Older sites have no layout or order: they keep exactly the look they had.
  const layout = theme.layout === "banner" && !place.photos[0] ? "centered" : (theme.layout ?? "split");
  const order: OrderableSection[] = theme.order ?? DEFAULT_ORDER;
  const legacyOrder = !theme.order;
  const cat = CATEGORIES[category];
  const lang = siteLanguage(content);
  const t = SITE_TEXT[lang];
  const phone = content.contact.phone || place.internationalPhone || place.phone || "";
  const whatsapp = content.contact.whatsapp;
  const email = content.contact.email;
  const localDate = new Date(Date.now() + (place.utcOffsetMinutes ?? 0) * 60000);
  const todayName =
    place.timeZone || place.utcOffsetMinutes != null
      ? localDate.toLocaleDateString(lang, {
          weekday: "long",
          timeZone: place.timeZone ?? "UTC",
        })
      : null;
  const today = todayHours(place, todayName);
  const waNumber = whatsappNumber(whatsapp, place.internationalPhone);
  const show = content.sections;
  const photos = place.photos;
  const kind = place.primaryTypeLabel ?? cat.label;

  const call: ActionLink | null = phone
    ? {
        key: "call",
        label: t.call,
        href: `tel:${digits(phone)}`,
        icon: <Icon name="call" />,
      }
    : null;
  const wa: ActionLink | null = waNumber
    ? {
        key: "wa",
        label: "WhatsApp",
        href: `https://wa.me/${waNumber}`,
        icon: <WhatsAppIcon />,
        external: true,
      }
    : null;
  const dir: ActionLink = {
    key: "dir",
    label: t.directions,
    href: directionsUrl(place),
    icon: <Icon name="pin" />,
    external: true,
  };
  const mail: ActionLink | null = email
    ? {
        key: "mail",
        label: t.enquiry,
        href: `mailto:${email}`,
        icon: <Icon name="mail" />,
      }
    : null;

  const primary =
    (content.hero.primaryAction === "call" && call) ||
    (content.hero.primaryAction === "whatsapp" && wa) ||
    (content.hero.primaryAction === "enquiry" && (mail ?? call)) ||
    (content.hero.primaryAction === "directions" && dir) ||
    call ||
    dir;
  const others = [call, wa, mail, dir].filter((a): a is ActionLink => Boolean(a) && a !== primary);
  const secondary = others[0];
  const barActions = [primary, ...others].filter(Boolean).slice(0, 2) as ActionLink[];

  const style = {
    "--sg-primary": palette.primary,
    "--sg-on-primary": palette.primaryInk,
    "--sg-tint": palette.bg,
    "--sg-soft": palette.soft,
    "--sg-ink": palette.ink,
    "--sg-muted": palette.muted,
  } as CSSProperties;

  const nav = [
    show.about && (content.about.body || content.about.heading) && [t.about, "#about"],
    show.services && content.services.items.length > 0 && [content.services.heading || t.services, "#services"],
    show.reviews && place.reviews.length > 0 && [t.reviews, "#reviews"],
    [t.contact, "#visit"],
  ].filter(Boolean) as [string, string][];

  const openLine = today === null ? null : CLOSED_WORDS.test(today) ? t.closedToday : fill(t.openToday, { hours: today });

  const sections: Record<OrderableSection, ReactNode> = {
    about: (
      <>
        {show.about && (content.about.body || content.about.heading) && (
          <section className={`sg-section sg-wrap sg-about ${photos[1] ? "" : "is-text"}`} id="about">
            {photos[1] && (
              <figure className="sg-about-media">
                <img src={photos[1].url} alt="" loading="lazy" />
              </figure>
            )}
            <div className="sg-about-copy">
              <h2>{content.about.heading}</h2>
              <p className="sg-body">{content.about.body}</p>
            </div>
          </section>
        )}
      </>
    ),
    services: (
      <>
        {show.services && content.services.items.length > 0 && (
          <section className="sg-section sg-band" id="services">
            <div className="sg-wrap">
              <div className="sg-head">
                <h2>{content.services.heading}</h2>
                {call && (
                  <p className="sg-head-aside">
                    {t.notSureBefore}
                    <a href={call.href}>{t.callUs}</a>
                    {t.notSureAfter}
                  </p>
                )}
              </div>
              <ul className="sg-services">
                {content.services.items.map((s, i) => (
                  <li key={`${s.name}-${i}`}>
                    <h3>{s.name}</h3>
                    {s.description && <p>{s.description}</p>}
                  </li>
                ))}
              </ul>
            </div>
          </section>
        )}
      </>
    ),
    reviews: (
      <>
        {show.reviews && place.reviews.length > 0 && (
          <section className="sg-section sg-wrap" id="reviews">
            <div className="sg-head">
              <h2>{t.whatPeopleSay}</h2>
              {place.rating ? (
                <div className="sg-score">
                  <p className="sg-score-num">{place.rating.toFixed(1)}</p>
                  <div>
                    <Stars value={place.rating} size={16} label={t.stars} />
                    <p>{place.ratingCount ? fill(t.reviewsOnGoogle, { count: place.ratingCount }) : t.onGoogle}</p>
                  </div>
                </div>
              ) : null}
            </div>
            <div className="sg-reviews">
              {place.reviews.slice(0, 3).map((r, i) => (
                <figure key={i} className="sg-review">
                  <Stars value={r.rating} size={14} label={t.stars} />
                  <blockquote>{r.text.length > 320 ? `${r.text.slice(0, 317)}…` : r.text}</blockquote>
                  <figcaption>
                    <span className="sg-review-avatar" aria-hidden>
                      {r.author.trim().charAt(0).toUpperCase()}
                    </span>
                    <span>
                      <b>
                        {r.authorUri ? (
                          <a href={r.authorUri} target="_blank" rel="noopener noreferrer">
                            {r.author}
                          </a>
                        ) : (
                          r.author
                        )}
                      </b>
                      {r.relativeTime && <span className="sg-review-time">{r.relativeTime}</span>}
                    </span>
                  </figcaption>
                </figure>
              ))}
            </div>
            <p className="sg-attrib">{t.reviewsFromGoogle}</p>
          </section>
        )}
      </>
    ),
    gallery: (
      <>
        {show.gallery && photos.length > 2 && (
          <section className="sg-section sg-wrap" id="photos">
            <h2>{t.photos}</h2>
            <div className={`sg-gallery is-${Math.min(photos.length - 2, 5)}`}>
              {photos.slice(2, 7).map((p, i) => (
                <figure key={i}>
                  <img src={p.url} alt="" loading="lazy" />
                  {p.attribution && (
                    <figcaption>
                      {p.attribution.uri ? (
                        <a href={p.attribution.uri} target="_blank" rel="noopener noreferrer">
                          {p.attribution.name}
                        </a>
                      ) : (
                        p.attribution.name
                      )}
                    </figcaption>
                  )}
                </figure>
              ))}
            </div>
          </section>
        )}
      </>
    ),
    faq: (
      <>
        {show.faq && content.faq.length > 0 && (
          <section className="sg-section sg-wrap sg-faq-wrap" id="faq">
            <div className="sg-faq-intro">
              <h2>{t.questions}</h2>
              <p className="sg-body">{t.questionsIntro}</p>
              {primary && <ActionA a={primary} className="sg-btn sg-btn-line" />}
            </div>
            <div className="sg-faq">
              {content.faq.map((f, i) => (
                <details key={i}>
                  <summary>
                    {f.q}
                    <Icon name="plus" size={20} />
                  </summary>
                  <p>{f.a}</p>
                </details>
              ))}
            </div>
          </section>
        )}
      </>
    ),
  };
  const visitSection = (
    <>
      {((show.hours && place.hours) || show.location) && (
        <section className="sg-section sg-wrap" id="visit">
          <div className="sg-visit">
            {show.hours && place.hours && (
              <div className="sg-visit-col" id="hours">
                <h2>{t.openingHours}</h2>
                <table className="sg-hours">
                  <tbody>
                    {place.hours.lines.map((line) => {
                      const [day, time] = splitHours(line);
                      const isToday = sameDay(day, todayName);
                      return (
                        <tr key={day} className={isToday ? "is-today" : undefined}>
                          <th scope="row">
                            {day}
                            {isToday && <span className="sg-today-tag">{t.today}</span>}
                          </th>
                          <td>{time}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
            {show.location && (
              <div className="sg-visit-col" id="location">
                <h2>{t.visitUs}</h2>
                <ul className="sg-contact">
                  <li>
                    <Icon name="pin" />
                    <span>{place.address}</span>
                  </li>
                  {phone && (
                    <li>
                      <Icon name="call" />
                      <a href={`tel:${digits(phone)}`}>{phone}</a>
                    </li>
                  )}
                  {whatsapp && wa && (
                    <li>
                      <WhatsAppIcon />
                      <a href={wa.href} target="_blank" rel="noopener noreferrer">
                        {whatsapp}
                      </a>
                    </li>
                  )}
                  {email && (
                    <li>
                      <Icon name="mail" />
                      <a href={`mailto:${email}`}>{email}</a>
                    </li>
                  )}
                </ul>
                <ActionA a={dir} className="sg-btn sg-btn-line" />
              </div>
            )}
          </div>
        </section>
      )}
    </>
  );
  // Older sites: questions came after the hours and map.
  const before = legacyOrder ? order.filter((id) => id !== "faq") : order;
  const after: OrderableSection[] = legacyOrder ? ["faq"] : [];

  return (
    <div
      className={`sg sg-font-${theme.font} sg-layout-${layout} sg-shape-${theme.shape ?? "soft"} sg-svc-${theme.services ?? "lines"}`}
      style={style}
      lang={lang}
      dir={LANGUAGES[lang].dir}
    >
      <header className="sg-top">
        <div className="sg-wrap sg-top-in">
          <a href="#top" className="sg-brand">
            {place.name}
          </a>
          <nav className="sg-nav" aria-label={t.navLabel}>
            {nav.map(([label, href]) => (
              <a key={href} href={href}>
                {label}
              </a>
            ))}
          </nav>
          {primary && <ActionA a={primary} className="sg-btn sg-btn-sm" />}
        </div>
      </header>

      <main id="top">
        <section className={`sg-hero sg-wrap ${photos[0] ? "" : "is-text"}`}>
          <div className="sg-hero-copy">
            <p className="sg-kind">{place.area ? fill(t.kindIn, { kind, area: place.area }) : kind}</p>
            <h1>{content.hero.headline}</h1>
            {content.hero.subheadline && <p className="sg-lead">{content.hero.subheadline}</p>}
            <div className="sg-ctas">
              {primary && <ActionA a={primary} className="sg-btn" />}
              {secondary && <ActionA a={secondary} className="sg-btn sg-btn-line" />}
            </div>
            {place.rating && place.ratingCount ? (
              <p className="sg-rating">
                <Stars value={place.rating} label={t.stars} />
                <span>
                  <b>{place.rating.toFixed(1)}</b> · {fill(t.reviewsOnGoogle, { count: place.ratingCount })}
                </span>
              </p>
            ) : null}
          </div>
          {photos[0] && (
            <figure className="sg-hero-media">
              <img src={photos[0].url} alt={place.name} />
              {openLine && show.hours && (
                <figcaption className="sg-open">
                  <span className={`sg-open-dot ${CLOSED_WORDS.test(today ?? "") ? "is-closed" : ""}`} aria-hidden />
                  {openLine}
                </figcaption>
              )}
            </figure>
          )}
        </section>

        <section className="sg-facts" aria-label={t.factsLabel}>
          <div className="sg-wrap sg-facts-in">
            {today !== null && (
              <div className="sg-fact">
                <Icon name="clock" />
                <div>
                  <p className="sg-fact-label">{t.today}</p>
                  <p className="sg-fact-value">{today}</p>
                </div>
              </div>
            )}
            {phone && (
              <div className="sg-fact">
                <Icon name="call" />
                <div>
                  <p className="sg-fact-label">{t.phone}</p>
                  <p className="sg-fact-value">
                    <a href={`tel:${digits(phone)}`}>{phone}</a>
                  </p>
                </div>
              </div>
            )}
            <div className="sg-fact">
              <Icon name="pin" />
              <div>
                <p className="sg-fact-label">{t.address}</p>
                <p className="sg-fact-value">{place.address}</p>
              </div>
            </div>
          </div>
        </section>

        {before.map((id) => (
          <Fragment key={id}>{sections[id]}</Fragment>
        ))}
        {visitSection}
        {after.map((id) => (
          <Fragment key={id}>{sections[id]}</Fragment>
        ))}

        <section className="sg-cta">
          <div className="sg-wrap sg-cta-in">
            <div>
              <h2>{fill(t.visitName, { name: place.name })}</h2>
              <p>{place.area ?? place.address}</p>
            </div>
            <div className="sg-ctas">
              {primary && <ActionA a={primary} className="sg-btn sg-btn-invert" />}
              {secondary && <ActionA a={secondary} className="sg-btn sg-btn-ghost-invert" />}
            </div>
          </div>
        </section>
      </main>

      <footer className="sg-foot">
        <div className="sg-wrap">
          <div className="sg-foot-grid">
            <div>
              <p className="sg-foot-name">{place.name}</p>
              <p>{place.address}</p>
            </div>
            <div>
              <p className="sg-foot-label">{t.contact}</p>
              {phone && (
                <p>
                  <a href={`tel:${digits(phone)}`}>{phone}</a>
                </p>
              )}
              {email && (
                <p>
                  <a href={`mailto:${email}`}>{email}</a>
                </p>
              )}
              <p>
                <a href={dir.href} target="_blank" rel="noopener noreferrer">
                  {t.directionsShort}
                </a>
              </p>
            </div>
            {today !== null && (
              <div>
                <p className="sg-foot-label">{t.today}</p>
                <p>{today}</p>
              </div>
            )}
          </div>
          <div className="sg-foot-base">
            <p>
              © {localDate.getUTCFullYear()} {place.name}
            </p>
            <p className="sg-foot-links">
              <span>{fill(t.detailsFrom, { source: "Google Maps" })}</span>
              <a href={MAIN_SITE} target="_blank" rel="noopener">
                {fill(t.madeWith, { brand: "StacksGPT" })}
              </a>
              {slug && (
                <a href={`${MAIN_SITE}/report?site=${slug}`} target="_blank" rel="noopener nofollow">
                  {t.report}
                </a>
              )}
            </p>
          </div>
        </div>
      </footer>

      {barActions.length > 0 && (
        <nav className="sg-bar" aria-label={t.barLabel}>
          {barActions.map((a, i) => (
            <ActionA key={a.key} a={a} className={`sg-bar-btn ${i === 0 ? "is-primary" : ""}`} />
          ))}
        </nav>
      )}
    </div>
  );
}
