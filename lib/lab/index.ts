import { createHash } from "node:crypto";
import type { CurrentUser } from "@/lib/auth";
import { env } from "@/lib/env";

/**
 * The model lab: builds the same businesses with several FreeModel models
 * so they can be compared side by side and scored blind (Phase 0 of the
 * plan for Lovable-level sites). Only accounts listed in LAB_EMAILS can use
 * it; in development every signed-in account can.
 */

export function canUseLab(user: CurrentUser): boolean {
  if (!env.isProduction) return true;
  return user.emailVerified && env.labEmails.includes(user.email.toLowerCase());
}

/**
 * Ten test businesses: the four reference sites the owner picked (so the
 * result can be compared with their real website), plus six common local
 * business types in our target markets. Each is a Google Maps search.
 */
export const BENCHMARKS: string[] = [
  "SR Dental Zone",
  "Collagen Aesthetic clinic",
  "Monica Khanna Designs Gurgaon",
  "Interior Design Wala",
  "Dishoom Covent Garden London",
  "Tartine Bakery San Francisco",
  "Pall Mall Barbers Fitzrovia London",
  "Six Physio London",
  "Hershesons hair salon London",
  "Barry's Bootcamp London Euston",
];

/** The questions behind each score, written from the four reference sites. */
export const RUBRIC: { title: string; detail: string }[] = [
  { title: "First impression", detail: "Looks like a studio built it in 2026, not a template or 2016 HTML." },
  { title: "Hero", detail: "A strong, specific headline and a big photo or visual that fits the business." },
  { title: "Typography", detail: "Good font pairing, clear sizes, comfortable line length." },
  { title: "Colour and brand", detail: "A palette that suits the business and is used consistently." },
  { title: "Photos and visuals", detail: "Images on most sections, well cropped, no empty or broken slots." },
  { title: "Content depth", detail: "Enough real, specific content: services, about, reviews, contact." },
  { title: "Layout rhythm", detail: "Varied sections, good spacing, nothing cramped or repetitive." },
  { title: "Conversion", detail: "Booking, call and WhatsApp actions are clear and easy to find." },
  { title: "Phone", detail: "Looks right on a phone: no overflow, readable, buttons easy to tap." },
  { title: "Trust and accuracy", detail: "Nothing invented; Google rating and reviews shown well." },
];

/** Blind letters for a benchmark's builds, in an order that does not follow the model list. */
export function blindOrder<T extends { id: string }>(sites: T[]): T[] {
  const key = (id: string) => createHash("sha256").update(id).digest("hex");
  return [...sites].sort((a, b) => key(a.id).localeCompare(key(b.id)));
}

export const MAX_LAB_MODELS = 4;

/** FreeModel model ids are short slugs like "gpt-6-luna" or "claude-opus-4.8". */
export function isModelId(value: string): boolean {
  return /^[A-Za-z0-9][A-Za-z0-9._:/-]{0,79}$/.test(value);
}
