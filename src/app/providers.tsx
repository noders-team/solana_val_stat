"use client";

import { Suspense, type ReactNode } from "react";
import { NetworkProvider } from "@/context/NetworkContext";
import { SolanaWalletProvider } from "@/context/WalletContext";

export default function Providers({ children }: { children: ReactNode }) {
  // Client-side URL hooks (usePathname in NetworkProvider, wallet adapter
  // state) stay inside a Suspense boundary so static generation keeps working.
  return (
    <Suspense fallback={null}>
      <NetworkProvider>
        <SolanaWalletProvider>{children}</SolanaWalletProvider>
      </NetworkProvider>
    </Suspense>
  );
}
