import { verify } from "@/lib/builder/crypto";
import { fetchPhoto } from "@/lib/builder/places";

export const dynamic = "force-dynamic";

/**
 * Signed proxy for live Google Places photos, so the API key never reaches
 * the browser and the proxy can't be used to fetch arbitrary photos.
 * Cached briefly; Google content is not stored by us.
 */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const name = url.searchParams.get("n") ?? "";
  const width = Number(url.searchParams.get("w") ?? "1200");
  const sig = url.searchParams.get("s") ?? "";
  if (!name || !Number.isFinite(width) || !verify(`${name}|${width}`, sig)) {
    return new Response("Not found", { status: 404 });
  }
  try {
    const upstream = await fetchPhoto(name, width);
    const type = upstream.headers.get("content-type") ?? "";
    if (!upstream.ok || !upstream.body || !type.startsWith("image/")) {
      return new Response("Not found", { status: 404 });
    }
    return new Response(upstream.body, {
      headers: {
        "content-type": type,
        "cache-control": "public, max-age=600, s-maxage=600",
        "x-content-type-options": "nosniff",
      },
    });
  } catch {
    return new Response("Not found", { status: 404 });
  }
}
