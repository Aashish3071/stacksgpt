/**
 * Addresses from the old AI-news site that used to live on stacksgpt.com
 * (removed in fa4bcf3). They answer "410 Gone" so Google and Bing drop them
 * from results quickly. A redirect to an unrelated page (as before) is
 * treated as a soft 404 and the old article can stay listed for months.
 *
 * /corrections and /partners still redirect to /contact (see middleware).
 */
export const RETIRED_PATH =
  /^\/(?:article|category|tag|source|audience|blueprints|newsletter|sitemaps|admin)(?:\/.*)?\/?$|^\/(?:latest|archive|search|about|tools|methodology|editorial-standards|feed\.xml)\/?$/;

export function isRetiredPath(pathname: string): boolean {
  return RETIRED_PATH.test(pathname);
}

/** A small page for people who follow an old link. Search engines only read the status. */
export function retiredPage(): Response {
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="robots" content="noindex"><meta name="viewport" content="width=device-width,initial-scale=1"><title>This page has been removed | StacksGPT</title></head><body style="font-family:system-ui,sans-serif;max-width:36rem;margin:15vh auto;padding:0 1.5rem;line-height:1.5"><h1>This page has been removed</h1><p>StacksGPT used to publish AI news here. We now build websites that help local businesses get found on Google.</p><p><a href="/">Go to the homepage</a> · <a href="/blog">Read the blog</a></p></body></html>`;
  return new Response(html, {
    status: 410,
    headers: { "Content-Type": "text/html; charset=utf-8", "X-Robots-Tag": "noindex", "Cache-Control": "public, max-age=86400" },
  });
}

/** Article slugs from the old news site, from content/articles in git history. */
const OLD_ARTICLES = [
  "anthropic-claude-opus-5-5",
  "anthropic-claude-sonnet-5-5",
  "anthropic-cybersecurity-alignment-assessment",
  "bfl-flux-video-upscale-4k",
  "claude-academy-personalized-workflow-guide",
  "cohere-parse-enterprise-document-vlm",
  "cursor-projects",
  "deepseek-v4-1-flash",
  "foxconn-nvidia-taiwan-hospital-agents",
  "gemini-omni-synthid-verifiable-media",
  "google-gemini-3-5-flash-coding",
  "google-gemini-4-argon",
  "google-gemini-public-sector-administration",
  "hugging-face-state-of-open-models",
  "langchain-labs-continual-agent-learning",
  "meta-muse-personal-ai-agent",
  "mistral-forge-enterprise-knowledge",
  "mistral-industrial-stack-airbus-bmw",
  "mistral-large-4",
  "mistral-small-local",
  "mistral-small-runs-on-your-laptop",
  "nvidia-industrial-software-ai-agents",
  "nvidia-physical-ai-healthcare-robotics",
  "ollama-claude-desktop-local-models",
  "ollama-mlx-apple-silicon",
  "openai-agents-api",
  "openai-chatgpt-financial-services",
  "openai-computer-use-desktop-browser-agent",
  "openai-gpt-6-1-sol",
  "openai-gpt-6-sol-and-luna",
  "perplexity-portable-computer-local-ai",
  "runway-enterprise-video-model-licensing",
  "typesafe-system-one-models-jev",
];

/** Workflow blueprints from the old site, from content/blueprints in git history. */
const OLD_BLUEPRINTS = [
  "audience-growth-prediction",
  "competitor-ad-creative-intelligence",
  "competitor-intelligence-gathering",
  "content-automation",
  "content-performance-analytics",
  "customer-support-triage",
  "lead-qualification-enrichment",
  "linkedin-scraper-cold-outreach",
  "slack-linear-support-ticketing",
  "telegram-langchain-ai-assistant",
  "whatsapp-ecommerce-ai-agent",
];

const OLD_CATEGORIES = ["productivity", "coding", "research", "design", "writing", "automation"];

const OLD_PAGES = [
  "/latest",
  "/archive",
  "/about",
  "/tools",
  "/methodology",
  "/editorial-standards",
  "/blueprints",
  "/blueprints/templates",
  "/feed.xml",
];

/**
 * Every old address we know of, for /retired-sitemap.xml. Submitting that
 * sitemap in Search Console makes Google recrawl them sooner and see the 410.
 * Remove it once Search Console shows them as "Not found (404)" or gone.
 */
export function retiredPaths(): string[] {
  return [
    ...OLD_PAGES,
    ...OLD_CATEGORIES.map((c) => `/category/${c}`),
    ...OLD_ARTICLES.map((s) => `/article/${s}`),
    ...OLD_BLUEPRINTS.map((s) => `/blueprints/${s}`),
  ];
}
