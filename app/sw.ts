/// <reference lib="webworker" />
import { defaultCache } from "@serwist/turbopack/worker";
import type { PrecacheEntry, SerwistGlobalConfig } from "serwist";
import { Serwist, NetworkFirst, CacheFirst, ExpirationPlugin } from "serwist";

declare global {
  interface WorkerGlobalScope extends SerwistGlobalConfig {
    __SW_MANIFEST: (PrecacheEntry | string)[] | undefined;
  }
}
declare const self: ServiceWorkerGlobalScope;

const serwist = new Serwist({
  precacheEntries: self.__SW_MANIFEST,
  skipWaiting: true,
  clientsClaim: true,
  navigationPreload: true,
  runtimeCaching: [
    // Lessons and topic pages: network first, fall back to the last copy offline.
    {
      matcher: ({ url, request }) => request.mode === "navigate" && /^\/(topic|syllabus|revision|dashboard|doubts|weak)/.test(url.pathname),
      handler: new NetworkFirst({ cacheName: "pages-lessons", networkTimeoutSeconds: 4, plugins: [new ExpirationPlugin({ maxEntries: 400 })] }),
    },
    // Read-only content APIs (question packs are also stored in IndexedDB).
    {
      matcher: ({ url, request }) => request.method === "GET" && url.pathname.startsWith("/api/content/"),
      handler: new NetworkFirst({ cacheName: "content-api", networkTimeoutSeconds: 4, plugins: [new ExpirationPlugin({ maxEntries: 1000 })] }),
    },
    {
      matcher: ({ url }) => url.pathname.startsWith("/icons/"),
      handler: new CacheFirst({ cacheName: "icons" }),
    },
    ...defaultCache,
  ],
  fallbacks: {
    entries: [{ url: "/offline", matcher: ({ request }) => request.destination === "document" }],
  },
});

serwist.addEventListeners();
