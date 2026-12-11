"use client";

import { useEffect } from "react";

/**
 * Counts one open of a business's directory page, for the owner's
 * "StacksGPT directory" card. Same daily totals as the site's own stats:
 * no cookies, nothing about the visitor is sent.
 */
export function DirectoryVisit({ slug }: { slug: string }) {
  useEffect(() => {
    const body = JSON.stringify({ s: slug, e: "dir_view" });
    if (!navigator.sendBeacon?.("/api/t", new Blob([body], { type: "application/json" }))) {
      void fetch("/api/t", { method: "POST", body, keepalive: true }).catch(() => {});
    }
  }, [slug]);
  return null;
}
