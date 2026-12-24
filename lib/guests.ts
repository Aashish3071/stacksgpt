import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { and, count, eq, gt, inArray, lt, sql } from "drizzle-orm";
import { getDb, schema } from "@/lib/db";
import { deleteSitesFilesLater } from "@/lib/blob-cleanup";
import { env } from "@/lib/env";
import { takeDailyQuota } from "@/lib/usage";

/**
 * Visitors can build a website before signing up. They get a guest account
 * (better-auth's anonymous plugin, `user.is_anonymous`), which can build and
 * preview one site and make a few AI edits, but not publish or pay. Signing
 * up or signing in moves the guest's site to the real account
 * (`claimGuestSites`), and guests nobody claimed are deleted after
 * GUEST_DAYS, their sites with them.
 */

/** Days an unclaimed guest site is kept. */
export const GUEST_DAYS = 7;
/** Sites one guest can build. */
export const GUEST_SITE_LIMIT = 1;
/** AI credits (chat messages, redesigns) a guest can use before saving; the first build is free on top. */
export const GUEST_CHAT_LIMIT = 5;
/** Guest accounts one IP address can start a day. */
export const GUEST_PER_IP_DAILY = 4;
/** Files one guest can attach in chat a day. */
export const GUEST_DAILY_UPLOADS = 5;

/** Guest accounts started across the whole service a day (STACKS_DAILY_GUESTS_LIMIT). */
function dailyGuestLimit(): number {
  const value = Number(process.env.STACKS_DAILY_GUESTS_LIMIT);
  return Number.isSafeInteger(value) && value > 0 ? value : 500;
}

/**
 * Files all guests together can attach a day (STACKS_DAILY_GUEST_UPLOADS_LIMIT,
 * 0 switches guest uploads off). Kept low because a full file store takes the
 * pictures of every published site down with it: 30 files of at most 3 MB,
 * kept 7 days, stay under 650 MB, within the 1 GB of Vercel's Hobby plan.
 */
function dailyGuestUploads(): number {
  const raw = process.env.STACKS_DAILY_GUEST_UPLOADS_LIMIT;
  const value = raw?.trim() ? Number(raw) : NaN;
  return Number.isSafeInteger(value) && value >= 0 ? value : 30;
}

/** Takes one upload from the guest's own allowance, then from the one all guests share. */
export async function takeGuestUpload(guestId: string): Promise<boolean> {
  return (await takeDailyQuota(`guest-upload:${guestId}`, GUEST_DAILY_UPLOADS)) && (await takeDailyQuota("guest-uploads", dailyGuestUploads()));
}

const DAY_MS = 24 * 60 * 60 * 1000;

/** The visitor's IP address as better-auth records it on the session (first x-forwarded-for entry). */
export function clientIp(headers: Headers): string | null {
  const forwarded = headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded || headers.get("x-real-ip")?.trim() || null;
}

/**
 * The network an address belongs to, for the per-address guest limit. An
 * IPv4 address is its own network. An IPv6 home or mobile connection is
 * given a whole /64 (billions of addresses), so counting each full address
 * would let one connection make endless guests; its first four groups
 * (the /64) are the key instead. Null when it is not an IP address.
 */
export function ipNetwork(ip: string | null | undefined): string | null {
  const value = (ip ?? "").trim().toLowerCase().replace(/^\[|\]$/g, "").replace(/%.*$/, "");
  if (!value) return null;
  const mapped = value.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/);
  if (mapped) return mapped[1];
  if (!value.includes(":")) return value;
  const [head, tail = null] = value.split("::");
  const front = head ? head.split(":") : [];
  const back = tail === null ? [] : tail ? tail.split(":") : [];
  if (tail === null && front.length !== 8) return null;
  const groups = tail === null ? front : [...front, ...Array(Math.max(0, 8 - front.length - back.length)).fill("0"), ...back];
  if (groups.length !== 8 || groups.some((g) => !/^[0-9a-f]{1,4}$/.test(g))) return null;
  return groups.slice(0, 4).map((g) => g.padStart(4, "0")).join(":") + "::/64";
}

export type GuestBlock = "ip" | "busy";

/** Why a new guest account may not be started now, or null when it may. */
export async function guestBlocked(ip: string | null): Promise<GuestBlock | null> {
  const db = getDb();
  const since = new Date(Date.now() - DAY_MS);
  const [all] = await db
    .select({ n: count() })
    .from(schema.user)
    .where(and(eq(schema.user.isAnonymous, true), gt(schema.user.createdAt, since)));
  if ((all?.n ?? 0) >= dailyGuestLimit()) return "busy";
  // Without an address (local development) only the overall limit applies.
  if (!ip) return null;
  const network = ipNetwork(ip);
  if (!network) return null;
  // Today's guest sessions are few (the daily guest limit), so they are
  // grouped by network here, which also matches IPv6 spelt differently.
  const sessions = await db
    .select({ ip: schema.session.ipAddress })
    .from(schema.session)
    .innerJoin(schema.user, eq(schema.user.id, schema.session.userId))
    .where(and(eq(schema.user.isAnonymous, true), gt(schema.session.createdAt, since)));
  return sessions.filter((r) => ipNetwork(r.ip) === network).length >= GUEST_PER_IP_DAILY ? "ip" : null;
}

/**
 * Moves every site of a guest account to `userId`. Returns how many moved.
 * The site counts as made now and its extra page edits are cleared, so the
 * credits used in the preview do not come out of the first week's credits
 * promised at sign-up (creditPeriod in lib/plans.ts).
 */
export async function claimGuestSites(guestId: string, userId: string): Promise<number> {
  if (!guestId || guestId === userId) return 0;
  const db = getDb();
  const [guest] = await db.select({ isAnonymous: schema.user.isAnonymous }).from(schema.user).where(eq(schema.user.id, guestId));
  if (!guest?.isAnonymous) return 0;
  const now = new Date();
  const moved = await db
    .update(schema.site)
    .set({ userId, createdAt: now, updatedAt: now, content: sql`${schema.site.content} - 'pageEdits'` })
    .where(eq(schema.site.userId, guestId))
    .returning({ id: schema.site.id, content: schema.site.content });
  const { moveOwnBusinesses } = await import("@/lib/places/own");
  await moveOwnBusinesses(guestId, userId);
  await resumeBuilds(userId, moved).catch((error) => console.error("Resuming a claimed build failed:", error));
  return moved.length;
}

/**
 * A build still running for the guest (often: they signed up while the AI
 * was designing) runs its steps as the guest, which can no longer write to
 * the site. Its current step is started again for the new owner.
 */
async function resumeBuilds(userId: string, sites: { id: string; content: unknown }[]): Promise<void> {
  const { dispatch, isRunning } = await import("@/lib/sites/build-job");
  const { updateSiteContent } = await import("@/lib/sites/store");
  for (const site of sites) {
    const content = site.content as import("@/lib/sites/content").SiteContent;
    const job = content?.job;
    if (!job || !isRunning(job)) continue;
    const fresh = { ...job, at: Date.now() };
    await updateSiteContent(userId, site.id, { ...content, job: fresh });
    await dispatch({ userId, siteId: site.id, jobId: fresh.id, index: fresh.next, attempt: fresh.attempt });
  }
}

/** Deletes a guest account (its sessions and any sites still on it go too). */
export async function deleteGuest(guestId: string): Promise<void> {
  const sites = await guestSites([guestId]);
  await getDb()
    .delete(schema.user)
    .where(and(eq(schema.user.id, guestId), eq(schema.user.isAnonymous, true)));
  deleteSitesFilesLater(sites);
}

/**
 * Deletes guests older than GUEST_DAYS, a batch at a time. Runs when a new
 * guest starts, so no scheduled job is needed. Their sites go with them (a
 * database cascade), and the sites' stored files right after.
 */
export async function removeOldGuests(batch = 50): Promise<number> {
  const db = getDb();
  const before = new Date(Date.now() - GUEST_DAYS * DAY_MS);
  const old = await db
    .select({ id: schema.user.id })
    .from(schema.user)
    .where(and(eq(schema.user.isAnonymous, true), lt(schema.user.createdAt, before)))
    .limit(batch);
  if (!old.length) return 0;
  const ids = old.map((u) => u.id);
  const sites = await guestSites(ids);
  await db.delete(schema.user).where(and(eq(schema.user.isAnonymous, true), inArray(schema.user.id, ids)));
  deleteSitesFilesLater(sites);
  return old.length;
}

/** The sites guests still own, read before the guests are deleted. A claimed site has moved on and is not among them. */
async function guestSites(guestIds: string[]): Promise<string[]> {
  const rows = await getDb()
    .select({ id: schema.site.id })
    .from(schema.site)
    .innerJoin(schema.user, eq(schema.user.id, schema.site.userId))
    .where(and(inArray(schema.site.userId, guestIds), eq(schema.user.isAnonymous, true)));
  return rows.map((r) => r.id);
}

/* ---------- Claim links ---------- */

/**
 * A guest who signs up with email confirms the address from a link, maybe
 * in another browser where the guest cookie is missing. The link's return
 * address carries this signed token, so /studio/claim can still move the
 * guest's site to the new account.
 */
function sign(guestId: string): string {
  return createHmac("sha256", env.authSecret ?? "dev-only-secret-change-me-0123456789").update(`guest-claim.${guestId}`).digest("base64url").slice(0, 32);
}

export function claimToken(guestId: string): string {
  return `${guestId}.${sign(guestId)}`;
}

/** The guest id in a valid claim token, or null. */
export function readClaimToken(token: unknown): string | null {
  if (typeof token !== "string" || token.length > 200) return null;
  const dot = token.lastIndexOf(".");
  if (dot < 1) return null;
  const id = token.slice(0, dot);
  const want = Buffer.from(sign(id));
  const got = Buffer.from(token.slice(dot + 1));
  return want.length === got.length && timingSafeEqual(want, got) ? id : null;
}
