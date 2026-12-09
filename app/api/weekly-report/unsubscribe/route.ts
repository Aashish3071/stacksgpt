import { NextResponse } from "next/server";
import { stopWeeklyReport, verifyUnsubscribe } from "@/lib/visibility/weekly";

export const dynamic = "force-dynamic";

function page(title: string, text: string, status = 200) {
  return new NextResponse(
    `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${title}</title></head><body style="font-family:-apple-system,Segoe UI,Roboto,sans-serif;max-width:480px;margin:80px auto;padding:0 20px;color:#262238"><h1 style="font-size:22px">${title}</h1><p style="line-height:1.5">${text}</p></body></html>`,
    { status, headers: { "content-type": "text/html; charset=utf-8" } },
  );
}

async function stop(request: Request) {
  const url = new URL(request.url);
  const site = url.searchParams.get("site") ?? "";
  const sig = url.searchParams.get("sig") ?? "";
  if (!site || !verifyUnsubscribe(site, sig)) return null;
  return stopWeeklyReport(site);
}

/** The "stop these emails" link in the weekly report. */
export async function GET(request: Request) {
  const ok = await stop(request);
  if (ok === null) return page("Link not valid", "This link is not valid. You can switch the weekly email off in your Studio, on the AI visibility page.", 400);
  return page("Weekly emails stopped", "You will not get the weekly report for this website any more. You can switch it back on in your Studio, on the AI visibility page.");
}

/** One-click unsubscribe from mail apps (RFC 8058). */
export async function POST(request: Request) {
  const ok = await stop(request);
  return new NextResponse(null, { status: ok === null ? 400 : 200 });
}
