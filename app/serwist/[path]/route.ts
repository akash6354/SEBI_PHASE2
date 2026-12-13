import { createSerwistRoute } from "@serwist/turbopack";

const revision = process.env.BUILD_ID ?? String(Date.now());

export const { dynamic, dynamicParams, revalidate, generateStaticParams, GET } = createSerwistRoute({
  additionalPrecacheEntries: [{ url: "/offline", revision }, { url: "/offline-packs", revision }],
  swSrc: "app/sw.ts",
  useNativeEsbuild: true,
});
