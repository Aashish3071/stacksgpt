"use server";

import { requireUser } from "@/lib/auth";
import { listingVerificationRequired } from "@/lib/env";
import { captureStudio } from "@/lib/posthog-server";
import { getLocale } from "@/lib/i18n/server";
import { checkCode, ERR, sendCode, type Channel } from "@/lib/ownership/server";
import { cleanCode, cleanEmail } from "@/lib/ownership/rules";
import { getPlace } from "@/lib/places/client";
import { getOwnedSite } from "@/lib/sites/store";

async function placeFor(siteId: string) {
  const user = await requireUser();
  const site = await getOwnedSite(user.id, String(siteId));
  if (!site) return null;
  const place = await getPlace(site.placeId).catch(() => null);
  return place ? { user, place } : null;
}

export type SendCodeResult = { ok: true; expiresAt: string } | { ok: false; message: string };

/** Sends an ownership code by text, call, or to an address at the listing's website domain. */
export async function sendCodeAction(siteId: string, channel: Channel, email?: string): Promise<SendCodeResult> {
  if (channel !== "sms" && channel !== "call" && channel !== "email") return { ok: false, message: ERR.sendFailed };
  // With the owner check off, no codes go out (texts and calls cost money).
  if (!listingVerificationRequired) return { ok: false, message: ERR.unavailable };
  const found = await placeFor(siteId);
  if (!found) return { ok: false, message: "This website could not be found." };
  const result = await sendCode(found.user.id, found.place, channel, channel === "email" ? cleanEmail(email) : null, await getLocale());
  await captureStudio("ownership_code_sent", found.user, { site_id: String(siteId), channel, ok: result.ok });
  return result;
}

export type CheckCodeResult = { ok: true } | { ok: false; message: string; expired?: boolean };

export async function checkCodeAction(siteId: string, code: string): Promise<CheckCodeResult> {
  const clean = cleanCode(code);
  if (!clean) return { ok: false, message: ERR.wrongCode };
  const found = await placeFor(siteId);
  if (!found) return { ok: false, message: "This website could not be found." };
  const result = await checkCode(found.user.id, found.place, clean);
  await captureStudio("ownership_verified", found.user, { site_id: String(siteId), ok: result.ok });
  return result;
}
