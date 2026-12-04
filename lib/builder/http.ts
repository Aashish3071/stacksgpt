import { NextResponse } from "next/server";
import { sameOrigin } from "@/lib/security";
import { GuardError } from "./guard";
import { PlacesError } from "./places";
import { ResolveError } from "./resolve-link";

const MAX_BODY = 10_000;

/** Same-origin check plus a small, bounded JSON body. */
export async function readJson(req: Request): Promise<Record<string, unknown>> {
  try {
    sameOrigin(req);
  } catch {
    throw new GuardError("Invalid request origin.", 403);
  }
  const text = await req.text();
  if (text.length > MAX_BODY) throw new GuardError("Request too large.", 413);
  try {
    const v = JSON.parse(text || "{}");
    if (!v || typeof v !== "object" || Array.isArray(v)) throw new Error();
    return v as Record<string, unknown>;
  } catch {
    throw new GuardError("Invalid JSON.", 400);
  }
}

export function errorResponse(e: unknown) {
  if (e instanceof GuardError || e instanceof PlacesError) {
    return NextResponse.json({ error: e.message }, { status: e.status });
  }
  if (e instanceof ResolveError) {
    return NextResponse.json({ error: e.message, code: e.code }, { status: 400 });
  }
  console.error("builder api error", e);
  return NextResponse.json({ error: "Something went wrong. Please try again." }, { status: 500 });
}
