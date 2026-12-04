/**
 * Product visuals for the StacksGPT marketing page: a Google-style listing,
 * the website built from it, and small previews per business type.
 * The businesses shown are fictional examples.
 */

export function LogoMark({ size = 30 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 30 30" aria-hidden>
      <rect width="30" height="30" rx="8" fill="#2558f5" />
      <rect x="7" y="17.5" width="16" height="5" rx="1.6" fill="#fff" />
      <rect x="7" y="11.5" width="16" height="5" rx="1.6" fill="#fff" opacity="0.7" />
      <rect x="7" y="5.5" width="16" height="5" rx="1.6" fill="#ffc53d" />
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

export function PasteBar() {
  return (
    <div className="paste" aria-hidden>
      <span className="paste-icon">
        <Pin size={20} />
      </span>
      <span className="paste-field">
        <span className="paste-typed">maps.app.goo.gl/SmileStudioDental</span>
        <span className="caret" />
      </span>
      <span className="paste-btn">Create my website</span>
    </div>
  );
}

/* ---------- hero: listing card ---------- */

export function ListingCard() {
  return (
    <div className="listing" aria-hidden>
      <div className="listing-tag">Your Google listing</div>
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
        <p className="l-name">Smile Studio Dental</p>
        <p className="l-rating">
          <b>4.9</b> <span className="stars">★★★★★</span> <span className="l-muted">(186)</span>
        </p>
        <p className="l-muted">Dentist · Andheri West, Mumbai</p>
        <p>
          <span className="l-open">Open</span> <span className="l-muted">· Closes 9 pm</span>
        </p>
        <div className="l-photos">
          <span style={{ background: "#cfe1f7" }} />
          <span style={{ background: "#f4dccb" }} />
          <span style={{ background: "#d8ead9" }} />
          <span style={{ background: "#e6dcf5" }} />
        </div>
        <div className="l-actions">
          <span>Call</span>
          <span>Directions</span>
          <span>Share</span>
        </div>
      </div>
    </div>
  );
}

/* ---------- hero: the flow lane ---------- */

const CHIPS = ["Name", "★ 186 reviews", "Timings", "Photos", "Phone", "Address"];

export function FlowLane() {
  return (
    <div className="lane" aria-hidden>
      <div className="lane-track" />
      {CHIPS.map((c, i) => (
        <span key={c} className="chip" style={{ animationDelay: `-${i}s` }}>
          {c}
        </span>
      ))}
    </div>
  );
}

/* ---------- hero: the website ---------- */

export function WebsiteMock() {
  return (
    <div className="browser" aria-hidden>
      <div className="browser-bar">
        <span className="dots">
          <i />
          <i />
          <i />
        </span>
        <span className="url">smilestudiodental.in</span>
      </div>
      <div className="site">
        <div className="site-nav">
          <span className="site-brand">
            <span className="site-logo">S</span>Smile Studio Dental
          </span>
          <span className="site-call">Call now</span>
        </div>
        <div className="site-hero">
          <div>
            <p className="site-kicker">Dental clinic · Andheri West</p>
            <p className="site-title">Gentle dental care for the whole family</p>
            <div className="site-ctas">
              <span className="btn-solid">Book a visit</span>
              <span className="btn-line">Get directions</span>
            </div>
          </div>
          <div className="site-photo">
            <ClinicScene />
          </div>
        </div>
        <div className="site-review">
          <span className="stars">★★★★★</span>
          <span>
            <b>4.9</b> from 186 Google reviews
          </span>
          <span className="quote">&ldquo;Painless and very patient with my kids.&rdquo;</span>
        </div>
        <div className="site-info">
          <div>
            <p className="lbl">Timings</p>
            <p>Mon to Sat, 10 am to 9 pm</p>
          </div>
          <div>
            <p className="lbl">Phone</p>
            <p>Tap to call</p>
          </div>
          <div>
            <p className="lbl">Address</p>
            <p>Lokhandwala Road</p>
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

/* ---------- small icons for the "what comes across" grid ---------- */

const ic = { fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };

export const Icons = {
  star: (
    <svg viewBox="0 0 24 24" aria-hidden>
      <path {...ic} d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8L3.5 9.7l5.9-.9z" />
    </svg>
  ),
  clock: (
    <svg viewBox="0 0 24 24" aria-hidden>
      <circle {...ic} cx="12" cy="12" r="8.5" />
      <path {...ic} d="M12 7.5V12l3 2" />
    </svg>
  ),
  photo: (
    <svg viewBox="0 0 24 24" aria-hidden>
      <rect {...ic} x="3.5" y="5" width="17" height="14" rx="2.5" />
      <circle {...ic} cx="9" cy="10" r="1.6" />
      <path {...ic} d="M4 17l5-4.5 3.5 3 3-2.5 4.5 4" />
    </svg>
  ),
  phone: (
    <svg viewBox="0 0 24 24" aria-hidden>
      <path {...ic} d="M6.5 3.5h3l1.5 4-2 1.3a10 10 0 0 0 6.2 6.2l1.3-2 4 1.5v3a2 2 0 0 1-2.2 2A16.5 16.5 0 0 1 4.5 5.7 2 2 0 0 1 6.5 3.5z" />
    </svg>
  ),
  pin: (
    <svg viewBox="0 0 24 24" aria-hidden>
      <path {...ic} d="M12 21s6.5-5.8 6.5-11a6.5 6.5 0 1 0-13 0c0 5.2 6.5 11 6.5 11z" />
      <circle {...ic} cx="12" cy="10" r="2.3" />
    </svg>
  ),
  list: (
    <svg viewBox="0 0 24 24" aria-hidden>
      <path {...ic} d="M9 6.5h11M9 12h11M9 17.5h11" />
      <circle cx="4.8" cy="6.5" r="1.2" fill="currentColor" />
      <circle cx="4.8" cy="12" r="1.2" fill="currentColor" />
      <circle cx="4.8" cy="17.5" r="1.2" fill="currentColor" />
    </svg>
  ),
};
