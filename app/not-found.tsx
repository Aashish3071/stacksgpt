import Link from "next/link";

export default function NotFound() {
  return (
    <div className="page notfound">
      <main>
        <p className="eyebrow">Page not found</p>
        <h1>This page has moved on.</h1>
        <p className="lead">StacksGPT is being rebuilt from the ground up and is launching soon.</p>
        <p>
          <Link href="/" className="home-link">
            Go to the homepage
          </Link>
        </p>
      </main>
    </div>
  );
}
