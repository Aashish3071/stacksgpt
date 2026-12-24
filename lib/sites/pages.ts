import { PAGE_IDS, type PageId, type SiteContent } from "./content";

/**
 * The pages of an AI-coded site. The home page is code.html; the others
 * (services, about, contact) are in code.pages and share the home page's
 * CSS, header and footer. Menu links are tokens ({{page_services_href}}),
 * filled in when the page is shown, so the same code works on the
 * owner's domain, on {slug}.stacksgpt.com and in the editor's preview.
 * Client-safe.
 */

type Code = NonNullable<SiteContent["code"]>;
export type PageKey = "home" | PageId;
export const PAGE_KEYS: PageKey[] = ["home", ...PAGE_IDS];

export function isPageId(value: unknown): value is PageId {
  return typeof value === "string" && (PAGE_IDS as readonly string[]).includes(value);
}

export function isPageKey(value: unknown): value is PageKey {
  return value === "home" || isPageId(value);
}

/** The page's HTML, or null when that page has not been built yet. */
export function pageHtml(code: Code, page: PageKey): string | null {
  if (page === "home") return code.html;
  return code.pages?.find((p) => p.id === page)?.html ?? null;
}

/** The pages that exist, in menu order. */
export function builtPages(code: Code | undefined): PageKey[] {
  if (!code) return [];
  return PAGE_KEYS.filter((p) => pageHtml(code, p) !== null);
}

/** Whether any page has the enquiry form, not only the home page. */
export function hasEnquiryForm(code: Code | undefined): boolean {
  if (!code) return false;
  return builtPages(code).some((p) => pageHtml(code, p)?.includes("<sg-enquiry"));
}

export function missingPages(code: Code | undefined): PageId[] {
  if (!code) return [];
  return PAGE_IDS.filter((p) => pageHtml(code, p) === null);
}

/** The code with one page's HTML replaced (or added). */
export function withPage(code: Code, page: PageKey, html: string): Code {
  if (page === "home") return { ...code, html };
  const others = (code.pages ?? []).filter((p) => p.id !== page);
  const pages = [...others, { id: page, html }].sort((a, b) => PAGE_IDS.indexOf(a.id) - PAGE_IDS.indexOf(b.id));
  return { ...code, pages };
}

/* ---------- Shared header and footer ---------- */

const HEADER = /<header\b[^>]*>[\s\S]*?<\/header>/i;

function footerOf(html: string): string | null {
  const start = html.toLowerCase().lastIndexOf("<footer");
  if (start < 0) return null;
  const end = html.toLowerCase().indexOf("</footer>", start);
  return end < 0 ? null : html.slice(start, end + "</footer>".length);
}

export type Chrome = { header: string | null; footer: string | null };

/** The page's site header (the first <header>) and footer (the last <footer>). */
export function chromeOf(html: string): Chrome {
  return { header: html.match(HEADER)?.[0] ?? null, footer: footerOf(html) };
}

/** Puts the given header and footer in place of the page's own. */
export function applyChrome(html: string, chrome: Chrome): string {
  let out = html;
  if (chrome.header) out = HEADER.test(out) ? out.replace(HEADER, () => chrome.header!) : chrome.header + out;
  if (chrome.footer) {
    const own = footerOf(out);
    out = own ? out.slice(0, out.lastIndexOf(own)) + chrome.footer + out.slice(out.lastIndexOf(own) + own.length) : out + chrome.footer;
  }
  return out;
}

/**
 * Puts a new page's <main> inside the home page's frame: everything before
 * and after the home page's <main> (top bar, header, footer, floating call
 * button), so the AI only writes the part that differs. Without a <main> on
 * either side, the header and footer are put in place instead.
 */
export function inHomeFrame(homeHtml: string, pageHtml: string): string {
  const main = pageHtml.match(/<main\b[\s\S]*<\/main>/i)?.[0];
  const start = homeHtml.search(/<main\b/i);
  const end = homeHtml.toLowerCase().lastIndexOf("</main>");
  if (!main || start < 0 || end < start) return applyChrome(pageHtml, chromeOf(homeHtml));
  return homeHtml.slice(0, start) + main + homeHtml.slice(end + "</main>".length);
}

/** After a page changed, every other page gets its header and footer, so the menu stays the same everywhere. */
export function syncChrome(code: Code, from: PageKey): Code {
  const source = pageHtml(code, from);
  if (source === null) return code;
  const chrome = chromeOf(source);
  if (!chrome.header && !chrome.footer) return code;
  return {
    ...code,
    html: from === "home" ? code.html : applyChrome(code.html, chrome),
    pages: code.pages?.map((p) => (p.id === from ? p : { ...p, html: applyChrome(p.html, chrome) })),
  };
}

/* ---------- Links between pages ---------- */

/** The address of a page under a site's base path ("" on its own domain, "/s/{slug}" elsewhere). */
export function pagePath(base: string, page: PageKey): string {
  return page === "home" ? base || "/" : `${base}/${page}`;
}

/** Marks the menu links to the page being shown, for styling and screen readers. */
export function markCurrent(html: string, page: PageKey): string {
  const token = new RegExp(`(<a\\b[^>]*href="\\{\\{\\s*page_${page}_href\\s*\\}\\}")`, "g");
  return html.replace(token, '$1 aria-current="page"');
}
