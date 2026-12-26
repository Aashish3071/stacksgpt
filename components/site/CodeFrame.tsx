"use client";

import { forwardRef, useMemo } from "react";
import type { Place } from "@/lib/places/types";
import type { SiteContent } from "@/lib/sites/content";
import { customDocument } from "@/lib/sites/custom";
import type { PageKey } from "@/lib/sites/pages";

/**
 * An AI-coded page in a sandbox, like Lovable's preview: its own document,
 * so its CSS cannot touch the editor, and real breakpoints at phone width.
 * The page itself runs no scripts: they are removed when it is saved, and
 * its content policy (default-src 'none') blocks any script, inline handler
 * or javascript: link. The sandbox still allows scripts because Safari (and
 * so every browser on iPhone) will not run the editor's own click listeners
 * in a frame without allow-scripts (WebKit bug 218086), which broke
 * click-to-comment and the link handling there. Same-origin lets the editor
 * read the page. No popups: a link in the preview never opens a new tab.
 */

type Props = { place: Place; content: SiteContent; title: string; className?: string; page?: PageKey; /** The plan shows the floating WhatsApp button. */ whatsappButton?: boolean };

export const CodeFrame = forwardRef<HTMLIFrameElement, Props>(function CodeFrame({ place, content, title, className, page = "home", whatsappButton = false }, ref) {
  const doc = useMemo(() => customDocument(place, content, page, whatsappButton), [place, content, page, whatsappButton]);
  return (
    <iframe
      ref={ref}
      className={className}
      title={title}
      srcDoc={doc}
      sandbox="allow-same-origin allow-scripts"
      referrerPolicy="no-referrer"
    />
  );
});
