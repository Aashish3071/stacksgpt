/** @type {import('next').NextConfig} */
const nextConfig = {
  poweredByHeader: false,
  reactStrictMode: true,
  // Document readers for chat attachments; loaded from node_modules, not bundled.
  serverExternalPackages: ["unpdf", "mammoth"],
};

export default nextConfig;
