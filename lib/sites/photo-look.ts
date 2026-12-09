import "server-only";
import { aiFake, env } from "@/lib/env";
import { reserveServiceCall } from "@/lib/usage";
import type { Place } from "@/lib/places/types";
import { KIND_QUESTION, parseKinds, type PhotoKind } from "./photo-kinds";

/**
 * Asks the vision model what each Google photo shows. The labels are kept
 * only in this server's memory for a few hours, never in the database,
 * since they describe Google's photos. Null when the model cannot see
 * pictures or the call fails; the prompt then plays safe.
 */

const TTL_MS = 6 * 60 * 60 * 1000;
const cache = new Map<string, { at: number; kinds: (PhotoKind | null)[] | null }>();

function absolute(url: string, width = 640): string {
  const full = url.startsWith("/") ? `${env.appUrl}${url}` : url;
  return full.replace(/([?&]w=)\d+/, `$1${width}`);
}

/** Looks in progress, so pages built side by side share one call. */
const inFlight = new Map<string, Promise<(PhotoKind | null)[] | null>>();

export async function lookAtPhotos(place: Place, business: string): Promise<(PhotoKind | null)[] | null> {
  const photos = place.photos.slice(0, 10);
  if (!photos.length || aiFake || !env.freemodelApiKey) return null;
  const key = `${place.id}:${photos.length}`;
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < (hit.kinds ? TTL_MS : 10 * 60 * 1000)) return hit.kinds;
  const running = inFlight.get(key);
  if (running) return running;
  const look = askAboutPhotos(place, business, photos, key);
  inFlight.set(key, look);
  try {
    return await look;
  } finally {
    inFlight.delete(key);
  }
}

async function askAboutPhotos(place: Place, business: string, photos: Place["photos"], key: string): Promise<(PhotoKind | null)[] | null> {
  let kinds: (PhotoKind | null)[] | null = null;
  try {
    if (await reserveServiceCall("ai")) {
      const res = await fetch(`${env.freemodelBaseUrl}/chat/completions`, {
        method: "POST",
        headers: { "content-type": "application/json", authorization: `Bearer ${env.freemodelApiKey}` },
        body: JSON.stringify({
          model: env.freemodelModel,
          max_tokens: 300,
          temperature: 0,
          messages: [
            {
              role: "user",
              content: [
                { type: "text", text: KIND_QUESTION(business, photos.length) },
                ...photos.map((p) => ({ type: "image_url", image_url: { url: absolute(p.url) } })),
              ],
            },
          ],
        }),
        signal: AbortSignal.timeout(20_000),
        cache: "no-store",
      });
      if (res.ok) {
        const text = ((await res.json()) as { choices?: { message?: { content?: string | null } }[] }).choices?.[0]?.message?.content ?? "";
        kinds = parseKinds(text, photos.length);
      } else {
        console.error(`Photo check failed (${res.status})`);
      }
    }
  } catch (error) {
    console.error("Photo check failed:", error instanceof Error ? error.message : error);
  }
  cache.set(key, { at: Date.now(), kinds });
  if (cache.size > 500) cache.delete(cache.keys().next().value!);
  return kinds;
}
