import "server-only";
import { completeText } from "@/lib/ai/freemodel";
import { cleanHtml } from "./codegen";
import type { SiteContent } from "./content";
import { LANGUAGES, type LanguageId } from "./languages";
import { PAGE_KEYS, pageHtml, type PageKey } from "./pages";

/**
 * Pro plan: a second language. The AI translates each page's HTML, keeping
 * the markup, classes, {{tokens}} and <sg-*> parts as they are, so the
 * translated page uses the same CSS. Google parts (hours, reviews) are
 * filled in the second language when the page is shown.
 */

const SYSTEM = `You translate the HTML of a small business website.
- Translate only the words people read: text between tags, and the alt, title, placeholder and aria-label attributes.
- Keep every tag, class, id, href, style and other attribute exactly as it is. Keep every {{token}} and every <sg-...> element exactly as it is.
- Keep names of people, the business name, street names, phone numbers, email addresses and prices as they are.
- Write natural, polite text a local customer would expect; use the formal form of address where the language has one.
- Add nothing and leave nothing out.
Reply with the translated HTML only: no explanations and no code fences.`;

const MAX_TOKENS = 14_000;

/** Strips a code fence the model may add anyway. */
export function unfence(text: string): string {
  return text.trim().replace(/^```(?:html)?\s*/i, "").replace(/\s*```$/, "").trim();
}

/** True when the translation kept the page's live parts: every token and <sg-*> element. */
export function keepsParts(before: string, after: string): boolean {
  const parts = (html: string) =>
    [...html.matchAll(/\{\{\s*[a-z_]+\s*\}\}|<sg-[a-z]+/g)].map((m) => m[0].replace(/\s+/g, "")).sort().join("|");
  return parts(before) === parts(after);
}

export type TranslateOutcome = { ok: true; html: string } | { ok: false; reason: string };

export async function translatePage(html: string, from: LanguageId, to: LanguageId, deadline: number): Promise<TranslateOutcome> {
  const result = await completeText(
    [
      { role: "system", content: SYSTEM },
      { role: "user", content: `Translate this page from ${LANGUAGES[from].english} to ${LANGUAGES[to].english}.\n\n${html}` },
    ],
    { maxTokens: MAX_TOKENS, temperature: 0.2, deadline },
  );
  if (!result.ok) return result;
  const out = cleanHtml(unfence(result.text));
  if (out.length < html.length * 0.4) return { ok: false, reason: "the translation came back incomplete" };
  if (!keepsParts(html, out)) return { ok: false, reason: "the translation changed the page's live parts" };
  return { ok: true, html: out };
}

/** The page's HTML in the second language, when it has been translated. */
export function secondPage(content: SiteContent, page: PageKey): string | null {
  return content.second?.pages.find((p) => p.id === page)?.html ?? null;
}

/**
 * The site as shown in its second language: the translated pages in place
 * of the originals, and the language set so labels and Google parts follow.
 * Pages not translated yet keep the main language's HTML.
 */
export function inSecondLanguage(content: SiteContent): SiteContent | null {
  const code = content.code;
  const second = content.second;
  if (!code || !second) return null;
  const home = secondPage(content, "home") ?? code.html;
  const pages = (code.pages ?? []).map((p) => ({ ...p, html: secondPage(content, p.id) ?? p.html }));
  return { ...content, language: second.language, code: { ...code, html: home, pages } };
}

/** Pages of the site that exist in the main language (the ones to translate). */
export function pagesToTranslate(content: SiteContent): PageKey[] {
  const code = content.code;
  if (!code) return [];
  return PAGE_KEYS.filter((p) => pageHtml(code, p) !== null);
}
