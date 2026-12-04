# Agent instructions for this repository

StacksGPT is being rebuilt from scratch. The repository currently contains only
a coming-soon page (`app/page.tsx`).

- The news site has been removed. Do not add articles, `content/` files or
  article images; there is no publishing pipeline any more.
- Do not restore code from the old news site or the builder prototype unless
  the owner asks for it. Both are in git history before commit `fa4bcf3`.
- Keep the SEO title under 60 characters and the meta description between
  110 and 160 characters (see `app/site.ts`).
