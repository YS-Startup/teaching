import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // A self-contained server in .next/standalone, used by `npm start` and the Docker image.
  output: "standalone",
  reactStrictMode: true,
  poweredByHeader: false,
  // Pi's packages load provider SDKs lazily and are plain Node ESM; they run from node_modules
  // in the standalone server instead of being bundled into the route.
  serverExternalPackages: ["@earendil-works/pi-ai", "@earendil-works/pi-agent-core"],
};

export default nextConfig;
