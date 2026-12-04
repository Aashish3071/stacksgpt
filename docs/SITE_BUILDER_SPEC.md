# StacksGPT Sites: build spec (Phases 1 and 2)

Status: **draft for approval**. Nothing here is built yet.

A local business owner pastes their Google Business Profile (GBP) or Google Maps
link and gets a finished, mobile-first website in about a minute. They claim it,
edit it, and publish it on `name.stacksgpt.com`, or later on their own domain.

This document covers Phase 1 (preview) and Phase 2 (claim, edit, publish).
Phase 3 (payments, custom domains, enquiry alerts) and Phase 4 (growth) are
listed at the end so the data model leaves room for them.

---

## 0. Decisions already made

| Topic | Decision |
|---|---|
| Repo | Same repo as the StacksGPT news site (`stacksgpt`) |
| Brand | StacksGPT ("StacksGPT Sites" in the UI) |
| Builder URL | `stacksgpt.com/sites` |
| Free published sites | `<slug>.stacksgpt.com` |
| Paid sites (Phase 3) | Owner's own domain, attached via the Vercel Domains API |
| DNS | Vercel-managed, so the `*.stacksgpt.com` wildcard certificate is issued automatically |
| Business types at launch | Dentist, Therapist, Interior designer. Auto-detected, user can change |
| Acquisition | Owners find us themselves (social posts, word of mouth). No outbound, no calling team |
| Data source | Google Places API (New) for the instant preview; Google Business Profile APIs after the owner signs in with Google |
| Ownership proof | "Sign in with Google" (the account that manages the profile), with a fallback OTP sent to the phone number shown on the Google listing |

---

## 1. Hosts and routing

| Host | Serves |
|---|---|
| `stacksgpt.com`, `www.stacksgpt.com` | News site (unchanged) and the builder under `/sites` |
| `<slug>.stacksgpt.com` | A published or previewed owner site |
| Custom domains (Phase 3) | A published owner site |

Reserved subdomains that can never be a site slug: `www`, `api`, `admin`,
`app`, `sites`, `mail`, `cdn`, `static`, `preview`, `blog`, `news`, `help`,
`status`, `docs`, plus anything shorter than 3 characters.

### Middleware

`middleware.ts` gets a host check **before** any existing logic:

```ts
const host = (req.headers.get("x-forwarded-host") || req.headers.get("host") || "").toLowerCase();
if (isTenantHost(host)) {
  // Rewrite to the tenant renderer; never touch admin/API logic below.
  return NextResponse.rewrite(new URL(`/_tenant/${encodeURIComponent(host)}${path}`, req.url));
}
// ...existing news-site middleware continues unchanged...
```

- `isTenantHost`: a subdomain of `stacksgpt.com` that is not reserved, or (Phase 3)
  a host found in `BuilderDomain` (looked up from an edge-cached map, not the DB on every request).
- Tenant hosts may only reach `app/_tenant/**` and `/api/builder/public/**`
  (enquiry form, events). Everything else on a tenant host returns 404.
- Builder APIs live under `/api/builder/`. That prefix is added to `publicApi`
  in `middleware.ts` because builder routes run their **own** owner-session check
  (section 9). They must never accept the `stacksgpt_session` admin cookie as owner auth.

### Isolation rules (security)

1. The admin cookie `stacksgpt_session` stays host-only (no `domain` attribute,
   as set today in `app/api/admin/login/route.ts`). Add a comment there:
   *never set `domain: ".stacksgpt.com"`; tenant subdomains would receive it.*
2. Owner sites never run owner-supplied HTML, CSS or JavaScript. All rendering
   goes through our section components; all owner text is plain text or a
   restricted markdown subset sanitised with the existing `sanitize-html` setup.
3. Owner accounts live in the same Supabase project as editors, but
   `lib/editor-auth.ts` already requires a `Profile` row with role ADMIN or
   EDITOR, so an owner can never reach the newsroom. Builder code must never
   create `Profile` rows.

---

## 2. User flow and screens

### 2.1 `/sites`: landing page

- Headline and price contrast ("Agencies charge ₹30,000 to ₹50,000. Paste your
  Google link and get your website free.").
- **Paste box** accepting any Google Maps / GBP link.
- Secondary input: "Don't have the link? Type your business name and city."
- "How do I find my link?" helper: 3 screenshots (Google Maps app → your
  business → Share → Copy link). Same for desktop.
- 3 example sites (one per business type), built from our own demo data.
- UTM parameters on arrival are stored in a first-party cookie for attribution (section 13).

### 2.2 Resolve and confirm

- Show a card: name, address, category, rating, first photo.
  Buttons: **"Yes, this is my business"** / "Not mine, search again".
- If resolution returned several candidates: show up to 3 cards.
- If the place is `CLOSED_PERMANENTLY`, stop with a friendly message.

### 2.3 Generating screen (target: under 60 s, typical 20 to 40 s)

Progress steps shown in sequence (real progress, driven by server events):
"Reading your Google profile" → "Choosing a design for dentists" →
"Writing your About section" → "Adding your photos and reviews" → "Done".

### 2.4 Preview: `stacksgpt.com/sites/preview/<token>`

- Previews are served from the builder, inside a device-frame wrapper, so
  unclaimed previews never occupy a subdomain. `noindex, nofollow`, unguessable
  token, 30-day expiry.
- Sticky bar: business type dropdown (Dentist / Therapist / Interior designer),
  template switcher (Phase 2: 1 per type at launch), palette chips,
  **"Make it yours"** button.
- Mobile/desktop toggle.

### 2.5 Claim (prove ownership)

Modal titled "Make this website yours":

1. **Primary:** "Continue with Google". Helper text: *"Use the Google account
   you use to manage your business on Google Maps."*
2. **Fallback:** "Get a code on +91 98xxx xx210". The number is the one on the
   Google listing, masked, and **not editable**.
3. Link: "Neither works? Contact us" (opens WhatsApp chat with StacksGPT support).

Outcomes are described in section 9.

### 2.6 Editor (Phase 2)

Described in section 10.

### 2.7 Publish

- Choose subdomain (pre-filled from business name, validated live).
- Publish → site live at `https://<slug>.stacksgpt.com` within seconds.
- Success screen: link, QR code (for the clinic counter), "Share on WhatsApp"
  with a prefilled message, "Add this website to your Google profile" helper
  (instructions only; we do not write to their GBP in Phase 2).

### 2.8 Owner dashboard: `stacksgpt.com/sites/dashboard`

List of the owner's sites with status, link, "Edit", visits (last 7 days),
enquiries count (Phase 3 fills this in).

---

## 3. Link resolution

`lib/builder/resolve-link.ts`

### Accepted inputs

| Input | Example |
|---|---|
| Short share link | `https://maps.app.goo.gl/AbC123` |
| Old short links | `https://goo.gl/maps/...`, `https://g.page/<name>`, `https://g.page/r/<id>` |
| Knowledge panel share | `https://g.co/kgs/<id>` |
| Full Maps URL | `https://www.google.com/maps/place/<Name>/@<lat>,<lng>,17z/data=...` |
| Maps URL with place id | `...?q=place_id:<PLACE_ID>` or `...&query_place_id=<PLACE_ID>` |
| Google search URL | `https://www.google.com/search?q=<name>&kgmid=...` |
| Free text | `Smile Dental Clinic Kothrud Pune` |

### Algorithm

1. Trim; if it is not a URL, go to step 5 with the text as the query.
2. **Follow redirects manually** (`redirect: "manual"`), max 5 hops, 5 s total.
   Every hop's host must be in the allowlist:
   `maps.app.goo.gl, goo.gl, g.page, g.co, maps.google.com, www.google.com,
   google.com, www.google.co.in, google.co.in, maps.google.co.in`.
   Any other host aborts (SSRF guard). Reuse `isPublicAddress` from `lib/security.ts`.
3. From the final URL, extract in this order:
   - `place_id:` in `q`, or `query_place_id` → **done**, go to Place Details.
   - `/maps/place/<name>/@<lat>,<lng>` → name + coordinates.
   - `q` query parameter (search URL) → text.
4. If only a name + coordinates: Text Search with `locationBias` circle of 300 m
   around the coordinates.
5. Text Search (`POST https://places.googleapis.com/v1/places:searchText`),
   `regionCode: "IN"`, field mask `places.id,places.displayName,places.formattedAddress,places.primaryType,places.rating,places.photos`
   (first photo only used). Return up to 3 candidates.
6. Always require the user to confirm (section 2.2). Never auto-pick silently.

Cache: `resolve:<sha256(normalised input)>` → place ids, 24 h, in `BuilderCache`.

Test fixtures: one real-shaped example per input format in
`tests/builder/resolve-link.test.ts` (with recorded redirect chains, no live calls in CI).

---

## 4. Data sources

### 4.1 Google Places API (New): preview data

`GET https://places.googleapis.com/v1/places/{placeId}` with `X-Goog-FieldMask`:

```
id,displayName,primaryType,primaryTypeDisplayName,types,formattedAddress,
addressComponents,location,googleMapsUri,nationalPhoneNumber,
internationalPhoneNumber,websiteUri,regularOpeningHours,businessStatus,
rating,userRatingCount,reviews,photos,editorialSummary
```

- Photos: `GET https://places.googleapis.com/v1/{photo.name}/media?maxWidthPx=1600`
  proxied through `/api/builder/public/photo/<token>` so the API key never reaches the browser.
- Reviews: Places returns at most 5. Display with author name, rating,
  relative time, and attribution as required.
- Every surface that shows Places content shows the Google attribution
  ("Google" logo / "Data from Google") per Google Maps Platform policies.

**Storage rule for unclaimed previews (pending legal check, section 15):** store
the `placeId` (allowed indefinitely) and our own generated copy. Do **not**
persist reviews, photos, hours or phone in our database. The preview renderer
fetches them live (short in-memory/edge cache only, e.g. minutes) and passes
them to the template. Exception: the listing phone number is fetched live at
OTP time and never stored until claim succeeds.

**Cost control:** field masks determine the SKU billed. Use the cheapest mask
for search/confirm; the full mask only once per preview. Set a daily quota cap
in Google Cloud Console and a budget alert. Verify current per-SKU pricing and
free monthly caps before launch.

### 4.2 Google Business Profile APIs: owner data after claim

After Google sign-in with scope `https://www.googleapis.com/auth/business.manage`:

1. `GET https://mybusinessaccountmanagement.googleapis.com/v1/accounts`
2. For each account:
   `GET https://mybusinessbusinessinformation.googleapis.com/v1/{account}/locations?readMask=name,title,metadata,phoneNumbers,storefrontAddress,regularHours,specialHours,categories,profile,serviceItems,websiteUri,openInfo`
3. Match the location whose `metadata.placeId` equals the preview's `placeId`.
4. Media (all photos, not just 10) and reviews come from the v4 endpoints
   (`mybusiness.googleapis.com/v4/{account}/{location}/media` and `/reviews`).
   **Verify these endpoints are still current at build time.**

Once matched, this data is the owner's own and is stored as their site content.

**Access we must obtain first (Phase 0, Google-side, one-time, by us):**
- Business Profile API access request for our Google Cloud project.
- OAuth consent screen verification for the sensitive `business.manage` scope:
  privacy policy URL, homepage, authorised domain `stacksgpt.com`, demo video.
- Until both are approved: max 100 test users on the OAuth screen. The phone OTP
  path (section 9.2) works without any of this, so launch is not blocked.

---

## 5. Data model (Prisma)

All new models are prefixed `Builder` to avoid clashing with existing names
(`SiteSetting`, `lib/site.ts`, `/api/leads`). Added to `prisma/schema.prisma`
with a new migration under `prisma/migrations/`.

```prisma
model BuilderOwner {
  id            String   @id            // Supabase auth user id
  email         String?
  phone         String?                 // E.164, set when verified by OTP
  displayName   String?
  createdAt     DateTime @default(now())
  sites         BuilderSite[]
  googleToken   BuilderGoogleToken?
}

model BuilderGoogleToken {
  ownerId          String   @id
  owner            BuilderOwner @relation(fields: [ownerId], references: [id])
  refreshTokenEnc  String   // AES-256-GCM, key BUILDER_TOKEN_KEY
  scope            String
  updatedAt        DateTime @updatedAt
}

model BuilderPreview {
  id            String   @id @default(cuid())
  token         String   @unique        // 32-byte random, URL-safe
  placeId       String
  businessType  String                  // DENTIST | THERAPIST | INTERIOR_DESIGNER
  templateKey   String
  generated     Json                    // our AI copy + theme only (no Google content)
  promptVersion String
  createdIpHash String                  // sha256(ip + salt), for abuse limits
  utm           Json?
  claimedSiteId String?  @unique
  expiresAt     DateTime                // createdAt + 30 days
  createdAt     DateTime @default(now())
  @@index([placeId])
  @@index([expiresAt])
}

model BuilderSite {
  id              String   @id @default(cuid())
  ownerId         String
  owner           BuilderOwner @relation(fields: [ownerId], references: [id])
  placeId         String
  slug            String   @unique      // subdomain
  businessType    String
  status          String   @default("DRAFT") // DRAFT | PUBLISHED | SUSPENDED
  verifiedBy      String                // GOOGLE | PHONE_OTP | MANUAL
  publishedVersionId String?
  versions        BuilderSiteVersion[]
  domains         BuilderDomain[]
  leads           BuilderLead[]
  createdAt       DateTime @default(now())
  updatedAt       DateTime @updatedAt
  @@unique([placeId, ownerId])
  @@index([ownerId])
}

model BuilderSiteVersion {
  id         String   @id @default(cuid())
  siteId     String
  site       BuilderSite @relation(fields: [siteId], references: [id])
  document   Json     // SiteDocument, section 6
  note       String?  // "Published", "Autosave", "AI rewrite: About"
  createdAt  DateTime @default(now())
  @@index([siteId, createdAt])
}

model BuilderAsset {          // owner-uploaded or GBP-imported images
  id         String   @id @default(cuid())
  siteId     String
  url        String   @unique // Supabase Storage public URL
  width      Int
  height     Int
  byteSize   Int
  alt        String   @default("")
  source     String   // UPLOAD | GBP
  createdAt  DateTime @default(now())
  @@index([siteId])
}

model BuilderDomain {         // Phase 3
  id         String   @id @default(cuid())
  siteId     String
  site       BuilderSite @relation(fields: [siteId], references: [id])
  host       String   @unique
  verified   Boolean  @default(false)
  createdAt  DateTime @default(now())
}

model BuilderLead {           // enquiry form submissions (form in Phase 2, alerts in Phase 3)
  id         String   @id @default(cuid())
  siteId     String
  site       BuilderSite @relation(fields: [siteId], references: [id])
  name       String
  phone      String?
  email      String?
  message    String
  consentAt  DateTime            // DPDP consent timestamp
  status     String   @default("NEW")
  createdAt  DateTime @default(now())
  @@index([siteId, createdAt])
}

model BuilderCache {          // short-lived API response cache
  key        String   @id
  value      Json
  expiresAt  DateTime
}

model BuilderEvent {          // funnel analytics, aggregated daily
  id      String @id @default(cuid())
  day     String
  event   String
  source  String @default("")  // utm_source
  count   Int    @default(0)
  @@unique([day, event, source])
}
```

Phase 3 adds `BuilderSubscription` (Razorpay ids, plan, status, current period).

Rate limiting reuses the existing `RateLimit` model via `rateLimit()` in `lib/security.ts`.

---

## 6. The site document (single source of truth)

Every site, preview or published, is one JSON document validated with **zod**
(`lib/builder/schema.ts`). Templates render it; the editor edits it; the AI fills it.

```ts
type SiteDocument = {
  schemaVersion: 1;
  businessType: "DENTIST" | "THERAPIST" | "INTERIOR_DESIGNER";
  templateKey: string;                 // e.g. "dentist-clean"
  theme: {
    palette: PaletteKey;               // curated list, per business type
    fontPair: FontPairKey;             // curated list
    radius: "sharp" | "soft" | "round";
  };
  business: {                          // facts; never AI-invented
    name: string;
    tagline?: string;                  // AI draft, owner-editable
    phone?: string;
    whatsapp?: string;                 // defaults to phone if mobile
    email?: string;
    address?: string;
    mapsUrl?: string;
    placeId: string;
    hours?: WeeklyHours;
    languages?: string[];
  };
  seo: { title: string; description: string };   // ≤60 / 110–160 chars
  sections: Section[];                 // ordered; each has id, type, visible
};

type Section =
  | { id: string; type: "hero"; visible: boolean; heading: string; subheading: string; cta: CtaKey; imageRef?: ImageRef }
  | { id: string; type: "services"; visible: boolean; heading: string; items: { title: string; description: string; price?: string }[] }
  | { id: string; type: "about"; visible: boolean; heading: string; body: string; imageRef?: ImageRef }
  | { id: string; type: "team"; visible: boolean; heading: string; members: { name: string; role: string; bio?: string; imageRef?: ImageRef }[] }
  | { id: string; type: "gallery"; visible: boolean; heading: string; images: ImageRef[]; layout: "grid" | "masonry" }
  | { id: string; type: "reviews"; visible: boolean; heading: string; source: "google-live" }
  | { id: string; type: "faq"; visible: boolean; heading: string; items: { q: string; a: string }[] }
  | { id: string; type: "hoursMap"; visible: boolean; heading: string }
  | { id: string; type: "contact"; visible: boolean; heading: string; formEnabled: boolean; consentText: string }
  | { id: string; type: "cta-band"; visible: boolean; heading: string; cta: CtaKey };

type CtaKey = "call" | "whatsapp" | "book" | "enquire" | "directions";
type ImageRef =
  | { kind: "google"; photoName: string }   // live from Places; preview only
  | { kind: "asset"; assetId: string };     // stored in BuilderAsset
```

Rules:
- `business.*` fields come only from Google data or the owner. The AI may not write them (except `tagline`).
- `price` in services is only ever filled by the owner.
- On claim, every `{kind: "google"}` image is replaced by a `BuilderAsset`
  (imported via GBP media API) or removed with a prompt to upload.

---

## 7. Business-type presets

`lib/builder/presets/{dentist,therapist,interior-designer}.ts`. One template per
type at launch, all built from the same section components (`components/builder/sections/*`).

### Category detection

Map Google `primaryType` / `types`:

| Google types (examples) | Preset |
|---|---|
| `dentist`, `dental_clinic` | DENTIST |
| `psychologist`, `psychotherapist`, `counselor`, `mental_health_service`, `physiotherapist`* | THERAPIST |
| `interior_designer`, `interior_design` | INTERIOR_DESIGNER |
| anything else | Ask the user to pick one of the three (no generic preset in Phase 1) |

\* Physiotherapists may be better served by a separate preset later; for now they map to THERAPIST and the user can change it. Exact Google type strings to be confirmed against the current Places type table.

### Preset contents

| | Dentist | Therapist | Interior designer |
|---|---|---|---|
| Section order | hero, services, about, team, gallery, reviews, faq, hoursMap, contact | hero, about, services ("How I can help"), faq ("Your first session"), hoursMap, contact | hero, gallery (portfolio), services, about, reviews, contact |
| Primary CTA | book (falls back to call) | enquire (private form) | enquire ("Book a consultation") |
| Default palettes | clinical teal, calm blue, fresh mint | sage, warm sand, soft lavender | charcoal and brass, terracotta, monochrome |
| Tone instruction to AI | Informational, plain, reassuring; no superlatives | Warm, non-clinical, private; no outcome promises | Visual, confident, concise |
| Reviews section | Off by default (see section 14) | Off by default (client confidentiality) | On by default |
| Default FAQs (AI drafts, owner confirms) | Timings, payment, first visit | First session, confidentiality, online sessions | Process, timelines, site visits |

---

## 8. AI copy generation

`lib/builder/generate.ts`, called once per preview and on each "AI rewrite" in the editor.

### Model and API

- Anthropic TypeScript SDK (`@anthropic-ai/sdk`, new dependency).
- Model: **`claude-opus-5-5`** ($4 / $20 per million input / output tokens).
  Effort `low` for section rewrites, `medium` for full-site generation
  (Opus 5.5 defaults to `medium`; set it explicitly).
- **Structured outputs**: `client.messages.parse()` with
  `output_config: { format: ... }` built from a zod schema of the AI-owned
  subset of `SiteDocument` (tagline, section headings/bodies, services
  descriptions, FAQs, SEO title/description). The response is validated before use.
- Server-side refusal fallback enabled (`fallbacks: "default"` with the
  `server-side-fallback-2026-07-01` beta), and `stop_reason` checked before reading content.
- Prompt caching on the stable system prompt + preset instructions.
- Rough cost per preview: a few thousand input tokens and 1 to 2 thousand output
  tokens, so a few US cents. Measure on real runs before launch. A cheaper model
  (e.g. Claude Haiku 5.5) can be evaluated later for rewrites; that is a
  product decision, not a default.

### Inputs to the model

Business name, Google category, editorial summary, city/locality, up to 5
review texts (used only to infer themes such as "gentle with children"; never
quoted or attributed), owner-provided facts (editor rewrites), preset tone rules.

### Hard rules in the system prompt (and checked after)

1. Never invent facts: no prices, years of experience, qualifications, degrees,
   awards, equipment, insurance tie-ups, team members, or patient counts.
2. Where a fact would help but is unknown, emit a placeholder token like
   `[[Add your qualification]]`; the editor highlights these and publishing is
   blocked until they are filled or removed.
3. No superlatives or comparative claims ("best", "No. 1", "most trusted").
4. No medical outcome promises ("painless", "guaranteed", "cure").
5. English output in Phase 1; Hindi in Phase 4.

Post-generation checks (`lib/builder/copy-checks.ts`): regex/denylist for
superlatives and outcome words per preset; length limits; SEO length limits
(title ≤ 60, description 110 to 160); reject and regenerate once on failure,
then fall back to preset default copy.

---

## 9. Claim and authentication

Owner sessions use Supabase Auth (same project) with a separate cookie
`sgb_session` (httpOnly, secure, sameSite lax, host-only on `stacksgpt.com`).
`lib/builder/owner-auth.ts` exposes `requireOwner()`.

### 9.1 Continue with Google

1. Supabase `signInWithOAuth({ provider: "google", options: { scopes: "https://www.googleapis.com/auth/business.manage", queryParams: { access_type: "offline", prompt: "consent" } } })`.
2. Callback `/sites/auth/callback`: read `provider_token` and
   `provider_refresh_token` from the session; encrypt and store the refresh token
   in `BuilderGoogleToken`.
3. Run section 4.2 matching against the preview's `placeId`.

| Result | Action |
|---|---|
| Match found | Create `BuilderSite` (`verifiedBy: GOOGLE`), import GBP data + photos, open editor |
| Signed in, no matching location | Screen: "This Google account doesn't manage *{name}*." Buttons: "Try another Google account" (forces account chooser), "Get a code on the business phone instead", and a 3-step guide to finding the right account |
| User denies the permission | Offer the phone OTP path |
| Our OAuth app not yet verified and user isn't a test user | Hide the Google button in production until verification is done; phone OTP only |

### 9.2 Phone OTP to the listing number

1. Fetch the listing's phone live from Places (`internationalPhoneNumber`).
2. If missing: show "Your Google listing has no phone number" → Google path or support.
3. If present: Supabase phone OTP to that exact number. The browser never sends
   the number; the server reads it from Places by `placeId`.
4. Verify → create `BuilderOwner` (phone set) and `BuilderSite` (`verifiedBy: PHONE_OTP`).
5. Landlines can't receive SMS: offer a voice OTP if our provider supports it,
   otherwise the Google path or support.

SMS provider: MSG91 or Twilio configured in Supabase. India requires TRAI DLT
registration of the sender ID and the OTP template before go-live (lead time: days to weeks; start in Phase 0).

### 9.3 Rules

- One active site per `placeId`. If a second person verifies the same place, the
  new verification wins only through the Google path; the old owner is emailed/SMSed.
  Disputes go to manual review (`verifiedBy: MANUAL`).
- Limits: 3 OTP sends per place per hour, 5 per IP per hour.
- An owner can claim multiple places (multi-clinic owners).

---

## 10. Editor (Phase 2)

Route: `stacksgpt.com/sites/edit/<siteId>`. Client-side React; saves the
`SiteDocument` via `PUT /api/builder/sites/<id>/draft` (debounced autosave every 3 s,
stored as a `BuilderSiteVersion` with note "Autosave", pruned to the last 50).

Capabilities:

| Area | Features |
|---|---|
| Text | Click to edit inline. Plain text with bold/italic/links only |
| Sections | Show/hide, drag to reorder, add from the preset's allowed list, duplicate services/FAQ items |
| Images | Upload (JPEG/PNG/WebP/HEIC, ≤ 10 MB; resized with `sharp` to ≤ 2000 px, WebP), reorder gallery, choose hero, alt text (AI-suggested, editable) |
| Theme | Palette chips, font pair, corner radius. No free colour picker |
| Business info | Phone, WhatsApp, email, address, hours (prefilled from Google) |
| AI rewrite | Per text block: "Shorter", "Warmer", "More professional", "Fix grammar". Shows a diff, owner accepts or discards |
| Placeholders | `[[...]]` tokens highlighted in amber; a checklist panel lists them |
| Preview | Mobile / desktop toggle; "Open preview" in a new tab |
| History | Last 50 versions, restore any |
| Publish | Button disabled while placeholders remain; shows reason |

Accessibility: every control keyboard-reachable; contrast of every curated
palette checked to WCAG AA at build time (`tests/builder/palettes.test.ts`).

---

## 11. Rendering and publishing

- Tenant pages render from the published `SiteDocument` with React Server
  Components in `app/_tenant/[host]/[[...path]]/page.tsx`.
- Static generation with on-demand revalidation: publishing calls
  `revalidateTag("site:<siteId>")`. Live Google content (reviews on preview, map) is
  fetched client-side or with a short revalidate window.
- Single-page sites in Phase 1/2 (sections as anchors). Multi-page later.
- Built-in SEO per site: `<title>`/description from `seo`, canonical URL,
  Open Graph image (generated from hero + name with `next/og`), JSON-LD
  (`Dentist`, `MedicalBusiness`/`LocalBusiness` for therapists, `HomeAndConstructionBusiness` for interior designers) with address, phone, hours, geo, `sameAs` Google Maps URL.
  Per-tenant `robots.txt` and `sitemap.xml`.
- Map: Google Maps Embed API iframe (keyed, referrer-restricted to `*.stacksgpt.com`).
- Footer: "Website by StacksGPT" link on free sites (removable on paid, Phase 3).
- Performance budget: LCP < 2.5 s on a mid-range Android over 4G; no client JS
  on tenant pages except the enquiry form and WhatsApp button.

Vercel note: `vercel.json` sets `regions: ["hnd1"]` (Tokyo). Most owners and
visitors are in India; consider `bom1` (Mumbai) for builder functions. Static
tenant pages are served from the edge either way.

---

## 12. Abuse, cost and security

| Risk | Control |
|---|---|
| Paste-box spam burning Places + AI spend | `rateLimit` 5 previews/IP/hour, 20/IP/day; Cloudflare Turnstile (or similar) on submit; cache previews by `placeId` (same business pasted again reuses the existing preview for 24 h); daily global spend cap env var `BUILDER_DAILY_PREVIEW_CAP` that switches the paste box to a waitlist |
| SSRF via link resolver | Host allowlist on every redirect hop, manual redirects, 5 s timeout |
| Impersonation (claiming someone else's clinic) | Ownership only via Google account match or OTP to the listing phone; dispute flow; admin "Suspend site" action |
| Phishing / malicious tenant content | No custom HTML/JS; text sanitised; link URLs restricted to http(s), tel:, mailto:, wa.me; report-abuse link in every tenant footer |
| Token storage | Google refresh tokens AES-256-GCM encrypted with `BUILDER_TOKEN_KEY`; revoked on account deletion |
| Admin compromise via tenant | Host-only admin cookie, tenant hosts can't reach `/admin` or non-builder APIs (section 1) |
| Enquiry form spam | Honeypot field, rate limit per IP, Turnstile |

Admin tooling (inside the existing newsroom admin, ADMIN role only):
`/admin/sites` list with search, suspend/unsuspend, view claim method, spend dashboard (previews/day, AI tokens/day, Places calls/day).

---

## 13. Analytics and attribution

Funnel events (stored daily in `BuilderEvent`, and sent to Vercel Analytics custom events):

`sites_landing_view → link_submitted → link_resolved → preview_generated →
preview_viewed → claim_started → claim_google_ok | claim_otp_ok → editor_opened →
site_published` (Phase 3 adds `checkout_started → subscribed`).

Each event carries `utm_source` (twitter, linkedin, facebook, instagram,
direct, referral) from the first-touch cookie, so we can see which platform
brings owners who actually publish. Published-site footers carry
`?utm_source=site_footer` for viral attribution.

---

## 14. Compliance (India)

- **Dentists:** the Dental Council of India's code of ethics restricts
  self-promotion by dentists. The dentist preset is informational only; reviews
  section off by default; no superlatives (enforced by copy checks); a note in
  the editor explains why. Get a short legal review before launch.
- **Therapists:** confidentiality first; reviews off by default; enquiry form
  collects minimal fields and shows explicit consent.
- **DPDP Act 2023:** every enquiry form has a consent checkbox and text naming
  the business as recipient; `consentAt` stored; owners can export and delete
  leads; we publish a builder-specific privacy notice and terms (owners are
  responsible for their content).
- **Google Maps Platform terms:** attribution on all Places content; storage
  rules as in section 4.1; no scraping.
- **SMS:** TRAI DLT registration for OTP templates.

---

## 15. Open items to verify before or during Phase 0

1. Google Maps Platform terms: exactly which Places fields may be cached, for
   how long, and whether AI-generated copy derived from Places content is affected.
2. Current Places API (New) per-SKU pricing and free monthly usage for our field masks.
3. Business Profile API access approval and OAuth verification timelines.
4. Current GBP media and reviews endpoints (v4) availability.
5. Google place type strings for therapists and interior designers in India.
6. DLT registration for OTP SMS with the chosen provider.
7. Short legal review of the dentist preset against DCI advertising rules.

---

## 16. File layout

```
app/
  sites/                         # builder (public + owner)
    page.tsx                     # landing + paste box
    preview/[token]/page.tsx
    auth/callback/route.ts
    edit/[siteId]/page.tsx
    dashboard/page.tsx
  _tenant/[host]/[[...path]]/page.tsx   # owner site renderer
  _tenant/[host]/robots.txt/route.ts
  _tenant/[host]/sitemap.xml/route.ts
  api/builder/
    resolve/route.ts             # POST link → candidates
    previews/route.ts            # POST placeId → preview (streams progress)
    claim/otp/route.ts           # send / verify OTP
    sites/[id]/draft/route.ts
    sites/[id]/publish/route.ts
    sites/[id]/rewrite/route.ts  # AI rewrite of one block
    sites/[id]/assets/route.ts   # uploads
    public/photo/[token]/route.ts
    public/lead/route.ts         # enquiry form (tenant hosts)
    public/event/route.ts
  admin/sites/page.tsx
components/builder/
  sections/*.tsx                 # Hero, Services, About, Team, Gallery, Reviews, Faq, HoursMap, Contact, CtaBand
  editor/*.tsx
lib/builder/
  resolve-link.ts  places.ts  gbp.ts  schema.ts  presets/*.ts
  generate.ts  copy-checks.ts  owner-auth.ts  crypto.ts  tenant.ts  events.ts
tests/builder/
  resolve-link.test.ts  schema.test.ts  copy-checks.test.ts  palettes.test.ts  tenant-routing.test.ts
```

`AGENTS.md` gets a short section stating that article agents must not modify
builder paths (`app/sites`, `app/_tenant`, `app/api/builder`, `components/builder`, `lib/builder`).

---

## 17. Environment variables

| Name | Purpose |
|---|---|
| `GOOGLE_PLACES_API_KEY` | Server-only, restricted to Places API (New) |
| `NEXT_PUBLIC_GOOGLE_MAPS_EMBED_KEY` | Maps Embed API, HTTP-referrer restricted to `*.stacksgpt.com` |
| `ANTHROPIC_API_KEY` | AI copy generation |
| `BUILDER_TOKEN_KEY` | 32-byte key for encrypting Google refresh tokens |
| `BUILDER_ROOT_DOMAIN` | `stacksgpt.com` (lets staging use another domain) |
| `BUILDER_DAILY_PREVIEW_CAP` | Global spend guard |
| `TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY` | Bot protection |
| `BUILDER_IP_SALT` | Salt for hashing IPs |
| Supabase Google provider client id/secret, SMS provider | Configured in Supabase dashboard, not in the app |

---

## 18. Milestones and acceptance criteria

### Phase 0: access and setup (start immediately, runs in parallel)
- [ ] Places API (New) enabled, key restricted, quota cap and budget alert set
- [ ] Business Profile API access requested
- [ ] OAuth consent screen submitted for verification (`business.manage`)
- [ ] `*.stacksgpt.com` added to the Vercel project
- [ ] SMS provider chosen, DLT registration started
- [ ] Open items in section 15 assigned

### Phase 1: preview
- [x] Prisma models + migration
- [x] `resolve-link` handles every input format in section 3, with tests
- [x] Places fetch with field masks, photo proxy, attribution
- [x] `SiteDocument` zod schema + 3 presets + 10 section components
- [x] AI generation with structured outputs and copy checks
- [x] `/sites` landing, confirm, generating screen, preview page
- [x] Rate limits, Turnstile, preview cache, daily cap
- [x] Funnel events + UTM capture

Built and verified locally against a stub Places API (no live Google or
Anthropic keys yet). Still open: the "done when" check below needs real keys.

**Done when:** pasting a real link for each of the 3 business types produces a
correct, attractive preview in under 60 s on a phone, with no invented facts
in 20 consecutive test runs per type.

### Phase 2: claim, edit, publish
- [ ] Owner auth (`sgb_session`), Google path with GBP matching, phone OTP path
- [ ] Claim converts Google images to stored assets
- [ ] Editor (section 10) with autosave, history, AI rewrite, placeholders
- [ ] Publish to `<slug>.stacksgpt.com`, SEO, JSON-LD, sitemap, OG image
- [ ] Tenant routing in middleware with isolation tests
- [ ] Owner dashboard, admin `/admin/sites`
- [ ] Privacy notice and terms for the builder

**Done when:** a real dentist, therapist and interior designer each claim,
edit and publish their site without help, and the admin can suspend any site.

### Later phases (not in this spec)
- **Phase 3:** Razorpay subscriptions (UPI AutoPay), custom domains via Vercel
  Domains API, enquiry inbox + WhatsApp alerts to owners (opt-in), remove footer on paid.
- **Phase 4:** Hours/reviews sync from GBP, Hindi and regional languages, more
  templates and business types, SEO articles on StacksGPT linking to `/sites`.
