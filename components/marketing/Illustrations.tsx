/**
 * Hand-built, flat "sticker" illustrations for the StacksGPT brand.
 * Thick ink outlines, flat brand colours, no gradients or glows.
 */

const INK = "#16130f";
const S = { stroke: INK, strokeWidth: 3, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };

export function LogoMark({ size = 30 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden>
      <rect x="3" y="18" width="22" height="10" rx="3" fill="#2f4bff" {...S} strokeWidth={2.5} />
      <rect x="6" y="11" width="22" height="10" rx="3" fill="#ffc93c" {...S} strokeWidth={2.5} />
      <rect x="4" y="4" width="22" height="10" rx="3" fill="#ff4a1c" {...S} strokeWidth={2.5} />
    </svg>
  );
}

/** Mini map used at the top of the listing card. */
function MiniMap() {
  return (
    <svg viewBox="0 0 320 110" className="mini-map" aria-hidden preserveAspectRatio="xMidYMid slice">
      <rect width="320" height="110" fill="#ffe59a" />
      <path d="M-10 78 C 60 60, 120 96, 190 70 S 300 40, 340 58" fill="none" stroke="#fff" strokeWidth="14" />
      <path d="M90 -10 L 120 130" stroke="#fff" strokeWidth="10" />
      <path d="M230 -10 L 210 130" stroke="#fff" strokeWidth="8" />
      <rect x="20" y="12" width="44" height="30" rx="4" fill="#bfe7d6" />
      <rect x="250" y="70" width="50" height="28" rx="4" fill="#bfe7d6" />
      <g transform="translate(160 22)">
        <path d="M0 52 C -4 40, -20 30, -20 16 A 20 20 0 1 1 20 16 C 20 30, 4 40, 0 52 Z" fill="#ff4a1c" {...S} />
        <circle cx="0" cy="15" r="7" fill="#fff" {...S} strokeWidth={2.5} />
      </g>
    </svg>
  );
}

export function ListingCard() {
  return (
    <div className="listing" aria-hidden>
      <MiniMap />
      <div className="listing-body">
        <p className="listing-name">Smile Studio Dental</p>
        <p className="listing-rating">
          4.9 <span className="stars">★★★★★</span> <span className="muted">(186)</span>
        </p>
        <p className="muted">Dentist · Andheri West, Mumbai</p>
        <p>
          <span className="open">Open</span> <span className="muted">· Closes 9 pm</span>
        </p>
        <div className="listing-actions">
          <span>Call</span>
          <span>Directions</span>
          <span>Photos</span>
        </div>
      </div>
    </div>
  );
}

function ChairArt() {
  return (
    <svg viewBox="0 0 200 110" aria-hidden className="phone-art">
      <rect width="200" height="110" fill="#c9b8ff" />
      <circle cx="160" cy="24" r="12" fill="#ffc93c" {...S} strokeWidth={2.5} />
      <path d="M150 34 L 128 58" {...S} strokeWidth={2.5} fill="none" />
      <path d="M40 92 L 150 92" {...S} strokeWidth={2.5} />
      <path d="M58 92 L 70 70 L 128 70 L 142 52" fill="none" {...S} strokeWidth={6} stroke="#fff" />
      <path d="M58 92 L 70 70 L 128 70 L 142 52" fill="none" {...S} strokeWidth={2.5} />
      <rect x="62" y="60" width="62" height="12" rx="6" fill="#2f4bff" {...S} strokeWidth={2.5} />
      <path d="M95 72 L 95 92" {...S} strokeWidth={2.5} />
    </svg>
  );
}

export function PhoneSite() {
  return (
    <div className="phone" aria-hidden>
      <div className="phone-notch" />
      <div className="phone-screen">
        <div className="ps-bar">
          <span>Smile Studio</span>
          <span className="ps-call">Call</span>
        </div>
        <div className="ps-hero">
          <p className="ps-kicker">Andheri West</p>
          <p className="ps-title">Gentle dental care for the whole family</p>
          <span className="ps-btn">Book a visit</span>
        </div>
        <ChairArt />
        <div className="ps-section">
          <p className="ps-h">Treatments</p>
          <div className="ps-chips">
            <span>Check-ups</span>
            <span>Cleaning</span>
            <span>Braces</span>
          </div>
        </div>
        <div className="ps-section">
          <p className="ps-h">Timings</p>
          <p className="ps-row">
            <span>Mon to Sat</span>
            <span>10 am to 9 pm</span>
          </p>
          <p className="ps-row">
            <span>Sunday</span>
            <span>Closed</span>
          </p>
        </div>
      </div>
    </div>
  );
}

export function SwoopArrow() {
  return (
    <svg viewBox="0 0 140 90" className="swoop" aria-hidden>
      <path d="M8 70 C 30 10, 90 0, 122 40" fill="none" {...S} strokeWidth={4} />
      <path d="M104 40 L 124 44 L 126 22" fill="none" {...S} strokeWidth={4} />
    </svg>
  );
}

/* ---------- step illustrations ---------- */

export function PasteArt() {
  return (
    <svg viewBox="0 0 160 120" aria-hidden className="step-art">
      <rect x="44" y="10" width="72" height="104" rx="12" fill="#fff" {...S} />
      <rect x="56" y="30" width="48" height="10" rx="5" fill="#16130f" />
      <path d="M80 92 C 78 84, 68 78, 68 70 A 12 12 0 1 1 92 70 C 92 78, 82 84, 80 92 Z" fill="#ff4a1c" {...S} strokeWidth={2.5} />
      <circle cx="80" cy="69" r="4" fill="#fff" />
      <g transform="translate(96 44) rotate(14)">
        <rect width="54" height="26" rx="13" fill="#2f4bff" {...S} />
        <path d="M14 13 L 40 13" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
      </g>
    </svg>
  );
}

export function BuildArt() {
  return (
    <svg viewBox="0 0 160 120" aria-hidden className="step-art">
      <rect x="14" y="14" width="132" height="92" rx="10" fill="#fff" {...S} />
      <path d="M14 34 L 146 34" {...S} />
      <circle cx="28" cy="24" r="3.5" fill="#ff4a1c" />
      <circle cx="40" cy="24" r="3.5" fill="#ffc93c" />
      <circle cx="52" cy="24" r="3.5" fill="#1e9e7a" />
      <rect x="26" y="44" width="62" height="26" rx="5" fill="#ff4a1c" {...S} strokeWidth={2.5} />
      <rect x="96" y="44" width="38" height="50" rx="5" fill="#c9b8ff" {...S} strokeWidth={2.5} />
      <rect x="26" y="78" width="28" height="16" rx="4" fill="#ffc93c" {...S} strokeWidth={2.5} />
      <rect x="60" y="78" width="28" height="16" rx="4" fill="#2f4bff" {...S} strokeWidth={2.5} />
    </svg>
  );
}

export function EditArt() {
  return (
    <svg viewBox="0 0 160 120" aria-hidden className="step-art">
      <rect x="18" y="20" width="98" height="84" rx="10" fill="#fff" {...S} />
      <rect x="32" y="36" width="54" height="9" rx="4.5" fill="#16130f" />
      <rect x="32" y="54" width="70" height="7" rx="3.5" fill="#d9d2c3" />
      <rect x="32" y="68" width="60" height="7" rx="3.5" fill="#d9d2c3" />
      <rect x="32" y="82" width="38" height="12" rx="6" fill="#1e9e7a" {...S} strokeWidth={2.5} />
      <g transform="translate(104 18) rotate(38)">
        <rect x="0" y="0" width="18" height="74" rx="4" fill="#ffc93c" {...S} />
        <path d="M0 74 L 9 92 L 18 74 Z" fill="#fff6e9" {...S} />
        <rect x="0" y="0" width="18" height="14" rx="4" fill="#ff4a1c" {...S} />
      </g>
    </svg>
  );
}

/* ---------- business illustrations ---------- */

export function DentistArt() {
  return (
    <svg viewBox="0 0 240 170" aria-hidden className="biz-art">
      <rect x="0" y="128" width="240" height="42" fill="#fff6e9" />
      <path d="M0 128 L 240 128" {...S} />
      {/* lamp */}
      <path d="M182 128 L 182 40 L 150 40" fill="none" {...S} />
      <path d="M134 34 L 166 34 L 160 50 L 140 50 Z" fill="#ffc93c" {...S} />
      {/* chair */}
      <path d="M46 128 L 60 104" {...S} />
      <path d="M150 128 L 136 104" {...S} />
      <path d="M36 92 L 64 92 L 82 76 L 150 76 L 160 64" fill="none" stroke="#fff" strokeWidth={18} strokeLinecap="round" strokeLinejoin="round" />
      <path d="M36 92 L 64 92 L 82 76 L 150 76 L 160 64" fill="none" {...S} strokeWidth={3} />
      <rect x="40" y="96" width="112" height="12" rx="6" fill="#2f4bff" {...S} />
      {/* tooth sticker */}
      <g transform="translate(26 20) rotate(-10)">
        <circle cx="26" cy="26" r="26" fill="#fff" {...S} />
        <path d="M14 18 C 14 10, 24 10, 26 14 C 28 10, 38 10, 38 18 C 38 28, 34 30, 33 40 C 32 44, 28 44, 27 38 L 26 32 L 25 38 C 24 44, 20 44, 19 40 C 18 30, 14 28, 14 18 Z" fill="#fff" {...S} strokeWidth={2.5} />
      </g>
    </svg>
  );
}

export function TherapistArt() {
  return (
    <svg viewBox="0 0 240 170" aria-hidden className="biz-art">
      <rect x="0" y="128" width="240" height="42" fill="#fff6e9" />
      <path d="M0 128 L 240 128" {...S} />
      {/* left chair */}
      <rect x="22" y="70" width="64" height="40" rx="12" fill="#ff4a1c" {...S} />
      <rect x="30" y="96" width="56" height="18" rx="8" fill="#ff8a66" {...S} />
      <path d="M34 114 L 30 128 M76 114 L 80 128" {...S} />
      {/* right chair */}
      <rect x="154" y="70" width="64" height="40" rx="12" fill="#2f4bff" {...S} />
      <rect x="154" y="96" width="56" height="18" rx="8" fill="#7c8cff" {...S} />
      <path d="M164 114 L 160 128 M206 114 L 210 128" {...S} />
      {/* plant */}
      <path d="M120 128 L 112 104 L 128 104 Z" fill="#ffc93c" {...S} />
      <path d="M120 104 C 104 92, 104 76, 110 70 C 118 80, 120 92, 120 104 Z" fill="#1e9e7a" {...S} strokeWidth={2.5} />
      <path d="M120 104 C 134 90, 136 78, 132 68 C 124 78, 120 92, 120 104 Z" fill="#1e9e7a" {...S} strokeWidth={2.5} />
      {/* speech bubbles */}
      <path d="M40 20 h46 a10 10 0 0 1 10 10 v12 a10 10 0 0 1 -10 10 h-30 l-10 10 v-10 h-6 a10 10 0 0 1 -10 -10 v-12 a10 10 0 0 1 10 -10 z" fill="#fff" {...S} strokeWidth={2.5} />
      <path d="M146 30 h46 a10 10 0 0 1 10 10 v8 a10 10 0 0 1 -10 10 h-6 v10 l-10 -10 h-30 a10 10 0 0 1 -10 -10 v-8 a10 10 0 0 1 10 -10 z" fill="#c9b8ff" {...S} strokeWidth={2.5} />
    </svg>
  );
}

export function InteriorArt() {
  return (
    <svg viewBox="0 0 240 170" aria-hidden className="biz-art">
      <rect x="0" y="128" width="240" height="42" fill="#fff6e9" />
      <path d="M0 128 L 240 128" {...S} />
      {/* frame */}
      <rect x="70" y="16" width="64" height="44" rx="3" fill="#fff" {...S} />
      <path d="M76 54 L 96 34 L 108 46 L 116 38 L 128 54 Z" fill="#1e9e7a" {...S} strokeWidth={2.5} />
      <circle cx="120" cy="28" r="5" fill="#ffc93c" {...S} strokeWidth={2} />
      {/* sofa */}
      <rect x="36" y="74" width="132" height="34" rx="12" fill="#ffc93c" {...S} />
      <rect x="26" y="88" width="152" height="26" rx="10" fill="#ffda73" {...S} />
      <path d="M44 114 L 40 128 M162 114 L 166 128" {...S} />
      {/* lamp */}
      <path d="M206 128 L 206 58" {...S} />
      <path d="M190 58 L 222 58 L 214 34 L 198 34 Z" fill="#ff4a1c" {...S} />
      <path d="M196 128 L 216 128" {...S} strokeWidth={5} />
      {/* swatches */}
      <g transform="translate(14 22) rotate(-12)">
        <rect width="22" height="30" rx="3" fill="#2f4bff" {...S} strokeWidth={2.5} />
        <rect x="12" y="6" width="22" height="30" rx="3" fill="#c9b8ff" {...S} strokeWidth={2.5} />
      </g>
    </svg>
  );
}
