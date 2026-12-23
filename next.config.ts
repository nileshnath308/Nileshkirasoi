import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Include the canonical link and site verification in the initial HTML head.
  htmlLimitedBots: /.*/,
};

export default nextConfig;
