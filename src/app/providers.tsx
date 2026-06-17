"use client";

import { Suspense, type ReactNode } from "react";
import { NetworkProvider } from "@/context/NetworkContext";
import { SolanaWalletProvider } from "@/context/WalletContext";

export default function Providers({ children }: { children: ReactNode }) {
  // NetworkProvider reads the URL via useSearchParams(), which must be inside a
  // Suspense boundary to keep static generation working.
  return (
    <Suspense fallback={null}>
      <NetworkProvider>
        <SolanaWalletProvider>{children}</SolanaWalletProvider>
      </NetworkProvider>
    </Suspense>
  );
}
