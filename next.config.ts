import type { NextConfig } from "next";
import { securityHeaders } from "./config/security-headers";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  reactStrictMode: true,
  env: {
    NEXT_PUBLIC_BUILD_YEAR: String(new Date().getFullYear()),
  },
  images: {
    formats: ["image/avif", "image/webp"],
    remotePatterns: [{ protocol: "https", hostname: "*.supabase.co", pathname: "/storage/v1/object/public/**" }],
  },
  experimental: {
    optimizePackageImports: ["three", "@react-three/drei", "motion"],
  },
  /** One public address: search engines treat www as a separate copy of the site unless it redirects. */
  async redirects() {
    return [
      {
        source: "/:path*",
        has: [{ type: "host", value: "www.prixamedia.digital" }],
        destination: "https://prixamedia.digital/:path*",
        permanent: true,
      },
    ];
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders() }];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
