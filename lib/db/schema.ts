import { bigint, boolean, date, index, integer, jsonb, pgTable, primaryKey, text, timestamp, uniqueIndex } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";

/* ---------- Authentication (shape required by better-auth) ---------- */

export const user = pgTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").notNull().default(false),
  image: text("image"),
  /**
   * A visitor trying StacksGPT before signing up (better-auth anonymous
   * plugin). Their site moves to the real account when they sign up or
   * sign in; unclaimed guests are deleted after a few days (lib/guests.ts).
   */
  isAnonymous: boolean("is_anonymous").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index("user_guest_idx").on(t.isAnonymous, t.createdAt)]);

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
  (t) => [index("session_user_idx").on(t.userId), index("session_ip_idx").on(t.ipAddress, t.createdAt)],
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

/**
 * better-auth's request counters (rateLimit.storage "database"), so sign-in,
 * magic-link and password-reset limits are shared by every server instance.
 * In memory they were counted per instance, which on Vercel means barely at all.
 */
export const rateLimit = pgTable("rate_limit", {
  id: text("id").primaryKey(),
  key: text("key").notNull().unique(),
  count: integer("count").notNull(),
  lastRequest: bigint("last_request", { mode: "number" }).notNull(),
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
    /** "monthly" | "yearly": how the current plan was paid; null for free sites and plans set by hand. */
    planInterval: text("plan_interval"),
    /** Until when a Starter site keeps the features Starter had before December 2026 (lib/plans.ts). */
    legacyUntil: timestamp("legacy_until", { withTimezone: true }),
    /** Until when a Starter site paid monthly may still use its own domain (lib/plans.ts, domainEnds). */
    domainUntil: timestamp("domain_until", { withTimezone: true }),
    /** No longer used: a free yearly domain was offered for a short time in December 2026. */
    freeDomain: text("free_domain"),
    freeDomainAt: timestamp("free_domain_at", { withTimezone: true }),
    /** Paddle subscription and customer paying for this site's plan (lib/billing). */
    paddleSubscriptionId: text("paddle_subscription_id"),
    paddleCustomerId: text("paddle_customer_id"),
    /** The Razorpay subscription that renews this site's plan in India (razorpay_subscription); null when nothing renews. */
    razorpaySubscriptionId: text("razorpay_subscription_id"),
    /** occurred_at of the last Paddle event applied, so older events arriving late are ignored. */
    billingEventAt: timestamp("billing_event_at", { withTimezone: true }),
    /**
     * AI credits bought in packs (lib/plans.ts CREDIT_PACKS) and not used
     * yet. They are spent only once the plan's own credits for the period
     * are used up, and they do not expire.
     */
    creditBalance: integer("credit_balance").notNull().default(0),
    /**
     * The business's own basic facts (name, address, phone, website,
     * opening hours; lib/places/details.ts), saved when the owner publishes.
     * Like the directory profile, they are the owner's own content: taken
     * from the live listing and confirmed by publishing, never Google's
     * reviews, ratings or photos. The published site shows them only when
     * Google cannot be reached or the listing is gone.
     */
    details: jsonb("details"),
    /** When Google first said the site's listing no longer exists; cleared once it answers again. */
    listingMissingAt: timestamp("listing_missing_at", { withTimezone: true }),
    /**
     * Set when StacksGPT took the site offline, for example after a report
     * (lib/sites/takedown.ts). The published copy is kept, so putting the
     * site back shows it as it was; until then its owner cannot publish it.
     */
    suspendedAt: timestamp("suspended_at", { withTimezone: true }),
    /** Why, for our own records. Never shown to the owner or visitors. */
    suspendedReason: text("suspended_reason"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("site_user_idx").on(t.userId), uniqueIndex("site_slug_idx").on(t.slug), uniqueIndex("site_domain_idx").on(t.customDomain), index("site_paddle_sub_idx").on(t.paddleSubscriptionId)],
);

export type SiteRow = typeof site.$inferSelect;

/**
 * A business the owner described themselves because it has no Google
 * listing ("Describe your business"). Sites point at it with
 * place_id = its id ("own_…"), and lib/places/own.ts turns it into the same
 * Place shape a Google listing has. This is the owner's own text, not
 * Google content.
 */
export const ownBusiness = pgTable(
  "own_business",
  {
    id: text("id").primaryKey(),
    userId: text("user_id").notNull(),
    name: text("name").notNull(),
    typeLabel: text("type_label"),
    address: text("address"),
    city: text("city"),
    /** ISO 3166-1 alpha-2, lower case: "in". */
    country: text("country"),
    phone: text("phone"),
    website: text("website"),
    summary: text("summary"),
    /** Opening hours as the owner typed them, one line per day or range. */
    hours: jsonb("hours"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("own_business_user_idx").on(t.userId)],
);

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
    /** "open" | "actioned" (the site was taken offline) | "dismissed". */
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
    /** Opens of the business's page in the StacksGPT directory. */
    dirViews: integer("dir_views").notNull().default(0),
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
    /** Where it came from: "contact" (the enquiry form), "booking", or later "form" / "manual". */
    source: text("source").notNull().default("contact"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("enquiry_site_idx").on(t.siteId, t.createdAt), index("enquiry_ip_idx").on(t.ipHash, t.createdAt)],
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

/**
 * A Razorpay order: one payment for one website's plan, for owners in India
 * who pay in rupees (lib/billing/razorpay.ts). The amount and the plan are
 * decided here when the order is made, so the browser cannot change what is
 * charged or what it buys. A row moves to "paid" once, whichever arrives
 * first, the browser's verify call or Razorpay's webhook.
 */
export const razorpayOrder = pgTable(
  "razorpay_order",
  {
    /** Razorpay's order id ("order_…"). */
    id: text("id").primaryKey(),
    siteId: text("site_id")
      .notNull()
      .references(() => site.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    /** "starter" | "pro", or "credits" for a credit pack. */
    plan: text("plan").notNull(),
    /** "monthly" | "yearly", or "once" for a credit pack. */
    interval: text("interval").notNull(),
    /** AI credits a credit pack adds; null for plan payments. */
    credits: integer("credits"),
    /** Paise, as charged. */
    amount: integer("amount").notNull(),
    currency: text("currency").notNull().default("INR"),
    /** "created" | "paid" | "failed". */
    status: text("status").notNull().default("created"),
    /** Razorpay's payment id ("pay_…"), once paid. */
    paymentId: text("payment_id"),
    paidAt: timestamp("paid_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("razorpay_order_site_idx").on(t.siteId, t.createdAt), index("razorpay_order_user_idx").on(t.userId)],
);

/* ---------- Domain names bought through us (India) ---------- */

/**
 * One row per purchase or renewal of a domain name, paid through Razorpay
 * and then bought on our Vercel account (lib/domains/orders.ts). Rows outlive
 * the website and the account: the name stays registered.
 */
export const domainOrder = pgTable(
  "domain_order",
  {
    /** The Razorpay order that pays for it. */
    id: text("id").primaryKey(),
    siteId: text("site_id").references(() => site.id, { onDelete: "set null" }),
    userId: text("user_id").references(() => user.id, { onDelete: "set null" }),
    domain: text("domain").notNull(),
    /** "register" | "renew" */
    kind: text("kind").notNull(),
    /** "created" | "paid" | "buying" | "active" | "refund_due" | "refunded". A finished renewal is "active" too. */
    status: text("status").notNull().default("created"),
    years: integer("years").notNull(),
    /** What Vercel charges us, in US cents. */
    costCents: integer("cost_cents").notNull(),
    /** What the customer pays, in paise. */
    amount: integer("amount").notNull(),
    paymentId: text("payment_id"),
    vercelOrderId: text("vercel_order_id"),
    /** The registrant's details, kept only until the name is registered. */
    contact: jsonb("contact"),
    /** Why it could not be bought. */
    problem: text("problem"),
    /** On the "register" row: until when the name is paid for. */
    expiresAt: timestamp("expires_at", { withTimezone: true }),
    /** The last renewal reminder sent for that date: "30d" | "7d" | "1d". */
    reminded: text("reminded"),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("domain_order_domain_idx").on(t.domain), index("domain_order_site_idx").on(t.siteId), index("domain_order_status_idx").on(t.status)],
);

/* ---------- Online bookings (Starter and Pro) ---------- */

/**
 * Settings of a site's business tools, one row per site. For now only
 * online booking (services, weekly hours, time zone; lib/tools/booking.ts).
 */
export const siteTools = pgTable("site_tools", {
  siteId: text("site_id")
    .primaryKey()
    .references(() => site.id, { onDelete: "cascade" }),
  booking: jsonb("booking"),
  /** The SEO check's customer searches (lib/seo-check), as the owner left them. */
  seoSearches: jsonb("seo_searches"),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

/** An appointment a customer booked on the website. */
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
    /** The customer record (enquiry row, source "booking") this booking made. */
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
 * One SEO check of a published website (lib/seo-check): the pages read,
 * the problems found, Google positions for the owner's searches and the
 * AI's review. Kept so the owner sees the score move over time.
 */
export const seoReport = pgTable(
  "seo_report",
  {
    id: text("id").primaryKey(),
    siteId: text("site_id")
      .notNull()
      .references(() => site.id, { onDelete: "cascade" }),
    /** "owner" (run from the Studio) or "schedule" (the monthly or weekly re-check). */
    trigger: text("trigger").notNull(),
    score: integer("score").notNull(),
    /** The address that was read. */
    url: text("url").notNull(),
    searches: jsonb("searches").notNull(),
    result: jsonb("result").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("seo_report_site_idx").on(t.siteId, t.createdAt)],
);

/**
 * Plans in India that renew by themselves (Razorpay Subscriptions,
 * lib/billing/subscriptions.ts). One row per checkout started. The site's
 * razorpay_subscription_id points at the one that renews it.
 */
export const razorpaySubscription = pgTable(
  "razorpay_subscription",
  {
    /** Razorpay's subscription id ("sub_…"). */
    id: text("id").primaryKey(),
    /** Kept without its site or owner, so one that still has to be stopped is not forgotten. */
    siteId: text("site_id").references(() => site.id, { onDelete: "set null" }),
    userId: text("user_id").references(() => user.id, { onDelete: "set null" }),
    /** "starter" | "pro" */
    plan: text("plan").notNull(),
    /** "monthly" | "yearly" */
    interval: text("interval").notNull(),
    /** Paise, charged each time. */
    amount: integer("amount").notNull(),
    /**
     * "created": the owner has not approved it yet. "active": it renews.
     * "pending": a renewal failed and Razorpay is trying again. "ending": it
     * must still be stopped at Razorpay. "ended": it never charges again.
     */
    status: text("status").notNull().default("created"),
    /** When the first charge is due, if the site had paid time left; null when it is charged at once. */
    startAt: timestamp("start_at", { withTimezone: true }),
    /** End of the last period that was paid. */
    paidUntil: timestamp("paid_until", { withTimezone: true }),
    /** Paid time the site already had that the start date did not cover, added on top of every period. */
    bonusSeconds: integer("bonus_seconds").notNull().default(0),
    /** Charges Razorpay has taken. */
    paidCount: integer("paid_count").notNull().default(0),
    /** When it was put on the site; set once, so a late event cannot bring back a cancelled one. */
    attachedAt: timestamp("attached_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("razorpay_subscription_site_idx").on(t.siteId), index("razorpay_subscription_status_idx").on(t.status)],
).enableRLS();

/**
 * Renewal reminders sent for plans paid by a one-off payment (Razorpay),
 * which do not renew on their own (lib/billing/reminders.ts). One row per
 * site, paid period and stage ("7d", "1d", "ended"), so each reminder goes
 * out once even if the daily job runs twice.
 */
export const planReminder = pgTable(
  "plan_reminder",
  {
    siteId: text("site_id")
      .notNull()
      .references(() => site.id, { onDelete: "cascade" }),
    /** The site's plan_until when the reminder was sent: a renewal moves it, so the next period gets its own reminders. */
    planUntil: timestamp("plan_until", { withTimezone: true }).notNull(),
    stage: text("stage").notNull(),
    sentAt: timestamp("sent_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.siteId, t.planUntil, t.stage] })],
);
