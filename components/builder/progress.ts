"use client";

import type { BusinessType } from "@/lib/builder/schema";

export type PreviewResult =
  | { status: "ok"; token: string; reused: boolean }
  | { status: "needs_type"; name: string }
  | { status: "closed"; name: string };

export const STEP_LABELS: Record<string, string> = {
  profile: "Reading your Google profile",
  design: "Choosing a design for your business",
  writing: "Writing your website copy",
  photos: "Adding your photos and reviews",
  done: "Done",
};

/** Calls the NDJSON preview endpoint, reporting each progress step. */
export async function requestPreview(
  placeId: string,
  businessType: BusinessType | undefined,
  onStep: (step: string) => void,
): Promise<PreviewResult> {
  const res = await fetch("/api/builder/previews", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ placeId, businessType }),
  });
  if (!res.ok || !res.body) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error || "Something went wrong. Please try again.");
  }
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    let nl: number;
    while ((nl = buffer.indexOf("\n")) >= 0) {
      const line = buffer.slice(0, nl).trim();
      buffer = buffer.slice(nl + 1);
      if (!line) continue;
      const msg = JSON.parse(line);
      if (msg.step) onStep(msg.step);
      if (msg.error) throw new Error(msg.error);
      if (msg.result) return msg.result as PreviewResult;
    }
  }
  throw new Error("The connection was interrupted. Please try again.");
}
