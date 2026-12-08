import type { Place } from "@/lib/places/types";
import type { SiteContent } from "@/lib/sites/content";
import { shadowMarkup } from "@/lib/sites/custom";
import { LANGUAGES, siteLanguage } from "@/lib/sites/languages";

/**
 * A published AI-coded page. It is server-rendered into a declarative shadow
 * root: search engines read it as part of the page, and its CSS stays apart
 * from the app's. The HTML was cleaned when it was saved (no scripts or
 * event handlers can be in it). Fonts load in the main document, because
 * browsers ignore @font-face inside shadow roots.
 */
export function CustomPage({ place, content, slug, enquirySent }: { place: Place; content: SiteContent; slug?: string; enquirySent?: boolean }) {
  const { fonts, html } = shadowMarkup(place, content, slug, { enquirySent });
  const lang = siteLanguage(content);
  return (
    <>
      {fonts && <link rel="stylesheet" href={fonts} />}
      <div className="sgc" lang={lang} dir={LANGUAGES[lang].dir} dangerouslySetInnerHTML={{ __html: html }} suppressHydrationWarning />
    </>
  );
}
