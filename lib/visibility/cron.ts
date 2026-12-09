import "server-only";
import { timingSafeEqual } from "node:crypto";
import { env } from "@/lib/env";

/** Vercel calls scheduled jobs with "Authorization: Bearer $CRON_SECRET". Without the secret set, the jobs stay off. */
export function cronAuthorized(request: Request): boolean {
  if (!env.cronSecret) return false;
  const want = Buffer.from(`Bearer ${env.cronSecret}`);
  const got = Buffer.from(request.headers.get("authorization") ?? "");
  return want.length === got.length && timingSafeEqual(want, got);
}
