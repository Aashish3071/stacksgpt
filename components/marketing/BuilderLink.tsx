import type { ComponentProps } from "react";

/**
 * A link from the public site into the builder. A plain link, not next/link:
 * the builder is on its own host (app.stacksgpt.com), so next/link's
 * prefetch and in-page navigation are blocked by the browser there.
 */
export function BuilderLink({ children, ...rest }: ComponentProps<"a">) {
  return <a {...rest}>{children}</a>;
}
