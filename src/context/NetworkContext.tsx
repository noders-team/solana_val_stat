"use client";

import { createContext, useContext, useCallback, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { switchNetworkPath } from "@/lib/network-path";
import { isValidNetwork, DEFAULT_NETWORK, type Network } from "@/lib/networks";

interface NetworkContextValue {
  network: Network;
  setNetwork: (n: Network) => void;
}

const NetworkContext = createContext<NetworkContextValue | null>(null);

// The active network is the first path segment, so every network has its own link:
// - dashboard:         /<network>                 (e.g. /alpenglow)
// - validators:        /<network>/validators
// - validator profile: /<network>/validator/<id>
// (The legacy /validator/<id>?network=<n> form is redirected in next.config.ts.)
function deriveNetwork(pathname: string | null): Network {
  const seg = pathname?.split("/")[1] ?? "";
  return isValidNetwork(seg) ? seg : DEFAULT_NETWORK;
}

export function NetworkProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();

  const network = deriveNetwork(pathname);

  const setNetwork = useCallback(
    (n: Network) => {
      router.push(switchNetworkPath(pathname, n));
    },
    [pathname, router],
  );

  return (
    <NetworkContext.Provider value={{ network, setNetwork }}>
      {children}
    </NetworkContext.Provider>
  );
}

export function useNetwork(): NetworkContextValue {
  const ctx = useContext(NetworkContext);
  if (!ctx) throw new Error("useNetwork must be used within NetworkProvider");
  return ctx;
}
