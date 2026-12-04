import { fetchPhoto } from "@/lib/places/client";
import { verifyPhotoRef } from "@/lib/places/photo-sign";

export const dynamic = "force-dynamic";

const REF = /^places\/[A-Za-z0-9_-]+\/photos\/[A-Za-z0-9_-]+$/;

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const ref = params.get("ref") ?? "";
  const sig = params.get("sig") ?? "";
  const width = Number(params.get("w") ?? "1200") || 1200;
  if (!REF.test(ref) || !verifyPhotoRef(ref, sig)) return new Response("Not found", { status: 404 });

  try {
    const upstream = await fetchPhoto(ref, width);
    const type = upstream.headers.get("content-type") ?? "";
    if (!upstream.ok || !type.startsWith("image/")) return new Response("Not found", { status: 404 });
    return new Response(upstream.body, {
      headers: {
        "content-type": type,
        // Browser-only caching; nothing is stored on our side.
        "cache-control": "private, max-age=3600",
      },
    });
  } catch {
    return new Response("Unavailable", { status: 503 });
  }
}
