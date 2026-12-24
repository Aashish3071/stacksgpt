// Proxy PostHog through /ingest, to the region in NEXT_PUBLIC_POSTHOG_HOST (us or eu).
const posthogApiHost = new URL(process.env.NEXT_PUBLIC_POSTHOG_HOST || "https://us.i.posthog.com").hostname;
const posthogAssetHost = posthogApiHost.replace(".i.posthog.com", "-assets.i.posthog.com");

/**
 * Security headers on every response: HTTPS only (see below), no MIME sniffing, no framing by other sites
 * (clickjacking), a short referrer, and no camera, microphone or location.
 */
const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
];

/**
 * HTTPS only. Our own hosts include their subdomains (published sites on
 * *.stacksgpt.com). An owner's own domain does not: their webmail or shop on
 * another subdomain is not ours, and may not have HTTPS.
 */
const ownHost = { type: "host", value: "(?:.+\\.)?stacksgpt\\.com" };
const hsts = (value) => [{ key: "Strict-Transport-Security", value }];

/** @type {import('next').NextConfig} */
const nextConfig = {
  poweredByHeader: false,
  reactStrictMode: true,
  // Document readers for chat attachments; loaded from node_modules, not bundled.
  serverExternalPackages: ["unpdf", "mammoth"],
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      { source: "/:path*", has: [ownHost], headers: hsts("max-age=63072000; includeSubDomains") },
      { source: "/:path*", missing: [ownHost], headers: hsts("max-age=63072000") },
    ];
  },
  async rewrites() {
    return [
      { source: "/ingest/static/:path*", destination: `https://${posthogAssetHost}/static/:path*` },
      { source: "/ingest/array/:path*", destination: `https://${posthogAssetHost}/array/:path*` },
      { source: "/ingest/:path*", destination: `https://${posthogApiHost}/:path*` },
    ];
  },
  // PostHog's API uses trailing-slash paths.
  skipTrailingSlashRedirect: true,
};

export default nextConfig;
