"use client";

import { useMemo, type ReactNode } from "react";
import {
  ConnectionProvider,
  WalletProvider,
} from "@solana/wallet-adapter-react";
import {
  PhantomWalletAdapter,
  SolflareWalletAdapter,
} from "@solana/wallet-adapter-wallets";
import { useNetwork } from "./NetworkContext";

const COMMITMENT_CONFIG = { commitment: "confirmed" as const };

// Connection requires an absolute URL; use origin on client, fallback for SSR/build
function getRpcEndpoint(network: string): string {
  const origin =
    typeof window !== "undefined"
      ? window.location.origin
      : "http://localhost:3000";
  return `${origin}/api/rpc?network=${network}`;
}

export function SolanaWalletProvider({ children }: { children: ReactNode }) {
  const { network } = useNetwork();
  // Route all RPC calls through our server-side proxy to avoid CORS 403 from public Solana RPCs
  const endpoint = getRpcEndpoint(network);

  const wallets = useMemo(
    () => [new PhantomWalletAdapter(), new SolflareWalletAdapter()],
    [],
  );

  return (
    <ConnectionProvider endpoint={endpoint} config={COMMITMENT_CONFIG}>
      <WalletProvider wallets={wallets} autoConnect>
        {children}
      </WalletProvider>
    </ConnectionProvider>
  );
}
