import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  images: { unoptimized: true },
  webpack: (config) => {
    // node:sqlite is a Node 22 builtin; keep it external so webpack never bundles it.
    config.externals = [...(config.externals ?? []), "node:sqlite"];
    return config;
  },
};

export default nextConfig;
