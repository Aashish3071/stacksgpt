"use client";

import NextLink, { useLinkStatus } from "next/link";
import type { ComponentProps } from "react";
import { createPortal } from "react-dom";
import { appPath } from "@/lib/app-host";
import { useI18n } from "./I18n";

/** A thin bar at the top of the window from the click until the new page shows. */
function Progress() {
  const { pending } = useLinkStatus();
  return pending ? createPortal(<span className="st-nav-progress" aria-hidden />, document.querySelector(".st") ?? document.body) : null;
}

/**
 * The Studio's link. Same as next/link, except that it answers a click at
 * once (the bar above) and goes straight to the page's address on the app
 * host instead of through a redirect (see appPath).
 */
export default function StudioLink({ href, children, ...rest }: ComponentProps<typeof NextLink>) {
  const { onAppHost } = useI18n();
  return (
    <NextLink href={typeof href === "string" ? appPath(href, onAppHost) : href} {...rest}>
      {children}
      <Progress />
    </NextLink>
  );
}
