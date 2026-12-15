import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // A new id for every build, so the installed app can notice a new version and reload itself.
  env: { NEXT_PUBLIC_BUILD_ID: process.env.VERCEL_DEPLOYMENT_ID || String(Date.now()) },
  experimental: {
    agentFeedback: true,
    authInterrupts: true,
    serverActions: { bodySizeLimit: "50mb" }, // speaking audio/video recordings
  },
  serverExternalPackages: ["pdf-lib", "qrcode", "pg"],
  cacheComponents: true,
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
