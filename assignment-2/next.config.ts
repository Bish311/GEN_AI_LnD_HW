import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Bundling it fails on `ws`, an optional peer that is not installed.
  serverExternalPackages: ["langsmith"],
  agentRules: false,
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
