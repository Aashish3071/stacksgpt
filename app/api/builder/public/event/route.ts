import { NextResponse } from "next/server";
import { clientIp, limit } from "@/lib/builder/guard";
import { errorResponse, readJson } from "@/lib/builder/http";
import { FUNNEL_EVENTS, recordEvent, sourceFromCookie, type FunnelEvent } from "@/lib/builder/events";

export const dynamic = "force-dynamic";

// Only events the browser legitimately observes; server-side events are recorded where they happen.
const CLIENT_EVENTS = new Set<FunnelEvent>(["sites_landing_view", "preview_viewed", "claim_started"]);

export async function POST(req: Request) {
  try {
    const body = await readJson(req);
    const event = body.event as FunnelEvent;
    if (!FUNNEL_EVENTS.includes(event) || !CLIENT_EVENTS.has(event)) {
      return NextResponse.json({ error: "Unknown event." }, { status: 400 });
    }
    await limit("event", clientIp(req), 30, 60_000);
    await recordEvent(event, sourceFromCookie(req.headers.get("cookie")));
    return NextResponse.json({ ok: true });
  } catch (e) {
    return errorResponse(e);
  }
}
