import { slugProblem } from "@/lib/sites/address";
import { isBot, recordEvent, STAT_EVENTS, type StatEvent } from "@/lib/sites/stats";

export const dynamic = "force-dynamic";

/**
 * Counts a visit or a button tap on a published site. Sent with
 * navigator.sendBeacon from the site itself. Stores only a daily total.
 */
export async function POST(req: Request) {
  if (isBot(req.headers.get("user-agent"))) return new Response(null, { status: 204 });
  let body: { s?: unknown; e?: unknown };
  try {
    body = JSON.parse((await req.text()).slice(0, 500));
  } catch {
    return new Response(null, { status: 400 });
  }
  const slug = typeof body.s === "string" ? body.s : "";
  const event = body.e as StatEvent;
  if (slugProblem(slug) || !STAT_EVENTS.includes(event)) return new Response(null, { status: 400 });
  await recordEvent(slug, event);
  return new Response(null, { status: 204 });
}
