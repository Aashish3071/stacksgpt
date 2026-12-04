import Link from "next/link";

export default function NotFound() {
  return (
    <main className="nf">
      <h1>This page has moved on.</h1>
      <p>StacksGPT is being rebuilt from the ground up and is opening soon.</p>
      <Link href="/">Go to the homepage</Link>
    </main>
  );
}
