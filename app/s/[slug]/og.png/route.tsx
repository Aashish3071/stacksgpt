import { ImageResponse } from "next/og";
import { CATEGORIES } from "@/lib/sites/categories";
import { PALETTES } from "@/lib/sites/content";
import { loadPublished } from "@/lib/sites/published";

export const dynamic = "force-dynamic";

// The built-in font covers Latin script only; other names fall back to a photo.
const LATIN = /^[\p{Script=Latin}\p{N}\p{P}\p{S}\s]+$/u;

/** The preview image shown when a published site's link is shared. */
export async function GET(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const data = await loadPublished(decodeURIComponent(slug));
  if (!data?.place) return new Response("Not found", { status: 404 });
  const { place, site } = data;

  if (!LATIN.test(place.name) && place.photos[0]) {
    return Response.redirect(new URL(place.photos[0].url, req.url), 302);
  }

  const palette = PALETTES[site.published.content.theme.palette];
  const kind = place.primaryTypeLabel ?? CATEGORIES[site.published.category].label;
  const sub = [kind, place.area].filter(Boolean).join(" · ");
  const safeSub = LATIN.test(sub) ? sub : "";
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "72px 80px",
          background: palette.bg,
          color: palette.ink,
          borderTop: `16px solid ${palette.primary}`,
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          {safeSub && <div style={{ fontSize: 34, color: palette.primary, fontWeight: 600 }}>{safeSub}</div>}
          <div style={{ fontSize: place.name.length > 32 ? 68 : 84, fontWeight: 700, lineHeight: 1.05, letterSpacing: -2 }}>{place.name}</div>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 28, color: palette.muted }}>
          <span style={{ maxWidth: 820 }}>{LATIN.test(place.address) ? place.address : ""}</span>
          {place.rating && place.ratingCount ? (
            <span style={{ display: "flex", gap: 10, alignItems: "center", color: palette.ink, fontWeight: 600 }}>
              <svg width="30" height="30" viewBox="0 0 20 20">
                <path d="M10 1.8l2.4 5.1 5.6.6-4.2 3.8 1.2 5.5L10 14l-5 2.8 1.2-5.5L2 7.5l5.6-.6z" fill="#f5a623" />
              </svg>
              {place.rating.toFixed(1)}
            </span>
          ) : null}
        </div>
      </div>
    ),
    { width: 1200, height: 630, headers: { "cache-control": "public, max-age=86400" } },
  );
}
