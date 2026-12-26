import "server-only";
import { and, desc, eq, inArray, isNotNull, isNull, lt, lte, ne, or, sql } from "drizzle-orm";
import { z } from "zod";
import { getDb, schema } from "@/lib/db";
import { env } from "@/lib/env";
import { createOrder, refundPayment } from "@/lib/billing/razorpay-api";
import { receiptFor } from "@/lib/billing/razorpay";
import { day, escape } from "@/lib/billing/reminders";
import { send } from "@/lib/billing/reminders-run";
import { alertError } from "@/lib/monitoring/alert";
import { domainTaken, getSiteForJob, markDomainVerified, recordRazorpayOrder, setCustomDomain, type SiteRecord } from "@/lib/sites/store";
import { breakEven, customerPrice, MAX_COST_USD, sellable } from "./price";
import { buyName, dollarRate, onOurAccount, orderState, renewalCost, renewName, transferCode, type Contact, type Placed } from "./registrar";
import { searchDomains } from "./search";
import { addDomain } from "./vercel";

/**
 * Domain names bought through us, in rupees. The customer always pays
 * first; then the name is bought on our Vercel account and connected to
 * their website. A purchase Vercel turns down is refunded in full. One with
 * no clear answer is looked into again (daily, and when the owner opens the
 * Domain page) instead of being refunded while the name may be ours.
 */

export type DomainOrder = typeof schema.domainOrder.$inferSelect;
const orders = schema.domainOrder;
const DAY = 86_400_000;

/** How long before the end a name can be renewed. */
export const RENEW_WITHIN_DAYS = 60;

const text = (max: number) => z.string().trim().min(1).max(max);
/** The registrant: names are registered to the customer, not to us. India only, like rupee payments. */
export const ContactSchema = z.object({
  firstName: text(60),
  lastName: text(60),
  phone: z
    .string()
    .transform((s) => s.replace(/[^\d]/g, "").replace(/^(?:0|91)(?=\d{10}$)/, ""))
    .pipe(z.string().regex(/^[6-9]\d{9}$/)),
  address1: text(120),
  city: text(60),
  state: text(60),
  zip: z.string().trim().regex(/^[1-9]\d{5}$/),
});

export type Started = { ok: true; order: { id: string; amount: number; currency: string } } | { ok: false; status: number; error: string; price?: number };

const no = (status: number, error: string, price?: number): Started => ({ ok: false, status, error, price });

async function open(site: SiteRecord, userId: string, row: { domain: string; kind: "register" | "renew"; years: number; cost: number; rupees: number; contact?: Contact }): Promise<Started> {
  const order = await createOrder({
    amount: row.rupees * 100,
    receipt: receiptFor(site.id),
    notes: { siteId: site.id, userId, domain: row.domain, kind: row.kind },
  });
  // The purchase first: a payment for an order without one could never be fulfilled.
  await getDb()
    .insert(orders)
    .values({ id: order.id, siteId: site.id, userId, domain: row.domain, kind: row.kind, years: row.years, costCents: Math.round(row.cost * 100), amount: order.amount, contact: row.contact });
  await recordRazorpayOrder({ id: order.id, siteId: site.id, userId, plan: "domain", interval: "once", amount: order.amount });
  return { ok: true, order };
}

/** Another purchase of this name is paid for or done. */
async function spokenFor(domain: string): Promise<boolean> {
  const [row] = await getDb()
    .select({ id: orders.id })
    .from(orders)
    .where(and(eq(orders.domain, domain), eq(orders.kind, "register"), inArray(orders.status, ["paid", "buying", "active"])))
    .limit(1);
  return Boolean(row);
}

/**
 * Starts buying a name: looks up that it is still free and what it costs
 * now, and opens the payment. `seen` is the price the customer was shown;
 * if it has changed they are told the new one first.
 */
export async function startPurchase(site: SiteRecord, user: { id: string; email: string }, domain: string, seen: number, contact: unknown): Promise<Started> {
  if (!site.plan.customDomain) return no(403, "Your own domain comes with Pro, and with Starter when you pay yearly.");
  if (site.customDomain) return no(409, "This website already has a domain. Remove it first.");
  const parsed = ContactSchema.safeParse(contact);
  if (!parsed.success) return no(400, "Please check your details: a 10-digit Indian mobile number and a 6-digit PIN code.");
  const [offer] = (await searchDomains([domain])) ?? [];
  if (!offer) return no(503, "We could not check that name just now. Please try again in a minute.");
  if (offer.state !== "free" || (await spokenFor(domain)) || (await domainTaken([domain, `www.${domain}`], site.id))) return no(409, "Sorry, that name has just been taken. Please choose another.");
  if (!sellable(offer)) return no(400, "We do not sell that name. You can buy it from a provider and connect it here.");
  const rupees = customerPrice(offer.price!, await dollarRate(), "first");
  if (rupees !== seen) return no(409, "The price of this name has changed. Please check the new price.", rupees);
  return open(site, user.id, { domain, kind: "register", years: offer.years, cost: offer.price!, rupees, contact: { ...parsed.data, phone: `+91.${parsed.data.phone}`, email: user.email, country: "IN" } });
}

/** The purchase of a name this customer has with us, if any. */
async function owned(userId: string, domain: string): Promise<DomainOrder | null> {
  const [row] = await getDb()
    .select()
    .from(orders)
    .where(and(eq(orders.userId, userId), eq(orders.domain, domain), eq(orders.kind, "register"), eq(orders.status, "active")))
    .orderBy(desc(orders.createdAt))
    .limit(1);
  return row ?? null;
}

const renewable = (expiresAt: Date, now: Date) => expiresAt > now && expiresAt.getTime() - now.getTime() <= RENEW_WITHIN_DAYS * DAY;

/** What renewing costs the customer today, in whole rupees. */
export async function renewalOffer(domain: string): Promise<{ years: number; cost: number; rupees: number } | null> {
  const cost = await renewalCost(domain);
  if (!cost || cost.price > MAX_COST_USD) return null;
  return { years: cost.years, cost: cost.price, rupees: customerPrice(cost.price, await dollarRate(), "renewal") };
}

export async function startRenewal(site: SiteRecord, user: { id: string }, domain: string, seen: number, now = new Date()): Promise<Started> {
  const name = await owned(user.id, domain);
  if (!name?.expiresAt) return no(404, "That name was not bought here.");
  if (!renewable(name.expiresAt, now)) return no(409, "This name cannot be renewed right now.");
  const [underWay] = await getDb()
    .select({ id: orders.id })
    .from(orders)
    .where(and(eq(orders.domain, domain), eq(orders.kind, "renew"), inArray(orders.status, ["paid", "buying"])))
    .limit(1);
  if (underWay) return no(409, "Your renewal is already on its way.");
  const offer = await renewalOffer(domain);
  if (!offer) return no(503, "We could not look up the renewal price. Please try again in a minute.");
  if (offer.rupees !== seen) return no(409, "The renewal price has changed. Please check the new price.", offer.rupees);
  return open(site, user.id, { domain, kind: "renew", years: offer.years, cost: offer.cost, rupees: offer.rupees });
}

/**
 * The code to move a name to another provider. Names belong to the customer,
 * so this works on every plan, also after a paid plan has ended.
 */
export async function moveOutCode(userId: string, domain: string): Promise<{ code: string } | "wait" | null> {
  if (!(await owned(userId, domain))) return null;
  const answer = await transferCode(domain);
  if (!answer) await alertError("domains", "No transfer code from Vercel", `A customer wants to move ${domain} to another provider`);
  return answer;
}

/* ---------- After the payment ---------- */

const set = (id: string, values: Partial<typeof orders.$inferInsert>) => getDb().update(orders).set({ ...values, updatedAt: new Date() }).where(eq(orders.id, id));

/**
 * Buys what a paid order is for. The browser's verify call and Razorpay's
 * webhook may both get here: only the one that moves the order from "paid"
 * to "buying" goes on, so a name is never bought twice.
 */
export async function fulfilDomainOrder(id: string): Promise<void> {
  const order = await getDb().transaction(async (tx) => {
    const [row] = await tx.select().from(orders).where(eq(orders.id, id)).limit(1);
    if (!row) return null;
    // Two customers paying for one name take turns here.
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${row.domain}))`);
    const [claimed] = await tx
      .update(orders)
      .set({ status: "buying", updatedAt: new Date() })
      .where(and(eq(orders.id, id), eq(orders.status, "paid")))
      .returning();
    if (!claimed) return null;
    const [first] =
      row.kind === "register"
        ? await tx
            .select({ id: orders.id })
            .from(orders)
            .where(and(eq(orders.domain, row.domain), eq(orders.kind, "register"), inArray(orders.status, ["buying", "active"]), ne(orders.id, id)))
            .limit(1)
        : [];
    return { ...claimed, late: Boolean(first) };
  });
  if (!order) return;
  if (order.late) return refund(order, "bought by someone else first");

  let cost = order.costCents / 100;
  let years = order.years;
  let free = true;
  if (order.kind === "register") {
    const [offer] = (await searchDomains([order.domain])) ?? [];
    if (offer) {
      free = offer.state === "free";
      cost = offer.price ?? cost;
      years = offer.years;
    }
  } else {
    const now = await renewalCost(order.domain);
    if (now) ({ price: cost, years } = now);
  }
  if (!free) return refund(order, "no longer free");
  // Vercel's price went up between paying and buying: never buy at a loss, or for another term.
  if (years !== order.years || breakEven(cost, await dollarRate()) > order.amount / 100) return refund(order, "the price went up");

  const contact = order.contact as Contact | null;
  const placed: Placed =
    order.kind === "renew" ? await renewName(order.domain, years, cost) : contact ? await buyName(order.domain, years, cost, contact) : { kind: "refused", code: "no contact" };
  if (placed.kind === "refused") {
    await alertError("domains", `Vercel refused (${placed.code})`, `Buying ${order.domain}, order ${order.id}: refunding the customer`);
    return refund(order, placed.code);
  }
  if (placed.kind === "unsure") {
    await alertError("domains", `No clear answer (${placed.code})`, `Buying ${order.domain}, order ${order.id}: will be checked again`);
    return;
  }
  await set(order.id, { vercelOrderId: placed.orderId, costCents: Math.round(cost * 100) });
  for (let i = 0; i < 8; i++) {
    const state = await orderState(placed.orderId);
    if (state === "completed") return activate(order);
    if (state === "failed") return refund(order, "the registrar could not complete it");
    await new Promise((done) => setTimeout(done, 2000));
  }
}

/** The name is registered (or renewed): saves until when, and shows the website on it. */
async function activate(order: DomainOrder, now = new Date()): Promise<void> {
  const done = await getDb().transaction(async (tx) => {
    const [row] = await tx
      .update(orders)
      // The registrant's details are at the registrar now; we need not keep them.
      .set({ status: "active", contact: null, updatedAt: now, expiresAt: order.kind === "register" ? addYears(now, order.years) : null })
      .where(and(eq(orders.id, order.id), eq(orders.status, "buying")))
      .returning();
    if (row && order.kind === "renew") {
      await tx
        .update(orders)
        .set({ expiresAt: sql`${orders.expiresAt} + make_interval(years => ${order.years})`, reminded: null, updatedAt: now })
        .where(and(eq(orders.domain, order.domain), eq(orders.kind, "register"), eq(orders.status, "active")));
    }
    return Boolean(row);
  });
  if (!done) return;
  if (order.kind === "register") await connect(order).catch((error) => alertError("domains", error, `Connecting the bought name ${order.domain}`));
  const years = order.years === 1 ? "1 year" : `${order.years} years`;
  await mail(
    order,
    order.kind === "register" ? `${order.domain} is yours` : `${order.domain} is renewed`,
    order.kind === "register"
      ? `We registered ${order.domain} in your name for ${years} and connected it to your website. It can take up to an hour to open everywhere. You may get an email asking you to confirm your email address for the domain: please do so within 15 days, or the domain is paused.`
      : `We renewed ${order.domain} for ${years}. There is nothing else to do.`,
  );
}

function addYears(from: Date, years: number): Date {
  const to = new Date(from);
  to.setUTCFullYear(to.getUTCFullYear() + years);
  return to;
}

/** Names on our Vercel account use its DNS, so they work without any settings. */
async function connect(order: DomainOrder): Promise<void> {
  const site = order.siteId ? await getSiteForJob(order.siteId) : null;
  // The owner may have connected another name meanwhile; they can switch by hand.
  if (!site || !order.userId || site.customDomain) return;
  const www = `www.${order.domain}`;
  const added = await addDomain(www);
  if (!added.ok) throw new Error(added.message);
  await addDomain(order.domain, www);
  await setCustomDomain(order.userId, site.id, www);
  await markDomainVerified(order.userId, site.id, true);
}

async function refund(order: DomainOrder, problem: string): Promise<void> {
  await set(order.id, { status: "refund_due", problem, contact: null });
  await payBack({ ...order, status: "refund_due" });
}

async function payBack(order: DomainOrder): Promise<void> {
  if (!order.paymentId) return;
  try {
    await refundPayment(order.paymentId, order.amount);
  } catch (error) {
    // Stays "refund_due", so the daily run tries again.
    await alertError("payments", error, `Refund for ${order.domain}, payment ${order.paymentId}`);
    return;
  }
  await set(order.id, { status: "refunded" });
  await mail(
    order,
    `We could not ${order.kind === "renew" ? "renew" : "register"} ${order.domain}`,
    `We could not ${order.kind === "renew" ? "renew" : "register"} ${order.domain}, so we refunded your full payment of ₹${(order.amount / 100).toLocaleString("en-IN")}. It usually reaches you within 5 to 10 working days.`,
  );
}

/** Orders left open: paid but not started, no clear answer from Vercel, or a refund that did not go through. */
export async function settleDomainOrders(filter: { siteId?: string } = {}, now = new Date()): Promise<number> {
  // Checkouts nobody finished: we need not keep the address.
  await getDb()
    .update(orders)
    .set({ contact: null })
    .where(and(eq(orders.status, "created"), isNotNull(orders.contact), lt(orders.createdAt, new Date(now.getTime() - 3 * DAY))));
  const rows = await getDb()
    .select()
    .from(orders)
    .where(
      and(
        inArray(orders.status, ["paid", "buying", "refund_due"]),
        // Leave alone what another request may be working on right now.
        lt(orders.updatedAt, new Date(now.getTime() - 3 * 60_000)),
        filter.siteId ? eq(orders.siteId, filter.siteId) : undefined,
      ),
    )
    .limit(50);
  for (const order of rows) {
    try {
      if (order.status === "refund_due") await payBack(order);
      else if (order.status === "paid") await fulfilDomainOrder(order.id);
      else await lookAgain(order, now);
    } catch (error) {
      await alertError("domains", error, `Domain order ${order.id} (${order.domain})`);
    }
  }
  return rows.length;
}

async function lookAgain(order: DomainOrder, now: Date): Promise<void> {
  if (order.vercelOrderId) {
    const state = await orderState(order.vercelOrderId);
    if (state === "completed") return activate(order, now);
    if (state === "failed") return refund(order, "the registrar could not complete it");
    return;
  }
  // No order number came back. A new name on our account means it went through.
  // For a renewal that cannot be told apart, so a person has to look.
  if (order.kind === "register") {
    const ours = await onOurAccount(order.domain);
    if (ours) return activate(order, now);
    if (ours === false && now.getTime() - order.updatedAt.getTime() > 3_600_000) return refund(order, "no answer from the registrar");
    return;
  }
  await alertError("domains", "Renewal without an answer from Vercel", `Check ${order.domain} by hand, order ${order.id}`);
}

/* ---------- The Domain page and the reminders ---------- */

export type BoughtName = { domain: string; state: "working" | "active" | "refunded"; expiresAt: Date | null; renewal: { rupees: number; years: number } | null };

/** What the Domain page shows about names bought for this website, or for one that was deleted. */
export async function boughtNames(userId: string, siteId: string, now = new Date()): Promise<BoughtName[]> {
  const rows = await getDb()
    .select()
    .from(orders)
    .where(and(eq(orders.userId, userId), or(eq(orders.siteId, siteId), isNull(orders.siteId)), ne(orders.status, "created")))
    .orderBy(desc(orders.createdAt))
    .limit(20);
  const renewing = new Set(rows.filter((o) => o.kind === "renew" && (o.status === "paid" || o.status === "buying")).map((o) => o.domain));
  const out: BoughtName[] = [];
  for (const o of rows) {
    if (o.status === "active") {
      if (o.kind !== "register") continue;
      const offer = o.expiresAt && renewable(o.expiresAt, now) && !renewing.has(o.domain) ? await renewalOffer(o.domain) : null;
      out.push({ domain: o.domain, state: "active", expiresAt: o.expiresAt, renewal: offer && { rupees: offer.rupees, years: offer.years } });
    } else if (o.status === "paid" || o.status === "buying") {
      out.push({ domain: o.domain, state: "working", expiresAt: null, renewal: null });
    } else if (now.getTime() - o.updatedAt.getTime() < 14 * DAY) {
      out.push({ domain: o.domain, state: "refunded", expiresAt: null, renewal: null });
    }
  }
  return out;
}

/** Emails owners 30 days, 7 days and a day before a name ends. We never renew before they pay. */
export async function sendDomainReminders(now = new Date()): Promise<number> {
  const rows = await getDb()
    .select()
    .from(orders)
    .where(and(eq(orders.kind, "register"), eq(orders.status, "active"), isNotNull(orders.expiresAt), lte(orders.expiresAt, new Date(now.getTime() + 30 * DAY))));
  let sent = 0;
  for (const order of rows) {
    const left = order.expiresAt!.getTime() - now.getTime();
    if (left <= 0) continue;
    const stage = left <= DAY ? "1d" : left <= 7 * DAY ? "7d" : "30d";
    if (order.reminded === stage) continue;
    const ok = await mail(
      order,
      `Renew ${order.domain} before ${day(order.expiresAt!)}`,
      `Your domain ${order.domain} is paid until ${day(order.expiresAt!)} and does not renew on its own. Renew it before then, or your website stops opening there and someone else may be able to register the name.`,
      `Renew ${order.domain}`,
    );
    if (!ok) continue;
    await set(order.id, { reminded: stage });
    sent++;
  }
  return sent;
}

async function mail(order: DomainOrder, subject: string, body: string, button = "Open your domain page"): Promise<boolean> {
  try {
    if (!order.userId) return false;
    const [user] = await getDb().select({ email: schema.user.email }).from(schema.user).where(eq(schema.user.id, order.userId)).limit(1);
    if (!user) return false;
    const link = order.siteId ? `${env.appUrl}/studio/sites/${order.siteId}/domain` : `${env.appUrl}/studio`;
    const html = `<!doctype html><html lang="en"><body style="margin:0;padding:32px 16px;background:#f7f6fa;font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;color:#262238"><div style="max-width:424px;margin:0 auto;padding:32px 28px;background:#ffffff;border:1px solid #dedbe7;border-radius:12px"><p style="margin:0 0 20px;font-weight:700">StacksGPT</p><h1 style="margin:0 0 12px;font-size:22px;line-height:1.3">${escape(subject)}</h1><p style="margin:0 0 24px;font-size:15px;line-height:1.5;color:#474257">${escape(body)}</p><a href="${escape(link)}" style="display:inline-block;padding:12px 22px;background:#5740b3;color:#ffffff;text-decoration:none;border-radius:8px;font-weight:600">${escape(button)}</a></div></body></html>`;
    return await send(user.email, { subject, html, text: `${body}\n\n${button}: ${link}\n` });
  } catch (error) {
    console.error("Domain email failed:", error);
    return false;
  }
}
