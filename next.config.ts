import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["better-sqlite3"],
  async redirects() {
    // Each network has its own path; the root goes to the default network.
    return [{ source: "/", destination: "/mainnet", permanent: false }];
  },
};

export default nextConfig;
