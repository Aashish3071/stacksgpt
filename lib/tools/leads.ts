/**
 * Lead tracking on every plan: each enquiry, form answer and booking is a
 * lead the owner moves along. Client-safe.
 */
export const LEAD_STATUSES = ["new", "contacted", "quoted", "won", "lost"] as const;
export type LeadStatus = (typeof LEAD_STATUSES)[number];

export const LEAD_SOURCES = ["contact", "form", "booking", "manual"] as const;
export type LeadSource = (typeof LEAD_SOURCES)[number];

export function isLeadStatus(value: unknown): value is LeadStatus {
  return typeof value === "string" && (LEAD_STATUSES as readonly string[]).includes(value);
}

/** Leads still in play: not won or lost. */
export function isOpen(status: string): boolean {
  return status !== "won" && status !== "lost";
}
