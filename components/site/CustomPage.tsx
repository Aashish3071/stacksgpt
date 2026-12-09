import type { Place } from "@/lib/places/types";
import type { SiteContent } from "@/lib/sites/content";
import { shadowMarkup, type RenderOptions } from "@/lib/sites/custom";
import type { PageKey } from "@/lib/sites/pages";
import { LANGUAGES, siteLanguage } from "@/lib/sites/languages";

/**
 * A published AI-coded page. It is server-rendered into a declarative shadow
 * root: search engines read it as part of the page, and its CSS stays apart
 * from the app's. The HTML was cleaned when it was saved (no scripts or
 * event handlers can be in it). Fonts load in the main document, because
 * browsers ignore @font-face inside shadow roots.
 */
type Props = {
  place: Place;
  content: SiteContent;
  slug?: string;
  enquirySent?: boolean;
  page?: PageKey;
  /** The address of each page, for the menu links. */
  link: (page: PageKey) => string;
  /** "Made with StacksGPT" in the footer. */
  badge?: boolean;
  /** Where the badge links (the business's directory page when listed). */
  badgeHref?: string;
  /** Pro plan: the switch between the site's two languages. */
  languages?: RenderOptions["languages"];
  /** The menu link to mark as current, when it is not `page` (see RenderOptions). */
  current?: RenderOptions["current"];
};

export function CustomPage({ place, content, slug, enquirySent, page, link, badge = true, badgeHref, languages, current }: Props) {
  const { fonts, html } = shadowMarkup(place, content, slug, { enquirySent, page, link, badge, badgeHref, languages, current });
  const lang = siteLanguage(content);
  return (
    <>
      {fonts && <link rel="stylesheet" href={fonts} />}
      <div className="sgc" lang={lang} dir={LANGUAGES[lang].dir} dangerouslySetInnerHTML={{ __html: html }} suppressHydrationWarning />
    </>
  );
}
