import { clientIp } from "@/lib/builder/guard";
import { errorResponse, readJson } from "@/lib/builder/http";
import { sourceFromCookie } from "@/lib/builder/events";
import { createPreview } from "@/lib/builder/previews";
import { BusinessTypeSchema } from "@/lib/builder/schema";

export const dynamic = "force-dynamic";
export const maxDuration = 120;

/**
 * POST { placeId, businessType? } → NDJSON stream of progress lines:
 *   {"step":"profile"} … {"step":"done"} then a final {"result":{...}}
 * or {"error":"..."}. Streaming keeps the "Writing your About section"
 * screen honest during the 20 to 40 seconds of generation.
 */
export async function POST(req: Request) {
  let body: Record<string, unknown>;
  try {
    body = await readJson(req);
  } catch (e) {
    return errorResponse(e);
  }
  const placeId = typeof body.placeId === "string" ? body.placeId : "";
  const type = body.businessType == null ? undefined : BusinessTypeSchema.safeParse(body.businessType);
  if (!placeId || (type && !type.success)) {
    return Response.json({ error: "Invalid request." }, { status: 400 });
  }
  const ip = clientIp(req);
  const source = sourceFromCookie(req.headers.get("cookie"));

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      const send = (obj: object) => controller.enqueue(encoder.encode(`${JSON.stringify(obj)}\n`));
      try {
        const result = await createPreview({
          placeId,
          businessType: type?.success ? type.data : undefined,
          ip,
          source,
          onStep: (step, detail) => send({ step, detail }),
        });
        send({ result });
      } catch (e) {
        const res = errorResponse(e);
        const data = (await res.json()) as { error: string };
        send({ error: data.error, status: res.status });
      } finally {
        controller.close();
      }
    },
  });
  return new Response(stream, {
    headers: { "content-type": "application/x-ndjson; charset=utf-8", "cache-control": "no-store" },
  });
}
