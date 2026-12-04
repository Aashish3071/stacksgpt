/**
 * Builds a SiteDocument from live Google details plus our stored preview
 * payload (AI copy and theme). Used to render unclaimed previews, where Google
 * content must not be persisted.
 */
import type { PlaceDetails } from "./places";
import { PRESETS } from "./presets";
import type { BusinessType, ImageRef, PreviewPayload, Section, SiteDocument } from "./schema";

function isMobile(phone?: string) {
  if (!phone) return false;
  const digits = phone.replace(/\D/g, "");
  // Indian mobile numbers: 10 digits starting 6-9, optionally prefixed 91 or 0.
  return /^(?:91|0)?[6-9]\d{9}$/.test(digits);
}

export function whatsappNumber(details: Pick<PlaceDetails, "phone" | "internationalPhone">) {
  const intl = details.internationalPhone?.replace(/\D/g, "");
  if (intl && isMobile(details.phone ?? intl)) return intl;
  return undefined;
}

export function assembleDocument(
  details: PlaceDetails,
  payload: PreviewPayload,
  businessType: BusinessType,
): SiteDocument {
  const preset = PRESETS[businessType];
  const photos: ImageRef[] = details.photos.map((p) => ({ kind: "google", photoName: p.name }));
  const [heroImage, aboutImage, ...rest] = photos;
  const copy = payload.copy;
  const consent = preset.consentText.replaceAll("{business}", details.name);

  const build: Record<Section["type"], () => Section> = {
    hero: () => ({
      id: "hero",
      type: "hero",
      visible: true,
      heading: copy.hero.heading,
      subheading: copy.hero.subheading,
      cta: preset.primaryCta,
      imageRef: heroImage,
    }),
    services: () => ({
      id: "services",
      type: "services",
      visible: copy.services.items.length > 0,
      heading: copy.services.heading || preset.headings.services || "Services",
      items: copy.services.items,
    }),
    about: () => ({
      id: "about",
      type: "about",
      visible: true,
      heading: copy.about.heading,
      body: copy.about.body,
      imageRef: aboutImage,
    }),
    team: () => ({ id: "team", type: "team", visible: false, heading: preset.headings.team ?? "Our team", members: [] }),
    gallery: () => ({
      id: "gallery",
      type: "gallery",
      // Interior designers lead with the portfolio, so use every photo there.
      visible: (businessType === "INTERIOR_DESIGNER" ? photos : rest).length > 0,
      heading: preset.headings.gallery ?? "Gallery",
      images: businessType === "INTERIOR_DESIGNER" ? photos : rest,
      layout: businessType === "INTERIOR_DESIGNER" ? "masonry" : "grid",
    }),
    reviews: () => ({
      id: "reviews",
      type: "reviews",
      visible: details.reviews.length > 0,
      heading: preset.headings.reviews ?? "Reviews on Google",
      source: "google-live",
    }),
    faq: () => ({
      id: "faq",
      type: "faq",
      visible: copy.faq.items.length > 0,
      heading: copy.faq.heading || preset.headings.faq || "Questions",
      items: copy.faq.items,
    }),
    hoursMap: () => ({
      id: "hoursMap",
      type: "hoursMap",
      visible: Boolean(details.hours?.length || details.address),
      heading: preset.headings.hoursMap ?? "Hours and location",
    }),
    contact: () => ({
      id: "contact",
      type: "contact",
      visible: true,
      heading: preset.headings.contact ?? "Get in touch",
      formEnabled: true,
      consentText: consent,
    }),
    ctaBand: () => ({
      id: "ctaBand",
      type: "ctaBand",
      visible: true,
      heading: copy.ctaBand.heading,
      cta: preset.primaryCta,
    }),
  };

  const sections = preset.sections.map((type) => {
    const s = build[type]();
    if (preset.hiddenByDefault.includes(type)) s.visible = false;
    return s;
  });

  return {
    schemaVersion: 1,
    businessType,
    templateKey: preset.templateKey,
    theme: payload.theme,
    business: {
      name: details.name,
      tagline: copy.tagline,
      phone: details.phone,
      whatsapp: whatsappNumber(details),
      address: details.address,
      locality: details.locality,
      mapsUrl: details.mapsUrl,
      placeId: details.placeId,
      location: details.location,
      hours: details.hours,
      rating: details.rating,
      ratingCount: details.ratingCount,
    },
    seo: copy.seo,
    sections,
  };
}
