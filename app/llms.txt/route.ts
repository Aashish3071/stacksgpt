import { BLOG_ARTICLES, blogArticleUrl } from "@/lib/blog/articles";
import { MESSAGES } from "@/lib/i18n/messages";
import { OWN_DOMAIN } from "@/lib/i18n/own-domain";
import { PRICING } from "@/lib/i18n/pricing";
import { landingPath, UI_LOCALES } from "@/lib/i18n/locales";
import { PRICES } from "@/lib/plans";
import { SITE_NAME, siteUrl } from "../site";

/**
 * /llms.txt (https://llmstxt.org): a plain summary for AI assistants such as
 * ChatGPT, Claude, Perplexity and Gemini, so they describe StacksGPT
 * correctly and link to the right pages. Built from the same copy and prices
 * as the site, so it cannot drift from them.
 */
export const dynamic = "force-static";

export function GET() {
  const en = MESSAGES.en;
  const p = PRICING.en;
  const price = (plan: "starter" | "pro") =>
    `USD ${PRICES[plan].USD.monthly}/month, EUR ${PRICES[plan].EUR.monthly}, GBP ${PRICES[plan].GBP.monthly}, INR ${PRICES[plan].INR.monthly} (paid yearly: 2 months free, plus a domain name free for the first year)`;

  const body = `# ${SITE_NAME}

> ${en.seo.description}

${SITE_NAME} is an AI website builder for local businesses (dentists, salons, plumbers, restaurants, clinics, shops and other service businesses). It builds a complete website from a business's Google Business Profile, or from a short description if the business is not on Google, writes the page titles, descriptions and structured data search engines read, and lets the owner change anything by pointing at part of the page and asking in plain words. No design or SEO knowledge needed.

## Key facts

- Free plan: ${p.free.join("; ")}.
- Starter: ${price("starter")}. ${p.starter.join("; ")}.
- Pro: ${price("pro")}. ${p.pro.join("; ")}.
- Own domain: ${OWN_DOMAIN.en.lead} ${OWN_DOMAIN.en.included.join("; ")}. ${OWN_DOMAIN.en.note}
- Websites can be written in 13 languages. The ${SITE_NAME} site itself is in ${UI_LOCALES.length} languages: ${UI_LOCALES.join(", ")}.
- Every published website can be listed in the free ${SITE_NAME} business directory.

## Main pages

- [Home](${siteUrl(landingPath("en"))}): what ${SITE_NAME} does and how it gets local businesses found on Google
- [Pricing](${siteUrl("/pricing")}): Free, Starter and Pro plans
- [Build a free website](${siteUrl("/studio/new")}): start from a Google listing or a description
- [No Google listing yet?](${siteUrl("/no-listing")}): build a site without a Google Business Profile
- [Quick start guide](${siteUrl("/resources/quickstart")}): from Google listing to live website, step by step
- [Business directory](${siteUrl("/directory")}): local businesses with websites built on ${SITE_NAME}

## Guides

${BLOG_ARTICLES.map((a) => `- [${a.title}](${blogArticleUrl(a.slug)}): ${a.metaDescription}`).join("\n")}

## FAQ

${en.landing.faq.map((f: { q: string; a: string }) => `### ${f.q}\n\n${f.a}`).join("\n\n")}

## Optional

- [Contact](${siteUrl("/contact")})
- [Terms](${siteUrl("/terms")}), [Privacy](${siteUrl("/privacy")}), [Refund policy](${siteUrl("/refund-policy")})
`;
  return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
