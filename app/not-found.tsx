import type { Metadata } from "next";
import Link from "next/link";
import { SITE_NAME } from "./site";

export const metadata: Metadata = {
  title: `Page not found | ${SITE_NAME}`,
  robots: { index: false, follow: true },
};

export default function NotFound() {
  return (
    <main className="nf">
      <h1>We couldn’t find that page.</h1>
      <p>It may have moved, or the address may be mistyped.</p>
      <Link href="/">Go to the homepage</Link>
    </main>
  );
}
