import type { NextConfig } from "next";
import { NETWORK_LIST, DEFAULT_NETWORK } from "./src/lib/networks";

const networkPattern = NETWORK_LIST.map((n) => n.key).join("|");

const nextConfig: NextConfig = {
  serverExternalPackages: ["better-sqlite3"],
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
