import { NextResponse } from "next/server";
import { paddle, priceMap } from "@/lib/billing/config";
import { planUpdate, verifySignature, type SubscriptionData } from "@/lib/billing/events";
import { callerIp, paddleIps } from "@/lib/billing/ips";
import { applyPlanUpdate } from "@/lib/sites/store";
import { alertError } from "@/lib/monitoring/alert";

export const dynamic = "force-dynamic";

/**
 * Paddle notification destination. Subscribe it to subscription.created,
 * subscription.updated, subscription.canceled, subscription.paused,
 * subscription.resumed, subscription.past_due and subscription.activated.
 * Paddle retries anything that is not a 2xx, so only real failures return 5xx.
 */
export async function POST(request: Request) {
  if (!paddle.webhookSecret) return NextResponse.json({ error: "not configured" }, { status: 503 });
  // Only Paddle's own servers may call this (their list comes from Paddle's /ips endpoint).
  const allowed = await paddleIps();
  const ip = callerIp(request.headers);
  if (allowed && (!ip || !allowed.has(ip))) {
    console.warn(`Paddle webhook from ${ip ?? "unknown"} rejected: not a Paddle address.`);
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }
  const raw = await request.text();
  if (!verifySignature(request.headers.get("paddle-signature"), raw, paddle.webhookSecret)) {
    return NextResponse.json({ error: "bad signature" }, { status: 401 });
  }
  let event: { event_id?: string; event_type?: string; occurred_at?: string; data?: SubscriptionData };
  try {
    event = JSON.parse(raw);
  } catch {
    return NextResponse.json({ error: "bad json" }, { status: 400 });
  }
  if (!event.event_type?.startsWith("subscription.") || !event.data?.id) return NextResponse.json({ ok: true, ignored: true });

  const update = planUpdate(event.data, priceMap());
  if (!update) {
    console.warn(`Paddle ${event.event_type} ${event.data.id}: unknown price or status (${event.data.status}), ignored.`);
    return NextResponse.json({ ok: true, ignored: true });
  }
  try {
    const found = await applyPlanUpdate(update, new Date(event.occurred_at ?? Date.now()));
    if (!found) console.warn(`Paddle ${event.event_type} ${event.data.id}: no site ${update.siteId ?? "(no siteId)"}.`);
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error(`Paddle ${event.event_type} ${event.event_id} failed`, error);
    await alertError("payments", error, `Paddle ${event.event_type} ${event.event_id}`);
    return NextResponse.json({ error: "failed" }, { status: 500 });
  }
}
