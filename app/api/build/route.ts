import { after } from "next/server";
import { runStep, verify, type StepCall } from "@/lib/sites/build-job";
import { alertError } from "@/lib/monitoring/alert";

export const dynamic = "force-dynamic";
/** One build step: the AI call inside it stops itself at 265 seconds. */
export const maxDuration = 300;

/**
 * Runs one step of a site build in the background (see lib/sites/build-job).
 * Only our own server calls it, with a signature made from the app's secret.
 */
export async function POST(request: Request): Promise<Response> {
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return new Response(null, { status: 400 });
  }
  const call: StepCall = {
    userId: String(body.userId ?? ""),
    siteId: String(body.siteId ?? ""),
    jobId: String(body.jobId ?? ""),
    index: Number(body.index),
    attempt: Number(body.attempt),
  };
  if (!Number.isInteger(call.index) || !Number.isInteger(call.attempt) || !verify(call, body.sig)) {
    return new Response(null, { status: 403 });
  }
  // Answer at once; the step runs after the response, with the call's full time.
  after(() =>
    runStep(call).catch(async (error) => {
      console.error("Build step crashed:", error);
      await alertError("builds", error, `Build step crashed (site ${call.siteId})`);
    }),
  );
  return new Response(null, { status: 202 });
}
