export type PlacePhoto = {
  url: string;
  /** Set on photos the owner uploaded and described. */
  alt?: string;
  width?: number;
  height?: number;
  /** Photographer credit that Google requires to be shown with the photo. */
  attribution?: { name: string; uri?: string };
};

export type PlaceReview = {
  author: string;
  authorUri?: string;
  rating: number;
  text: string;
  relativeTime?: string;
};

/** A Google listing, normalised. Never stored: fetched live each time. */
export type Place = {
  id: string;
  name: string;
  address: string;
  area?: string;
  /** Town or city, e.g. "London". */
  city?: string;
  /** ISO 3166-1 alpha-2 country code, lower case: "gb". */
  country?: string;
  phone?: string;
  timeZone?: string;
  utcOffsetMinutes?: number;
  internationalPhone?: string;
  website?: string;
  mapsUrl?: string;
  location?: { lat: number; lng: number };
  rating?: number;
  ratingCount?: number;
  primaryType?: string;
  primaryTypeLabel?: string;
  types: string[];
  summary?: string;
  hours?: { lines: string[]; openNow?: boolean };
  reviews: PlaceReview[];
  photos: PlacePhoto[];
  /** True for the sample businesses used in demo mode. */
  demo?: boolean;
};

export type PlaceCandidate = {
  id: string;
  name: string;
  address: string;
  typeLabel?: string;
};
