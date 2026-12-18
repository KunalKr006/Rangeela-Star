import type { NextConfig } from "next";

const remotePatterns: NonNullable<NextConfig["images"]>["remotePatterns"] = [
  {
    protocol: "https",
    hostname: "**.r2.dev",
  },
];

const r2PublicUrl = process.env.R2_PUBLIC_URL?.trim();
if (r2PublicUrl) {
  try {
    const parsed = new URL(r2PublicUrl);
    const protocol = parsed.protocol === "http:" ? "http" : "https";
    if (!parsed.hostname.endsWith(".r2.dev")) {
      remotePatterns.push({
        protocol,
        hostname: parsed.hostname,
      });
    }
  } catch {
    // Ignore malformed R2_PUBLIC_URL during config evaluation; runtime R2 helpers validate it.
  }
}

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  images: {
    remotePatterns,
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
