"use client";

import { createContext, useContext, useCallback, type ReactNode } from "react";
import { usePathname, useSearchParams, useRouter } from "next/navigation";
import { isValidNetwork, type Network } from "@/lib/networks";

interface NetworkContextValue {
  network: Network;
  setNetwork: (n: Network) => void;
}

const NetworkContext = createContext<NetworkContextValue | null>(null);

const DEFAULT_NETWORK: Network = "mainnet";

// The active network is derived from the URL so every network has its own link:
// - dashboard:        /<network>           (e.g. /alpenglow)
// - validator detail: /validator/<id>?network=<network>
function deriveNetwork(
  pathname: string | null,
  searchParams: URLSearchParams,
): Network {
  if (pathname?.startsWith("/validator")) {
    const q = searchParams.get("network");
    return isValidNetwork(q) ? q : DEFAULT_NETWORK;
  }
  const seg = pathname?.split("/")[1] ?? "";
  return isValidNetwork(seg) ? seg : DEFAULT_NETWORK;
}

export function NetworkProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const router = useRouter();

  const network = deriveNetwork(pathname, searchParams);

  const setNetwork = useCallback(
    (n: Network) => {
      // On a validator page keep the validator and swap the network query;
      // otherwise navigate to that network's dashboard path.
      if (pathname?.startsWith("/validator")) {
        router.push(`${pathname}?network=${n}`);
      } else {
        router.push(`/${n}`);
      }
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
