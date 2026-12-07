"use client";

import { useEffect } from "react";

/**
 * Counts one visit and taps on the call, WhatsApp, email and directions
 * links. No cookies, no storage, nothing about the visitor is sent.
 */
function kind(href: string): string | null {
  if (href.startsWith("tel:")) return "call";
  if (href.startsWith("mailto:")) return "email";
  if (href.startsWith("https://wa.me/")) return "whatsapp";
  if (href.startsWith("https://www.google.com/maps")) return "directions";
  return null;
}

export function SiteStats({ slug }: { slug: string }) {
  useEffect(() => {
    const send = (e: string) => {
      const body = JSON.stringify({ s: slug, e });
      if (!navigator.sendBeacon?.("/api/t", new Blob([body], { type: "application/json" }))) {
        void fetch("/api/t", { method: "POST", body, keepalive: true }).catch(() => {});
      }
    };
    send("view");
    const onClick = (ev: MouseEvent) => {
      const a = (ev.target as Element | null)?.closest?.("a[href]");
      const e = a ? kind(a.getAttribute("href") ?? "") : null;
      if (e) send(e);
    };
    document.addEventListener("click", onClick, { capture: true });
    return () => document.removeEventListener("click", onClick, { capture: true });
  }, [slug]);
  return null;
}
