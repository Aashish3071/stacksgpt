# Agent instructions for this repository

StacksGPT is being rebuilt from scratch. The repository contains a coming-soon
page (`app/page.tsx`) and the website builder under `app/studio` (see README).

- The news site has been removed. Do not add articles, `content/` files or
  article images; there is no publishing pipeline any more.
- Do not restore code from the old news site or the builder prototype unless
  the owner asks for it. Both are in git history before commit `fa4bcf3`.
- Keep the SEO title under 60 characters and the meta description between
  110 and 160 characters (see `app/site.ts`).
- Do not store Google Places content (names, addresses, reviews, photos) in
  the database. Store the place ID and fetch details live. The one exception
  is what the owner confirms as their own: the directory profile and the
  basic facts saved at publish (`site.details`), never reviews, ratings,
  photos or Google's summary.
- Website copy must not invent facts: no prices, years of experience, awards,
  "best"-style superlatives or promises of results. `lib/sites/copy.ts`
  enforces this for first drafts and `lib/sites/rules.ts` for chat edits
  (facts the owner types in chat are allowed); keep their tests passing.
