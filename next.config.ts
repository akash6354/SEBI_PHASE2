import type { NextConfig } from "next";
import { withSerwist } from "@serwist/turbopack";

const nextConfig: NextConfig = {
  // Every page is per-user and dynamic; offline is handled by the Serwist service worker
  // and Dexie, so Cache Components are off (see docs/DECISIONS.md D-004).
  cacheComponents: false,
  output: "standalone",
  serverExternalPackages: ["postgres"],
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default withSerwist(nextConfig);
