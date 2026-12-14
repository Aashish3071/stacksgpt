/**
 * Cookie consent. Analytics (PostHog) and advertising tags on StacksGPT's own
 * pages need a visitor's consent in the EU/EEA, the UK and Switzerland, so
 * there they stay off until the visitor accepts. Elsewhere they run as before.
 * Published customer websites never load either.
 */
export const CONSENT_COOKIE = "sg_consent";

const CONSENT_COUNTRIES = new Set([
  // EU
  "AT", "BE", "BG", "HR", "CY", "CZ", "DK", "EE", "FI", "FR", "DE", "GR", "HU", "IE", "IT", "LV", "LT", "LU", "MT", "NL", "PL", "PT", "RO", "SK", "SI", "ES", "SE",
  // EEA, UK, Switzerland
  "IS", "LI", "NO", "GB", "CH",
]);

/** True when a visitor from this country (Vercel's x-vercel-ip-country) must be asked first. */
export function consentRequired(country: string | null | undefined): boolean {
  return CONSENT_COUNTRIES.has((country ?? "").trim().toUpperCase());
}
