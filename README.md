# StacksGPT

StacksGPT turns a local business's Google Business Profile into a website the
owner can edit. One Next.js app serves two hosts:

- `stacksgpt.com`: the coming-soon page (`app/page.tsx`).
- `app.stacksgpt.com`: the builder ("Studio", `app/studio`). `middleware.ts`
  serves `/new` on the app host from `/studio/new`. Locally, open
  `http://localhost:3000/studio`.

## Builder

1. The owner signs in (Google; email/password with `DEV_SIGN_IN=1` locally).
2. They paste a Google Maps link or type their business name and city
   (`lib/places/resolve.ts`), pick their listing and confirm the category.
3. A first draft is written from the listing (`lib/sites/copy.ts`, falling
   back to templates in `lib/sites/categories.ts`) and saved as a draft site.
4. The editor (`components/studio/Editor.tsx`) autosaves changes and previews
   the site on phone and computer sizes (`components/site/SiteView.tsx`).

Only the Google place ID is stored. Name, address, hours, rating, reviews and
photos are fetched live from the Places API, as Google's terms require, and
photos go through a signed proxy (`app/api/places/photo`).

Not built yet: publishing (subdomains and custom domains) and verifying that
the person signing in owns the listing.

## Develop

```bash
npm install
cp .env.example .env.local   # fill in DATABASE_URL and BETTER_AUTH_SECRET
npm run db:migrate
npm run dev
```

Without `GOOGLE_MAPS_API_KEY` the builder uses three sample businesses, and
without `FREEMODEL_API_KEY` it uses template text. After changing
`lib/db/schema.ts`, run `npm run db:generate` and commit the new migration.

Checks: `npm run typecheck`, `npm run lint`, `npm test`, `npm run build`.

The previous news site, newsroom admin and website-builder prototype were
removed on 2026-12-04. They remain in git history (last commit before removal:
`fa4bcf3`) if anything needs to be referenced.
