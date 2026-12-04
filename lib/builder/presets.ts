/**
 * Business-type presets: which sections a site gets, in what order, with which
 * default headings, call-to-action and tone. One template per type at launch.
 * See docs/SITE_BUILDER_SPEC.md section 7.
 */
import type { BusinessType, CtaKey, GeneratedCopy, SectionType } from "./schema";

export type Preset = {
  type: BusinessType;
  templateKey: string;
  /** Section order. Sections not listed cannot be added in the editor. */
  sections: SectionType[];
  /** Sections present but hidden by default. */
  hiddenByDefault: SectionType[];
  primaryCta: CtaKey;
  headings: Partial<Record<SectionType, string>>;
  /** Instruction for the copywriter model. */
  tone: string;
  /** Extra hard rules for this type, on top of the global rules. */
  rules: string[];
  /** Words the copy checker rejects for this type (lowercase, whole words). */
  bannedWords: string[];
  consentText: string;
  /** Used when the model fails or refuses. Must contain no invented facts. */
  fallbackCopy: (name: string, locality?: string) => GeneratedCopy;
};

const CONSENT =
  "I agree that {business} may contact me about this enquiry. My details are shared only with {business}.";

function cutAtWord(text: string, max: number) {
  if (text.length <= max) return text;
  const cut = text.slice(0, max + 1);
  const at = cut.lastIndexOf(" ");
  return (at > max * 0.6 ? cut.slice(0, at) : text.slice(0, max)).replace(/[\s,|.:-]+$/, "");
}

/** SEO title: the full form if it fits in 60 characters, else the name alone. */
export function fitTitle(name: string, suffix: string) {
  const full = `${name} | ${suffix}`;
  return full.length <= 60 ? full : cutAtWord(name, 60);
}

/** SEO description: add sentences until it reaches 110, never beyond 160. */
export function fitDescription(sentences: string[]) {
  let out = "";
  for (const s of sentences) {
    const next = out ? `${out} ${s}` : s;
    if (next.length > 160) break;
    out = next;
    if (out.length >= 110) return out;
  }
  if (!out) return cutAtWord(sentences[0], 160);
  return out;
}

export const PRESETS: Record<BusinessType, Preset> = {
  DENTIST: {
    type: "DENTIST",
    templateKey: "dentist-clean",
    sections: ["hero", "services", "about", "team", "gallery", "reviews", "faq", "hoursMap", "contact", "ctaBand"],
    // Reviews off by default: the Dental Council of India's code restricts
    // self-promotion by dentists. Team off until the owner adds real people.
    hiddenByDefault: ["reviews", "team"],
    primaryCta: "call",
    headings: {
      services: "Treatments",
      team: "Our dentists",
      gallery: "Our clinic",
      reviews: "What patients say on Google",
      hoursMap: "Timings and location",
      contact: "Book an appointment",
    },
    tone: "Informational, plain and reassuring, like a well-run family clinic. Short sentences. No hype.",
    rules: [
      "Describe treatments in general, factual terms. Do not claim results, speed or comfort levels.",
      "Do not mention prices, offers, discounts or free consultations.",
      "Do not compare the clinic with others.",
    ],
    bannedWords: ["painless", "pain-free", "guaranteed", "guarantee", "cure", "permanent", "discount", "offer", "free"],
    consentText: CONSENT,
    fallbackCopy: (name, locality) => ({
      tagline: locality ? `Dental care in ${locality}` : "Dental care for the whole family",
      hero: {
        heading: cutAtWord(name, 70),
        subheading: locality
          ? `Dental clinic in ${locality}. Call us or send an enquiry to book a visit.`
          : "Call us or send an enquiry to book a visit.",
      },
      about: {
        heading: "About the clinic",
        body: "[[Tell patients about your clinic: who you are, your qualifications and how you work]]",
      },
      services: {
        heading: "Treatments",
        items: [
          { title: "Dental check-ups", description: "Routine examinations and advice on keeping your teeth and gums healthy." },
          { title: "Cleaning", description: "Professional cleaning to remove plaque and tartar." },
          { title: "Fillings", description: "Treatment for cavities and damaged teeth." },
        ],
      },
      faq: {
        heading: "Common questions",
        items: [
          { q: "How do I book an appointment?", a: "Call us or send an enquiry using the form on this page." },
          { q: "What are your timings?", a: "Our current timings are listed in the Timings and location section." },
        ],
      },
      ctaBand: { heading: "Ready to book a visit?" },
      seo: {
        title: fitTitle(name, locality ? `Dentist in ${locality}` : "Dental clinic"),
        description: fitDescription([
          `${name} is a dental clinic${locality ? ` in ${locality}` : ""}.`,
          "See treatments, timings and location, and call or send an enquiry to book.",
          "Check-ups, cleaning and fillings for the whole family.",
        ]),
      },
    }),
  },

  THERAPIST: {
    type: "THERAPIST",
    templateKey: "therapist-calm",
    sections: ["hero", "about", "services", "faq", "hoursMap", "contact", "reviews", "ctaBand"],
    // Reviews off by default for client confidentiality.
    hiddenByDefault: ["reviews"],
    primaryCta: "enquire",
    headings: {
      services: "How I can help",
      faq: "Your first session",
      hoursMap: "Hours and location",
      contact: "Book a private session",
      reviews: "Reviews on Google",
    },
    tone: "Warm, calm and non-clinical. Write in the first person singular as the practitioner. Respect privacy.",
    rules: [
      "Never promise outcomes, recovery or timelines.",
      "Do not name conditions the practitioner has not listed; use general areas such as stress or relationships only as examples phrased tentatively.",
      "Do not claim qualifications, licences or years of experience.",
    ],
    bannedWords: ["cure", "cured", "guaranteed", "guarantee", "fix", "heal", "healed", "best"],
    consentText: CONSENT,
    fallbackCopy: (name, locality) => ({
      tagline: "A calm, confidential space to talk",
      hero: {
        heading: cutAtWord(name, 70),
        subheading: locality
          ? `Therapy sessions in ${locality}. Send a private enquiry to get started.`
          : "Send a private enquiry to get started.",
      },
      about: {
        heading: "About me",
        body: "[[Introduce yourself: your training, your approach and who you work with]]",
      },
      services: {
        heading: "How I can help",
        items: [
          { title: "Individual sessions", description: "One-to-one sessions at a pace that suits you." },
          { title: "[[Add a service]]", description: "[[Describe it in a sentence]]" },
        ],
      },
      faq: {
        heading: "Your first session",
        items: [
          { q: "Is what I share kept confidential?", a: "[[Explain your confidentiality policy]]" },
          { q: "How do I book?", a: "Send an enquiry using the form on this page and I will get back to you." },
        ],
      },
      ctaBand: { heading: "Ready to take the first step?" },
      seo: {
        title: fitTitle(name, locality ? `Therapy in ${locality}` : "Therapy"),
        description: fitDescription([
          `${name} offers confidential therapy sessions${locality ? ` in ${locality}` : ""}.`,
          "Read about the approach, timings and location, and send a private enquiry.",
          "Individual sessions at a pace that suits you.",
        ]),
      },
    }),
  },

  INTERIOR_DESIGNER: {
    type: "INTERIOR_DESIGNER",
    templateKey: "interior-portfolio",
    sections: ["hero", "gallery", "services", "about", "reviews", "faq", "contact", "hoursMap", "ctaBand"],
    hiddenByDefault: ["hoursMap"],
    primaryCta: "enquire",
    headings: {
      gallery: "Selected work",
      services: "What we do",
      reviews: "Client reviews on Google",
      faq: "How we work",
      contact: "Book a consultation",
      hoursMap: "Studio",
    },
    tone: "Visual, confident and concise. Let the work speak. No jargon.",
    rules: [
      "Do not claim numbers of projects, years in business, awards or publications.",
      "Do not mention prices, per-square-foot rates or timelines.",
      "Do not name specific past clients or projects.",
    ],
    bannedWords: ["best", "award-winning", "no.1", "cheapest", "guaranteed", "guarantee"],
    consentText: CONSENT,
    fallbackCopy: (name, locality) => ({
      tagline: locality ? `Interior design studio in ${locality}` : "Interior design studio",
      hero: {
        heading: cutAtWord(name, 70),
        subheading: "Homes and workspaces designed around how you live. Book a consultation to start.",
      },
      about: {
        heading: "About the studio",
        body: "[[Tell clients about your studio, your design approach and the kinds of spaces you work on]]",
      },
      services: {
        heading: "What we do",
        items: [
          { title: "Residential interiors", description: "Design for apartments and homes, from layout to finishes." },
          { title: "[[Add a service]]", description: "[[Describe it in a sentence]]" },
        ],
      },
      faq: {
        heading: "How we work",
        items: [
          { q: "How do we start?", a: "Book a consultation using the form on this page and we will get in touch." },
          { q: "[[Add a question clients often ask]]", a: "[[Your answer]]" },
        ],
      },
      ctaBand: { heading: "Planning a new space?" },
      seo: {
        title: fitTitle(name, locality ? `Interior designer, ${locality}` : "Interior design"),
        description: fitDescription([
          `${name} is an interior design studio${locality ? ` in ${locality}` : ""}.`,
          "See selected work and services, and book a consultation for your home or workspace.",
          "Homes and workspaces designed around how you live.",
        ]),
      },
    }),
  },
};

/**
 * Google place types (Places API New) that map to a preset. Anything else
 * returns null and the owner picks a type themselves.
 */
const TYPE_MAP: [BusinessType, string[]][] = [
  ["DENTIST", ["dentist", "dental_clinic"]],
  [
    "THERAPIST",
    ["psychologist", "psychotherapist", "counselor", "mental_health_service", "mental_health_clinic", "physiotherapist", "therapist"],
  ],
  ["INTERIOR_DESIGNER", ["interior_designer", "interior_design", "interior_decorator"]],
];

export function detectBusinessType(primaryType?: string | null, types: string[] = []): BusinessType | null {
  const all = [primaryType, ...types].filter(Boolean).map((t) => String(t).toLowerCase());
  for (const t of all) {
    for (const [bt, keys] of TYPE_MAP) if (keys.includes(t)) return bt;
  }
  return null;
}
