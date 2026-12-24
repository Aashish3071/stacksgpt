import "server-only";
import { razorpay, razorpayApiBase } from "./config";

export type RazorpayOrder = { id: string; amount: number; currency: string; status: string; receipt?: string | null };

export class RazorpayError extends Error {
  /** 401 when Razorpay refused our keys, 500 for anything else. */
  readonly auth: boolean;
  constructor(message: string, auth: boolean) {
    super(message);
    this.auth = auth;
  }
}

async function call<T>(method: string, path: string, body?: unknown): Promise<T> {
  if (!razorpay.keyId || !razorpay.keySecret) throw new RazorpayError("RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET are not set.", true);
  const auth = Buffer.from(`${razorpay.keyId}:${razorpay.keySecret}`, "utf8").toString("base64");
  const res = await fetch(`${razorpayApiBase}${path}`, {
    method,
    headers: { authorization: `Basic ${auth}`, "content-type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
    cache: "no-store",
    signal: AbortSignal.timeout(15_000),
  });
  const json = (await res.json().catch(() => null)) as (T & { error?: { description?: string; code?: string } }) | null;
  if (!res.ok || !json) {
    throw new RazorpayError(`Razorpay ${method} ${path} failed (${res.status}): ${json?.error?.description ?? ""}`.slice(0, 300), res.status === 401);
  }
  return json;
}

/** Creates the order the checkout is opened with. `notes` come back on the payment and the webhook. */
export async function createOrder(input: { amount: number; receipt: string; notes: Record<string, string> }): Promise<RazorpayOrder> {
  return call<RazorpayOrder>("POST", "/orders", {
    amount: input.amount,
    currency: "INR",
    receipt: input.receipt,
    notes: input.notes,
    payment_capture: 1,
  });
}


/** Gives the whole payment back. A payment already given back counts as done. */
export async function refundPayment(paymentId: string, amount: number): Promise<void> {
  try {
    await call("POST", `/payments/${encodeURIComponent(paymentId)}/refund`, { amount });
  } catch (error) {
    if (error instanceof RazorpayError && /fully refunded/i.test(error.message)) return;
    throw error;
  }
}
