import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "DryRun — SEBI Grade A IT Phase 2",
    short_name: "DryRun",
    description: "Learn, practise and master the SEBI Grade A IT stream Phase 2 syllabus.",
    start_url: "/dashboard",
    scope: "/",
    display: "standalone",
    orientation: "any",
    background_color: "#0b0f17",
    theme_color: "#0b0f17",
    categories: ["education", "productivity"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/maskable-192.png", sizes: "192x192", type: "image/png", purpose: "maskable" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Today's plan", url: "/dashboard" },
      { name: "Doubts", url: "/doubts" },
      { name: "Syllabus", url: "/syllabus" },
    ],
  };
}
