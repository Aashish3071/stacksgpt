/* eslint-disable @next/next/no-img-element -- Google photos stream through our signed proxy and must not enter the image optimiser cache. */
import type { CSSProperties, ReactNode } from "react";
import { photoUrl } from "@/lib/builder/crypto";
import type { PlaceReview } from "@/lib/builder/places";
import type { CtaKey, DayHours, ImageRef, SectionOf, SiteDocument } from "@/lib/builder/schema";
import { themeVars } from "@/lib/builder/theme";

export type LiveData = {
  reviews: PlaceReview[];
  photoCredits: Record<string, { displayName?: string; uri?: string }[]>;
  mapsEmbedKey?: string;
  /** Unclaimed previews can't take enquiries yet. */
  mode: "preview" | "live";
};

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

function imgSrc(ref: ImageRef | undefined, width: number) {
  if (!ref) return undefined;
  if (ref.kind === "google") return photoUrl(ref.photoName, width);
  return undefined; // Asset images arrive with claiming (Phase 2).
}

function Paragraphs({ text, className }: { text: string; className?: string }) {
  return (
    <>
      {text
        .split(/\n{2,}/)
        .filter(Boolean)
        .map((p, i) => (
          <p key={i} className={className}>
            <WithPlaceholders text={p} />
          </p>
        ))}
    </>
  );
}

/** Renders [[...]] placeholders as visible amber prompts for the owner. */
function WithPlaceholders({ text }: { text: string }) {
  const parts = text.split(/(\[\[[^\]]{1,80}\]\])/g);
  return (
    <>
      {parts.map((part, i) =>
        part.startsWith("[[") ? (
          <mark
            key={i}
            className="rounded px-1 py-0.5 text-[0.95em]"
            style={{ background: "#fff3c4", color: "#5c4400", outline: "1px dashed #c99700" }}
            title="Fill this in after you claim your site"
          >
            {part.slice(2, -2)}
          </mark>
        ) : (
          <span key={i}>{part}</span>
        ),
      )}
    </>
  );
}

function ctaFor(doc: SiteDocument, key: CtaKey): { href: string; label: string } | null {
  const b = doc.business;
  switch (key) {
    case "call":
      return b.phone ? { href: `tel:${b.phone.replace(/[^\d+]/g, "")}`, label: "Call now" } : ctaFor(doc, "enquire");
    case "whatsapp":
      return b.whatsapp ? { href: `https://wa.me/${b.whatsapp}`, label: "Chat on WhatsApp" } : ctaFor(doc, "call");
    case "book":
      return { href: "#contact", label: "Book an appointment" };
    case "enquire":
      return { href: "#contact", label: doc.businessType === "THERAPIST" ? "Send a private enquiry" : "Send an enquiry" };
    case "directions":
      return b.mapsUrl ? { href: b.mapsUrl, label: "Get directions" } : null;
  }
}

function Button({ href, children, variant = "primary" }: { href: string; children: ReactNode; variant?: "primary" | "ghost" }) {
  const external = href.startsWith("http");
  const style: CSSProperties =
    variant === "primary"
      ? { background: "var(--sg-primary)", color: "var(--sg-on-primary)" }
      : { border: "1.5px solid var(--sg-primary)", color: "var(--sg-primary)" };
  return (
    <a
      href={href}
      {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
      className="inline-flex min-h-[48px] items-center justify-center px-6 text-[15px] font-semibold no-underline transition-opacity hover:opacity-90"
      style={{ ...style, borderRadius: "var(--sg-radius)" }}
    >
      {children}
    </a>
  );
}

function SectionShell({ id, heading, children, tone = "bg" }: { id: string; heading: string; children: ReactNode; tone?: "bg" | "surface" }) {
  return (
    <section id={id} className="scroll-mt-20 px-5 py-14 sm:px-8 sm:py-20" style={{ background: `var(--sg-${tone})` }}>
      <div className="mx-auto max-w-5xl">
        {heading && (
          <h2 className="mb-8 text-[1.75rem] font-semibold leading-tight sm:text-[2.1rem]" style={{ fontFamily: "var(--sg-font-heading)" }}>
            <WithPlaceholders text={heading} />
          </h2>
        )}
        {children}
      </div>
    </section>
  );
}

function Hero({ s, doc }: { s: SectionOf<"hero">; doc: SiteDocument }) {
  const primary = ctaFor(doc, s.cta);
  const secondary = s.cta === "call" ? ctaFor(doc, doc.business.whatsapp ? "whatsapp" : "directions") : ctaFor(doc, "call");
  const src = imgSrc(s.imageRef, 1600);
  return (
    <section id="top" className="px-5 pb-14 pt-10 sm:px-8 sm:pb-20 sm:pt-16" style={{ background: "var(--sg-surface)" }}>
      <div className="mx-auto grid max-w-5xl items-center gap-10 md:grid-cols-[1.1fr_1fr]">
        <div>
          {doc.business.locality && (
            <p className="mb-3 text-sm font-medium uppercase tracking-[0.12em]" style={{ color: "var(--sg-muted)" }}>
              {doc.business.locality}
            </p>
          )}
          <h1 className="text-[2.3rem] font-semibold leading-[1.08] sm:text-[3.1rem]" style={{ fontFamily: "var(--sg-font-heading)" }}>
            <WithPlaceholders text={s.heading} />
          </h1>
          <p className="mt-5 max-w-xl text-lg leading-relaxed" style={{ color: "var(--sg-muted)" }}>
            <WithPlaceholders text={s.subheading} />
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            {primary && <Button href={primary.href}>{primary.label}</Button>}
            {secondary && secondary.href !== primary?.href && (
              <Button href={secondary.href} variant="ghost">
                {secondary.label}
              </Button>
            )}
          </div>
          {typeof doc.business.rating === "number" && doc.business.ratingCount ? (
            <p className="mt-6 text-sm" style={{ color: "var(--sg-muted)" }}>
              Rated {doc.business.rating.toFixed(1)} out of 5 by {doc.business.ratingCount} people on Google
            </p>
          ) : null}
        </div>
        {src && (
          <img
            src={src}
            alt={`${doc.business.name}`}
            className="aspect-[4/3] w-full object-cover"
            style={{ borderRadius: "var(--sg-radius)" }}
            fetchPriority="high"
          />
        )}
      </div>
    </section>
  );
}

function Services({ s }: { s: SectionOf<"services"> }) {
  return (
    <SectionShell id={s.id} heading={s.heading}>
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {s.items.map((item, i) => (
          <li key={i} className="p-6" style={{ background: "var(--sg-surface)", borderRadius: "var(--sg-radius)" }}>
            <h3 className="text-lg font-semibold" style={{ fontFamily: "var(--sg-font-heading)" }}>
              <WithPlaceholders text={item.title} />
            </h3>
            <p className="mt-2 leading-relaxed" style={{ color: "var(--sg-muted)" }}>
              <WithPlaceholders text={item.description} />
            </p>
            {item.price && <p className="mt-3 font-semibold">{item.price}</p>}
          </li>
        ))}
      </ul>
    </SectionShell>
  );
}

function About({ s }: { s: SectionOf<"about"> }) {
  const src = imgSrc(s.imageRef, 1000);
  return (
    <SectionShell id={s.id} heading={s.heading} tone="surface">
      <div className={`grid gap-10 ${src ? "md:grid-cols-[1.2fr_1fr]" : ""}`}>
        <div className="max-w-2xl space-y-4 text-[1.05rem] leading-relaxed">
          <Paragraphs text={s.body} />
        </div>
        {src && <img src={src} alt="" loading="lazy" className="aspect-[4/3] w-full object-cover" style={{ borderRadius: "var(--sg-radius)" }} />}
      </div>
    </SectionShell>
  );
}

function Team({ s }: { s: SectionOf<"team"> }) {
  if (!s.members.length) return null;
  return (
    <SectionShell id={s.id} heading={s.heading}>
      <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {s.members.map((m, i) => (
          <li key={i}>
            <h3 className="font-semibold">{m.name}</h3>
            <p style={{ color: "var(--sg-muted)" }}>{m.role}</p>
            {m.bio && <p className="mt-2">{m.bio}</p>}
          </li>
        ))}
      </ul>
    </SectionShell>
  );
}

function Gallery({ s, live }: { s: SectionOf<"gallery">; live: LiveData }) {
  if (!s.images.length) return null;
  const credits = new Set<string>();
  for (const ref of s.images) {
    if (ref.kind === "google") for (const c of live.photoCredits[ref.photoName] ?? []) if (c.displayName) credits.add(c.displayName);
  }
  return (
    <SectionShell id={s.id} heading={s.heading} tone="surface">
      <div className={s.layout === "masonry" ? "columns-1 gap-4 sm:columns-2 lg:columns-3" : "grid grid-cols-2 gap-3 md:grid-cols-3"}>
        {s.images.map((ref, i) => {
          const src = imgSrc(ref, 900);
          return src ? (
            <img
              key={i}
              src={src}
              alt=""
              loading="lazy"
              className={s.layout === "masonry" ? "mb-4 w-full break-inside-avoid" : "aspect-square w-full object-cover"}
              style={{ borderRadius: "var(--sg-radius)" }}
            />
          ) : null;
        })}
      </div>
      {credits.size > 0 && (
        <p className="mt-4 text-xs" style={{ color: "var(--sg-muted)" }}>
          Photos from Google: {[...credits].slice(0, 6).join(", ")}
        </p>
      )}
    </SectionShell>
  );
}

function Reviews({ s, live, doc }: { s: SectionOf<"reviews">; live: LiveData; doc: SiteDocument }) {
  const reviews = live.reviews.filter((r) => r.text).slice(0, 3);
  if (!reviews.length) return null;
  return (
    <SectionShell id={s.id} heading={s.heading}>
      <ul className="grid gap-4 md:grid-cols-3">
        {reviews.map((r, i) => (
          <li key={i} className="flex flex-col p-6" style={{ background: "var(--sg-surface)", borderRadius: "var(--sg-radius)" }}>
            {typeof r.rating === "number" && (
              <p aria-label={`${r.rating} out of 5`} className="text-sm" style={{ color: "var(--sg-primary)" }}>
                {"★".repeat(Math.round(r.rating))}
                <span style={{ opacity: 0.3 }}>{"★".repeat(5 - Math.round(r.rating))}</span>
              </p>
            )}
            <p className="mt-3 line-clamp-6 flex-1 leading-relaxed">{r.text}</p>
            <p className="mt-4 text-sm" style={{ color: "var(--sg-muted)" }}>
              {r.authorUri ? (
                <a href={r.authorUri} target="_blank" rel="noopener noreferrer nofollow" style={{ color: "inherit" }}>
                  {r.author}
                </a>
              ) : (
                r.author
              )}
              {r.relativeTime ? `, ${r.relativeTime}` : ""}
            </p>
          </li>
        ))}
      </ul>
      <p className="mt-4 text-xs" style={{ color: "var(--sg-muted)" }}>
        Reviews from Google.{" "}
        {doc.business.mapsUrl && (
          <a href={doc.business.mapsUrl} target="_blank" rel="noopener noreferrer" style={{ color: "inherit" }}>
            See all reviews
          </a>
        )}
      </p>
    </SectionShell>
  );
}

function Faq({ s }: { s: SectionOf<"faq"> }) {
  return (
    <SectionShell id={s.id} heading={s.heading} tone="surface">
      <div className="max-w-3xl divide-y" style={{ borderColor: "var(--sg-accent)" }}>
        {s.items.map((f, i) => (
          <details key={i} className="group py-4" style={{ borderColor: "var(--sg-accent)" }}>
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-lg font-medium">
              <span className="flex-1">
                <WithPlaceholders text={f.q} />
              </span>
              <span aria-hidden className="text-2xl transition-transform group-open:rotate-45" style={{ color: "var(--sg-primary)" }}>
                +
              </span>
            </summary>
            <p className="mt-3 leading-relaxed" style={{ color: "var(--sg-muted)" }}>
              <WithPlaceholders text={f.a} />
            </p>
          </details>
        ))}
      </div>
    </SectionShell>
  );
}

function groupHours(hours: DayHours[]) {
  const byDay = new Map<number, string[]>();
  for (const h of hours) byDay.set(h.day, [...(byDay.get(h.day) ?? []), `${fmt(h.open)} to ${fmt(h.close)}`]);
  // Monday first, Sunday last: how Indian businesses usually list timings.
  return [1, 2, 3, 4, 5, 6, 0].map((d) => ({ day: DAYS[d], ranges: byDay.get(d) ?? [] }));
}

function fmt(hhmm: string) {
  if (hhmm === "23:59") return "midnight";
  const [h, m] = hhmm.split(":").map(Number);
  const suffix = h >= 12 ? "pm" : "am";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return m ? `${h12}:${String(m).padStart(2, "0")} ${suffix}` : `${h12} ${suffix}`;
}

function HoursMap({ s, doc, live }: { s: SectionOf<"hoursMap">; doc: SiteDocument; live: LiveData }) {
  const b = doc.business;
  const embed =
    live.mapsEmbedKey && b.placeId
      ? `https://www.google.com/maps/embed/v1/place?key=${encodeURIComponent(live.mapsEmbedKey)}&q=place_id:${encodeURIComponent(b.placeId)}`
      : null;
  return (
    <SectionShell id={s.id} heading={s.heading}>
      <div className="grid gap-10 md:grid-cols-2">
        <div>
          {b.hours?.length ? (
            <table className="w-full text-[15px]">
              <tbody>
                {groupHours(b.hours).map((row) => (
                  <tr key={row.day} className="border-b" style={{ borderColor: "var(--sg-accent)" }}>
                    <th scope="row" className="py-2.5 pr-4 text-left font-medium">
                      {row.day}
                    </th>
                    <td className="py-2.5 text-right" style={{ color: row.ranges.length ? undefined : "var(--sg-muted)" }}>
                      {row.ranges.length ? row.ranges.join(", ") : "Closed"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : null}
          {b.address && <p className="mt-6 leading-relaxed">{b.address}</p>}
          {b.mapsUrl && (
            <div className="mt-6">
              <Button href={b.mapsUrl} variant="ghost">
                Get directions
              </Button>
            </div>
          )}
        </div>
        {embed && (
          <iframe
            title={`Map showing ${b.name}`}
            src={embed}
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
            className="h-80 w-full border-0"
            style={{ borderRadius: "var(--sg-radius)" }}
          />
        )}
      </div>
    </SectionShell>
  );
}

function Contact({ s, doc, live }: { s: SectionOf<"contact">; doc: SiteDocument; live: LiveData }) {
  const b = doc.business;
  const call = ctaFor(doc, "call");
  const field = "w-full border px-4 py-3 text-base";
  const fieldStyle: CSSProperties = { borderColor: "var(--sg-muted)", borderRadius: "var(--sg-radius)", background: "var(--sg-bg)" };
  return (
    <SectionShell id="contact" heading={s.heading} tone="surface">
      <div className="grid gap-10 md:grid-cols-[1fr_1.2fr]">
        <div className="space-y-3">
          {b.phone && (
            <p>
              <span className="block text-sm" style={{ color: "var(--sg-muted)" }}>
                Phone
              </span>
              <a href={call?.href} className="text-lg font-semibold" style={{ color: "var(--sg-text)" }}>
                {b.phone}
              </a>
            </p>
          )}
          {b.whatsapp && (
            <p>
              <a href={`https://wa.me/${b.whatsapp}`} target="_blank" rel="noopener noreferrer" style={{ color: "var(--sg-primary)" }}>
                Chat on WhatsApp
              </a>
            </p>
          )}
          {b.address && (
            <p>
              <span className="block text-sm" style={{ color: "var(--sg-muted)" }}>
                Address
              </span>
              {b.address}
            </p>
          )}
        </div>
        {s.formEnabled && (
          <form className="space-y-4" aria-describedby={live.mode === "preview" ? "form-note" : undefined}>
            <fieldset disabled={live.mode === "preview"} className="space-y-4">
              <label className="block">
                <span className="mb-1 block text-sm font-medium">Name</span>
                <input name="name" required autoComplete="name" className={field} style={fieldStyle} />
              </label>
              <label className="block">
                <span className="mb-1 block text-sm font-medium">Phone</span>
                <input name="phone" type="tel" required autoComplete="tel" className={field} style={fieldStyle} />
              </label>
              <label className="block">
                <span className="mb-1 block text-sm font-medium">Message</span>
                <textarea name="message" rows={4} className={field} style={fieldStyle} />
              </label>
              <label className="flex items-start gap-3 text-sm">
                <input type="checkbox" name="consent" required className="mt-1 h-4 w-4" />
                <span style={{ color: "var(--sg-muted)" }}>{s.consentText}</span>
              </label>
              <button
                type="submit"
                className="min-h-[48px] w-full px-6 font-semibold disabled:opacity-60"
                style={{ background: "var(--sg-primary)", color: "var(--sg-on-primary)", borderRadius: "var(--sg-radius)" }}
              >
                Send
              </button>
            </fieldset>
            {live.mode === "preview" && (
              <p id="form-note" className="text-sm" style={{ color: "var(--sg-muted)" }}>
                This form starts working once the owner claims the website.
              </p>
            )}
          </form>
        )}
      </div>
    </SectionShell>
  );
}

function CtaBand({ s, doc }: { s: SectionOf<"ctaBand">; doc: SiteDocument }) {
  const cta = ctaFor(doc, s.cta);
  return (
    <section className="px-5 py-14 sm:px-8" style={{ background: "var(--sg-primary)", color: "var(--sg-on-primary)" }}>
      <div className="mx-auto flex max-w-5xl flex-col items-start justify-between gap-6 sm:flex-row sm:items-center">
        <h2 className="text-2xl font-semibold sm:text-3xl" style={{ fontFamily: "var(--sg-font-heading)" }}>
          <WithPlaceholders text={s.heading} />
        </h2>
        {cta && (
          <a
            href={cta.href}
            className="inline-flex min-h-[48px] items-center px-6 font-semibold no-underline"
            style={{ background: "var(--sg-on-primary)", color: "var(--sg-primary)", borderRadius: "var(--sg-radius)" }}
          >
            {cta.label}
          </a>
        )}
      </div>
    </section>
  );
}

export default function SiteRenderer({ doc, live }: { doc: SiteDocument; live: LiveData }) {
  const call = ctaFor(doc, "call");
  const vars = themeVars(doc.theme) as CSSProperties;
  return (
    <div
      className="min-h-screen text-[16px] antialiased"
      style={{ ...vars, background: "var(--sg-bg)", color: "var(--sg-text)", fontFamily: "var(--sg-font-body)" }}
    >
      <header
        className="sticky top-0 z-20 border-b px-5 py-3 backdrop-blur sm:px-8"
        style={{ background: "color-mix(in srgb, var(--sg-bg) 92%, transparent)", borderColor: "var(--sg-accent)" }}
      >
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4">
          <a href="#top" className="truncate text-lg font-semibold no-underline" style={{ color: "var(--sg-text)", fontFamily: "var(--sg-font-heading)" }}>
            {doc.business.name}
          </a>
          {call && (
            <a
              href={call.href}
              className="shrink-0 px-4 py-2 text-sm font-semibold no-underline"
              style={{ background: "var(--sg-primary)", color: "var(--sg-on-primary)", borderRadius: "var(--sg-radius)" }}
            >
              {call.label}
            </a>
          )}
        </div>
      </header>

      <main>
        {doc.sections
          .filter((s) => s.visible)
          .map((s) => {
            switch (s.type) {
              case "hero":
                return <Hero key={s.id} s={s} doc={doc} />;
              case "services":
                return <Services key={s.id} s={s} />;
              case "about":
                return <About key={s.id} s={s} />;
              case "team":
                return <Team key={s.id} s={s} />;
              case "gallery":
                return <Gallery key={s.id} s={s} live={live} />;
              case "reviews":
                return <Reviews key={s.id} s={s} live={live} doc={doc} />;
              case "faq":
                return <Faq key={s.id} s={s} />;
              case "hoursMap":
                return <HoursMap key={s.id} s={s} doc={doc} live={live} />;
              case "contact":
                return <Contact key={s.id} s={s} doc={doc} live={live} />;
              case "ctaBand":
                return <CtaBand key={s.id} s={s} doc={doc} />;
            }
          })}
      </main>

      <footer className="px-5 py-10 text-sm sm:px-8" style={{ color: "var(--sg-muted)" }}>
        <div className="mx-auto flex max-w-5xl flex-col gap-2 sm:flex-row sm:justify-between">
          <p>
            © {new Date().getFullYear()} {doc.business.name}
          </p>
          <p>
            Business details from Google.{" "}
            <a href="https://stacksgpt.com/sites?utm_source=site_footer" target="_blank" rel="noopener" style={{ color: "inherit" }}>
              Website by StacksGPT
            </a>
          </p>
        </div>
      </footer>

      {doc.business.whatsapp && (
        <a
          href={`https://wa.me/${doc.business.whatsapp}`}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Chat on WhatsApp"
          className="fixed bottom-5 right-5 z-30 flex h-14 w-14 items-center justify-center rounded-full shadow-lg"
          style={{ background: "#1fa855", color: "#fff" }}
        >
          <svg viewBox="0 0 24 24" width="28" height="28" fill="currentColor" aria-hidden>
            <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.2-.4.3-.4.8-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6.5-.1 1.5-.6 1.8-1.2.2-.6.2-1.1.1-1.2l-.4-.2Z" />
          </svg>
        </a>
      )}
    </div>
  );
}
