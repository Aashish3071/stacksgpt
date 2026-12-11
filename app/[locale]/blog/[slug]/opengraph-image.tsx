import { ImageResponse } from "next/og";
import { getLocalizedArticle, isMultilingualSlug, MULTILINGUAL_ARTICLE_SLUGS } from "@/lib/blog/articles";
import { BLOG_UI } from "@/lib/blog/localized-articles";
import { DEFAULT_LOCALE, isUiLocale, localeDir, UI_LOCALES } from "@/lib/i18n/locales";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "StacksGPT Blog";

export function generateStaticParams() {
  return UI_LOCALES.filter((l) => l !== DEFAULT_LOCALE).flatMap((locale) =>
    MULTILINGUAL_ARTICLE_SLUGS.map((slug) => ({ locale, slug })),
  );
}

export default async function OpenGraphImage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  // The image renderer cannot join Arabic letters or lay out right-to-left
  // text, so right-to-left articles share the English card.
  const loc = isUiLocale(locale) && localeDir(locale) === "ltr" ? locale : "en";
  const ui = BLOG_UI[loc];
  const title = isMultilingualSlug(slug) ? getLocalizedArticle(slug, loc).title : ui.heroTitle;
  return new ImageResponse(
    <div style={{ display: "flex", flexDirection: "column", width: "100%", height: "100%", padding: 68, color: "#fff", background: "linear-gradient(135deg,#2b1d6b 0%,#4c32b0 58%,#7550d2 100%)", fontFamily: "Arial, sans-serif" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 14, color: "#a3f0bd", fontSize: 26, fontWeight: 700 }}><span style={{ display: "flex", width: 18, height: 18, borderRadius: 99, background: "#a3f0bd" }} />{ui.kicker}</div>
      <div style={{ display: "flex", maxWidth: 1040, marginTop: 76, fontSize: 64, fontWeight: 750, lineHeight: 1.07, letterSpacing: -2 }}>{title}</div>
      <div style={{ display: "flex", marginTop: "auto", color: "#e2dafb", fontSize: 25 }}>{ui.ogTagline}</div>
    </div>,
    size,
  );
}
