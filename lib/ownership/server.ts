import "server-only";
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { and, eq, isNotNull } from "drizzle-orm";
import { getDb, schema } from "@/lib/db";
import { env, phoneVerifyEnabled } from "@/lib/env";
import { sendOwnershipCodeEmail } from "@/lib/email";
import { builderEn } from "@/lib/i18n/builder/en";
import type { UiLocale } from "@/lib/i18n/locales";
import type { Place } from "@/lib/places/types";
import { reserveServiceCall } from "@/lib/usage";
import { CODE_MINUTES, emailOnDomain, MAX_ATTEMPTS, MAX_SENDS_PER_DAY, newCode, phoneTarget, websiteDomain } from "./rules";

/**
 * Proving that an account runs the business on a Google listing, before
 * any site built from that listing can be published. See listingClaim in
 * lib/db/schema.ts and the rules in ./rules.ts.
 */

export type Channel = "sms" | "call" | "email";

/** What the verify page offers for one listing. */
export type ClaimOptions = {
  verified: boolean;
  /** The listing's phone number as Google shows it, when codes can go there. */
  phone: string | null;
  /** The listing website's own domain, when codes can go to an address there. */
  domain: string | null;
  /** A code is waiting to be typed in. */
  pending: { channel: Channel; target: string | null; expiresAt: string } | null;
};

type ClaimRow = typeof schema.listingClaim.$inferSelect;

const today = () => new Date().toISOString().slice(0, 10);

function hashCode(claimId: string, code: string): string {
  return createHmac("sha256", env.authSecret ?? "stacksgpt-dev").update(`${claimId}:${code}`).digest("hex");
}

async function getClaim(userId: string, placeId: string): Promise<ClaimRow | null> {
  const [row] = await getDb()
    .select()
    .from(schema.listingClaim)
    .where(and(eq(schema.listingClaim.userId, userId), eq(schema.listingClaim.placeId, placeId)))
    .limit(1);
  return row ?? null;
}

async function ensureClaim(userId: string, placeId: string): Promise<ClaimRow> {
  const existing = await getClaim(userId, placeId);
  if (existing) return existing;
  await getDb()
    .insert(schema.listingClaim)
    .values({ id: `claim_${randomBytes(9).toString("base64url")}`, userId, placeId })
    .onConflictDoNothing();
  return (await getClaim(userId, placeId))!;
}

async function update(id: string, values: Partial<ClaimRow>): Promise<void> {
  await getDb()
    .update(schema.listingClaim)
    .set({ ...values, updatedAt: new Date() })
    .where(eq(schema.listingClaim.id, id));
}

/** True once this account has proved it runs the business on this listing. */
export async function isListingVerified(userId: string, placeId: string): Promise<boolean> {
  // A business the owner described has no Google listing to take over.
  if (placeId.startsWith("own_")) return true;
  const [row] = await getDb()
    .select({ id: schema.listingClaim.id })
    .from(schema.listingClaim)
    .where(and(eq(schema.listingClaim.userId, userId), eq(schema.listingClaim.placeId, placeId), isNotNull(schema.listingClaim.verifiedAt)))
    .limit(1);
  return Boolean(row);
}

/** Phone codes need Twilio in production; development logs them instead. */
const phoneAvailable = () => phoneVerifyEnabled || !env.isProduction;

export async function claimOptions(userId: string, place: Place): Promise<ClaimOptions> {
  const claim = await getClaim(userId, place.id);
  const phone = phoneAvailable() && phoneTarget(place.internationalPhone, place.phone) ? (place.phone ?? place.internationalPhone ?? null) : null;
  const pending =
    claim && !claim.verifiedAt && claim.channel && claim.codeExpiresAt && claim.codeExpiresAt > new Date()
      ? { channel: claim.channel as Channel, target: claim.channel === "email" ? claim.target : null, expiresAt: claim.codeExpiresAt.toISOString() }
      : null;
  return { verified: Boolean(claim?.verifiedAt), phone, domain: websiteDomain(place.website), pending };
}

/**
 * An account whose own, confirmed sign-in email is on the listing website's
 * domain has already shown it reads mail there: verified without a code.
 */
export async function verifyByAccountEmail(user: { id: string; email: string; emailVerified: boolean }, place: Place): Promise<boolean> {
  const domain = websiteDomain(place.website);
  if (!user.emailVerified || !domain || !emailOnDomain(user.email, domain)) return false;
  const claim = await ensureClaim(user.id, place.id);
  if (!claim.verifiedAt) await update(claim.id, { verifiedAt: new Date(), verifiedMethod: "account_email", target: user.email, codeHash: null });
  return true;
}

export type SendResult = { ok: true; expiresAt: string } | { ok: false; message: string };

const E = builderEn.errors;

/** Messages in English; the page shows them in the owner's language (lib/i18n/builder errors). */
export const ERR = {
  noPhone: E.ownNoPhone,
  badEmail: E.ownBadEmail,
  noDomain: E.ownNoDomain,
  tooMany: E.ownTooMany,
  sendFailed: E.ownSendFailed,
  unavailable: E.ownUnavailable,
  noCode: E.ownNoCode,
  wrongCode: E.ownWrongCode,
  needed: E.ownNeeded,
};

async function twilio(path: string, form: Record<string, string>): Promise<Response> {
  const auth = Buffer.from(`${env.twilioAccountSid}:${env.twilioAuthToken}`).toString("base64");
  return fetch(`https://verify.twilio.com/v2/Services/${env.twilioVerifyServiceSid}/${path}`, {
    method: "POST",
    headers: { authorization: `Basic ${auth}`, "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams(form),
    cache: "no-store",
    signal: AbortSignal.timeout(15_000),
  });
}

/** Sends a code to the listing's phone (text or call) or to an address at its website's domain. */
export async function sendCode(
  userId: string,
  place: Place,
  channel: Channel,
  email: string | null,
  locale: UiLocale,
): Promise<SendResult> {
  const claim = await ensureClaim(userId, place.id);
  if (claim.verifiedAt) return { ok: true, expiresAt: new Date().toISOString() };

  const sentToday = claim.sentDay === today() ? claim.sentCount : 0;
  if (sentToday >= MAX_SENDS_PER_DAY) return { ok: false, message: ERR.tooMany };

  const expiresAt = new Date(Date.now() + CODE_MINUTES * 60_000);
  let codeHash: string | null = null;
  let target: string;

  if (channel === "email") {
    const domain = websiteDomain(place.website);
    if (!domain) return { ok: false, message: ERR.noDomain };
    if (!email || !emailOnDomain(email, domain)) return { ok: false, message: ERR.badEmail };
    const code = newCode();
    try {
      await sendOwnershipCodeEmail(email, code, place.name, locale);
    } catch (error) {
      console.error("[ownership] email failed:", error);
      return { ok: false, message: ERR.sendFailed };
    }
    codeHash = hashCode(claim.id, code);
    target = email;
  } else {
    const to = phoneTarget(place.internationalPhone, place.phone);
    if (!to || !phoneAvailable()) return { ok: false, message: ERR.noPhone };
    target = "phone";
    if (phoneVerifyEnabled) {
      if (!(await reserveServiceCall("phone_verify"))) return { ok: false, message: ERR.unavailable };
      const res = await twilio("Verifications", { To: to, Channel: channel, Locale: locale }).catch(() => null);
      if (!res?.ok) {
        console.error("[ownership] Twilio send failed:", res?.status, await res?.text().catch(() => ""));
        return { ok: false, message: ERR.sendFailed };
      }
    } else {
      // Development without Twilio: the code goes to the server log.
      const code = newCode();
      console.info(`[ownership code by ${channel} to ${to} for ${place.name}] ${code}`);
      codeHash = hashCode(claim.id, code);
    }
  }

  await update(claim.id, {
    channel,
    target,
    codeHash,
    codeExpiresAt: expiresAt,
    attempts: 0,
    sentDay: today(),
    sentCount: sentToday + 1,
  });
  return { ok: true, expiresAt: expiresAt.toISOString() };
}

export type CheckResult = { ok: true } | { ok: false; message: string; expired?: boolean };

/** Checks the code the owner typed against the latest one sent. */
export async function checkCode(userId: string, place: Place, code: string): Promise<CheckResult> {
  const claim = await getClaim(userId, place.id);
  if (claim?.verifiedAt) return { ok: true };
  if (!claim?.channel || !claim.codeExpiresAt || claim.codeExpiresAt <= new Date() || claim.attempts >= MAX_ATTEMPTS) {
    return { ok: false, message: ERR.noCode, expired: true };
  }

  let right: boolean;
  if (claim.codeHash) {
    const expected = Buffer.from(claim.codeHash, "hex");
    const given = Buffer.from(hashCode(claim.id, code), "hex");
    right = expected.length === given.length && timingSafeEqual(expected, given);
  } else {
    const to = phoneTarget(place.internationalPhone, place.phone);
    if (!to || !phoneVerifyEnabled) return { ok: false, message: ERR.noCode, expired: true };
    const res = await twilio("VerificationCheck", { To: to, Code: code }).catch(() => null);
    if (res?.status === 404) {
      await update(claim.id, { codeExpiresAt: null });
      return { ok: false, message: ERR.noCode, expired: true };
    }
    if (!res?.ok) return { ok: false, message: ERR.unavailable };
    const body = (await res.json().catch(() => ({}))) as { status?: string };
    right = body.status === "approved";
  }

  if (!right) {
    const attempts = claim.attempts + 1;
    await update(claim.id, { attempts });
    return attempts >= MAX_ATTEMPTS ? { ok: false, message: ERR.noCode, expired: true } : { ok: false, message: ERR.wrongCode };
  }
  await update(claim.id, { verifiedAt: new Date(), verifiedMethod: claim.channel, codeHash: null, codeExpiresAt: null });
  return { ok: true };
}
