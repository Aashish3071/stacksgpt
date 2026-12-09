/**
 * Ad landing pages, one per industry: /for/{slug}. English only (India and
 * UAE ads). Each overrides the landing page's hero and adds the problems
 * that business type has with getting customers online.
 */
export type Industry = {
  slug: string;
  /** Plural, for headings: "clinics". */
  name: string;
  seoTitle: string;
  seoDescription: string;
  kicker: string;
  titleLine1: string;
  titleLine2: string;
  lead: string;
  placeholder: string;
  problemsTitle: string;
  problems: { title: string; text: string }[];
};

const COMMON_PROBLEM = {
  title: "No time for SEO",
  text: "Page titles, Google details, search basics. StacksGPT sets them up for you, so you don't have to learn any of it.",
};

export const INDUSTRIES: Industry[] = [
  {
    slug: "clinics",
    name: "clinics",
    seoTitle: "Websites for Clinics, Free | StacksGPT",
    seoDescription:
      "Get your clinic found by patients searching nearby. StacksGPT builds a free website from your Google listing, with calls, WhatsApp and appointments.",
    kicker: "For clinics and doctors",
    titleLine1: "Patients are searching for you.",
    titleLine2: "Make sure they find you.",
    lead: "Get a professional clinic website built from your Google listing in minutes. Free to publish, with your timings, services and reviews in one place.",
    placeholder: "Your clinic name and city, or a Google Maps link",
    problemsTitle: "Why patients pick another clinic",
    problems: [
      { title: "They can't check you out", text: "Patients look you up before they call. Without a website, they go to the clinic that has one." },
      { title: "Your timings and services are unclear", text: "Your site shows your timings, treatments and location clearly, on any phone." },
      COMMON_PROBLEM,
    ],
  },
  {
    slug: "salons",
    name: "salons",
    seoTitle: "Websites for Salons, Free | StacksGPT",
    seoDescription:
      "Get your salon found by customers nearby. StacksGPT builds a free website from your Google listing, with your services, photos and a WhatsApp button.",
    kicker: "For salons and spas",
    titleLine1: "New customers are looking nearby.",
    titleLine2: "Show them your salon.",
    lead: "Get a beautiful salon website built from your Google listing in minutes. Free to publish, with your services, photos and reviews ready to share.",
    placeholder: "Your salon name and city, or a Google Maps link",
    problemsTitle: "Why customers walk past your salon online",
    problems: [
      { title: "Instagram isn't a website", text: "Not everyone finds you on Instagram. A website shows up when people search on Google." },
      { title: "Your services and prices are hidden in DMs", text: "Your site lists your services clearly, so customers know what to book before they message." },
      COMMON_PROBLEM,
    ],
  },
  {
    slug: "coaching",
    name: "coaching classes",
    seoTitle: "Websites for Coaching Classes, Free | StacksGPT",
    seoDescription:
      "Get your coaching classes found by parents and students nearby. StacksGPT builds a free website from your Google listing, with courses and enquiries.",
    kicker: "For coaching classes and tutors",
    titleLine1: "Parents compare classes online.",
    titleLine2: "Be the one they trust.",
    lead: "Get a clear, professional website for your coaching classes, built from your Google listing in minutes. Free to publish, with your courses, batches and contact details.",
    placeholder: "Your institute name and city, or a Google Maps link",
    problemsTitle: "Why parents enquire elsewhere",
    problems: [
      { title: "They can't see your courses", text: "Parents want subjects, batches and location in one place before they call. Your site shows exactly that." },
      { title: "Pamphlets don't show up on Google", text: "Students search on their phones. A website puts your classes where they look." },
      COMMON_PROBLEM,
    ],
  },
  {
    slug: "restaurants",
    name: "restaurants",
    seoTitle: "Websites for Restaurants, Free | StacksGPT",
    seoDescription:
      "Get your restaurant found by hungry customers nearby. StacksGPT builds a free website from your Google listing, with your menu, photos and directions.",
    kicker: "For restaurants and cafes",
    titleLine1: "Hungry customers are searching.",
    titleLine2: "Put your restaurant first.",
    lead: "Get a mouth-watering restaurant website built from your Google listing in minutes. Free to publish, with your menu highlights, photos, timings and directions.",
    placeholder: "Your restaurant name and city, or a Google Maps link",
    problemsTitle: "Why diners choose the place next door",
    problems: [
      { title: "Delivery apps own your customers", text: "Your own website lets diners call you, find you and come back, without a commission on every order." },
      { title: "Your menu and timings are hard to find", text: "Your site puts your food, timings and location up front on any phone." },
      COMMON_PROBLEM,
    ],
  },
  {
    slug: "real-estate",
    name: "real estate agents",
    seoTitle: "Websites for Real Estate Agents, Free | StacksGPT",
    seoDescription:
      "Get found by buyers and tenants searching nearby. StacksGPT builds a free real estate website from your Google listing, with enquiries and WhatsApp.",
    kicker: "For real estate agents and brokers",
    titleLine1: "Buyers check you out online.",
    titleLine2: "Look like the agent to call.",
    lead: "Get a professional real estate website built from your Google listing in minutes. Free to publish, with your areas, services and reviews in one place.",
    placeholder: "Your agency name and city, or a Google Maps link",
    problemsTitle: "Why buyers call another agent",
    problems: [
      { title: "Portals list you next to everyone else", text: "Your own website shows only you: your areas, your services and your reviews." },
      { title: "Leads get lost in calls and chats", text: "Every enquiry from your site lands in one inbox, so none slips through." },
      COMMON_PROBLEM,
    ],
  },
];

export function industryBySlug(slug: string): Industry | undefined {
  return INDUSTRIES.find((i) => i.slug === slug);
}

/** What every page says about free vs paid (option A pricing). */
export const OFFER = {
  title: "Your website is free. Grow when you're ready.",
  free: {
    label: "Free, for every business",
    points: ["A complete website built by AI", "Published on yourname.stacksgpt.com", "Change anything by pointing at it and saying what to change", "Enquiries from your site in one inbox"],
  },
  paid: {
    label: "Paid plans, when you want more customers",
    points: ["Your own domain", "WhatsApp and call button", "Insights: visits, calls and enquiries", "Lead tracking for every enquiry", "Online booking form", "SEO check with fixes"],
  },
};
