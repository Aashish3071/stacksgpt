"use client";

import { forwardRef, useMemo } from "react";
import type { Place } from "@/lib/places/types";
import type { SiteContent } from "@/lib/sites/content";
import { customDocument } from "@/lib/sites/custom";

/**
 * An AI-coded page in a sandbox, like Lovable's preview: its own document,
 * so its CSS cannot touch the editor, and real breakpoints at phone width.
 * The sandbox allows no scripts (the page has none: they are removed when
 * it is saved, and its content policy forbids them); same-origin lets the
 * editor read the page for click-to-comment.
 */

type Props = { place: Place; content: SiteContent; title: string; className?: string };

export const CodeFrame = forwardRef<HTMLIFrameElement, Props>(function CodeFrame({ place, content, title, className }, ref) {
  const doc = useMemo(() => customDocument(place, content), [place, content]);
  return (
    <iframe
      ref={ref}
      className={className}
      title={title}
      srcDoc={doc}
      sandbox="allow-same-origin allow-popups allow-popups-to-escape-sandbox"
      referrerPolicy="no-referrer"
    />
  );
});
