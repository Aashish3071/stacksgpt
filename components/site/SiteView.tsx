/* eslint-disable @next/next/no-img-element -- photos come from our own proxy at many sizes */
import type { CSSProperties, ReactNode } from "react";
import type { Place } from "@/lib/places/types";
import { CATEGORIES } from "@/lib/sites/categories";
import { PALETTES, type CategoryId, type SiteContent } from "@/lib/sites/content";

/**
 * The website an owner gets. Pure and client-safe: the editor renders it for
 * the live preview, and the server renders it for full-page previews.
 * Layout responds to its own width (container queries), not the window.
 */

type Props = { place: Place; content: SiteContent; category: CategoryId };

function digits(phone: string): string {
  return phone.replace(/[^\d+]/g, "");
}

function whatsappNumber(raw: string): string {
  let d = raw.replace(/\D/g, "");
  if (d.length === 10) d = `91${d}`;
  if (d.length === 11 && d.startsWith("0")) d = `91${d.slice(1)}`;
  return d;
}

function directionsUrl(place: Place): string {
  const params = new URLSearchParams({ api: "1", query: place.name, query_place_id: place.id });
  return place.demo ? "https://www.google.com/maps" : `https://www.google.com/maps/search/?${params}`;
}

function splitHours(line: string): [string, string] {
  const i = line.indexOf(":");
  return i > 0 ? [line.slice(0, i), line.slice(i + 1).trim()] : [line, ""];
}

/** Today's weekday in India, so server and browser agree. */
function indiaToday(): string {
  return new Intl.DateTimeFormat("en-IN", { weekday: "long", timeZone: "Asia/Kolkata" }).format(new Date());
}

function todayLine(place: Place): string | null {
  const today = indiaToday();
  const line = place.hours?.lines.find((l) => l.startsWith(today));
  return line ? splitHours(line)[1] : null;
}

function Stars({ value, size = 14 }: { value: number; size?: number }) {
  return (
    <span className="sg-stars" aria-label={`${value} out of 5`}>
      {[0, 1, 2, 3, 4].map((i) => (
        <svg key={i} width={size} height={size} viewBox="0 0 20 20" aria-hidden>
          <path
            d="M10 1.6l2.5 5.3 5.8.7-4.3 4 1.1 5.8L10 14.6l-5.1 2.8 1.1-5.8-4.3-4 5.8-.7z"
            fill={i < Math.round(value) ? "#f2a516" : "#d9dde3"}
          />
        </svg>
      ))}
    </span>
  );
}

const Icon = {
  phone: (
    <svg viewBox="0 0 24 24" aria-hidden>
      <path d="M6.6 2.8c.5-.4 1.3-.3 1.7.3l2.2 3.3c.4.6.3 1.3-.2 1.8L8.9 9.4a12.6 12.6 0 0 0 5.7 5.7l1.2-1.4c.5-.5 1.2-.6 1.8-.2l3.3 2.2c.6.4.7 1.2.3 1.7l-1.6 2.1c-.6.8-1.6 1.1-2.6.8C10.6 18.5 5.5 13.4 3.6 7.1c-.3-1 0-2 .8-2.6z" fill="currentColor" />
    </svg>
  ),
  whatsapp: (
    <svg viewBox="0 0 24 24" aria-hidden>
      <path d="M12 2.5a9.4 9.4 0 0 0-8.1 14.2L2.6 21.4l4.8-1.3A9.4 9.4 0 1 0 12 2.5zm5.4 13.3c-.2.6-1.3 1.2-1.8 1.3-.5 0-1 .2-3.3-.7-2.8-1.1-4.5-4-4.7-4.2-.1-.2-1.1-1.5-1.1-2.9s.7-2.1 1-2.4c.3-.3.6-.3.8-.3h.6c.2 0 .4 0 .6.5l.8 2c.1.2.1.4 0 .6l-.4.6-.4.5c-.1.1-.3.3-.1.6.2.3.8 1.4 1.8 2.2 1.2 1.1 2.2 1.4 2.5 1.6.3.1.5.1.7-.1l.9-1.1c.2-.3.4-.2.7-.1l1.9.9c.3.1.5.2.5.3.1.2.1.7-.1 1.3z" fill="currentColor" />
    </svg>
  ),
  pin: (
    <svg viewBox="0 0 24 24" aria-hidden>
      <path d="M12 22s7-6.4 7-12a7 7 0 1 0-14 0c0 5.6 7 12 7 12z" fill="currentColor" />
      <circle cx="12" cy="10" r="2.6" fill="var(--sg-surface)" />
    </svg>
  ),
  mail: (
    <svg viewBox="0 0 24 24" aria-hidden>
      <rect x="3" y="5" width="18" height="14" rx="2.5" fill="none" stroke="currentColor" strokeWidth="2" />
      <path d="M4 7l8 6 8-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
    </svg>
  ),
  clock: (
    <svg viewBox="0 0 24 24" aria-hidden>
      <circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" strokeWidth="2" />
      <path d="M12 7.5V12l3 2" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  ),
};

type ActionLink = { label: string; href: string; icon: ReactNode; external?: boolean };

export function SiteView({ place, content, category }: Props) {
  const palette = PALETTES[content.theme.palette];
  const cat = CATEGORIES[category];
  const phone = content.contact.phone || place.internationalPhone || place.phone || "";
  const whatsapp = content.contact.whatsapp;
  const email = content.contact.email;
  const directions = directionsUrl(place);
  const today = todayLine(place);
  const show = content.sections;
  const photos = place.photos;

  const call: ActionLink | null = phone ? { label: "Call now", href: `tel:${digits(phone)}`, icon: Icon.phone } : null;
  const wa: ActionLink | null = whatsapp
    ? { label: "WhatsApp", href: `https://wa.me/${whatsappNumber(whatsapp)}`, icon: Icon.whatsapp, external: true }
    : null;
  const dir: ActionLink = { label: "Get directions", href: directions, icon: Icon.pin, external: true };
  const mail: ActionLink | null = email ? { label: "Send an enquiry", href: `mailto:${email}`, icon: Icon.mail } : null;

  const primary =
    (content.hero.primaryAction === "call" && call) ||
    (content.hero.primaryAction === "whatsapp" && wa) ||
    (content.hero.primaryAction === "enquiry" && (mail ?? call)) ||
    (content.hero.primaryAction === "directions" && dir) ||
    call ||
    dir;
  const secondary = [call, wa, dir].filter((a): a is ActionLink => Boolean(a) && a !== primary)[0];
  const barActions = [call, wa, dir].filter((a): a is ActionLink => Boolean(a)).slice(0, 3);

  const style = {
    "--sg-primary": palette.primary,
    "--sg-primary-ink": palette.primaryInk,
    "--sg-bg": palette.bg,
    "--sg-surface": palette.surface,
    "--sg-soft": palette.soft,
    "--sg-ink": palette.ink,
    "--sg-muted": palette.muted,
  } as CSSProperties;

  const A = ({ a, className }: { a: ActionLink; className: string }) => (
    <a className={className} href={a.href} {...(a.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
      <span className="sg-ico">{a.icon}</span>
      {a.label}
    </a>
  );

  const nav = [
    show.about && ["About", "#about"],
    show.services && content.services.items.length > 0 && [content.services.heading || "Services", "#services"],
    show.hours && place.hours && ["Timings", "#hours"],
    ["Contact", "#contact"],
  ].filter(Boolean) as [string, string][];

  return (
    <div className={`sg sg-font-${content.theme.font}`} style={style}>
      <header className="sg-top">
        <div className="sg-wrap sg-top-in">
          <a href="#top" className="sg-brand">
            <span className="sg-mono" aria-hidden>
              {place.name.trim().charAt(0).toUpperCase()}
            </span>
            <span className="sg-brand-name">{place.name}</span>
          </a>
          <nav className="sg-nav" aria-label="Sections">
            {nav.map(([label, href]) => (
              <a key={href} href={href}>
                {label}
              </a>
            ))}
          </nav>
          {primary && <A a={primary} className="sg-btn sg-btn-sm" />}
        </div>
      </header>

      <main id="top">
        <section className="sg-hero sg-wrap">
          <div className="sg-hero-copy">
            <p className="sg-kicker">
              {place.primaryTypeLabel ?? cat.label}
              {place.area ? ` · ${place.area}` : ""}
            </p>
            <h1>{content.hero.headline}</h1>
            {content.hero.subheadline && <p className="sg-lead">{content.hero.subheadline}</p>}
            <div className="sg-ctas">
              {primary && <A a={primary} className="sg-btn" />}
              {secondary && <A a={secondary} className="sg-btn sg-btn-ghost" />}
            </div>
            {place.rating && place.ratingCount ? (
              <p className="sg-rating">
                <Stars value={place.rating} />
                <b>{place.rating.toFixed(1)}</b> from {place.ratingCount} Google reviews
              </p>
            ) : null}
          </div>
          {photos[0] && (
            <figure className="sg-hero-photo">
              <img src={photos[0].url} alt={`${place.name}`} />
            </figure>
          )}
        </section>

        <section className="sg-strip" id="contact">
          <div className="sg-wrap sg-strip-in">
            {today !== null && (
              <div>
                <span className="sg-ico">{Icon.clock}</span>
                <div>
                  <p className="sg-label">Today</p>
                  <p>{today}</p>
                </div>
              </div>
            )}
            {phone && (
              <div>
                <span className="sg-ico">{Icon.phone}</span>
                <div>
                  <p className="sg-label">Phone</p>
                  <p>
                    <a href={`tel:${digits(phone)}`}>{phone}</a>
                  </p>
                </div>
              </div>
            )}
            <div>
              <span className="sg-ico">{Icon.pin}</span>
              <div>
                <p className="sg-label">Address</p>
                <p>{place.address}</p>
              </div>
            </div>
          </div>
        </section>

        {show.about && (content.about.body || content.about.heading) && (
          <section className="sg-section sg-wrap sg-about" id="about">
            <div>
              <h2>{content.about.heading}</h2>
              <p className="sg-body">{content.about.body}</p>
            </div>
            {photos[1] && (
              <figure className="sg-about-photo">
                <img src={photos[1].url} alt="" />
              </figure>
            )}
          </section>
        )}

        {show.services && content.services.items.length > 0 && (
          <section className="sg-section sg-wrap" id="services">
            <h2>{content.services.heading}</h2>
            <div className="sg-cards">
              {content.services.items.map((s, i) => (
                <article key={`${s.name}-${i}`} className="sg-card">
                  <span className="sg-card-num">{String(i + 1).padStart(2, "0")}</span>
                  <h3>{s.name}</h3>
                  {s.description && <p>{s.description}</p>}
                </article>
              ))}
            </div>
          </section>
        )}

        {show.reviews && place.reviews.length > 0 && (
          <section className="sg-section sg-soft-bg" id="reviews">
            <div className="sg-wrap">
              <div className="sg-head-row">
                <h2>What people say</h2>
                {place.rating ? (
                  <p className="sg-rating">
                    <Stars value={place.rating} />
                    <b>{place.rating.toFixed(1)}</b> on Google
                  </p>
                ) : null}
              </div>
              <div className="sg-reviews">
                {place.reviews.slice(0, 3).map((r, i) => (
                  <figure key={i} className="sg-review">
                    <Stars value={r.rating} size={13} />
                    <blockquote>{r.text.length > 320 ? `${r.text.slice(0, 317)}…` : r.text}</blockquote>
                    <figcaption>
                      {r.authorUri ? (
                        <a href={r.authorUri} target="_blank" rel="noopener noreferrer">
                          {r.author}
                        </a>
                      ) : (
                        r.author
                      )}
                      {r.relativeTime ? <span> · {r.relativeTime}</span> : null}
                    </figcaption>
                  </figure>
                ))}
              </div>
              <p className="sg-attrib">Reviews from Google</p>
            </div>
          </section>
        )}

        {show.gallery && photos.length > 2 && (
          <section className="sg-section sg-wrap" id="photos">
            <h2>Photos</h2>
            <div className="sg-gallery">
              {photos.slice(2, 8).map((p, i) => (
                <figure key={i}>
                  <img src={p.url} alt="" loading="lazy" />
                  {p.attribution && (
                    <figcaption>
                      Photo:{" "}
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

        {(show.hours && place.hours) || show.location ? (
          <section className="sg-section sg-wrap sg-visit">
            {show.hours && place.hours && (
              <div id="hours" className="sg-panel">
                <h2>Timings</h2>
                <table className="sg-hours">
                  <tbody>
                    {place.hours.lines.map((line) => {
                      const [day, time] = splitHours(line);
                      const isToday = day === indiaToday();
                      return (
                        <tr key={day} className={isToday ? "sg-today" : undefined}>
                          <th scope="row">{day}</th>
                          <td>{time}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
            {show.location && (
              <div id="location" className="sg-panel sg-location">
                <h2>Visit us</h2>
                <div className="sg-map" aria-hidden>
                  <svg viewBox="0 0 400 180" preserveAspectRatio="xMidYMid slice">
                    <rect width="400" height="180" fill="var(--sg-soft)" />
                    <path d="M-10 130 C 90 100, 180 160, 260 120 S 380 80, 420 96" fill="none" stroke="var(--sg-surface)" strokeWidth="16" />
                    <path d="M120 -10 L 150 200" stroke="var(--sg-surface)" strokeWidth="10" />
                    <path d="M300 -10 L 280 200" stroke="var(--sg-surface)" strokeWidth="8" />
                  </svg>
                  <span className="sg-map-pin">{Icon.pin}</span>
                </div>
                <p className="sg-body">{place.address}</p>
                <A a={dir} className="sg-btn sg-btn-ghost" />
              </div>
            )}
          </section>
        ) : null}

        {show.faq && content.faq.length > 0 && (
          <section className="sg-section sg-wrap sg-faq-wrap" id="faq">
            <h2>Questions</h2>
            <div className="sg-faq">
              {content.faq.map((f, i) => (
                <details key={i}>
                  <summary>{f.q}</summary>
                  <p>{f.a}</p>
                </details>
              ))}
            </div>
          </section>
        )}
      </main>

      <footer className="sg-foot">
        <div className="sg-wrap sg-foot-in">
          <div>
            <p className="sg-foot-name">{place.name}</p>
            <p>{place.address}</p>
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
          </div>
          <p className="sg-made">Website made with StacksGPT</p>
        </div>
      </footer>

      {barActions.length > 0 && (
        <nav className="sg-bar" aria-label="Quick actions">
          {barActions.map((a) => (
            <A key={a.label} a={a} className="sg-bar-btn" />
          ))}
        </nav>
      )}
    </div>
  );
}
