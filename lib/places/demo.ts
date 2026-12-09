import type { Place, PlaceCandidate } from "./types";

/**
 * Sample businesses for demo mode (no Google Maps key, development only).
 * All three are fictional.
 */
const SAMPLES: Place[] = [
  {
    id: "demo-smile-studio-dental",
    name: "Smile Park Dental",
    address: "4 Riverside Walk, London",
    area: "Riverside, London",
    city: "London",
    country: "gb",
    phone: "020 7946 0123",
    internationalPhone: "+44 20 7946 0123",
    mapsUrl: "https://maps.google.com/",
    location: { lat: 51.5072, lng: -0.1276 },
    rating: 4.9,
    ratingCount: 186,
    primaryType: "dentist",
    primaryTypeLabel: "Dentist",
    types: ["dentist", "dental_clinic", "health"],
    summary: "Family dental clinic offering check-ups, cleaning and orthodontic care.",
    hours: {
      openNow: true,
      lines: [
        "Monday: 10:00 AM – 9:00 PM",
        "Tuesday: 10:00 AM – 9:00 PM",
        "Wednesday: 10:00 AM – 9:00 PM",
        "Thursday: 10:00 AM – 9:00 PM",
        "Friday: 10:00 AM – 9:00 PM",
        "Saturday: 10:00 AM – 9:00 PM",
        "Sunday: Closed",
      ],
    },
    reviews: [
      { author: "Sample reviewer A", rating: 5, text: "Very gentle with my kids and explained every step clearly.", relativeTime: "a month ago" },
      { author: "Sample reviewer B", rating: 5, text: "Clean clinic, on time, and no pressure to buy extra treatments.", relativeTime: "2 months ago" },
      { author: "Sample reviewer C", rating: 4, text: "Good experience for my root canal. Parking is a little tight.", relativeTime: "3 months ago" },
    ],
    photos: [
      { url: "/demo/dental-1.svg", width: 800, height: 600 },
      { url: "/demo/dental-2.svg", width: 800, height: 600 },
      { url: "/demo/dental-3.svg", width: 800, height: 600 },
    ],
    demo: true,
  },
  {
    id: "demo-dr-anita-rao",
    name: "Dr Anita Rao, Counselling Psychologist",
    address: "24 Lakeview Road, Toronto",
    area: "Lakeview, Toronto",
    city: "Toronto",
    country: "ca",
    mapsUrl: "https://maps.google.com/",
    phone: "(416) 555-0138",
    internationalPhone: "+1 416 555 0138",
    location: { lat: 43.6532, lng: -79.3832 },
    rating: 4.8,
    ratingCount: 64,
    primaryType: "psychologist",
    primaryTypeLabel: "Psychologist",
    types: ["psychologist", "health"],
    hours: {
      lines: [
        "Monday: 11:00 AM – 7:00 PM",
        "Tuesday: 11:00 AM – 7:00 PM",
        "Wednesday: Closed",
        "Thursday: 11:00 AM – 7:00 PM",
        "Friday: 11:00 AM – 7:00 PM",
        "Saturday: 10:00 AM – 2:00 PM",
        "Sunday: Closed",
      ],
    },
    reviews: [
      { author: "Sample reviewer D", rating: 5, text: "I felt listened to from the very first session.", relativeTime: "3 weeks ago" },
      { author: "Sample reviewer E", rating: 5, text: "Warm, practical and never judgmental.", relativeTime: "2 months ago" },
    ],
    photos: [
      { url: "/demo/therapy-1.svg", width: 800, height: 600 },
      { url: "/demo/therapy-2.svg", width: 800, height: 600 },
      { url: "/demo/therapy-3.svg", width: 800, height: 600 },
    ],
    demo: true,
  },
  {
    id: "demo-form-and-hearth",
    name: "Form & Hearth Interiors",
    address: "14 Park Lane, New York",
    area: "New York",
    city: "New York",
    country: "us",
    phone: "(212) 555-0143",
    internationalPhone: "+1 212 555 0143",
    mapsUrl: "https://maps.google.com/",
    location: { lat: 40.7128, lng: -74.0060 },
    rating: 4.7,
    ratingCount: 41,
    primaryType: "interior_designer",
    primaryTypeLabel: "Interior designer",
    types: ["interior_designer", "point_of_interest"],
    hours: {
      lines: [
        "Monday: 10:00 AM – 6:30 PM",
        "Tuesday: 10:00 AM – 6:30 PM",
        "Wednesday: 10:00 AM – 6:30 PM",
        "Thursday: 10:00 AM – 6:30 PM",
        "Friday: 10:00 AM – 6:30 PM",
        "Saturday: 11:00 AM – 4:00 PM",
        "Sunday: Closed",
      ],
    },
    reviews: [
      { author: "Sample reviewer F", rating: 5, text: "They understood how our family actually uses the space.", relativeTime: "a month ago" },
      { author: "Sample reviewer G", rating: 4, text: "Lovely design work and a clear timeline from day one.", relativeTime: "4 months ago" },
    ],
    photos: [
      { url: "/demo/interior-1.svg", width: 800, height: 600 },
      { url: "/demo/interior-2.svg", width: 800, height: 600 },
      { url: "/demo/interior-3.svg", width: 800, height: 600 },
    ],
    demo: true,
  },
];

export function demoPlace(id: string): Place | null {
  const place = SAMPLES.find((p) => p.id === id);
  if (!place) return null;
  const zones: Record<string, string> = {
    "demo-smile-studio-dental": "Europe/London",
    "demo-dr-anita-rao": "America/Toronto",
    "demo-form-and-hearth": "America/New_York",
  };
  return { ...place, timeZone: zones[id] };
}

function toCandidate(p: Place): PlaceCandidate {
  return { id: p.id, name: p.name, address: p.address, typeLabel: p.primaryTypeLabel };
}

/** Any search returns the matching sample first, then the others. */
export function demoSearch(query: string): PlaceCandidate[] {
  const q = query.toLowerCase();
  const score = (p: Place) =>
    (/(dent|smile|teeth|tooth)/.test(q) && p.types.includes("dentist") ? 2 : 0) +
    (/(therap|counsel|psych|anita|mind)/.test(q) && p.types.includes("psychologist") ? 2 : 0) +
    (/(interior|design|decor|hearth|home)/.test(q) && p.types.includes("interior_designer") ? 2 : 0) +
    (p.name.toLowerCase().includes(q) ? 3 : 0);
  return [...SAMPLES].sort((a, b) => score(b) - score(a)).map(toCandidate);
}
