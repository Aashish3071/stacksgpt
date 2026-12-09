import { sql } from "drizzle-orm";
import { boolean, date, index, integer, jsonb, pgTable, primaryKey, text, timestamp, uniqueIndex } from "drizzle-orm/pg-core";

/* ---------- Authentication (shape required by better-auth) ---------- */

export const user = pgTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").notNull().default(false),
  image: text("image"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const session = pgTable(
  "session",
  {
    id: text("id").primaryKey(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    token: text("token").notNull().unique(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
  },
  (t) => [index("session_user_idx").on(t.userId)],
);

export const account = pgTable(
  "account",
  {
    id: text("id").primaryKey(),
    accountId: text("account_id").notNull(),
    providerId: text("provider_id").notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: timestamp("access_token_expires_at", { withTimezone: true }),
    refreshTokenExpiresAt: timestamp("refresh_token_expires_at", { withTimezone: true }),
    scope: text("scope"),
    password: text("password"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("account_user_idx").on(t.userId)],
);

export const verification = pgTable("verification", {
  id: text("id").primaryKey(),
  identifier: text("identifier").notNull(),
  value: text("value").notNull(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

/* ---------- Websites ---------- */

/**
 * A website being built from a Google listing.
 *
 * Google Maps Platform terms do not allow storing Places content, so only the
 * place ID is kept. Name, address, phone, hours, rating, reviews and photos
 * are fetched live when the site is shown. `content` holds what StacksGPT
 * wrote and what the owner typed or changed.
 */
export const site = pgTable(
  "site",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    placeId: text("place_id").notNull(),
    category: text("category").notNull(),
    status: text("status").notNull().default("draft"),
    content: jsonb("content").notNull(),
    /** Web address: {slug}.stacksgpt.com. Kept after unpublishing so it stays reserved. */
    slug: text("slug"),
    /** Snapshot shown on the live site; null when the site is not published. */
    publishedContent: jsonb("published_content"),
    publishedCategory: text("published_category"),
    publishedAt: timestamp("published_at", { withTimezone: true }),
    /** The owner's own domain, e.g. www.smilepark.co.uk. Served only once verified. */
    customDomain: text("custom_domain"),
    customDomainVerifiedAt: timestamp("custom_domain_verified_at", { withTimezone: true }),
    /** "free" | "starter" | "pro" (lib/plans.ts). Paid plans are set by checkout. */
    plan: text("plan").notNull().default("free"),
    /** When a paid plan runs out; null for free sites and plans that renew on their own. */
    planUntil: timestamp("plan_until", { withTimezone: true }),
    /** Paddle subscription and customer paying for this site's plan (lib/billing). */
    paddleSubscriptionId: text("paddle_subscription_id"),
    paddleCustomerId: text("paddle_customer_id"),
    /** occurred_at of the last Paddle event applied, so older events arriving late are ignored. */
    billingEventAt: timestamp("billing_event_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("site_user_idx").on(t.userId), uniqueIndex("site_slug_idx").on(t.slug), uniqueIndex("site_domain_idx").on(t.customDomain), index("site_paddle_sub_idx").on(t.paddleSubscriptionId)],
);

export type SiteRow = typeof site.$inferSelect;

/** The chat with the AI editor, one row per message. */
export const siteMessage = pgTable(
  "site_message",
  {
    id: text("id").primaryKey(),
    siteId: text("site_id")
      .notNull()
      .references(() => site.id, { onDelete: "cascade" }),
    role: text("role").notNull(), // "user" | "assistant"
    text: text("text").notNull(),
    /** Labels of the parts of the site this reply changed, if any. */
    changed: jsonb("changed"),
    /** The site's content before this reply changed it, so it can be undone. */
    contentBefore: jsonb("content_before"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("site_message_site_idx").on(t.siteId, t.createdAt)],
);

/**
 * Reports from visitors about a published site (wrong business, abuse,
 * impersonation). Reviewed by hand. The reporter's IP is not kept, only a
 * salted hash of it, to limit how many reports one person can send a day.
 */
export const siteReport = pgTable(
  "site_report",
  {
    id: text("id").primaryKey(),
    slug: text("slug").notNull(),
    reason: text("reason").notNull(),
    details: text("details").notNull().default(""),
    /** Optional, so we can reply. */
    email: text("email"),
    ipHash: text("ip_hash").notNull(),
    status: text("status").notNull().default("open"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("site_report_slug_idx").on(t.slug), index("site_report_ip_idx").on(t.ipHash, t.createdAt)],
);

/**
 * Daily counts for a published site, shown to its owner. Only numbers: no
 * cookies, IP addresses or anything else about the visitor is kept.
 */
export const siteStat = pgTable(
  "site_stat",
  {
    siteId: text("site_id")
      .notNull()
      .references(() => site.id, { onDelete: "cascade" }),
    /** UTC day. */
    day: date("day").notNull(),
    views: integer("views").notNull().default(0),
    calls: integer("calls").notNull().default(0),
    directions: integer("directions").notNull().default(0),
    whatsapp: integer("whatsapp").notNull().default(0),
    emails: integer("emails").notNull().default(0),
  },
  (t) => [primaryKey({ columns: [t.siteId, t.day] })],
);
export const serviceUsage = pgTable("service_usage", {
  service: text("service").primaryKey(),
  day: date("day").notNull(),
  used: integer("used").notNull(),
});


/**
 * Messages visitors send through the enquiry form on a published site,
 * shown to the site's owner (and emailed, unless they switched that off).
 * The sender's IP is not kept, only a salted hash, to limit spam.
 */
export const enquiry = pgTable(
  "enquiry",
  {
    id: text("id").primaryKey(),
    siteId: text("site_id")
      .notNull()
      .references(() => site.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    /** An email address or phone number, as the visitor typed it. */
    contact: text("contact").notNull(),
    message: text("message").notNull(),
    ipHash: text("ip_hash").notNull(),
    readAt: timestamp("read_at", { withTimezone: true }),
    /** Lead tracking: "new" | "contacted" | "quoted" | "won" | "lost" (lib/tools/leads.ts). */
    status: text("status").notNull().default("new"),
    /** The owner's private note about this lead. */
    note: text("note").notNull().default(""),
    /** Where it came from: "contact" (the enquiry form), "form", "booking" or "manual" (added by the owner). */
    source: text("source").notNull().default("contact"),
    /** The owner's form it was sent with, when source is "form". */
    formId: text("form_id"),
    /** A form's answers, in order: [{ label, value }]. */
    fields: jsonb("fields"),
    updatedAt: timestamp("updated_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("enquiry_site_idx").on(t.siteId, t.createdAt), index("enquiry_ip_idx").on(t.ipHash, t.createdAt)],
);

/* ---------- Business tools: forms, bookings, quotes and invoices ---------- */

/**
 * A form the owner designed (quote request, booking request, sign-up…).
 * It shows on the website where the AI placed <sg-form id="…">, and on its
 * own page at /forms/{id}. Answers arrive as leads (enquiry rows).
 */
export const siteForm = pgTable(
  "site_form",
  {
    id: text("id").primaryKey(),
    siteId: text("site_id")
      .notNull()
      .references(() => site.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    intro: text("intro").notNull().default(""),
    /** [{ id, label, type, required, options }] (lib/tools/forms.ts). */
    fields: jsonb("fields").notNull(),
    button: text("button").notNull().default(""),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("site_form_site_idx").on(t.siteId)],
);

/**
 * Settings of a site's business tools, one row per site: online booking
 * (services, weekly hours, time zone) and invoicing (currency, tax, payment
 * details). Each is validated with zod in lib/tools.
 */
export const siteTools = pgTable("site_tools", {
  siteId: text("site_id")
    .primaryKey()
    .references(() => site.id, { onDelete: "cascade" }),
  booking: jsonb("booking"),
  invoicing: jsonb("invoicing"),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

/** An appointment a customer booked on the website (or the owner added). */
export const booking = pgTable(
  "booking",
  {
    id: text("id").primaryKey(),
    siteId: text("site_id")
      .notNull()
      .references(() => site.id, { onDelete: "cascade" }),
    service: text("service").notNull(),
    startsAt: timestamp("starts_at", { withTimezone: true }).notNull(),
    endsAt: timestamp("ends_at", { withTimezone: true }).notNull(),
    name: text("name").notNull(),
    contact: text("contact").notNull(),
    note: text("note").notNull().default(""),
    /** "confirmed" | "cancelled". */
    status: text("status").notNull().default("confirmed"),
    /** The lead this booking made. */
    leadId: text("lead_id"),
    ipHash: text("ip_hash").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("booking_site_idx").on(t.siteId, t.startsAt),
    // Two confirmed bookings can't start at the same time.
    uniqueIndex("booking_slot_idx").on(t.siteId, t.startsAt).where(sql`status = 'confirmed'`),
  ],
);

/**
 * A quote or an invoice. Customers open it at /doc/{token} on the business's
 * website, where they can accept a quote. Amounts are in minor units
 * (cents); `items` is [{ description, quantity, unitCents }].
 */
export const businessDoc = pgTable(
  "business_doc",
  {
    id: text("id").primaryKey(),
    siteId: text("site_id")
      .notNull()
      .references(() => site.id, { onDelete: "cascade" }),
    /** "quote" | "invoice". */
    kind: text("kind").notNull(),
    /** Counts up per site and kind: Q-0001, INV-0001. */
    number: integer("number").notNull(),
    /** "draft" | "sent" | "accepted" | "declined" | "paid" | "void". */
    status: text("status").notNull().default("draft"),
    /** Secret part of the customer's link. */
    token: text("token").notNull(),
    customerName: text("customer_name").notNull().default(""),
    customerEmail: text("customer_email").notNull().default(""),
    customerAddress: text("customer_address").notNull().default(""),
    items: jsonb("items").notNull(),
    /** Tax in basis points: 2000 is 20%. */
    taxBp: integer("tax_bp").notNull().default(0),
    currency: text("currency").notNull(),
    notes: text("notes").notNull().default(""),
    issuedOn: date("issued_on").notNull(),
    /** Invoice: pay by. Quote: valid until. */
    dueOn: date("due_on"),
    leadId: text("lead_id"),
    /** The quote an invoice was made from. */
    fromId: text("from_id"),
    sentAt: timestamp("sent_at", { withTimezone: true }),
    answeredAt: timestamp("answered_at", { withTimezone: true }),
    paidAt: timestamp("paid_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("business_doc_site_idx").on(t.siteId, t.createdAt),
    uniqueIndex("business_doc_number_idx").on(t.siteId, t.kind, t.number),
    uniqueIndex("business_doc_token_idx").on(t.token),
  ],
);

/**
 * A published site's entry in the public business directory
 * (stacksgpt.com/directory). Everything here is what the owner confirmed
 * or typed, never copied from Google: the listing form is pre-filled from
 * the live Google listing, and the owner saves it as their own. A site
 * shows in the directory only while it is published, `listed` is on and
 * it has a city and country.
 */
export const directoryListing = pgTable(
  "directory_listing",
  {
    siteId: text("site_id")
      .primaryKey()
      .references(() => site.id, { onDelete: "cascade" }),
    listed: boolean("listed").notNull().default(true),
    name: text("name").notNull(),
    /** ISO 3166-1 alpha-2, lower case: "gb", "de", "in". */
    country: text("country").notNull().default(""),
    city: text("city").notNull().default(""),
    /** The city in the directory's addresses: "london", "münchen" → "munchen". */
    citySlug: text("city_slug").notNull().default(""),
    /** Neighbourhood, optional: "Marylebone". */
    area: text("area").notNull().default(""),
    /** One line about the business, shown on directory cards. */
    summary: text("summary").notNull().default(""),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("directory_city_idx").on(t.country, t.citySlug)],
);

/**
 * Proof that an account runs the business behind a Google listing. A site
 * can only be published once its owner has verified its place: by a code
 * sent to the phone number on the listing, by a code emailed to an address
 * at the listing's website domain, or by hand (support). One row per
 * account and place, so a verified owner can build several sites for it.
 *
 * The listing's phone number is Places content and is not stored: it is
 * read live when a code is sent or checked. `target` is the email address
 * the owner typed, or "phone".
 */
export const listingClaim = pgTable(
  "listing_claim",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    placeId: text("place_id").notNull(),
    /** How the latest code was sent: "sms" | "call" | "email". */
    channel: text("channel"),
    target: text("target"),
    /** Hash of the latest code we made ourselves (email, or phone in development). Null when Twilio holds the code. */
    codeHash: text("code_hash"),
    codeExpiresAt: timestamp("code_expires_at", { withTimezone: true }),
    /** Wrong guesses against the latest code. */
    attempts: integer("attempts").notNull().default(0),
    /** Codes sent on `sentDay` (UTC), to cap cost and abuse. */
    sentDay: date("sent_day"),
    sentCount: integer("sent_count").notNull().default(0),
    /** "sms" | "call" | "email" | "account_email" | "manual". */
    verifiedMethod: text("verified_method"),
    verifiedAt: timestamp("verified_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("listing_claim_user_place_idx").on(t.userId, t.placeId), index("listing_claim_place_idx").on(t.placeId)],
);
