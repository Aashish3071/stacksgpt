import "server-only";
import { createHash, timingSafeEqual } from "node:crypto";
import { env } from "@/lib/env";

/**
 * True when the request carries Vercel Cron's bearer token (CRON_SECRET).
 * Compared in constant time, so the secret can't be guessed from timings.
 */
export function isCronRequest(req: Request): boolean {
  if (!env.cronSecret) return false;
  const given = createHash("sha256").update(req.headers.get("authorization") ?? "").digest();
  const want = createHash("sha256").update(`Bearer ${env.cronSecret}`).digest();
  return timingSafeEqual(given, want);
}
