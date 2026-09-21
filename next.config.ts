import path from "node:path";
import type { NextConfig } from "next";

// Keep in sync with src/lib/networks.ts (NETWORK_LIST keys / DEFAULT_NETWORK).
// This file must stay self-contained: the production deploy bundle ships
// .next + configs only, without src/, so importing from src/ here crashes
// `next start` on the server.
const NETWORK_KEYS = ["mainnet", "testnet", "alpenglow"] as const;
const DEFAULT_NETWORK = "mainnet";
const networkPattern = NETWORK_KEYS.join("|");

const nextConfig: NextConfig = {
  serverExternalPackages: ["better-sqlite3"],
  // solana-pool-fit is a `file:../solana-pool-fit` dependency, symlinked in
  // node_modules from OUTSIDE this project's root (../solana-pool-fit).
  // Plain Node (and thus vitest/tsc) follows the symlink fine, but both
  // Next.js bundlers refuse to resolve files above their configured root:
  // `experimental.externalDir` is webpack's escape hatch, `turbopack.root`
  // is Turbopack's (this project runs Turbopack by default in dev/build).
  // Without both, any route importing src/lib/pools.ts 500s with "Module
  // not found: Can't resolve 'solana-pool-fit'".
  experimental: { externalDir: true },
  turbopack: { root: path.join(__dirname, "..") },
  async redirects() {
    return [
      // Each network has its own path; the root goes to the default network.
      { source: "/", destination: `/${DEFAULT_NETWORK}`, permanent: false },
      // Validator pages became network-scoped in v1.4.22. Keep links shared
      // before that working: /validator/<id>?network=<n> → /<n>/validator/<id>,
      // and without a valid network → the default network. Done here rather
      // than in a page so the response is a real 308 instead of a streamed
      // client-side redirect inside a 200.
      {
        source: "/validator/:identity",
        has: [{ type: "query", key: "network", value: `(?<network>${networkPattern})` }],
        destination: "/:network/validator/:identity",
        permanent: true,
      },
      {
        source: "/validator/:identity",
        destination: `/${DEFAULT_NETWORK}/validator/:identity`,
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
