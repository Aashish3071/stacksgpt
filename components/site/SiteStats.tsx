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

/**
 * What a tap was on, from the event's composed path. Not ev.target: AI-coded
 * pages live in a shadow root, and outside it the target is only its host.
 */
export function tappedKind(path: EventTarget[]): string | null {
  const link = path.find((n) => (n as Element).localName === "a" && (n as Element).hasAttribute("href")) as Element | undefined;
  return link ? kind(link.getAttribute("href") ?? "") : null;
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
      const e = tappedKind(ev.composedPath());
      if (e) send(e);
    };
    document.addEventListener("click", onClick, { capture: true });
    return () => document.removeEventListener("click", onClick, { capture: true });
  }, [slug]);
  return null;
}
