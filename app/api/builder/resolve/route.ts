import { NextResponse } from "next/server";
import { clientIp, GuardError, limitLookup, verifyHuman } from "@/lib/builder/guard";
import { errorResponse, readJson } from "@/lib/builder/http";
import { recordEvent, sourceFromCookie } from "@/lib/builder/events";
import { getDetails, searchText, type PlaceCandidate } from "@/lib/builder/places";
import { detectBusinessType } from "@/lib/builder/presets";
import { resolveInput } from "@/lib/builder/resolve-link";

export const dynamic = "force-dynamic";

/** POST { input, turnstileToken } → up to 3 candidate businesses to confirm. */
export async function POST(req: Request) {
  try {
    const body = await readJson(req);
    const input = typeof body.input === "string" ? body.input.slice(0, 2000) : "";
    const ip = clientIp(req);
    await limitLookup(ip);
    await verifyHuman(typeof body.turnstileToken === "string" ? body.turnstileToken : undefined, ip);
    const source = sourceFromCookie(req.headers.get("cookie"));
    await recordEvent("link_submitted", source);

    const query = await resolveInput(input);
    let candidates: PlaceCandidate[];
    if (query.kind === "placeId") {
      const d = await getDetails(query.placeId);
      candidates = [
        {
          placeId: d.placeId,
          name: d.name,
          address: d.address,
          primaryType: d.primaryType,
          typeLabel: d.typeLabel,
          rating: d.rating,
          ratingCount: d.ratingCount,
          businessStatus: d.businessStatus,
        },
      ];
    } else {
      candidates = await searchText(query.text, query.bias);
    }
    candidates = candidates.filter((c) => c.placeId && c.name);
    if (!candidates.length) {
      throw new GuardError("We couldn't find that business on Google. Try typing its name and city.", 404);
    }
    await recordEvent("link_resolved", source);
    return NextResponse.json({
      candidates: candidates.map((c) => ({
        ...c,
        detectedType: detectBusinessType(c.primaryType),
        closed: c.businessStatus === "CLOSED_PERMANENTLY",
      })),
    });
  } catch (e) {
    return errorResponse(e);
  }
}
