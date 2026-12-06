/* eslint-disable @next/next/no-img-element -- photos come from our own proxy at many sizes */
import type { CSSProperties, ReactNode } from "react";
import { parsePhoneNumberFromString } from "libphonenumber-js/min";
import { Icon, WhatsAppIcon } from "@/components/ui/Icon";
import type { Place } from "@/lib/places/types";
import { CATEGORIES } from "@/lib/sites/categories";
import { PALETTES, type CategoryId, type SiteContent } from "@/lib/sites/content";

/**
 * The website an owner gets. Pure and client-safe: the editor renders it for
 * the live preview, the dashboard for thumbnails, and the server for
 * published sites. Layout responds to its own width (container queries),
 * not the window, so previews at any size show the real layout.
 */

type Props = { place: Place; content: SiteContent; category: CategoryId };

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

function todayHours(place: Place, today: string | null): string | null {
  const line = today ? place.hours?.lines.find((l) => l.startsWith(today)) : undefined;
  return line ? splitHours(line)[1] : null;
}

function Stars({ value, size = 15 }: { value: number; size?: number }) {
  return (
    <span className="sg-stars" role="img" aria-label={`${value.toFixed(1)} out of 5 stars`}>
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

export function SiteView({ place, content, category }: Props) {
  const palette = PALETTES[content.theme.palette];
  const cat = CATEGORIES[category];
  const phone = content.contact.phone || place.internationalPhone || place.phone || "";
  const whatsapp = content.contact.whatsapp;
  const email = content.contact.email;
  const localDate = new Date(Date.now() + (place.utcOffsetMinutes ?? 0) * 60000);
  const todayName = place.timeZone || place.utcOffsetMinutes != null
    ? localDate.toLocaleDateString("en", { weekday: "long", timeZone: place.timeZone ?? "UTC" })
    : null;
  const today = todayHours(place, todayName);
  const waNumber = whatsappNumber(whatsapp, place.internationalPhone);
  const show = content.sections;
  const photos = place.photos;
  const kind = place.primaryTypeLabel ?? cat.label;

  const call: ActionLink | null = phone
    ? { key: "call", label: "Call now", href: `tel:${digits(phone)}`, icon: <Icon name="call" /> }
    : null;
  const wa: ActionLink | null = waNumber
    ? { key: "wa", label: "WhatsApp", href: `https://wa.me/${waNumber}`, icon: <WhatsAppIcon />, external: true }
    : null;
  const dir: ActionLink = { key: "dir", label: "Get directions", href: directionsUrl(place), icon: <Icon name="pin" />, external: true };
  const mail: ActionLink | null = email ? { key: "mail", label: "Send an enquiry", href: `mailto:${email}`, icon: <Icon name="mail" /> } : null;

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
    show.about && (content.about.body || content.about.heading) && ["About", "#about"],
    show.services && content.services.items.length > 0 && [content.services.heading || "Services", "#services"],
    show.reviews && place.reviews.length > 0 && ["Reviews", "#reviews"],
    ["Contact", "#visit"],
  ].filter(Boolean) as [string, string][];

  const openLine = today === null ? null : /closed/i.test(today) ? "Closed today" : `Open today, ${today}`;

  return (
    <div className={`sg sg-font-${content.theme.font}`} style={style}>
      <header className="sg-top">
        <div className="sg-wrap sg-top-in">
          <a href="#top" className="sg-brand">
            {place.name}
          </a>
          <nav className="sg-nav" aria-label="Sections">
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
            <p className="sg-kind">
              {kind}
              {place.area ? ` in ${place.area}` : ""}
            </p>
            <h1>{content.hero.headline}</h1>
            {content.hero.subheadline && <p className="sg-lead">{content.hero.subheadline}</p>}
            <div className="sg-ctas">
              {primary && <ActionA a={primary} className="sg-btn" />}
              {secondary && <ActionA a={secondary} className="sg-btn sg-btn-line" />}
            </div>
            {place.rating && place.ratingCount ? (
              <p className="sg-rating">
                <Stars value={place.rating} />
                <span>
                  <b>{place.rating.toFixed(1)}</b> from {place.ratingCount} reviews on Google
                </span>
              </p>
            ) : null}
          </div>
          {photos[0] && (
            <figure className="sg-hero-media">
              <img src={photos[0].url} alt={place.name} />
              {openLine && show.hours && (
                <figcaption className="sg-open">
                  <span className={`sg-open-dot ${/closed/i.test(openLine) ? "is-closed" : ""}`} aria-hidden />
                  {openLine}
                </figcaption>
              )}
            </figure>
          )}
        </section>

        <section className="sg-facts" aria-label="At a glance">
          <div className="sg-wrap sg-facts-in">
            {today !== null && (
              <div className="sg-fact">
                <Icon name="clock" />
                <div>
                  <p className="sg-fact-label">Today</p>
                  <p className="sg-fact-value">{today}</p>
                </div>
              </div>
            )}
            {phone && (
              <div className="sg-fact">
                <Icon name="call" />
                <div>
                  <p className="sg-fact-label">Phone</p>
                  <p className="sg-fact-value">
                    <a href={`tel:${digits(phone)}`}>{phone}</a>
                  </p>
                </div>
              </div>
            )}
            <div className="sg-fact">
              <Icon name="pin" />
              <div>
                <p className="sg-fact-label">Address</p>
                <p className="sg-fact-value">{place.address}</p>
              </div>
            </div>
          </div>
        </section>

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

        {show.services && content.services.items.length > 0 && (
          <section className="sg-section sg-band" id="services">
            <div className="sg-wrap">
              <div className="sg-head">
                <h2>{content.services.heading}</h2>
                {call && (
                  <p className="sg-head-aside">
                    Not sure what you need? <a href={call.href}>Call us</a> and we will help.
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

        {show.reviews && place.reviews.length > 0 && (
          <section className="sg-section sg-wrap" id="reviews">
            <div className="sg-head">
              <h2>What people say</h2>
              {place.rating ? (
                <div className="sg-score">
                  <p className="sg-score-num">{place.rating.toFixed(1)}</p>
                  <div>
                    <Stars value={place.rating} size={16} />
                    <p>{place.ratingCount ? `${place.ratingCount} reviews on Google` : "On Google"}</p>
                  </div>
                </div>
              ) : null}
            </div>
            <div className="sg-reviews">
              {place.reviews.slice(0, 3).map((r, i) => (
                <figure key={i} className="sg-review">
                  <Stars value={r.rating} size={14} />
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
            <p className="sg-attrib">Reviews from Google</p>
          </section>
        )}

        {show.gallery && photos.length > 2 && (
          <section className="sg-section sg-wrap" id="photos">
            <h2>Photos</h2>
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

        {((show.hours && place.hours) || show.location) && (
          <section className="sg-section sg-wrap" id="visit">
            <div className="sg-visit">
              {show.hours && place.hours && (
                <div className="sg-visit-col" id="hours">
                  <h2>Opening hours</h2>
                  <table className="sg-hours">
                    <tbody>
                      {place.hours.lines.map((line) => {
                        const [day, time] = splitHours(line);
                        const isToday = day === todayName;
                        return (
                          <tr key={day} className={isToday ? "is-today" : undefined}>
                            <th scope="row">
                              {day}
                              {isToday && <span className="sg-today-tag">Today</span>}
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
                  <h2>Visit us</h2>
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

        {show.faq && content.faq.length > 0 && (
          <section className="sg-section sg-wrap sg-faq-wrap" id="faq">
            <div className="sg-faq-intro">
              <h2>Questions</h2>
              <p className="sg-body">Anything else you would like to know? We are happy to help.</p>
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

        <section className="sg-cta">
          <div className="sg-wrap sg-cta-in">
            <div>
              <h2>Visit {place.name}</h2>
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
              <p className="sg-foot-label">Contact</p>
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
                  Directions
                </a>
              </p>
            </div>
            {today !== null && (
              <div>
                <p className="sg-foot-label">Today</p>
                <p>{today}</p>
              </div>
            )}
          </div>
          <div className="sg-foot-base">
            <p>
              © {localDate.getUTCFullYear()} {place.name}
            </p>
            <p>Made with StacksGPT</p>
          </div>
        </div>
      </footer>

      {barActions.length > 0 && (
        <nav className="sg-bar" aria-label="Quick actions">
          {barActions.map((a, i) => (
            <ActionA key={a.key} a={a} className={`sg-bar-btn ${i === 0 ? "is-primary" : ""}`} />
          ))}
        </nav>
      )}
    </div>
  );
}
