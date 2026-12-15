import type { MetadataRoute } from "next";

/** Makes the academy installable as an app ("Add to Home Screen") on Android, iPhone and desktop. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "English Master Academy",
    short_name: "EMA English",
    description: "Free English from zero to IELTS & PTE – lessons, exams, reports and certificates.",
    start_url: "/dashboard",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#f7f8fb",
    theme_color: "#1e3a8a",
    categories: ["education"],
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" },
      { src: "/app-icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/app-icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
