/**
 * Quiet, single-colour line drawings and a realistic browser mockup.
 * Kept deliberately calm: thin strokes, no tilt, no decoration.
 */

const line = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.6,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
};

export function LogoMark({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 28 28" aria-hidden>
      <rect width="28" height="28" rx="7" fill="#1f4d3f" />
      <rect x="7" y="16" width="14" height="4" rx="1.2" fill="#f7f4ee" />
      <rect x="7" y="11" width="14" height="4" rx="1.2" fill="#f7f4ee" opacity="0.75" />
      <rect x="7" y="6" width="14" height="4" rx="1.2" fill="#d9b77a" />
    </svg>
  );
}

export function Check() {
  return (
    <svg width="22" height="22" viewBox="0 0 22 22" aria-hidden className="check">
      <circle cx="11" cy="11" r="11" fill="#e3ece6" />
      <path d="M6.5 11.4 L9.6 14.4 L15.6 7.9" fill="none" stroke="#1f4d3f" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** A believable example of the kind of site StacksGPT will make. */
export function BrowserMockup() {
  return (
    <figure className="browser" aria-label="Example of a website made from a Google listing">
      <div className="browser-bar" aria-hidden>
        <span className="b-dot" />
        <span className="b-dot" />
        <span className="b-dot" />
        <span className="b-url">smilestudiodental.in</span>
      </div>
      <div className="site" aria-hidden>
        <div className="site-nav">
          <span className="site-brand">Smile Studio Dental</span>
          <span className="site-links">
            <span>Treatments</span>
            <span>Timings</span>
            <span>Contact</span>
          </span>
        </div>
        <div className="site-hero">
          <div>
            <p className="site-kicker">Dental clinic in Andheri West, Mumbai</p>
            <p className="site-title">Gentle dental care for the whole family</p>
            <p className="site-rating">
              <span className="stars">★★★★★</span> 4.9 from 186 Google reviews
            </p>
            <div className="site-ctas">
              <span className="site-btn">Call the clinic</span>
              <span className="site-btn ghost">Get directions</span>
            </div>
          </div>
          <div className="site-photo">
            <ClinicScene />
          </div>
        </div>
        <div className="site-strip">
          <div>
            <p className="site-label">Open today</p>
            <p>10 am to 9 pm</p>
          </div>
          <div>
            <p className="site-label">Treatments</p>
            <p>Check-ups, cleaning, braces</p>
          </div>
          <div>
            <p className="site-label">Address</p>
            <p>Lokhandwala Road</p>
          </div>
        </div>
      </div>
      <figcaption className="browser-cap">Example website. The clinic is fictional.</figcaption>
    </figure>
  );
}

/** Soft, flat "photo" of a treatment room. */
function ClinicScene() {
  return (
    <svg viewBox="0 0 240 180" preserveAspectRatio="xMidYMid slice" aria-hidden>
      <rect width="240" height="180" fill="#dfe8e3" />
      <rect y="128" width="240" height="52" fill="#cbd8d0" />
      <rect x="150" y="22" width="64" height="56" rx="3" fill="#f2f6f3" />
      <path d="M182 22 V78 M150 50 H214" stroke="#cbd8d0" strokeWidth="3" />
      <path d="M190 128 V58 H160" fill="none" stroke="#8ea79a" strokeWidth="4" />
      <path d="M146 52 H174 L168 66 H152 Z" fill="#f2f6f3" />
      <path d="M44 120 L64 104 H134 L148 88" fill="none" stroke="#f7f4ee" strokeWidth="16" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="50" y="116" width="96" height="10" rx="5" fill="#1f4d3f" />
      <path d="M98 126 V140 M78 140 H118" stroke="#55736a" strokeWidth="5" strokeLinecap="round" />
      <rect x="22" y="70" width="18" height="44" rx="4" fill="#f2f6f3" />
      <path d="M31 70 C 24 56, 26 44, 31 38 C 36 44, 38 56, 31 70 Z" fill="#8ea79a" />
    </svg>
  );
}

/* ---------- line icons for business types ---------- */

export function ToothIcon() {
  return (
    <svg viewBox="0 0 48 48" className="icon" aria-hidden>
      <path {...line} d="M14 9 C 9 9, 7 14, 8 19 C 9 24, 12 27, 13 33 C 14 39, 15 42, 17.5 42 C 20 42, 20 36, 21 33 C 22 30, 26 30, 27 33 C 28 36, 28 42, 30.5 42 C 33 42, 34 39, 35 33 C 36 27, 39 24, 40 19 C 41 14, 39 9, 34 9 C 30 9, 28 11, 24 11 C 20 11, 18 9, 14 9 Z" />
    </svg>
  );
}

export function TalkIcon() {
  return (
    <svg viewBox="0 0 48 48" className="icon" aria-hidden>
      <path {...line} d="M6 12 a4 4 0 0 1 4 -4 h18 a4 4 0 0 1 4 4 v10 a4 4 0 0 1 -4 4 h-12 l-6 5 v-5 a4 4 0 0 1 -4 -4 z" />
      <path {...line} d="M36 18 h2 a4 4 0 0 1 4 4 v10 a4 4 0 0 1 -4 4 v5 l-6 -5 h-10 a4 4 0 0 1 -4 -4 v-2" />
    </svg>
  );
}

export function LampIcon() {
  return (
    <svg viewBox="0 0 48 48" className="icon" aria-hidden>
      <path {...line} d="M16 6 h16 l5 14 h-26 z" />
      <path {...line} d="M24 20 v20 M16 42 h16" />
      <path {...line} d="M30 26 l4 4" />
    </svg>
  );
}

export function MoreIcon() {
  return (
    <svg viewBox="0 0 48 48" className="icon" aria-hidden>
      <path {...line} d="M8 40 V20 L24 8 L40 20 V40 Z" />
      <path {...line} d="M19 40 V28 h10 v12" />
    </svg>
  );
}
