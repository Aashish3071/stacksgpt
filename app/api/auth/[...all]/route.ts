import { toNextJsHandler } from "better-auth/next-js";
import { getAuth } from "@/lib/auth";

export const dynamic = "force-dynamic";

/**
 * Guest accounts are started only by the server (lib/auth.ts
 * ownerOrNewGuest), after the guest limits. The anonymous plugin's own
 * endpoint is also listed in disabledPaths; this catches any spelling of it.
 */
function guestEndpoint(request: Request): boolean {
  const path = new URL(request.url).pathname;
  try {
    return /anonymous/i.test(decodeURIComponent(path));
  } catch {
    return /anonymous/i.test(path);
  }
}

const notFound = () => new Response("Not Found", { status: 404 });

export async function GET(request: Request) {
  if (guestEndpoint(request)) return notFound();
  return toNextJsHandler(getAuth()).GET(request);
}

export async function POST(request: Request) {
  if (guestEndpoint(request)) return notFound();
  return toNextJsHandler(getAuth()).POST(request);
}
