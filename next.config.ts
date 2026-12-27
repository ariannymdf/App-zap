import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["sharp"],
  experimental: {
    proxyClientMaxBodySize: "20mb",
  },
};

export default nextConfig;
