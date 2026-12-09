import { z } from "zod";

/**
 * Quotes and invoices (Starter and Pro). Client-safe: the Studio's editor,
 * the customer's page and the server share the sums and formats.
 * Amounts are whole minor units (cents, pence).
 */

export const DOC_KINDS = ["quote", "invoice"] as const;
export type DocKind = (typeof DOC_KINDS)[number];

export const DOC_STATUSES = ["draft", "sent", "accepted", "declined", "paid", "void"] as const;
export type DocStatus = (typeof DOC_STATUSES)[number];

export const DOC_CURRENCIES = ["USD", "EUR", "GBP", "CAD", "AUD", "CHF", "PLN", "SEK", "NOK", "DKK", "INR", "AED", "JPY", "IDR", "TRY", "NZD", "ZAR", "SGD"] as const;
export type DocCurrency = (typeof DOC_CURRENCIES)[number];

export const ItemSchema = z.object({
  description: z.string().trim().min(1).max(300),
  /** Up to two decimals: 1.5 hours. */
  quantity: z.number().min(0).max(100000),
  unitCents: z.number().int().min(-100_000_000).max(100_000_000),
});
export type DocItem = z.infer<typeof ItemSchema>;

const DAY = /^\d{4}-\d{2}-\d{2}$/;

export const DocInputSchema = z.object({
  kind: z.enum(DOC_KINDS),
  customerName: z.string().trim().max(120),
  customerEmail: z.union([z.literal(""), z.email().max(200)]),
  customerAddress: z.string().trim().max(400),
  items: z.array(ItemSchema).min(1).max(60),
  taxBp: z.number().int().min(0).max(10000),
  currency: z.enum(DOC_CURRENCIES),
  notes: z.string().trim().max(2000),
  issuedOn: z.string().regex(DAY),
  dueOn: z.union([z.literal(""), z.string().regex(DAY)]),
  leadId: z.string().max(40).optional(),
});
export type DocInput = z.infer<typeof DocInputSchema>;

/** The owner's invoicing details, printed on every quote and invoice. */
export const InvoicingSchema = z.object({
  currency: z.enum(DOC_CURRENCIES),
  taxBp: z.number().int().min(0).max(10000),
  /** VAT or tax number. */
  taxId: z.string().trim().max(60),
  /** Bank details or how to pay. */
  payment: z.string().trim().max(600),
  /** Days until an invoice is due, and a quote stays valid. */
  dueDays: z.number().int().min(0).max(365),
});
export type Invoicing = z.infer<typeof InvoicingSchema>;

export function defaultInvoicing(currency: DocCurrency): Invoicing {
  return { currency, taxBp: 0, taxId: "", payment: "", dueDays: 14 };
}

export function lineCents(item: DocItem): number {
  return Math.round(item.quantity * item.unitCents);
}

export function totals(items: DocItem[], taxBp: number): { subtotal: number; tax: number; total: number } {
  const subtotal = items.reduce((sum, i) => sum + lineCents(i), 0);
  const tax = Math.round((subtotal * taxBp) / 10000);
  return { subtotal, tax, total: subtotal + tax };
}

const ZERO_DECIMALS = new Set(["JPY", "IDR"]);

export function minorDigits(currency: string): number {
  return ZERO_DECIMALS.has(currency) ? 0 : 2;
}

export function money(cents: number, currency: string, locale: string): string {
  const digits = minorDigits(currency);
  return new Intl.NumberFormat(locale, { style: "currency", currency, minimumFractionDigits: digits, maximumFractionDigits: digits }).format(cents / 10 ** digits);
}

/** "12.50" or "12,50" typed by the owner, as minor units; null when not a number. */
export function parseAmount(text: string, currency: string): number | null {
  const clean = text.replace(/[^\d.,-]/g, "");
  if (!clean) return null;
  // The last . or , is the decimal mark when two or fewer digits follow it.
  const m = clean.match(/^(-?[\d.,]*?)(?:[.,](\d{1,2}))?$/);
  if (!m) return null;
  const whole = m[1].replace(/[.,]/g, "");
  const frac = (m[2] ?? "").padEnd(2, "0");
  const value = Number(`${whole || "0"}.${frac}`);
  if (!Number.isFinite(value)) return null;
  return Math.round(value * 10 ** minorDigits(currency));
}

export function percent(bp: number, locale: string): string {
  return new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: 2 }).format(bp / 10000);
}

/** Q-0007, INV-0012. */
export function docNumber(kind: DocKind, n: number): string {
  return `${kind === "quote" ? "Q" : "INV"}-${String(n).padStart(4, "0")}`;
}

/** The statuses the owner can set by hand, for each kind. */
export function nextStatuses(kind: DocKind, status: DocStatus): DocStatus[] {
  if (status === "void") return [];
  if (kind === "quote") return (["sent", "accepted", "declined", "void"] as DocStatus[]).filter((s) => s !== status);
  return (["sent", "paid", "void"] as DocStatus[]).filter((s) => s !== status);
}

/** The currency a new site invoices in, from its country. */
export function currencyForCountry(country: string | null | undefined): DocCurrency {
  const c = (country ?? "").toUpperCase();
  const map: Record<string, DocCurrency> = {
    GB: "GBP", US: "USD", CA: "CAD", AU: "AUD", NZ: "NZD", CH: "CHF", PL: "PLN", SE: "SEK", NO: "NOK", DK: "DKK",
    IN: "INR", AE: "AED", JP: "JPY", ID: "IDR", TR: "TRY", ZA: "ZAR", SG: "SGD",
  };
  if (map[c]) return map[c];
  const euro = ["AT", "BE", "CY", "DE", "EE", "ES", "FI", "FR", "GR", "HR", "IE", "IT", "LT", "LU", "LV", "MT", "NL", "PT", "SI", "SK"];
  return euro.includes(c) ? "EUR" : "USD";
}
