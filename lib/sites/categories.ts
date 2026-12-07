import type { CategoryId, PaletteId, PrimaryAction, SiteContent } from "./content";

type Facts = { name: string; area?: string };

export type CategoryGroup = "Health" | "Beauty and fitness" | "Professional services" | "Home and property" | "Food, learning and more";

export type Category = {
  id: CategoryId;
  label: string;
  group: CategoryGroup;
  /** One line shown when the owner picks a type. */
  hint: string;
  /** What the business is called in copy: "clinic", "practice", "studio". */
  noun: string;
  /** schema.org type for search engines. */
  schemaType: string;
  palette: PaletteId;
  font: "modern" | "classic";
  action: PrimaryAction;
  /** Google place types that suggest this category. */
  types: string[];
  /** Words in a business name that suggest this category. */
  nameHint?: RegExp;
  services: { heading: string; items: { name: string; description: string }[] };
  faq: { q: string; a: string }[];
  headline: (f: Facts) => string;
  subheadline: (f: Facts) => string;
  about: (f: Facts) => { heading: string; body: string };
};

const near = (area?: string) => (area ? ` in ${area}` : "");

/** A short builder for the simpler categories, which share one shape. */
function simple(c: {
  id: CategoryId;
  label: string;
  group: CategoryGroup;
  hint: string;
  noun: string;
  schemaType: string;
  palette: PaletteId;
  font?: "modern" | "classic";
  action: PrimaryAction;
  types: string[];
  nameHint?: RegExp;
  servicesHeading: string;
  services: [string, string][];
  faq: [string, string][];
  headline: string;
  lead: string;
  aboutBody: (f: Facts) => string;
}): Category {
  return {
    id: c.id,
    label: c.label,
    group: c.group,
    hint: c.hint,
    noun: c.noun,
    schemaType: c.schemaType,
    palette: c.palette,
    font: c.font ?? "modern",
    action: c.action,
    types: c.types,
    nameHint: c.nameHint,
    services: { heading: c.servicesHeading, items: c.services.map(([name, description]) => ({ name, description })) },
    faq: c.faq.map(([q, a]) => ({ q, a })),
    headline: () => c.headline,
    subheadline: (f) => `${f.name}${near(f.area)}. ${c.lead}`,
    about: (f) => ({ heading: `About ${f.name}`, body: c.aboutBody(f) }),
  };
}

export const CATEGORIES: Record<CategoryId, Category> = {
  dentist: {
    id: "dentist",
    label: "Dentist or dental clinic",
    group: "Health",
    hint: "Treatments, hours and a one-tap call button",
    noun: "clinic",
    schemaType: "Dentist",
    palette: "teal",
    font: "modern",
    action: "call",
    types: ["dentist", "dental_clinic", "orthodontist"],
    nameHint: /dent|smile|ortho|teeth|tooth/,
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
    group: "Health",
    hint: "A calm, private page with a confidential enquiry",
    noun: "practice",
    schemaType: "MedicalBusiness",
    palette: "plum",
    font: "classic",
    action: "enquiry",
    types: ["psychologist", "psychiatrist", "counselor", "mental_health_service"],
    nameHint: /therap|counsel|psych|mind/,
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
    group: "Home and property",
    hint: "Your work shown properly, with a consultation request",
    noun: "design practice",
    schemaType: "HomeAndConstructionBusiness",
    palette: "clay",
    font: "classic",
    action: "enquiry",
    types: ["interior_designer"],
    nameHint: /interior|decor/,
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
  doctor: simple({
    id: "doctor",
    label: "Doctor or medical clinic",
    group: "Health",
    hint: "Clinic hours, location and a clear way to book",
    noun: "clinic",
    schemaType: "MedicalClinic",
    palette: "blue",
    action: "call",
    types: ["doctor", "medical_clinic", "general_practitioner", "medical_center", "hospital"],
    nameHint: /clinic|medical|health cent|surgery|\bdr\.?\b|doctor/,
    servicesHeading: "Services",
    services: [
      ["Consultations", "Appointments to discuss your health and any concerns."],
      ["Check-ups", "Routine check-ups for adults and children."],
      ["Follow-up care", "Follow-up visits to review progress and next steps."],
    ],
    faq: [
      ["Do I need an appointment?", "Please call us to check how to book and when we can see you."],
      ["What should I bring?", "Bring any previous reports, prescriptions and a list of medicines you take."],
      ["Where are you?", "Our address is on this page, with a button for directions."],
    ],
    headline: "Care for you and your family",
    lead: "Call us to book an appointment.",
    aboutBody: (f) => `${f.name} is a medical clinic${near(f.area)}. Call us with any questions about appointments or the care we offer.`,
  }),
  physiotherapist: simple({
    id: "physiotherapist",
    label: "Physiotherapist or chiropractor",
    group: "Health",
    hint: "Treatments explained simply, with easy booking",
    noun: "practice",
    schemaType: "Physiotherapy",
    palette: "sage",
    action: "call",
    types: ["physiotherapist", "chiropractor", "osteopath", "rehabilitation_center"],
    nameHint: /physio|chiro|osteo|rehab|sports injur/,
    servicesHeading: "Treatments",
    services: [
      ["Assessment", "A first appointment to understand your pain or injury."],
      ["Treatment sessions", "Hands-on treatment and exercises suited to you."],
      ["Exercise plans", "Exercises you can do at home between visits."],
    ],
    faq: [
      ["Do I need a referral?", "Please call us to check whether you need a referral for your visit."],
      ["What should I wear?", "Wear comfortable clothes that let you move freely."],
      ["How do I book?", "Call us and we will find a time that suits you."],
    ],
    headline: "Helping you move more easily",
    lead: "Call us to book an assessment.",
    aboutBody: (f) => `${f.name} is a physiotherapy practice${near(f.area)}. Call us to talk about your pain or injury and how we can help.`,
  }),
  veterinarian: simple({
    id: "veterinarian",
    label: "Vet or animal clinic",
    group: "Health",
    hint: "Hours, location and a quick way to call",
    noun: "practice",
    schemaType: "VeterinaryCare",
    palette: "teal",
    action: "call",
    types: ["veterinary_care", "animal_hospital", "pet_care"],
    nameHint: /\bvet|veterin|animal|pet clinic/,
    servicesHeading: "Care for your pets",
    services: [
      ["Check-ups", "Routine health checks for your pet."],
      ["Vaccinations", "Vaccinations to help keep your pet protected."],
      ["Advice", "Speak with us about diet, behaviour or any concerns."],
    ],
    faq: [
      ["Do I need an appointment?", "Please call ahead so we can see your pet as quickly as possible."],
      ["Which animals do you see?", "Call us to check whether we can help with your pet."],
      ["What if it is urgent?", "Call us straight away and we will tell you what to do."],
    ],
    headline: "Caring for the pets you love",
    lead: "Call us to book a visit for your pet.",
    aboutBody: (f) => `${f.name} is a veterinary practice${near(f.area)}. Call us with any questions about caring for your pet.`,
  }),
  beauty: simple({
    id: "beauty",
    label: "Salon, spa or barber",
    group: "Beauty and fitness",
    hint: "Services, photos and booking by phone or WhatsApp",
    noun: "salon",
    schemaType: "BeautySalon",
    palette: "clay",
    font: "classic",
    action: "call",
    types: ["hair_salon", "beauty_salon", "barber_shop", "nail_salon", "spa", "massage", "skin_care_clinic", "beautician", "hair_care", "makeup_artist"],
    nameHint: /salon|spa\b|barber|beauty|nails?\b|hair|skin|lash|brow/,
    servicesHeading: "Services",
    services: [
      ["Hair", "Cuts, styling and colour."],
      ["Treatments", "Treatments to help you relax and feel refreshed."],
      ["Special occasions", "Styling for weddings, parties and events."],
    ],
    faq: [
      ["Do I need to book?", "Please call or message us to book a time that suits you."],
      ["How much do services cost?", "Get in touch and we will tell you about our services and prices."],
      ["Where are you?", "Our address is on this page, with a button for directions."],
    ],
    headline: "Look good, feel good",
    lead: "Call us to book your next visit.",
    aboutBody: (f) => `${f.name} is a salon${near(f.area)}. Get in touch to ask about our services or to book a visit.`,
  }),
  fitness: simple({
    id: "fitness",
    label: "Gym, yoga or fitness studio",
    group: "Beauty and fitness",
    hint: "Classes, hours and a simple way to join",
    noun: "studio",
    schemaType: "ExerciseGym",
    palette: "charcoal",
    action: "call",
    types: ["gym", "fitness_center", "yoga_studio", "pilates_studio", "sports_club", "martial_arts_school", "dance_school"],
    nameHint: /gym|fitness|yoga|pilates|crossfit|boxing|martial|dance/,
    servicesHeading: "What we offer",
    services: [
      ["Classes", "Group classes for different levels and goals."],
      ["Personal training", "One-to-one sessions focused on you."],
      ["Memberships", "Ask us about the options for joining."],
    ],
    faq: [
      ["Can beginners join?", "Get in touch and we will help you find the right place to start."],
      ["What should I bring?", "Comfortable clothes, water and a towel."],
      ["How do I join?", "Call us or visit during opening hours and we will explain the options."],
    ],
    headline: "Move, train and feel stronger",
    lead: "Get in touch to find the right class for you.",
    aboutBody: (f) => `${f.name} is a fitness studio${near(f.area)}. Get in touch to ask about classes and how to join.`,
  }),
  lawyer: simple({
    id: "lawyer",
    label: "Lawyer or law firm",
    group: "Professional services",
    hint: "A clear, trustworthy page with a confidential enquiry",
    noun: "practice",
    schemaType: "LegalService",
    palette: "charcoal",
    font: "classic",
    action: "enquiry",
    types: ["lawyer", "legal_services", "notary_public"],
    nameHint: /law\b|lawyer|legal|solicitor|advocate|attorney|notary|& associates/,
    servicesHeading: "How we can help",
    services: [
      ["Advice", "Clear advice on your situation and your options."],
      ["Documents", "Help preparing and reviewing legal documents."],
      ["Representation", "Ask us whether we can act for you in your matter."],
    ],
    faq: [
      ["How do I start?", "Send an enquiry or call us with a short description of your matter."],
      ["Is my enquiry confidential?", "Please ask us how we handle your information when you get in touch."],
      ["What does it cost?", "Get in touch and we will explain how our fees work for your matter."],
    ],
    headline: "Clear legal advice when you need it",
    lead: "Get in touch to discuss your matter.",
    aboutBody: (f) => `${f.name} is a legal practice${near(f.area)}. Get in touch to discuss your matter and how we can help.`,
  }),
  accountant: simple({
    id: "accountant",
    label: "Accountant or tax adviser",
    group: "Professional services",
    hint: "Your services set out plainly, with an enquiry form",
    noun: "practice",
    schemaType: "AccountingService",
    palette: "blue",
    action: "enquiry",
    types: ["accounting", "tax_preparation_service", "bookkeeping_service", "financial_planner"],
    nameHint: /account|tax\b|bookkeep|audit|chartered|\bcpa\b|\bca\b/,
    servicesHeading: "Services",
    services: [
      ["Accounts", "Help keeping your accounts in order."],
      ["Tax returns", "Help preparing and filing tax returns."],
      ["Advice", "Speak with us about your business or personal finances."],
    ],
    faq: [
      ["Who do you work with?", "Get in touch and tell us about your situation."],
      ["How do we get started?", "Send an enquiry or call us to arrange a first conversation."],
      ["What does it cost?", "We will explain our fees once we understand what you need."],
    ],
    headline: "Accounts and tax, handled clearly",
    lead: "Get in touch to arrange a first conversation.",
    aboutBody: (f) => `${f.name} offers accounting services${near(f.area)}. Get in touch to tell us what you need.`,
  }),
  real_estate: simple({
    id: "real_estate",
    label: "Estate agent or property",
    group: "Home and property",
    hint: "Contact details up front, with an enquiry form",
    noun: "agency",
    schemaType: "RealEstateAgent",
    palette: "blue",
    action: "call",
    types: ["real_estate_agency", "real_estate_agent", "property_management_company"],
    nameHint: /estate|realty|realtor|propert|homes\b|lettings/,
    servicesHeading: "How we can help",
    services: [
      ["Buying", "Help finding a property that suits you."],
      ["Selling", "Ask us about selling your property."],
      ["Renting", "Help with renting or letting a property."],
    ],
    faq: [
      ["How do I get started?", "Call us or send an enquiry with what you are looking for."],
      ["Which areas do you cover?", "Get in touch and we will tell you where we work."],
      ["Can I visit your office?", "Our address is on this page. Please call ahead to arrange a time."],
    ],
    headline: "Helping you find the right place",
    lead: "Call us to talk about buying, selling or renting.",
    aboutBody: (f) => `${f.name} is a property agency${near(f.area)}. Get in touch to tell us what you are looking for.`,
  }),
  trades: simple({
    id: "trades",
    label: "Plumber, electrician or builder",
    group: "Home and property",
    hint: "A big call button and the areas you cover",
    noun: "business",
    schemaType: "HomeAndConstructionBusiness",
    palette: "blue",
    action: "call",
    types: ["plumber", "electrician", "roofing_contractor", "painter", "locksmith", "general_contractor", "carpenter", "hvac_contractor", "moving_company", "cleaning_service"],
    nameHint: /plumb|electric|roof|paint|locksmith|builder|construct|carpent|joiner|heating|cleaning|removal|handyman/,
    servicesHeading: "Services",
    services: [
      ["Repairs", "Help fixing problems around your home or business."],
      ["Installations", "Ask us about new fittings and installations."],
      ["Quotes", "Call us to talk through your job and arrange a quote."],
    ],
    faq: [
      ["Which areas do you cover?", "Call us with your location and we will let you know."],
      ["How quickly can you come?", "Call us and we will tell you when we can be with you."],
      ["How do I get a quote?", "Call or message us with a description of the job."],
    ],
    headline: "Reliable help for your home",
    lead: "Call us to talk about your job.",
    aboutBody: (f) => `${f.name}${near(f.area)}. Call us to talk about your job and when we can help.`,
  }),
  restaurant: simple({
    id: "restaurant",
    label: "Restaurant, café or bakery",
    group: "Food, learning and more",
    hint: "Hours, location and photos people look for first",
    noun: "restaurant",
    schemaType: "Restaurant",
    palette: "clay",
    font: "classic",
    action: "directions",
    types: ["restaurant", "cafe", "coffee_shop", "bakery", "bar", "meal_takeaway", "meal_delivery", "food"],
    nameHint: /restaurant|caf[eé]|coffee|bakery|kitchen|bistro|diner|grill|pizz|bar\b|eatery|dhaba|tea\b/,
    servicesHeading: "Visit us",
    services: [
      ["Eat with us", "Come and see us during opening hours."],
      ["Bookings", "Call us to ask about reserving a table."],
      ["Groups", "Get in touch about larger groups and occasions."],
    ],
    faq: [
      ["Do I need to book?", "Call us to check availability, especially for larger groups."],
      ["Where are you?", "Our address is on this page, with a button for directions."],
      ["When are you open?", "Our opening hours are on this page."],
    ],
    headline: "Good food, close to home",
    lead: "Come and visit us.",
    aboutBody: (f) => `${f.name}${near(f.area)}. Find our opening hours and directions on this page, or call us with any questions.`,
  }),
  education: simple({
    id: "education",
    label: "Tutor, school or classes",
    group: "Food, learning and more",
    hint: "Courses explained, with an easy enquiry",
    noun: "school",
    schemaType: "EducationalOrganization",
    palette: "plum",
    action: "enquiry",
    types: ["school", "preschool", "primary_school", "secondary_school", "tutoring_service", "language_school", "music_school", "driving_school", "child_care_agency"],
    nameHint: /school|academy|tutor|tuition|classes|coaching|institute|learning|nursery|music|driving/,
    servicesHeading: "What we teach",
    services: [
      ["Classes", "Lessons for different ages and levels."],
      ["One-to-one", "Individual lessons focused on each learner."],
      ["Getting started", "Get in touch to find the right place to begin."],
    ],
    faq: [
      ["Who are your classes for?", "Get in touch and tell us about the learner, and we will suggest where to start."],
      ["How do I enrol?", "Send an enquiry or call us and we will explain the next steps."],
      ["What does it cost?", "Get in touch and we will share the details."],
    ],
    headline: "Learning that fits you",
    lead: "Get in touch to find the right class.",
    aboutBody: (f) => `${f.name}${near(f.area)}. Get in touch to ask about classes and how to join.`,
  }),
  photographer: simple({
    id: "photographer",
    label: "Photographer or creative studio",
    group: "Food, learning and more",
    hint: "Your photos up front, with a booking enquiry",
    noun: "studio",
    schemaType: "ProfessionalService",
    palette: "charcoal",
    font: "classic",
    action: "enquiry",
    types: ["photographer", "photography_studio", "video_production_service", "graphic_designer"],
    nameHint: /photo|studio|film|video|creative|design studio/,
    servicesHeading: "What we do",
    services: [
      ["Portraits", "Photos of you, your family or your team."],
      ["Events", "Ask us about covering your event or occasion."],
      ["Business", "Photos for your products, space or website."],
    ],
    faq: [
      ["How do I book?", "Send an enquiry with the date and what you have in mind."],
      ["Can I see more of your work?", "Get in touch and we will share examples."],
      ["What does it cost?", "Tell us what you need and we will send the details."],
    ],
    headline: "Moments worth keeping",
    lead: "Get in touch to talk about your shoot.",
    aboutBody: (f) => `${f.name}${near(f.area)}. Get in touch to tell us what you have in mind.`,
  }),
  other: simple({
    id: "other",
    label: "Other local business",
    group: "Food, learning and more",
    hint: "A clear page with your hours, photos and contact details",
    noun: "business",
    schemaType: "LocalBusiness",
    palette: "teal",
    action: "call",
    types: [],
    servicesHeading: "What we offer",
    services: [
      ["Our services", "Get in touch to hear about what we offer."],
      ["Visit us", "Find our address and opening hours on this page."],
      ["Questions", "Call us and we will be happy to help."],
    ],
    faq: [
      ["Where are you?", "Our address is on this page, with a button for directions."],
      ["When are you open?", "Our opening hours are on this page."],
      ["How can I get in touch?", "Call us or send a message using the buttons on this page."],
    ],
    headline: "Here to help",
    lead: "Get in touch or come and visit.",
    aboutBody: (f) => `${f.name}${near(f.area)}. Find our opening hours, address and contact details on this page.`,
  }),
};

/** Best guess from the listing's Google types and name; the owner can change it. */
export function suggestCategory(types: string[], name = "", primaryType?: string): CategoryId | null {
  const all = Object.values(CATEGORIES);
  if (primaryType) {
    const byPrimary = all.find((c) => c.types.includes(primaryType));
    if (byPrimary) return byPrimary.id;
  }
  const byType = all.find((c) => c.types.some((t) => types.includes(t)));
  if (byType) return byType.id;
  const n = name.toLowerCase();
  return all.find((c) => c.nameHint?.test(n))?.id ?? null;
}

/** Categories in the order shown to owners, grouped. */
export function groupedCategories(): { group: CategoryGroup; items: Category[] }[] {
  const groups: CategoryGroup[] = ["Health", "Beauty and fitness", "Professional services", "Home and property", "Food, learning and more"];
  return groups.map((group) => ({ group, items: Object.values(CATEGORIES).filter((c) => c.group === group) }));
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
