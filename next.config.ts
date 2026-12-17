import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  ...(process.env.MMM_E2E_NEXT_DIR === ".next/e2e"
    ? { distDir: ".next/e2e" }
    : {}),
  cacheComponents: true,
  transpilePackages: ["mongodb"],
  partialPrefetching: true,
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
