/**
 * Abuse and cost controls for the public builder endpoints.
 * See docs/SITE_BUILDER_SPEC.md section 12.
 */
import prisma from "@/lib/db";
import { hashIp } from "./crypto";

export class GuardError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
  }
}

export function clientIp(req: Request) {
  if (!process.env.VERCEL) return "local";
  return (
    req.headers.get("x-vercel-forwarded-for") ||
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    "shared"
  );
}

/**
 * Fixed-window counter on the existing RateLimit table. Returns the count
 * after this hit; throws GuardError(429) when over the limit.
 */
export async function limit(kind: string, subject: string, max: number, windowMs: number, message?: string) {
  const window = Math.floor(Date.now() / windowMs);
  const key = `builder:${kind}:${window}:${hashIp(subject)}`;
  const expiresAt = new Date((window + 1) * windowMs);
  const rows = await prisma.$queryRaw<{ count: number }[]>`
    INSERT INTO "RateLimit" ("key","count","expiresAt") VALUES (${key},1,${expiresAt})
    ON CONFLICT ("key") DO UPDATE SET "count" = "RateLimit"."count" + 1
    RETURNING "count"`;
  const count = Number(rows[0]?.count ?? 0);
  if (count > max) throw new GuardError(message ?? "Too many requests. Please try again later.", 429);
  return count;
}

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

export async function limitPreviewCreation(ip: string) {
  const msg = "You've made several previews already. Please try again in a little while.";
  await limit("preview-hour", ip, 5, HOUR, msg);
  await limit("preview-day", ip, 20, DAY, msg);
}

export async function limitLookup(ip: string) {
  await limit("lookup-min", ip, 10, MINUTE);
  await limit("lookup-hour", ip, 60, HOUR);
}

/** Global daily cap on new AI previews, so a spike can't run up the bill. */
export async function checkDailyPreviewCap() {
  const cap = Number(process.env.BUILDER_DAILY_PREVIEW_CAP || 500);
  const since = new Date();
  since.setUTCHours(0, 0, 0, 0);
  const count = await prisma.builderPreview.count({ where: { createdAt: { gte: since } } });
  if (count >= cap) {
    throw new GuardError(
      "We're getting a lot of requests today. Please try again tomorrow, or leave your number and we'll build it for you.",
      503,
    );
  }
}

/**
 * Cloudflare Turnstile. Enforced when TURNSTILE_SECRET_KEY is set; skipped in
 * local development without it.
 */
export async function verifyHuman(token: string | undefined, ip: string) {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (!secret) {
    if (process.env.NODE_ENV === "production" && process.env.BUILDER_REQUIRE_TURNSTILE === "1") {
      throw new GuardError("Bot protection is not configured.", 500);
    }
    return;
  }
  if (!token) throw new GuardError("Please complete the check and try again.", 400);
  const body = new URLSearchParams({ secret, response: token });
  if (ip !== "local" && ip !== "shared") body.set("remoteip", ip);
  const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
    method: "POST",
    body,
    signal: AbortSignal.timeout(5000),
  }).catch(() => null);
  const data = (await res?.json().catch(() => null)) as { success?: boolean } | null;
  if (!data?.success) throw new GuardError("Please complete the check and try again.", 400);
}
