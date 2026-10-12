"use client";

import { Suspense, type ReactNode } from "react";
import { NetworkProvider } from "@/context/NetworkContext";
import { SolanaWalletProvider } from "@/context/WalletContext";
import { TooltipProvider } from "@/components/ui/ui-kit/components/tooltip";
import { Toaster } from "@/components/ui/ui-kit/components/toast";

export default function Providers({ children }: { children: ReactNode }) {
  // Client-side URL hooks (usePathname in NetworkProvider, wallet adapter
  // state) stay inside a Suspense boundary so static generation keeps working.
  return (
    <Suspense fallback={null}>
      <NetworkProvider>
        <SolanaWalletProvider>
          <TooltipProvider>
            {children}
            <Toaster />
          </TooltipProvider>
        </SolanaWalletProvider>
      </NetworkProvider>
    </Suspense>
  );
}
