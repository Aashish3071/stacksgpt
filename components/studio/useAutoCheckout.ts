"use client";

import { useEffect, useRef } from "react";
import { withoutCheckout } from "@/lib/billing/intent";

/**
 * Opens the checkout once when the address asks for it (?checkout=1), then
 * drops checkout=1. The address is checked here as well as on the server:
 * going back to the plan page shows the page from Next's cache, whose props
 * still say "open", and the payment window would open again by itself.
 */
export function useAutoCheckout(open: (() => void) | null) {
  const opened = useRef(false);
  useEffect(() => {
    if (opened.current || !open) return;
    if (new URLSearchParams(window.location.search).get("checkout") !== "1") return;
    opened.current = true;
    window.history.replaceState(null, "", withoutCheckout());
    open();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}
