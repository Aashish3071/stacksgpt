/* eslint-disable @next/next/no-img-element -- photos come from our own proxy at many sizes */
import { Fragment, type CSSProperties, type ReactNode } from "react";
import { parsePhoneNumberFromString } from "libphonenumber-js/min";
import { Icon, WhatsAppIcon } from "@/components/ui/Icon";
import type { Place, PlacePhoto } from "@/lib/places/types";
import { CATEGORIES } from "@/lib/sites/categories";
import { paletteFromAccent } from "@/lib/sites/color";
import { DEFAULT_ORDER, PALETTES, type CategoryId, type OrderId, type SiteContent } from "@/lib/sites/content";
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
  /** In the editor: marks each part of the page so the owner can click it and comment. */
  editable?: boolean;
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
  const params = new URLSearchParams({ api: "1", query: place.name, query_place_id: place.id });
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

type ActionLink = { key: string; label: string; href: string; icon: ReactNode; external?: boolean };

function ActionA({ a, className }: { a: ActionLink; className: string }) {
  return (
    <a className={className} href={a.href} {...(a.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
      {a.icon}
      <span>{a.label}</span>
    </a>
  );
}

export function SiteView({ place, content, category, slug, editable }: Props) {
  const ed = (id: string) => (editable ? { "data-edit": id } : {});
  const palette = content.theme.accent ? paletteFromAccent(content.theme.accent) : PALETTES[content.theme.palette];
  const cat = CATEGORIES[category];
  const lang = siteLanguage(content);
  const t = SITE_TEXT[lang];
  const phone = content.contact.phone || place.internationalPhone || place.phone || "";
  const whatsapp = content.contact.whatsapp;
  const email = content.contact.email;
  const localDate = new Date(Date.now() + (place.utcOffsetMinutes ?? 0) * 60000);
  const todayName = place.timeZone || place.utcOffsetMinutes != null
    ? localDate.toLocaleDateString(lang, { weekday: "long", timeZone: place.timeZone ?? "UTC" })
    : null;
  const today = todayHours(place, todayName);
  const waNumber = whatsappNumber(whatsapp, place.internationalPhone);
  const show = content.sections;
  // The owner's own uploads come first, then the Google listing's photos.
  const photos: PlacePhoto[] = [...(content.photos ?? []).map((p) => ({ url: p.url, alt: p.alt })), ...place.photos];
  const kind = place.primaryTypeLabel ?? cat.label;
  // A full-width photo hero needs a photo; without one, cover falls back to split.
  const layout = content.theme.layout === "cover" && !photos[0] ? "split" : (content.theme.layout ?? "split");


  const call: ActionLink | null = phone
    ? { key: "call", label: t.call, href: `tel:${digits(phone)}`, icon: <Icon name="call" /> }
    : null;
  const wa: ActionLink | null = waNumber
    ? { key: "wa", label: "WhatsApp", href: `https://wa.me/${waNumber}`, icon: <WhatsAppIcon />, external: true }
    : null;
  const dir: ActionLink = { key: "dir", label: t.directions, href: directionsUrl(place), icon: <Icon name="pin" />, external: true };
  const mail: ActionLink | null = email ? { key: "mail", label: t.enquiry, href: `mailto:${email}`, icon: <Icon name="mail" /> } : null;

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

  const hasAbout = show.about && Boolean(content.about.body || content.about.heading);
  const hasServices = show.services && content.services.items.length > 0;
  const hasReviews = show.reviews && place.reviews.length > 0;
  const nav = [
    hasAbout && [t.about, "#about"],
    hasServices && [t.services, "#services"],
    hasReviews && [t.reviews, "#reviews"],
    [t.contact, "#visit"],
  ].filter(Boolean) as [string, string][];

  const closed = today !== null && CLOSED_WORDS.test(today);
  const openLine = today === null ? null : closed ? t.closedToday : fill(t.openToday, { hours: today });
  const kindLine = place.area ? fill(t.kindIn, { kind, area: place.area }) : kind;
  const initials = monogram(place.name);
  const rating = place.rating && place.ratingCount ? place.rating : null;
  const reviews = place.reviews.slice(0, 3);
  const gallery = photos.slice(2, 7);

  const openPill = openLine && show.hours && (
    <p className="sg-open">
      <span className={`sg-open-dot ${closed ? "is-closed" : ""}`} aria-hidden />
      {openLine}
    </p>
  );

  const ratingLine = rating ? (
    <p className="sg-rating">
      <Stars value={rating} label={t.stars} />
      <span>
        <b>{rating.toFixed(1)}</b> · {fill(t.reviewsOnGoogle, { count: place.ratingCount ?? 0 })}
      </span>
    </p>
  ) : null;

  const ctas = (
    <div className="sg-ctas">
      {primary && <ActionA a={primary} className="sg-btn" />}
      {secondary && <ActionA a={secondary} className="sg-btn sg-btn-line" />}
    </div>
  );

  const facts = (
    <ul className="sg-facts" aria-label={t.factsLabel}>
      {today !== null && (
        <li>
          <Icon name="clock" />
          <span className="sg-fact-label">{t.today}</span>
          <span className="sg-fact-value">{today}</span>
        </li>
      )}
      {phone && (
        <li>
          <Icon name="call" />
          <span className="sg-fact-label">{t.phone}</span>
          <a className="sg-fact-value" href={`tel:${digits(phone)}`}>
            {phone}
          </a>
        </li>
      )}
      <li>
        <Icon name="pin" />
        <span className="sg-fact-label">{t.address}</span>
        <span className="sg-fact-value">{place.address}</span>
      </li>
    </ul>
  );

  const heroCopy = (
    <div className="sg-hero-copy">
      <p className="sg-kicker">{kindLine}</p>
      <h1 {...ed("hero.headline")}>{content.hero.headline}</h1>
      {content.hero.subheadline && (
        <p className="sg-lead" {...ed("hero.subheadline")}>
          {content.hero.subheadline}
        </p>
      )}
      <div {...ed("hero.buttons")}>{ctas}</div>
      {layout !== "cards" && ratingLine}
    </div>
  );

  let hero: ReactNode;
  if (layout === "cover") {
    hero = (
      <section className="sg-hero" {...ed("hero")}>
        <figure className="sg-hero-media">
          <img src={photos[0].url} alt="" />
        </figure>
        <div className="sg-wrap sg-hero-inner">
          {heroCopy}
          {openPill}
        </div>
        <div className="sg-wrap sg-hero-facts">{facts}</div>
      </section>
    );
  } else if (layout === "editorial") {
    hero = (
      <section className="sg-hero" {...ed("hero")}>
        <div className="sg-wrap">{heroCopy}</div>
        {photos[0] && (
          <figure className="sg-wrap sg-hero-media">
            <img src={photos[0].url} alt={place.name} />
            {openPill}
          </figure>
        )}
        <div className="sg-wrap">{facts}</div>
      </section>
    );
  } else if (layout === "cards") {
    hero = (
      <section className="sg-hero sg-wrap" {...ed("hero")}>
        <div className="sg-bento">
          <div className="sg-tile sg-tile-main">{heroCopy}</div>
          {photos[0] ? (
            <figure className="sg-tile sg-tile-photo">
              <img src={photos[0].url} alt={place.name} />
              {openPill}
            </figure>
          ) : (
            <div className="sg-tile sg-tile-mark" aria-hidden>
              <span>{initials}</span>
            </div>
          )}
          {rating && (
            <div className="sg-tile sg-tile-stat">
              <p className="sg-stat-num">{rating.toFixed(1)}</p>
              <Stars value={rating} label={t.stars} />
              <p className="sg-stat-label">{fill(t.reviewsOnGoogle, { count: place.ratingCount ?? 0 })}</p>
            </div>
          )}
          <div className="sg-tile sg-tile-facts">{facts}</div>
        </div>
      </section>
    );
  } else {
    hero = (
      <>
        <section className={`sg-hero sg-wrap ${photos[0] ? "" : "is-text"}`} {...ed("hero")}>
          {heroCopy}
          {photos[0] && (
            <figure className="sg-hero-media">
              <img src={photos[0].url} alt={place.name} />
              {openPill}
            </figure>
          )}
        </section>
        <div className="sg-wrap">{facts}</div>
      </>
    );
  }

  const aboutSection: ReactNode = hasAbout && (
          <section className={`sg-section sg-about ${photos[1] ? "" : "is-text"}`} id="about" {...ed("about")}>
            <div className="sg-wrap sg-about-in">
              <div className="sg-about-copy">
                <p className="sg-eyebrow">{t.about}</p>
                <h2 {...ed("about.heading")}>{content.about.heading}</h2>
                <p className="sg-body" {...ed("about.body")}>
                  {content.about.body}
                </p>
              </div>
              {photos[1] && (
                <figure className="sg-about-media">
                  <img src={photos[1].url} alt={photos[1].alt ?? ""} loading="lazy" />
                </figure>
              )}
            </div>
          </section>
        );
  const servicesSection: ReactNode = hasServices && (
          <section className="sg-section sg-band" id="services" {...ed("services")}>
            <div className="sg-wrap">
              <div className="sg-head">
                <div>
                  <p className="sg-eyebrow">{t.services}</p>
                  <h2 {...ed("services.heading")}>{content.services.heading}</h2>
                </div>
                {call && (
                  <p className="sg-head-aside">
                    {t.notSureBefore}
                    <a href={call.href}>{t.callUs}</a>
                    {t.notSureAfter}
                  </p>
                )}
              </div>
              <ol className={`sg-services is-${Math.min(content.services.items.length, 6)}`}>
                {content.services.items.map((s, i) => (
                  <li key={`${s.name}-${i}`} {...ed(`services.items.${i}`)}>
                    <span className="sg-num" aria-hidden>
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <h3>{s.name}</h3>
                    {s.description && <p>{s.description}</p>}
                  </li>
                ))}
              </ol>
            </div>
          </section>
        );
  const reviewsSection: ReactNode = hasReviews && (
          <section className="sg-section" id="reviews" {...ed("reviews")}>
            <div className="sg-wrap">
              <div className="sg-head">
                <div>
                  <p className="sg-eyebrow">{t.reviews}</p>
                  <h2>{t.whatPeopleSay}</h2>
                </div>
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
              <div className={`sg-reviews is-${reviews.length}`}>
                {reviews.map((r, i) => (
                  <figure key={i} className={`sg-review ${i === 0 ? "is-featured" : ""}`}>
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
            </div>
          </section>
        );
  const gallerySection: ReactNode = show.gallery && gallery.length > 0 && photos.length > 2 && (
          <section className="sg-section sg-gallery-wrap" id="photos" {...ed("gallery")}>
            <div className="sg-wrap">
              <div className="sg-head">
                <div>
                  <p className="sg-eyebrow">{t.photos}</p>
                  <h2>{place.name}</h2>
                </div>
              </div>
              <div className={`sg-gallery is-${gallery.length}`}>
                {gallery.map((p, i) => (
                  <figure key={i}>
                    <img src={p.url} alt={p.alt ?? ""} loading="lazy" />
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
            </div>
          </section>
        );
  const visitSection: ReactNode = ((show.hours && place.hours) || show.location) && (
          <section className="sg-section sg-visit-wrap" id="visit" {...ed("visit")}>
            <div className="sg-wrap">
              <div className="sg-head">
                <div>
                  <p className="sg-eyebrow">{t.contact}</p>
                  <h2>{t.visitUs}</h2>
                </div>
              </div>
              <div className="sg-visit">
                {show.hours && place.hours && (
                  <div className="sg-visit-col" id="hours">
                    <h3>{t.openingHours}</h3>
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
                    <h3>{t.address}</h3>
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
            </div>
          </section>
        );
  const faqSection: ReactNode = show.faq && content.faq.length > 0 && (
          <section className="sg-section sg-faq-section" id="faq" {...ed("faq")}>
            <div className="sg-wrap sg-faq-wrap">
              <div className="sg-faq-intro">
                <h2>{t.questions}</h2>
                <p className="sg-body">{t.questionsIntro}</p>
                {primary && <ActionA a={primary} className="sg-btn sg-btn-line" />}
              </div>
              <div className="sg-faq">
                {content.faq.map((f, i) => (
                  <details key={i} {...ed(`faq.${i}`)}>
                    <summary>
                      {f.q}
                      <Icon name="plus" size={20} />
                    </summary>
                    <p>{f.a}</p>
                  </details>
                ))}
              </div>
            </div>
          </section>
        );
  const sectionsById: Record<OrderId, ReactNode> = {
    about: aboutSection,
    services: servicesSection,
    reviews: reviewsSection,
    gallery: gallerySection,
    visit: visitSection,
    faq: faqSection,
  };
  const order = [...new Set([...(content.order ?? []), ...DEFAULT_ORDER])];

  return (
    <div className={`sg sg-font-${content.theme.font} sg-layout-${layout}`} style={style} lang={lang} dir={LANGUAGES[lang].dir}>
      <header className="sg-top" {...ed("header")}>
        <div className="sg-wrap sg-top-in">
          <a href="#top" className="sg-brand">
            <span className="sg-mark" aria-hidden>
              {initials}
            </span>
            <span className="sg-brand-name">{place.name}</span>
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
        {hero}

        {order.map((id) => (
          <Fragment key={id}>{sectionsById[id]}</Fragment>
        ))}

        <section className="sg-cta" {...ed("cta")}>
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

      <footer className="sg-foot" {...ed("footer")}>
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

/** One or two letters for the header mark: "Smile Park Dental" → "SP". */
function monogram(name: string): string {
  const words = name
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .split(/\s+/)
    .filter(Boolean);
  const letters = words.slice(0, 2).map((w) => Array.from(w)[0]?.toUpperCase() ?? "");
  return letters.join("") || "·";
}
