/**
 * Product visuals for the StacksGPT marketing page: a Google-style listing,
 * the website built from it, and small previews per business type.
 * The businesses shown are fictional examples.
 */

import { fill, type Messages } from "@/lib/i18n/messages";

type Art = Messages["art"];

export function LogoMark({ size = 30 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden>
      <path d="M16 31.5s11.5-9.9 11.5-19A11.5 11.5 0 0 0 4.5 12.5c0 9.1 11.5 19 11.5 19z" fill="#5740b3" />
      <path d="M9.5 9.2a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1.3h-13z" fill="#c8f19a" />
      <path d="M9.5 10.5h13v6.3a2 2 0 0 1-2 2h-9a2 2 0 0 1-2-2z" fill="#fff" />
      <rect x="11.5" y="12.4" width="5.5" height="1.7" rx="0.85" fill="#5740b3" />
      <rect x="11.5" y="15.1" width="8.5" height="1.5" rx="0.75" fill="#b9c8fb" />
    </svg>
  );
}

/** Drawn stars, so they render the same on every phone. */
export function Stars({ size = 12, n = 5 }: { size?: number; n?: number }) {
  return (
    <span className="stars" aria-hidden>
      {Array.from({ length: n }, (_, i) => (
        <svg key={i} width={size} height={size} viewBox="0 0 20 20">
          <path d="M10 1.6l2.5 5.3 5.8.7-4.3 4 1.1 5.8L10 14.6l-5.1 2.8 1.1-5.8-4.3-4 5.8-.7z" fill="#f5a524" />
        </svg>
      ))}
    </span>
  );
}

export function Tick() {
  return (
    <svg width="22" height="22" viewBox="0 0 22 22" aria-hidden className="mark">
      <circle cx="11" cy="11" r="11" fill="#fff" />
      <path d="M6.6 11.3l3 3 5.8-6.2" fill="none" stroke="#2558f5" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function Cross() {
  return (
    <svg width="22" height="22" viewBox="0 0 22 22" aria-hidden className="mark">
      <circle cx="11" cy="11" r="11" fill="#fde8e8" />
      <path d="M7.6 7.6l6.8 6.8M14.4 7.6l-6.8 6.8" stroke="#c03a3a" strokeWidth="2.1" strokeLinecap="round" />
    </svg>
  );
}

function PhoneGlyph({ size = 12, color = "#fff" }: { size?: number; color?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden>
      <path d="M6.6 2.8c.5-.4 1.3-.3 1.7.3l2.2 3.3c.4.6.3 1.3-.2 1.8L8.9 9.4a12.6 12.6 0 0 0 5.7 5.7l1.2-1.4c.5-.5 1.2-.6 1.8-.2l3.3 2.2c.6.4.7 1.2.3 1.7l-1.6 2.1c-.6.8-1.6 1.1-2.6.8C10.6 18.5 5.5 13.4 3.6 7.1c-.3-1 0-2 .8-2.6z" fill={color} />
    </svg>
  );
}

/* ---------- tiny "photos" used in the listing and gallery ---------- */

export function Thumb({ kind }: { kind: "chair" | "desk" | "smile" | "team" }) {
  if (kind === "chair")
    return (
      <svg viewBox="0 0 40 40" className="thumb" aria-hidden>
        <rect width="40" height="40" fill="#cfe0f7" />
        <rect y="29" width="40" height="11" fill="#b5cbeb" />
        <path d="M8 27l5-4h14l4-4" fill="none" stroke="#fff" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
        <rect x="9" y="26" width="20" height="3" rx="1.5" fill="#2558f5" />
        <path d="M33 29V12h-6" fill="none" stroke="#7d97c9" strokeWidth="1.5" />
      </svg>
    );
  if (kind === "desk")
    return (
      <svg viewBox="0 0 40 40" className="thumb" aria-hidden>
        <rect width="40" height="40" fill="#f3dcc9" />
        <rect x="6" y="8" width="12" height="9" rx="1" fill="#fbefe4" />
        <rect y="30" width="40" height="10" fill="#e3c3a8" />
        <rect x="5" y="22" width="30" height="9" rx="1.5" fill="#9b6b4b" />
        <circle cx="27" cy="16" r="3.2" fill="#3b2a20" />
        <path d="M22 22a5 5 0 0 1 10 0z" fill="#3b7a8c" />
      </svg>
    );
  if (kind === "smile")
    return (
      <svg viewBox="0 0 40 40" className="thumb" aria-hidden>
        <rect width="40" height="40" fill="#d6ead8" />
        <circle cx="20" cy="17" r="8" fill="#c98f6b" />
        <path d="M13 13a7.5 7.5 0 0 1 14 0c-2-1.5-4-2-7-2s-5 .5-7 2z" fill="#2b211c" />
        <path d="M16 19.5q4 3.5 8 0z" fill="#fff" />
        <path d="M8 40a12 12 0 0 1 24 0z" fill="#5b8f6a" />
      </svg>
    );
  return (
    <svg viewBox="0 0 40 40" className="thumb" aria-hidden>
      <rect width="40" height="40" fill="#e4dbf4" />
      <circle cx="14" cy="17" r="5" fill="#b9805e" />
      <circle cx="26" cy="16" r="5" fill="#d9a27f" />
      <path d="M5 40a9 9 0 0 1 18 0z" fill="#fff" />
      <path d="M17 40a9 9 0 0 1 18 0z" fill="#2558f5" />
      <path d="M21.5 13a5 5 0 0 1 9 0c-1.2-.8-2.6-1-4.5-1s-3.3.2-4.5 1z" fill="#2b211c" />
    </svg>
  );
}

export function Pin({ size = 18, color = "#ea4335" }: { size?: number; color?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden>
      <path d="M12 22s7-6.4 7-12a7 7 0 1 0-14 0c0 5.6 7 12 7 12z" fill={color} />
      <circle cx="12" cy="10" r="2.6" fill="#fff" />
    </svg>
  );
}

/* ---------- hero: paste bar ---------- */

export function PasteBar({ t }: { t: Art }) {
  return (
    <div className="paste" aria-hidden>
      <span className="paste-icon">
        <Pin size={20} />
      </span>
      <span className="paste-field">
        <span className="paste-typed">maps.app.goo.gl/SmileParkDental</span>
        <span className="caret" />
      </span>
      <span className="paste-btn">{t.typing}</span>
    </div>
  );
}

/* ---------- hero: listing card ---------- */

export function ListingCard({ t }: { t: Art }) {
  return (
    <div className="listing" aria-hidden>
      <div className="listing-tag">{t.listingTag}</div>
      <div className="listing-map">
        <svg viewBox="0 0 300 96" preserveAspectRatio="xMidYMid slice">
          <rect width="300" height="96" fill="#e8f0e6" />
          <path d="M-10 70 C 70 50, 130 90, 200 62 S 290 40, 320 52" fill="none" stroke="#fff" strokeWidth="12" />
          <path d="M80 -10 L 104 110" stroke="#fff" strokeWidth="8" />
          <path d="M220 -10 L 204 110" stroke="#fde9a8" strokeWidth="8" />
          <rect x="16" y="10" width="40" height="26" rx="4" fill="#cfe3cb" />
          <rect x="244" y="62" width="44" height="24" rx="4" fill="#cfe3cb" />
        </svg>
        <span className="listing-pin">
          <Pin size={34} />
        </span>
      </div>
      <div className="listing-body">
        <p className="l-name">Smile Park Dental</p>
        <p className="l-rating">
          <b>4.9</b> <Stars /> <span className="l-muted">(186)</span>
        </p>
        <p className="l-muted">{t.kindAndArea}</p>
        <p>
          <span className="l-open">{t.open}</span> <span className="l-muted">· {t.closes}</span>
        </p>
        <div className="l-photos">
          <Thumb kind="chair" />
          <Thumb kind="desk" />
          <Thumb kind="smile" />
          <Thumb kind="team" />
        </div>
        <div className="l-actions">
          <span>{t.call}</span>
          <span>{t.directions}</span>
          <span>{t.share}</span>
        </div>
      </div>
    </div>
  );
}

/* ---------- hero: the flow lane ---------- */

export function FlowLane({ t }: { t: Art }) {
  return (
    <div className="lane" aria-hidden>
      <div className="lane-track" />
      {t.chips.map((c, i) => (
        <span key={c} className="chip" style={{ animationDelay: `-${i}s` }}>
          {c}
        </span>
      ))}
    </div>
  );
}

/* ---------- hero: the website ---------- */

export function WebsiteMock({ t }: { t: Art }) {
  return (
    <div className="browser" aria-hidden>
      <div className="browser-bar">
        <span className="dots">
          <i />
          <i />
          <i />
        </span>
        <span className="url">smileparkdental.stacksgpt.com</span>
      </div>
      <div className="site">
        <div className="site-nav">
          <span className="site-brand">
            <span className="site-logo">S</span>Smile Park Dental
          </span>
          <span className="site-call">
            <PhoneGlyph /> {t.callNow}
          </span>
        </div>
        <div className="site-hero">
          <div>
            <p className="site-kicker">{t.siteKicker}</p>
            <p className="site-title">{t.siteTitle}</p>
            <div className="site-ctas">
              <span className="btn-solid">{t.book}</span>
              <span className="btn-line">{t.getDirections}</span>
            </div>
          </div>
          <div className="site-photo">
            <ClinicScene />
          </div>
        </div>
        <div className="site-review">
          <Stars size={13} />
          <span>
            <b>4.9</b> {fill(t.reviews, { rating: "", count: 186 }).trim()}
          </span>
          <span className="quote">&ldquo;{t.quote}&rdquo;</span>
        </div>
        <div className="site-info">
          <div>
            <p className="lbl">{t.hours}</p>
            <p>{t.hoursValue}</p>
          </div>
          <div>
            <p className="lbl">{t.phone}</p>
            <p>{t.tapToCall}</p>
          </div>
          <div>
            <p className="lbl">{t.address}</p>
            <p>{t.street}</p>
          </div>
        </div>
      </div>
    </div>
  );
}

function ClinicScene() {
  return (
    <svg viewBox="0 0 240 170" preserveAspectRatio="xMidYMid slice">
      <rect width="240" height="170" fill="#dbe7fb" />
      <rect y="122" width="240" height="48" fill="#c6d6f3" />
      <rect x="150" y="20" width="62" height="54" rx="4" fill="#f4f8ff" />
      <path d="M181 20 V74 M150 47 H212" stroke="#c6d6f3" strokeWidth="3" />
      <path d="M192 122 V56 H162" fill="none" stroke="#8ea6d8" strokeWidth="4" />
      <path d="M146 50 H176 L170 64 H152 Z" fill="#fff" />
      <path d="M42 114 L62 98 H132 L146 82" fill="none" stroke="#fff" strokeWidth="16" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="48" y="110" width="98" height="10" rx="5" fill="#2558f5" />
      <path d="M97 120 V134 M77 134 H117" stroke="#5e7bc4" strokeWidth="5" strokeLinecap="round" />
      <rect x="20" y="66" width="18" height="42" rx="4" fill="#f4f8ff" />
      <path d="M29 66 C 22 52, 24 40, 29 34 C 34 40, 36 52, 29 66 Z" fill="#6fb98a" />
    </svg>
  );
}

/* ---------- business-type previews ---------- */

type Theme = { bg: string; ink: string; accent: string; soft: string; font?: string };

export function MiniSite({
  theme,
  url,
  name,
  title,
  button,
  art,
}: {
  theme: Theme;
  url: string;
  name: string;
  title: string;
  button: string;
  art: React.ReactNode;
}) {
  return (
    <div className="mini" aria-hidden style={{ background: theme.bg, color: theme.ink }}>
      <div className="mini-bar">
        <span className="dots">
          <i />
          <i />
          <i />
        </span>
        <span className="url">{url}</span>
      </div>
      <div className="mini-nav">
        <span style={{ fontFamily: theme.font }}>{name}</span>
        <span className="mini-links">
          <i style={{ background: theme.ink }} />
          <i style={{ background: theme.ink }} />
          <i style={{ background: theme.ink }} />
        </span>
      </div>
      <div className="mini-hero">
        <p className="mini-title" style={{ fontFamily: theme.font }}>
          {title}
        </p>
        <span className="mini-btn" style={{ background: theme.accent }}>
          {button}
        </span>
      </div>
      <div className="mini-art" style={{ background: theme.soft }}>
        {art}
      </div>
    </div>
  );
}

export function DentistArt() {
  return (
    <svg viewBox="0 0 280 120" preserveAspectRatio="xMidYMid slice">
      <rect y="88" width="280" height="32" fill="#bfe3df" />
      <path d="M70 84 L94 66 H190 L206 50" fill="none" stroke="#fff" strokeWidth="18" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="78" y="80" width="112" height="11" rx="5.5" fill="#0f766e" />
      <path d="M134 91 V104 M112 104 H156" stroke="#0f766e" strokeWidth="5" strokeLinecap="round" />
      <path d="M226 88 V30 H196" fill="none" stroke="#5fa8a0" strokeWidth="4" />
      <path d="M180 24 H212 L206 38 H186 Z" fill="#fff" />
    </svg>
  );
}

export function TherapistArt() {
  return (
    <svg viewBox="0 0 280 120" preserveAspectRatio="xMidYMid slice">
      <rect y="92" width="280" height="28" fill="#dcd3ec" />
      <rect x="40" y="52" width="70" height="40" rx="14" fill="#8b7bb8" />
      <rect x="46" y="74" width="62" height="18" rx="8" fill="#a597cc" />
      <rect x="170" y="52" width="70" height="40" rx="14" fill="#6f8f7a" />
      <rect x="172" y="74" width="62" height="18" rx="8" fill="#8fab98" />
      <path d="M140 92 L132 70 H148 Z" fill="#c9a27a" />
      <path d="M140 70 C 126 60, 126 44, 132 38 C 140 48, 140 60, 140 70 Z" fill="#6f8f7a" />
      <path d="M140 70 C 154 58, 156 46, 152 36 C 144 46, 140 58, 140 70 Z" fill="#6f8f7a" />
    </svg>
  );
}

export function InteriorArt() {
  return (
    <svg viewBox="0 0 280 120" preserveAspectRatio="xMidYMid slice">
      <rect y="94" width="280" height="26" fill="#e9d6c5" />
      <rect x="110" y="14" width="64" height="40" rx="2" fill="#fbf4ec" />
      <path d="M116 48 L134 30 L146 40 L154 33 L168 48 Z" fill="#c2643c" />
      <rect x="62" y="56" width="150" height="30" rx="12" fill="#3b3a36" />
      <rect x="52" y="70" width="170" height="24" rx="10" fill="#57554f" />
      <path d="M240 94 V40" stroke="#3b3a36" strokeWidth="3" />
      <path d="M226 40 H254 L247 20 H233 Z" fill="#c2643c" />
    </svg>
  );
}

/* ---------- "what comes across" vignettes ---------- */

function Arrow() {
  return (
    <svg width="26" height="14" viewBox="0 0 26 14" className="mv-arrow" aria-hidden>
      <path d="M1 7h21M17 2l5 5-5 5" fill="none" stroke="#2558f5" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function Pair({ from, to }: { from: React.ReactNode; to: React.ReactNode }) {
  return (
    <div className="mv" aria-hidden>
      <div className="mv-from">{from}</div>
      <Arrow />
      <div className="mv-to">{to}</div>
    </div>
  );
}

/** The six "from your listing → on your website" pairs, in the order of the landing page. */
export function vignettes(t: Art) {
  return {
  reviews: (
    <Pair
      from={
        <span className="mv-line">
          <b>4.9</b> <Stars size={10} /> <span className="mv-muted">(186)</span>
        </span>
      }
      to={
        <div className="mv-quote">
          <Stars size={10} />
          <p>&ldquo;{t.shortQuote}&rdquo;</p>
          <span className="mv-muted">Priya S.</span>
        </div>
      }
    />
  ),
  hours: (
    <Pair
      from={
        <span className="mv-line">
          <span className="mv-open">{t.open}</span> <span className="mv-muted">· {t.closes}</span>
        </span>
      }
      to={
        <div className="mv-hours">
          <p>
            <span>{t.weekdays}</span>
            <span>{t.weekdayHours}</span>
          </p>
          <p>
            <span>{t.sunday}</span>
            <span className="mv-muted">{t.closed}</span>
          </p>
        </div>
      }
    />
  ),
  photos: (
    <Pair
      from={
        <span className="mv-thumbs">
          <Thumb kind="chair" />
          <Thumb kind="desk" />
        </span>
      }
      to={
        <div className="mv-gallery">
          <Thumb kind="chair" />
          <Thumb kind="desk" />
          <Thumb kind="smile" />
          <Thumb kind="team" />
        </div>
      }
    />
  ),
  phone: (
    <Pair
      from={<span className="mv-pill">{t.call}</span>}
      to={
        <span className="mv-callbtn">
          <PhoneGlyph size={13} /> {t.callClinic}
        </span>
      }
    />
  ),
  address: (
    <Pair
      from={
        <span className="mv-line">
          <Pin size={13} /> {t.area}
        </span>
      }
      to={
        <div className="mv-map">
          <svg viewBox="0 0 120 56" preserveAspectRatio="xMidYMid slice">
            <rect width="120" height="56" fill="#e8f0e6" />
            <path d="M-4 40 C 30 30, 60 50, 124 30" fill="none" stroke="#fff" strokeWidth="7" />
            <path d="M44 -4 L 54 60" stroke="#fff" strokeWidth="5" />
          </svg>
          <span className="mv-mappin">
            <Pin size={18} />
          </span>
          <span className="mv-dir">{t.getDirections}</span>
        </div>
      }
    />
  ),
  services: (
    <Pair
      from={<span className="mv-line mv-muted">{t.servicesLine}</span>}
      to={
        <div className="mv-chips">
          {t.services.map((s) => (
            <span key={s}>{s}</span>
          ))}
        </div>
      }
    />
  ),
  };
}
