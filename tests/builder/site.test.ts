import assert from "node:assert";
import { assembleDocument, whatsappNumber } from "../../lib/builder/assemble";
import { checkCopy, normaliseCopy, normaliseText } from "../../lib/builder/copy-checks";
import { normaliseDetails, normaliseHours, type PlaceDetails } from "../../lib/builder/places";
import { detectBusinessType, PRESETS } from "../../lib/builder/presets";
import { BUSINESS_TYPES, findPlaceholders, SiteDocumentSchema, type GeneratedCopy } from "../../lib/builder/schema";
import { contrastRatio, DEFAULT_THEME, PALETTES, PALETTES_BY_TYPE } from "../../lib/builder/theme";

function goodCopy(): GeneratedCopy {
  return {
    tagline: "Family dental care in Kothrud",
    hero: { heading: "Smile Dental Clinic", subheading: "A neighbourhood dental clinic in Kothrud, Pune. Call or send an enquiry to book." },
    about: { heading: "About the clinic", body: "We look after patients of all ages.\n\n[[Add your qualifications]]" },
    services: {
      heading: "Treatments",
      items: [
        { title: "Check-ups", description: "Routine examinations and advice." },
        { title: "Cleaning", description: "Professional cleaning to remove plaque." },
      ],
    },
    faq: {
      heading: "Questions",
      items: [
        { q: "How do I book?", a: "Call us or use the enquiry form." },
        { q: "Do you see children?", a: "[[Say whether you treat children]]" },
      ],
    },
    ctaBand: { heading: "Ready to book a visit?" },
    seo: {
      title: "Smile Dental Clinic | Dentist in Kothrud, Pune",
      description: "Smile Dental Clinic is a dental clinic in Kothrud, Pune. See treatments, timings and location, and call or send an enquiry to book.",
    },
  };
}

const placeRaw = {
  id: "ChIJN1t_tDeuEmsRUsoyG83frY4",
  displayName: { text: "Smile Dental Clinic" },
  primaryType: "dentist",
  primaryTypeDisplayName: { text: "Dentist" },
  types: ["dentist", "health", "point_of_interest"],
  formattedAddress: "12 Paud Rd, Kothrud, Pune, Maharashtra 411038, India",
  addressComponents: [
    { longText: "Kothrud", types: ["sublocality_level_1", "sublocality", "political"] },
    { longText: "Pune", types: ["locality", "political"] },
  ],
  location: { latitude: 18.5079, longitude: 73.8101 },
  googleMapsUri: "https://maps.google.com/?cid=1",
  nationalPhoneNumber: "098765 43210",
  internationalPhoneNumber: "+91 98765 43210",
  regularOpeningHours: {
    periods: [
      { open: { day: 1, hour: 10, minute: 0 }, close: { day: 1, hour: 13, minute: 30 } },
      { open: { day: 1, hour: 17, minute: 0 }, close: { day: 1, hour: 21, minute: 0 } },
      { open: { day: 2, hour: 10, minute: 0 }, close: { day: 3, hour: 0, minute: 0 } },
    ],
  },
  rating: 4.8,
  userRatingCount: 212,
  reviews: [
    {
      authorAttribution: { displayName: "A. Patil", uri: "https://maps.google.com/u/1" },
      rating: 5,
      text: { text: "Explained everything clearly." },
      relativePublishTimeDescription: "a month ago",
    },
  ],
  photos: [
    { name: "places/ChIJN1t_tDeuEmsRUsoyG83frY4/photos/AAA", widthPx: 1600, heightPx: 900, authorAttributions: [{ displayName: "Owner" }] },
    { name: "places/ChIJN1t_tDeuEmsRUsoyG83frY4/photos/BBB" },
    { name: "places/ChIJN1t_tDeuEmsRUsoyG83frY4/photos/CCC" },
  ],
};

function run() {
  console.log("Running builder site tests...");
  const preset = PRESETS.DENTIST;

  // ---- copy checks
  assert.deepStrictEqual(checkCopy(goodCopy(), preset, "Smile Dental Clinic Kothrud"), []);

  const bad = goodCopy();
  bad.hero.subheading = "The best painless dentist in Pune with 15 years of experience.";
  bad.services.items[0].description = "Check-ups from ₹500, 100% satisfaction.";
  bad.about.body = "Dr Rao, BDS, has treated 5,000+ patients.";
  const problems = checkCopy(bad, preset);
  for (const needle of ['"best"', '"painless"', "years of experience", "a price", "a percentage", "a qualification", "a count"]) {
    assert.ok(problems.some((p) => p.includes(needle)), `expected a problem mentioning ${needle}: ${problems.join(" | ")}`);
  }

  // Words inside placeholders are allowed; banned words in the business's own name are allowed.
  const ph = goodCopy();
  ph.about.body = "[[Add your best-known treatments and years of practice]]";
  assert.deepStrictEqual(checkCopy(ph, preset), []);
  const named = goodCopy();
  named.hero.heading = "Best Smile Dental";
  assert.deepStrictEqual(checkCopy(named, preset, "Best Smile Dental"), []);

  // Length and count limits.
  const long = goodCopy();
  long.seo.title = "x".repeat(61);
  long.seo.description = "Too short.";
  long.faq.items = [long.faq.items[0]];
  const lp = checkCopy(long, preset);
  assert.ok(lp.some((p) => p.startsWith("SEO title")));
  assert.ok(lp.some((p) => p.includes("min 110")));
  assert.ok(lp.some((p) => p.includes("FAQs")));

  // No em dashes survive normalisation.
  assert.strictEqual(normaliseText("Gentle care — for all ages"), "Gentle care, for all ages");
  assert.strictEqual(normaliseText("Mon–Sat"), "Mon to Sat");

  // ---- every preset's fallback copy must itself pass the checks
  for (const type of BUSINESS_TYPES) {
    for (const [name, locality] of [
      ["Smile Dental Clinic", "Kothrud, Pune"],
      ["A", undefined],
      ["Dr. Ananya Krishnamurthy Multispeciality Dental and Implant Centre", "Indiranagar, Bengaluru"],
    ] as const) {
      const copy = normaliseCopy(PRESETS[type].fallbackCopy(name, locality));
      const p = checkCopy(copy, PRESETS[type], name);
      assert.deepStrictEqual(p, [], `${type} fallback for "${name}" fails checks: ${p.join(" | ")}`);
    }
  }

  // ---- business type detection
  assert.strictEqual(detectBusinessType("dentist"), "DENTIST");
  assert.strictEqual(detectBusinessType("health", ["dental_clinic"]), "DENTIST");
  assert.strictEqual(detectBusinessType("psychologist"), "THERAPIST");
  assert.strictEqual(detectBusinessType(undefined, ["interior_designer"]), "INTERIOR_DESIGNER");
  assert.strictEqual(detectBusinessType("restaurant", ["food"]), null);

  // ---- theme: every palette meets WCAG AA for body text and buttons
  for (const p of Object.values(PALETTES)) {
    for (const [fg, bg, label] of [
      [p.text, p.bg, "text/bg"],
      [p.text, p.surface, "text/surface"],
      [p.muted, p.bg, "muted/bg"],
      [p.muted, p.surface, "muted/surface"],
      [p.onPrimary, p.primary, "onPrimary/primary"],
      [p.primary, p.bg, "primary/bg (links)"],
    ] as const) {
      const ratio = contrastRatio(fg, bg);
      assert.ok(ratio >= 4.5, `${p.key} ${label} contrast ${ratio.toFixed(2)} < 4.5`);
    }
  }
  for (const type of BUSINESS_TYPES) {
    assert.ok(PALETTES_BY_TYPE[type].includes(DEFAULT_THEME[type].palette));
    for (const k of PALETTES_BY_TYPE[type]) assert.ok(PALETTES[k], `missing palette ${k}`);
  }

  // ---- places normalisation
  const hours = normaliseHours(placeRaw.regularOpeningHours.periods);
  assert.deepStrictEqual(hours, [
    { day: 1, open: "10:00", close: "13:30" },
    { day: 1, open: "17:00", close: "21:00" },
    { day: 2, open: "10:00", close: "23:59" },
  ]);
  assert.strictEqual(normaliseHours([{ open: { day: 0, hour: 0, minute: 0 } }])?.length, 7);
  assert.strictEqual(normaliseHours([]), undefined);

  const details: PlaceDetails = normaliseDetails(placeRaw);
  assert.strictEqual(details.locality, "Kothrud, Pune");
  assert.strictEqual(details.reviews[0].text, "Explained everything clearly.");
  assert.strictEqual(details.photos.length, 3);
  assert.strictEqual(whatsappNumber(details), "919876543210");
  assert.strictEqual(whatsappNumber({ phone: "020 2545 1234", internationalPhone: "+91 20 2545 1234" }), undefined);

  // ---- assembly: valid document, presets respected, facts from Google only
  for (const type of BUSINESS_TYPES) {
    const doc = assembleDocument(details, { copy: goodCopy(), theme: DEFAULT_THEME[type], copySource: "ai" }, type);
    SiteDocumentSchema.parse(doc);
    assert.deepStrictEqual(doc.sections.map((s) => s.type), PRESETS[type].sections);
    for (const hidden of PRESETS[type].hiddenByDefault) {
      assert.strictEqual(doc.sections.find((s) => s.type === hidden)?.visible, false, `${type} ${hidden} should be hidden`);
    }
    assert.strictEqual(doc.business.name, "Smile Dental Clinic");
    assert.strictEqual(doc.business.phone, "098765 43210");
  }
  const dentistDoc = assembleDocument(details, { copy: goodCopy(), theme: DEFAULT_THEME.DENTIST, copySource: "ai" }, "DENTIST");
  const hero = dentistDoc.sections.find((s) => s.type === "hero");
  assert.ok(hero?.type === "hero" && hero.imageRef?.kind === "google");
  const contact = dentistDoc.sections.find((s) => s.type === "contact");
  assert.ok(contact?.type === "contact" && contact.consentText.includes("Smile Dental Clinic"));
  assert.deepStrictEqual(findPlaceholders(dentistDoc).sort(), ["Add your qualifications", "Say whether you treat children"]);

  console.log("✔ builder site tests passed");
}

run();
