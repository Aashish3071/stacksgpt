import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { env } from "@/lib/env";

function key(): string {
  return env.authSecret ?? "dev-only-photo-key";
}

export function signPhotoRef(ref: string): string {
  return createHmac("sha256", key()).update(ref).digest("base64url").slice(0, 32);
}

export function verifyPhotoRef(ref: string, sig: string): boolean {
  if (env.isProduction && !env.authSecret) return false;
  const expected = Buffer.from(signPhotoRef(ref));
  const given = Buffer.from(sig);
  return expected.length === given.length && timingSafeEqual(expected, given);
}

/** Our own URL for a Google photo, so the Maps key never reaches the browser. */
export function photoProxyUrl(ref: string, width = 1200): string {
  const params = new URLSearchParams({ ref, w: String(width), sig: signPhotoRef(ref) });
  return `/api/places/photo?${params}`;
}
