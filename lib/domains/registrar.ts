import "server-only";
import { USD_INR } from "./price";

/**
 * Buying and renewing names on our Vercel account (its registrar API). Every
 * purchase is final and charged to the account's card, so callers only get
 * here after the customer has paid.
 */

const API = "https://api.vercel.com/v1/registrar";

export type Contact = {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  address1: string;
  city: string;
  state: string;
  zip: string;
  country: string;
};

/**
 * "refused": Vercel said no, nothing was bought. "unsure": no clear answer,
 * so the name may have been bought; never refund on this alone.
 */
export type Placed = { kind: "ok"; orderId: string } | { kind: "refused"; code: string } | { kind: "unsure"; code: string };

async function call(path: string, body?: unknown): Promise<{ status: number; body: Record<string, unknown> }> {
  const token = process.env.VERCEL_API_TOKEN?.trim();
  if (!token) throw new Error("VERCEL_API_TOKEN is not set");
  const url = new URL(path.startsWith("http") ? path : `${API}${path}`);
  const team = process.env.VERCEL_TEAM_ID?.trim();
  if (team) url.searchParams.set("teamId", team);
  const res = await fetch(url, {
    method: body === undefined ? "GET" : "POST",
    headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
    signal: AbortSignal.timeout(20_000),
    cache: "no-store",
  });
  return { status: res.status, body: (await res.json().catch(() => ({}))) as Record<string, unknown> };
}

async function place(path: string, body: unknown): Promise<Placed> {
  try {
    const res = await call(path, body);
    const code = String((res.body.code ?? (res.body.error as { code?: string } | undefined)?.code) || res.status);
    if (res.status < 300 && typeof res.body.orderId === "string") return { kind: "ok", orderId: res.body.orderId };
    // 4xx means the request was turned down before anything was bought.
    return { kind: res.status >= 400 && res.status < 500 ? "refused" : "unsure", code };
  } catch (error) {
    return { kind: "unsure", code: error instanceof Error ? error.message.slice(0, 120) : "network" };
  }
}

/** Never renews by itself: we renew once the customer has paid for the next term. */
export const buyName = (domain: string, years: number, expectedPrice: number, contact: Contact) =>
  place(`/domains/${encodeURIComponent(domain)}/buy`, { autoRenew: false, years, expectedPrice, contactInformation: contact });

export const renewName = (domain: string, years: number, expectedPrice: number) => place(`/domains/${encodeURIComponent(domain)}/renew`, { years, expectedPrice });

/** How a placed order is doing; null when Vercel gives no clear answer. */
export async function orderState(orderId: string): Promise<"working" | "completed" | "failed" | null> {
  try {
    const { status, body } = await call(`/orders/${encodeURIComponent(orderId)}`);
    if (status >= 300) return null;
    return body.status === "completed" || body.status === "failed" ? body.status : "working";
  } catch {
    return null;
  }
}

/** Whether the name is on our Vercel account now; null when Vercel gives no clear answer. */
export async function onOurAccount(domain: string): Promise<boolean | null> {
  try {
    const { status } = await call(`https://api.vercel.com/v5/domains/${encodeURIComponent(domain)}`);
    return status < 300 ? true : status === 404 || status === 403 ? false : null;
  } catch {
    return null;
  }
}

/**
 * The code another provider needs to take the name over. "wait": registries
 * keep a new name where it is for 60 days.
 */
export async function transferCode(domain: string): Promise<{ code: string } | "wait" | null> {
  try {
    const { status, body } = await call(`/domains/${encodeURIComponent(domain)}/auth-code`);
    if (status < 300 && typeof body.authCode === "string" && body.authCode) return { code: body.authCode };
    return status === 409 ? "wait" : null;
  } catch {
    return null;
  }
}

/** What renewing costs us, for the shortest term. */
export async function renewalCost(domain: string): Promise<{ years: number; price: number } | null> {
  try {
    const { status, body } = await call(`/domains/${encodeURIComponent(domain)}/price`);
    const price = Number(body.renewalPrice);
    const years = Number(body.years);
    return status < 300 && price > 0 && years >= 1 ? { years, price } : null;
  } catch {
    return null;
  }
}

/** Rupees per dollar for pricing: the European Central Bank's rate, but never below our own. */
export async function dollarRate(): Promise<number> {
  try {
    const res = await fetch("https://api.frankfurter.dev/v1/latest?base=USD&symbols=INR", { signal: AbortSignal.timeout(4000), next: { revalidate: 43_200 } });
    const rate = Number(((await res.json()) as { rates?: { INR?: number } }).rates?.INR);
    // An absurd answer is ignored rather than shown to customers.
    if (res.ok && rate > USD_INR && rate < USD_INR * 1.5) return rate;
  } catch {
    // The fixed rate below.
  }
  return USD_INR;
}
