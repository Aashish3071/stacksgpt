# StacksGPT

StacksGPT turns a local business's Google Business Profile into a website the
owner can edit. One Next.js app serves two hosts:

- `stacksgpt.com`: the coming-soon page (`app/page.tsx`).
- `app.stacksgpt.com`: the builder ("Studio", `app/studio`). `middleware.ts`
  serves `/new` on the app host from `/studio/new`. Locally, open
  `http://localhost:3000/studio`.
- `{slug}.stacksgpt.com`: published customer websites (`app/s/[slug]`).
  Locally they are at `/s/{slug}`, or `{slug}.localhost:3000`.

## Builder

1. The owner signs in with Google or with a one-time link sent to their email
   (better-auth magic link, 15 minutes, sent through Resend: `RESEND_API_KEY`,
   `EMAIL_FROM`; locally the link is printed in the server log). Returning owners
   can also use a password: they set one in Account settings, or through
   "Forgot your password?" on the sign-in page (a reset link by email). New
   accounts cannot be created with a password, except for local testing
   (`DEV_SIGN_IN=1`).
2. They paste a Google Maps link or type their business name and city
   (`lib/places/resolve.ts`), pick their listing and confirm the category.
3. A first draft is written from the listing (`lib/sites/copy.ts`, falling
   back to templates in `lib/sites/categories.ts`) and saved as a draft site.
4. The editor (`components/studio/Editor.tsx`) previews the site on phone and
   computer sizes (`components/site/SiteView.tsx`). Owners change it either by
   asking the AI in plain words (`ChatPanel`, `lib/sites/chat.ts`) or by hand
   (`ManualPanel`, autosaved). Every AI change is checked by
   `lib/sites/rules.ts`, saved, and can be undone.
5. Until the first publish, a three-step checklist (check, edit, publish) sits
   above the editing panel; after it, a "you're live" screen lists next steps
   (`components/studio/Onboarding.tsx`). A sign-in started from the landing
   page's paste box shows where the owner is in these steps. Plain street
   addresses are refused as listings (`lib/places/kind.ts`).
6. Publishing (`PublishPanel`) copies the saved draft to the live site at the
   address the owner chooses. Later edits stay in the draft until the owner
   presses Update; the site can also be taken offline.

Only the Google place ID is stored from Google. Name, address, hours, rating,
reviews and photos are fetched live from the Places API, as Google's terms
require, and photos go through a signed proxy (`app/api/places/photo`).

When the owner publishes, the business's own basic facts (name, address,
phone, website, opening hours) are saved with the site as the owner's content
(`site.details`, `lib/places/details.ts`); the publish panel says so, like
the directory profile. The published site shows them only when Google can't
be reached, the daily Google cap is used up, or Google says the listing is
gone, and then without Google reviews, rating or photos. A missing listing
sets `site.listing_missing_at`, emails the owner once and shows a notice on
the Studio home; it clears when Google finds the listing again. Google
details are not cached between requests, since Google's terms allow storing
only the place ID (and coordinates for 30 days).

StacksGPT's own pages are in English, German, French, Spanish, Italian, Dutch,
Portuguese and Polish (`lib/i18n`). The landing page has an address per
language (`/`, `/de`, `/fr`, `/es`, `/it`, `/nl`, `/pt`, `/pl`). On a first
visit to `/`, `middleware.ts` sends people to their language: the browser's
language if we have it, otherwise their country's (`x-vercel-ip-country`) when
the browser is in English. Search engines are never redirected. The choice is
kept in the `sg_lang` cookie, shared with app.stacksgpt.com, where the whole
Studio is translated. `?hl=de` on any page switches language. Privacy and terms
stay in English until they have had a legal review.

Landing, sign-in and new-website texts are in `lib/i18n/messages`; the rest of
the Studio (dashboard, editor, chat, publishing, domains, account, report form)
is in `lib/i18n/builder`, served to client components by
`components/studio/I18n.tsx`. Server actions return English messages, which the
page translates by their text. To change a line, edit the English file and the
same key in every other language; `tests/ui-locales.test.ts` and
`tests/builder-i18n.test.ts` fail if a key, placeholder or plural form is missing.

Owners can choose one of 13 languages for their site (`lib/sites/languages.ts`);
the AI writes in it and the site's own labels are translated. Published sites
get schema.org data, their own `robots.txt`, `sitemap.xml` and a share image
(`app/s/[slug]`), and count visits and contact taps without cookies
(`lib/sites/stats.ts`), shown on the dashboard. Owners can download or delete
all their data in Account settings (`app/studio/account`). Visitors can report
a site at `/report`; each report is emailed to the contact address. Accounts in
`ADMIN_EMAILS` see reports at `/studio/reports` and can take any site offline
(`lib/sites/takedown.ts`): its page, own domain, directory entry and sitemap
stop, its owner cannot publish it, and one click puts it back.

Owners can connect their own domain from the publish panel
(`app/studio/sites/[id]/domain`). The domain is added to the Vercel project
through its API (`lib/domains/vercel.ts`, needs `VERCEL_API_TOKEN` and
`VERCEL_PROJECT_ID`), the owner adds the DNS record shown, and Vercel issues
the HTTPS certificate. `middleware.ts` sends any host that is not ours to
`/s/{domain}`, which serves the site only once the domain is verified; the
StacksGPT address then forwards to it. The first visit after the DNS starts
working also verifies it (`lib/domains/confirm.ts`), so the owner need not come
back to press "Check again". `www.` and the bare domain are added as a pair, the
other one forwarding, so each website uses two of the project's domains (50 on
Vercel's Hobby plan). Set `VERCEL_TEAM_ID` too when a team owns the project.
Until both keys are set, the pricing and plan pages mark the own-domain
feature "coming soon", and `/api/health` reports `"domains": false`.

The owner check below is off for now: anyone can build and publish a site
from a listing. Set `REQUIRE_LISTING_VERIFICATION=1` to turn it back on.
Connecting an own domain still needs its DNS check (above).

When it is on, before a site built from a Google listing can be published, the owner proves
they run that business (`lib/ownership`, `/studio/sites/{id}/verify`): a
code by text or call to the phone number on the listing (Twilio Verify:
`TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_VERIFY_SERVICE_SID`; in
development the code is logged), or a code to an address at the domain of the
website on the listing. An account email already on that domain counts
straight away. Free mail providers and shared hosts (Facebook pages, Wix
subdomains…) don't count. Businesses described by hand, with no listing,
need no proof. Proofs are in the `listing_claim` table.
Without the Twilio keys in production, only the website-email way is offered.

## Business directory

`stacksgpt.com/directory` lists published sites by country, city and type of
business (`lib/directory`, `components/directory/DirectoryPage.tsx`), with a
copy per language at `/{locale}/directory/…` and the same automatic language
redirect as the landing page.

- A site shows only while it is published and its owner left "listed" on
  (ticked by default when publishing; changed at
  `/studio/sites/{id}/directory`).
- The profile (name, town, country, one line) is stored in
  `directory_listing`. It is suggested from the live Google listing and saved
  as the owner's own; no Google content is stored. Phone, hours and rating on
  a business page are read live from Google, like on the site itself.
- City, category and country pages are `noindex` and left out of the sitemap
  until they list `MIN_INDEXED` (3) businesses.
- Enquiries from a business page go to that site's Enquiries inbox. Free
  sites' "Made with StacksGPT" badge links to their directory page.

## Develop

```bash
npm install
cp .env.example .env.local   # fill in DATABASE_URL and BETTER_AUTH_SECRET
npm run db:migrate
npm run dev
```

On Vercel, production deploys apply new migrations themselves before the
build (`vercel-build` runs `scripts/migrate.mjs` with the project's
`DATABASE_URL`); a failed migration stops the deploy. Preview builds skip it.

Without `GOOGLE_MAPS_API_KEY` the builder uses three sample businesses. In
development, `AI_FAKE=1` swaps FreeModel for a stand-in that spends no tokens
and handles a few chat requests; set `FREEMODEL_API_KEY` only in production,
so the key is used only by real owners. Without either, drafts use template
text and chat editing is off. Pro sites' pages are designed and edited with
`FREEMODEL_PREMIUM_MODEL` using `FREEMODEL_PREMIUM_API_KEY` when both are set
(the model id as FreeModel lists it); everyone else, and every other AI task,
uses `FREEMODEL_MODEL`. After changing
`lib/db/schema.ts`, run `npm run db:generate` and commit the new migration.

## Billing (Paddle)

Plans are per website (`lib/plans.ts`). Paddle Billing is the merchant of
record. Checkout appears on `/studio/sites/{id}/plan` once these are set;
without them the page falls back to an upgrade email.

| Variable | Value |
| --- | --- |
| `NEXT_PUBLIC_PADDLE_ENV` | `sandbox` (default) or `production` |
| `NEXT_PUBLIC_PADDLE_CLIENT_TOKEN` | Developer tools > Authentication > client-side token (`test_…` in sandbox) |
| `PADDLE_API_KEY` | API key with subscription write and customer portal access (plan switches and the billing portal) |
| `PADDLE_WEBHOOK_SECRET` | Secret of the notification destination below (`pdl_ntfset_…`) |
| `PADDLE_PRICE_STARTER_MONTHLY`, `PADDLE_PRICE_STARTER_YEARLY`, `PADDLE_PRICE_PRO_MONTHLY`, `PADDLE_PRICE_PRO_YEARLY` | Price ids (`pri_…`) |
| `PADDLE_FOUNDING_DISCOUNT_ID`, `PADDLE_FOUNDING_DISCOUNT_ID_YEARLY` | Optional: discounts (`dsc_…`) for the founding offer on monthly and yearly prices, applied while fewer than 10 sites are on a paid plan |
| `PADDLE_CHECKOUT_TESTERS` | Optional: comma-separated emails. While set, only these accounts see checkout (for a live test before launch) and the pricing page still says coming soon |

Setup in the Paddle dashboard (sandbox first, then the same in live):

1. Catalog: product "StacksGPT Starter" with a monthly price (USD 15, overrides EUR 15 and GBP 13) and a yearly price (150 / 150 / 130); product "StacksGPT Pro" with 29 / 29 / 25 monthly and 290 / 290 / 250 yearly. Tax category "Standard digital goods", prices tax-inclusive where Paddle allows.
2. Founding offer, two discounts (a recurring limit counts billing periods): 50%, recurring for 12 periods, restricted to the two monthly prices; and 50%, recurring for 1 period, restricted to the two yearly prices.
3. Notifications: a destination at `https://app.stacksgpt.com/api/paddle/webhook` for the `subscription.*` events.
4. Checkout settings: default payment link `https://app.stacksgpt.com/studio`, and `app.stacksgpt.com` approved as a domain (live accounts).

The webhook sets `site.plan`, `plan_until` (end of the paid period plus 3 days' grace, moved on by each renewal) and the Paddle ids; plans can still be set by hand in SQL for testing.

## What each plan includes

`lib/plans.ts` is the single list. Bookings, customer notes and the Monday
email are Pro; sites on Starter before migration 0022 keep them until
`site.legacy_until`. Paying yearly gives 2 months free. We never buy or sell
domain names: the Domain page links to providers (`lib/domains/providers.ts`)
and connects the name the owner bought.

## Billing in India (Razorpay)

Visitors whose `x-vercel-ip-country` is `IN` see rupee prices (Starter ₹499 a
month or ₹4,990 a year, Pro ₹999 or ₹9,990; `PRICES.*.INR` in `lib/plans.ts`)
and pay through Razorpay Standard Checkout. Everyone else keeps Paddle. Each
Razorpay payment buys one month or one year and does not renew on its own:
the plan page then offers "Renew" (adds time) and upgrades (time left is
converted at the two prices). A site with a Paddle subscription keeps using
Paddle.

`plan_until` is the real end of the paid time. A plan paid this way keeps
working for 3 more days after it (`RENEWAL_GRACE_DAYS` in `lib/plans.ts`), and
a renewal in those days starts from the day of payment. The daily cron
`/api/cron/renewals` (09:00 India time, needs `CRON_SECRET`) emails the owner
7 days before the end, the day before, and once it has ended; `plan_reminder`
makes sure each email goes once. Without `RESEND_API_KEY` the emails are only
logged.

Flow: `POST /api/razorpay/create-order` (amount from the price list, never the
browser; row in `razorpay_order`) → checkout.js modal → `POST
/api/razorpay/verify-payment` (HMAC-SHA256 of `order_id|payment_id` with the
key secret) sets `site.plan` and `plan_until`. `POST /api/razorpay/webhook`
(`payment.captured`, `order.paid`, `payment.failed`) does the same if the tab
closes; a payment is applied once whichever arrives first.

| Variable | Value |
| --- | --- |
| `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET` | Dashboard > Account & Settings > API Keys (`rzp_test_…` or `rzp_live_…`). Rupee checkout is off until both are set |
| `RAZORPAY_WEBHOOK_SECRET` | Secret of the webhook at `https://app.stacksgpt.com/api/razorpay/webhook` |
| `RAZORPAY_CHECKOUT_TESTERS` | Optional: comma-separated emails. While set, only these accounts pay in rupees; others in India see Paddle's dollar prices. Test keys on production are always limited to these |
| `DOMAIN_SALES` | `1` sells domain names to customers in India (`lib/domains/orders.ts`). Each sale charges the Vercel account's card. Needs the Razorpay and `VERCEL_*` keys |
| `DOMAIN_SALES_TESTERS` | Optional: comma-separated emails that see domain sales; empty means every customer in India |
| `NEXT_PUBLIC_RAZORPAY_KEY_ID` | Optional: the server already passes the key id to the browser |

### Plans that renew by themselves

With `RAZORPAY_SUBSCRIPTIONS=1` plans are sold as Razorpay Subscriptions (UPI
Autopay, cards, bank mandates) instead of the one-off payments above; credit
packs and domain names stay one-off. `lib/billing/subscriptions.ts` has the
rules. In short:

- `POST /api/razorpay/create-subscription` → checkout.js → `POST
  /api/razorpay/verify-subscription`; rows in `razorpay_subscription`, and
  `site.razorpay_subscription_id` points at the one that renews the site.
- The four Razorpay plans are made on first use from the prices in
  `lib/plans.ts`. A changed price makes a new plan; existing subscriptions
  keep theirs.
- Each `subscription.charged` moves `plan_until` to the end of the period paid.
- Changing plan or period is a new subscription whose first charge waits until
  the time already paid for is over; the old one is stopped once it is approved.
- Cancelling stops it at Razorpay at once and leaves `plan_until` alone.
- A failed renewal emails the owner once. If Razorpay gives up (`halted`), the
  subscription is stopped and the plan runs out after the grace days.
- The daily `/api/cron/renewals` also asks Razorpay about overdue renewals, so
  a missed webhook does not end a paid plan, and retries failed stops.
- To refund a plan payment: refund it in the Razorpay dashboard and cancel the
  subscription there too, then set the site to Free.

| Variable | Value |
| --- | --- |
| `RAZORPAY_SUBSCRIPTIONS` | `1` switches it on. First switch on Subscriptions in the Razorpay dashboard, and add `subscription.authenticated`, `.charged`, `.pending`, `.halted`, `.cancelled`, `.completed` and `.expired` to the webhook |
| `RAZORPAY_SUBSCRIPTION_TESTERS` | Optional: comma-separated emails. While set, only these accounts get subscriptions, and the terms and refund policy keep the one-off wording |

Credit packs (`CREDIT_PACKS` in `lib/plans.ts`: 20 AI credits for ₹99, 60 for
₹249) are sold the same way, from the card the chat shows when a site's
credits run out, to owners who pay in rupees. `POST /api/razorpay/create-order`
with `{ siteId, pack }` makes the order (`razorpay_order.credits` set, plan
`credits`); once paid, the credits go to `site.credit_balance`. Pack credits
are used only after the plan's own credits for the period, do not expire, and
are handed back if a page they paid for could not be changed. Set
`CREDIT_PACKS_ON` to `false` to show them as "coming soon" again.

## Files owners upload

Chat attachments and photos go to the Vercel Blob store under
`sites/{siteId}/`. The store is public, so anyone with a file's address can
open it. To keep that short for documents:

- **Chat documents** (PDF, Word, text, Markdown, CSV) are read once by the
  AI and deleted right after the message works. If the message fails they
  are kept, so the owner can send it again.
- **Photos** stay, because they can be on the website.
- **Deleting** a site, an account or an old guest also deletes everything
  the site stored (photos, documents, AI pictures), after the response.
- **Guests** (free preview, no account) can attach files in chat too: at most
  5 a day each, 3 MB a file (larger photos are shrunk in the browser first),
  and 30 a day for all guests together
  (`STACKS_DAILY_GUEST_UPLOADS_LIMIT`, 0 switches it off). The total is low
  on purpose: on Vercel's Hobby plan a store that passes 1 GB is blocked for
  30 days, with the pictures of every published site in it. Raise it on Pro.

Documents attached before this was added can be listed, then deleted, with
`BLOB_READ_WRITE_TOKEN=... node scripts/delete-chat-documents.mjs` (add
`--delete` to delete them). Moving documents to a private Blob store, so
they never have a public address at all, is a possible next step.

## Monitoring

- **Errors:** set `SENTRY_DSN` and `NEXT_PUBLIC_SENTRY_DSN` to a Sentry (or
  GlitchTip) project's DSN. Server errors are sent from `instrumentation.ts`,
  browser errors from `instrumentation-client.ts` and `app/error.tsx`. Only the
  error and the page path are sent. Without a DSN nothing is sent.
- **Error alerts:** when a payment step fails, the AI provider refuses
  requests (no balance, bad key, unknown model, down), a build stops, an
  email to an owner is not sent, a scheduled job fails, an owner's domain
  cannot be connected, or a page crashes, the team gets an email
  (`lib/monitoring/alert.ts`). One email per kind of problem per UTC day,
  from production only, through Resend, to `STACKS_ALERT_EMAIL` (default: the
  contact address). Each failure also goes to Sentry when `SENTRY_DSN` is set.
- **Uptime:** `.github/workflows/uptime.yml` opens the live pages every 15
  minutes and fails (GitHub emails) when one does not answer within 20
  seconds. For faster warning, also point a monitor (UptimeRobot, Better Stack, Vercel checks…) at
  `https://app.stacksgpt.com/api/health`. It returns 200 when the app and its
  database answer and 503 when the database does not. It never calls Google
  or the AI provider.

Checks: `npm run typecheck`, `npm run lint`, `npm test`, `npm run build`.

## Provider usage limits

Every provider attempt, AI retries included, is taken from the day's total
in Postgres (`service_usage`) before it is made, so the limits are hard caps
shared by all server instances. They reset at midnight UTC. To keep requests
fast, each instance takes a small block of calls at a time (about 1% of the
limit, 1 to 25) with one conditional `UPDATE` that never goes past the limit,
and hands them out from memory (`lib/usage.ts`). Calls an instance took but
did not use still count, so on a busy day a service can stop a few calls
before its limit, never after it.

If the database can't be reached, an instance tries 3 times (pauses of 0.1
and 0.4 seconds, 3 seconds at most each) and then refuses the call, and keeps
refusing for 30 seconds before it asks again. Once a limit is reached it
refuses without asking the database for a minute. Set a limit to 0 to pause
the corresponding service.

| Environment variable | Default daily limit |
| --- | ---: |
| `STACKS_DAILY_AI_LIMIT` | 300 completion attempts |
| `STACKS_DAILY_IMAGES_LIMIT` | 100 image generation attempts |
| `STACKS_DAILY_WEBSITE_FETCH_LIMIT` | 500 outbound page and image downloads |
| `STACKS_DAILY_PLACES_SEARCH_LIMIT` | 500 searches |
| `STACKS_DAILY_PLACES_DETAILS_LIMIT` | 2,000 detail requests |
| `STACKS_DAILY_PLACES_PHOTO_LIMIT` | 5,000 photo requests |
| `STACKS_DAILY_EMAIL_LIMIT` | 300 send attempts |
| `STACKS_DAILY_UPLOAD_LIMIT` | 300 upload tokens |
| `STACKS_DAILY_GUEST_UPLOADS_LIMIT` | 30 of those for guests, all together |
| `STACKS_DAILY_PHONE_VERIFY_LIMIT` | 100 ownership codes by text or call |

When a service passes 80% of its daily limit, and again when it reaches the
limit, the app emails the support address once that day (set
`STACKS_ALERT_EMAIL` to send alerts elsewhere and `STACKS_SPEND_ALERT_PERCENT`
to change the 80%). Alerts need `RESEND_API_KEY`; without it they are logged.

Size limits using provider prices and expected traffic. These counters measure
requests or tokens issued for uploads. AI billing can vary by model and token
use. Hosting, storage and bandwidth are billed separately. Configure provider
quotas and billing controls independently. Hitting the Places detail limit
can temporarily make published sites unavailable.

The previous news site, newsroom admin and website-builder prototype were
removed on 2026-12-04. They remain in git history (last commit before removal:
`fa4bcf3`) if anything needs to be referenced.
