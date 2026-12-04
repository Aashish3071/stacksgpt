import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";

function secret() {
  const s = process.env.BUILDER_SIGNING_SECRET;
  if (s && s.length >= 32) return s;
  if (process.env.NODE_ENV === "production") throw new Error("BUILDER_SIGNING_SECRET must be set (32+ chars).");
  return "local-dev-builder-signing-secret-not-for-production";
}

/** URL-safe random token for preview links (256 bits). */
export function randomToken() {
  return randomBytes(32).toString("base64url");
}

export function sign(value: string) {
  return createHmac("sha256", secret()).update(value).digest("base64url").slice(0, 32);
}

export function verify(value: string, signature: string) {
  const expected = Buffer.from(sign(value));
  const given = Buffer.from(signature ?? "");
  return expected.length === given.length && timingSafeEqual(expected, given);
}

/** Hash an IP for abuse limits without storing it. */
export function hashIp(ip: string) {
  return createHash("sha256")
    .update(`${process.env.BUILDER_IP_SALT ?? "stacksgpt-sites"}:${ip}`)
    .digest("hex");
}

/** Signed proxy URL for a live Google photo. */
export function photoUrl(photoName: string, width = 1200) {
  const sig = sign(`${photoName}|${width}`);
  return `/api/builder/public/photo?n=${encodeURIComponent(photoName)}&w=${width}&s=${sig}`;
}
