import type { CategoryId, PaletteId, PrimaryAction, SiteContent } from "./content";

type Facts = { name: string; area?: string };

export type Category = {
  id: CategoryId;
  label: string;
  /** What the business is called in copy: "clinic", "practice", "studio". */
  noun: string;
  palette: PaletteId;
  font: "modern" | "classic";
  action: PrimaryAction;
  /** Google place types that suggest this category. */
  types: string[];
  services: { heading: string; items: { name: string; description: string }[] };
  faq: { q: string; a: string }[];
  headline: (f: Facts) => string;
  subheadline: (f: Facts) => string;
  about: (f: Facts) => { heading: string; body: string };
};

const near = (area?: string) => (area ? ` in ${area}` : "");

export const CATEGORIES: Record<CategoryId, Category> = {
  dentist: {
    id: "dentist",
    label: "Dentist or dental clinic",
    noun: "clinic",
    palette: "teal",
    font: "modern",
    action: "call",
    types: ["dentist", "dental_clinic", "orthodontist"],
    services: {
      heading: "Treatments",
      items: [
        { name: "Check-ups and cleaning", description: "Regular examinations and professional cleaning to keep teeth and gums healthy." },
        { name: "Fillings", description: "Tooth-coloured fillings to repair decay and small chips." },
        { name: "Root canal treatment", description: "Treatment to save an infected or painful tooth." },
        { name: "Braces and aligners", description: "Options to straighten teeth for children and adults." },
      ],
    },
    faq: [
      { q: "Do I need an appointment?", a: "Please call ahead so we can give you a time and keep waiting to a minimum." },
      { q: "Do you see children?", a: "Yes, we see patients of all ages. Call us to book a visit for your child." },
      { q: "What should I bring to my first visit?", a: "Bring any previous dental records or X-rays, and a list of medicines you take." },
    ],
    headline: () => "Gentle dental care for the whole family",
    subheadline: (f) => `${f.name} is a dental clinic${near(f.area)}. Call us to book a visit.`,
    about: (f) => ({
      heading: "About the clinic",
      body: `${f.name} offers dental care for adults and children${near(f.area)}. We take time to explain each treatment and its options before we begin, so you can decide with confidence.`,
    }),
  },
  therapist: {
    id: "therapist",
    label: "Therapist or counsellor",
    noun: "practice",
    palette: "plum",
    font: "classic",
    action: "enquiry",
    types: ["psychologist", "psychiatrist", "counselor", "mental_health_service"],
    services: {
      heading: "How I can help",
      items: [
        { name: "Individual sessions", description: "One-to-one sessions at a pace that feels right for you." },
        { name: "Couples sessions", description: "Support for partners working through difficulties together." },
        { name: "Online sessions", description: "Sessions by video call if visiting in person is difficult." },
      ],
    },
    faq: [
      { q: "Is what I share kept confidential?", a: "Yes. What you share in sessions stays private, within the limits explained at your first session." },
      { q: "How long is a session?", a: "Please get in touch to ask about session length and fees." },
      { q: "How do I book a first session?", a: "Send an enquiry or call, and we will find a time that suits you." },
    ],
    headline: () => "A safe space to talk things through",
    subheadline: (f) => `${f.name}${near(f.area)}. Reach out in confidence to book a first session.`,
    about: (f) => ({
      heading: "About the practice",
      body: `${f.name} offers a calm, private space${near(f.area)} to talk about what is on your mind. Sessions are confidential and go at your own pace.`,
    }),
  },
  interior_designer: {
    id: "interior_designer",
    label: "Interior designer",
    noun: "design practice",
    palette: "clay",
    font: "classic",
    action: "enquiry",
    types: ["interior_designer", "furniture_store", "home_goods_store"],
    services: {
      heading: "What we do",
      items: [
        { name: "Full home interiors", description: "Planning, design and execution for complete homes." },
        { name: "Kitchens and wardrobes", description: "Practical layouts and storage designed around daily use." },
        { name: "Design consultation", description: "Advice on layout, colours and materials for your space." },
      ],
    },
    faq: [
      { q: "Do you take on single rooms?", a: "Get in touch with the details of your space and we will let you know how we can help." },
      { q: "How does a project start?", a: "It begins with a conversation about your space, budget and timeline, followed by a site visit." },
      { q: "Can I see past work?", a: "Yes. Ask us for examples of completed projects similar to yours." },
    ],
    headline: () => "Homes designed around how you live",
    subheadline: (f) => `${f.name} is an interior design practice${near(f.area)}. Tell us about your space.`,
    about: (f) => ({
      heading: "About the practice",
      body: `${f.name} designs homes${near(f.area)} that are practical to live in and pleasant to come back to. Every project starts with understanding how you use your space.`,
    }),
  },
};

/** Best guess from the listing's Google types; the owner can change it. */
export function suggestCategory(types: string[], name = ""): CategoryId | null {
  for (const cat of Object.values(CATEGORIES)) {
    if (cat.types.some((t) => types.includes(t))) return cat.id;
  }
  const n = name.toLowerCase();
  if (/dent|smile|ortho/.test(n)) return "dentist";
  if (/therap|counsel|psych|mind/.test(n)) return "therapist";
  if (/interior|design|decor/.test(n)) return "interior_designer";
  return null;
}

/** A complete first draft without any AI. */
export function templateContent(category: CategoryId, facts: Facts): SiteContent {
  const cat = CATEGORIES[category];
  return {
    version: 1,
    theme: { palette: cat.palette, font: cat.font },
    hero: { headline: cat.headline(facts), subheadline: cat.subheadline(facts), primaryAction: cat.action },
    about: cat.about(facts),
    services: { heading: cat.services.heading, items: cat.services.items.map((i) => ({ ...i })) },
    faq: cat.faq.map((f) => ({ ...f })),
    sections: { about: true, services: true, reviews: true, gallery: true, hours: true, location: true, faq: true },
    contact: { phone: "", whatsapp: "", email: "" },
    source: "template",
  };
}
