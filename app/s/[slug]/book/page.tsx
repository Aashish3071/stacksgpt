import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound, permanentRedirect } from "next/navigation";
import "@/components/site/book.css";
import { OWN_ADDRESS_HEADER } from "@/lib/sites/address";
import { fill, LANGUAGES, siteLanguage } from "@/lib/sites/languages";
import { loadPublished, publicUrl } from "@/lib/sites/published";
import { addDays, bookable, formatDay, formatWhen, freeDays, freeTimes, zonedDay, zonedTime } from "@/lib/tools/booking";
import { TOOLS_TEXT } from "@/lib/tools/site-text";
import { busyBetween, getBookingSetup } from "@/lib/tools/store";

/**
 * The booking page of a published site (Starter and Pro, when the owner
 * switched bookings on): {slug}.stacksgpt.com/book. It works without
 * scripts, like the sites themselves: each choice is a link, and the last
 * step is a plain form that posts to /api/booking.
 */

export const dynamic = "force-dynamic";

type Search = { service?: string; day?: string; time?: string; booked?: string; error?: string };
type Params = { params: Promise<{ slug: string }>; searchParams?: Promise<Search> };

async function load(slug: string) {
  const data = await loadPublished(decodeURIComponent(slug));
  if (!data?.place || !data.site.plan.bookings) return null;
  const setup = await getBookingSetup(data.site.id);
  if (!setup?.enabled) return null;
  return { ...data, place: data.place, setup };
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const data = await load((await params).slug);
  if (!data) return { title: "Website", robots: { index: false } };
  const t = TOOLS_TEXT[siteLanguage(data.site.published.content)];
  return { title: { absolute: `${t.bookTitle} · ${data.place.name}`.slice(0, 70) }, robots: { index: false, follow: false }, icons: null };
}

export default async function BookPage({ params, searchParams }: Params) {
  const { slug } = await params;
  const q = (await searchParams) ?? {};
  const data = await load(slug);
  if (!data) notFound();
  if (data.site.domain && !slug.includes(".")) permanentRedirect(`${publicUrl(data.site)}/book`);

  const { setup, place } = data;
  const lang = siteLanguage(data.site.published.content);
  const t = TOOLS_TEXT[lang];
  const own = (await headers()).get(OWN_ADDRESS_HEADER) === "1";
  const base = own ? "" : `/s/${slug}`;
  const here = `${base}/book`;
  const href = (p: Search) => {
    const s = new URLSearchParams(Object.entries(p).filter((e): e is [string, string] => Boolean(e[1])));
    return s.size ? `${here}?${s}` : here;
  };

  const services = bookable(setup) ? setup.services : [];
  const service = services.length === 1 ? services[0] : services.find((s) => s.id === q.service);
  const now = new Date();
  const today = zonedDay(now, setup.timeZone);
  const busy = service ? await busyBetween(data.site.id, now, zonedTime(addDays(today, setup.daysAhead + 1), "00:00", setup.timeZone)) : [];
  const days = service ? freeDays(setup, service, busy, now) : [];
  const day = service ? (days.includes(q.day ?? "") ? q.day! : days[0]) : undefined;
  const times = service && day ? freeTimes(setup, service, day, busy, now) : [];
  const time = times.includes(q.time ?? "") ? q.time : undefined;

  const booked = q.booked === "1" && q.day && q.time && /^\d{4}-\d{2}-\d{2}$/.test(q.day) && /^\d\d:\d\d$/.test(q.time);
  const bookedService = setup.services.find((s) => s.id === q.service);

  return (
    <main className="bk" lang={lang} dir={LANGUAGES[lang].dir}>
      <header className="bk-head">
        <a href={base || "/"} className="bk-business">
          {place.name}
        </a>
      </header>
      <section className="bk-card">
        <h1>{t.bookTitle}</h1>
        {booked ? (
          <div className="bk-done" role="status">
            <p className="bk-done-title">
              {fill(t.booked, { service: bookedService?.name ?? "", when: formatWhen(zonedTime(q.day!, q.time!, setup.timeZone), setup.timeZone, lang) })}
            </p>
            <p>{t.bookedNote}</p>
            <a className="bk-link" href={base || "/"}>
              ← {place.name}
            </a>
          </div>
        ) : !services.length ? (
          <p className="bk-note">{t.noDays}</p>
        ) : (
          <>
            <p className="bk-lead">{t.bookLead}</p>
            {q.error && (
              <p className="bk-error" role="alert">
                {q.error === "taken" ? t.taken : t.error}
              </p>
            )}

            {services.length > 1 && (
              <div className="bk-step">
                <h2>{t.service}</h2>
                <div className="bk-options">
                  {services.map((s) => (
                    <a key={s.id} href={href({ service: s.id })} className={`bk-option${s.id === service?.id ? " is-on" : ""}`} aria-current={s.id === service?.id ? "true" : undefined}>
                      <span>{s.name}</span>
                      <small>{fill(t.minutes, { n: s.minutes })}</small>
                    </a>
                  ))}
                </div>
              </div>
            )}
            {services.length === 1 && service && (
              <p className="bk-only">
                <b>{service.name}</b> · {fill(t.minutes, { n: service.minutes })}
              </p>
            )}

            {service && !days.length && <p className="bk-note">{t.noDays}</p>}

            {service && day && (
              <div className="bk-step">
                <h2>{t.day}</h2>
                <div className="bk-days">
                  {days.map((d) => {
                    const label = formatDay(d, lang);
                    return (
                      <a key={d} href={href({ service: service.id, day: d })} className={`bk-day${d === day ? " is-on" : ""}`} aria-current={d === day ? "true" : undefined}>
                        <small>{label.weekday}</small>
                        <span>{label.date}</span>
                      </a>
                    );
                  })}
                </div>
              </div>
            )}

            {service && day && (
              <div className="bk-step">
                <h2>{t.time}</h2>
                {times.length ? (
                  <div className="bk-times">
                    {times.map((tm) => (
                      <a key={tm} href={`${href({ service: service.id, day, time: tm })}#details`} className={`bk-time${tm === time ? " is-on" : ""}`} aria-current={tm === time ? "true" : undefined}>
                        {formatWhen(zonedTime(day, tm, setup.timeZone), setup.timeZone, lang, false)}
                      </a>
                    ))}
                  </div>
                ) : (
                  <p className="bk-note">{t.noTimes}</p>
                )}
              </div>
            )}

            {service && day && time && (
              <form className="bk-step bk-form" id="details" method="post" action="/api/booking">
                <h2>{t.yourDetails}</h2>
                <p className="bk-summary">
                  <b>{service.name}</b>, {formatWhen(zonedTime(day, time, setup.timeZone), setup.timeZone, lang)}
                </p>
                <input type="hidden" name="s" value={data.site.domain ?? data.site.slug} />
                <input type="hidden" name="service" value={service.id} />
                <input type="hidden" name="day" value={day} />
                <input type="hidden" name="time" value={time} />
                <label>
                  <span>{t.name}</span>
                  <input name="name" required maxLength={80} autoComplete="name" />
                </label>
                <label>
                  <span>{t.contact}</span>
                  <input name="contact" required minLength={3} maxLength={120} autoComplete="email" />
                </label>
                <label>
                  <span>
                    {t.note} <small>({t.optional})</small>
                  </span>
                  <textarea name="note" maxLength={1000} rows={3} />
                </label>
                <div className="bk-hp" aria-hidden="true">
                  <input name="website" tabIndex={-1} autoComplete="off" />
                </div>
                <button type="submit" className="bk-send">
                  {t.confirm}
                </button>
              </form>
            )}
          </>
        )}
      </section>
    </main>
  );
}
