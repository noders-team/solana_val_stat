"use client";

import type { ReactNode } from "react";
import { NetworkProvider } from "@/context/NetworkContext";
import { SolanaWalletProvider } from "@/context/WalletContext";

export default function Providers({ children }: { children: ReactNode }) {
  return (
    <NetworkProvider>
      <SolanaWalletProvider>{children}</SolanaWalletProvider>
    </NetworkProvider>
  );
}
