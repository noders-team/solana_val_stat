"use client";

import { useWallet } from "@solana/wallet-adapter-react";
import { Button } from "@/components/ui/ui-kit/components/button";

/** The installed and loadable wallets as a list of buttons. */
export default function WalletPicker({ onSelected }: { onSelected?: () => void }) {
  const { wallets, select } = useWallet();

  const seen = new Set<string>();
  const installable = wallets.filter((w) => {
    if (w.readyState !== "Installed" && w.readyState !== "Loadable") return false;
    if (seen.has(w.adapter.name)) return false;
    seen.add(w.adapter.name);
    return true;
  });

  if (installable.length === 0) {
    return (
      <div className="flex flex-col items-start gap-2">
        <p className="body-sm text-muted-foreground">No wallets detected.</p>
        <Button variant="text" asChild>
          <a href="https://phantom.app/" target="_blank" rel="noopener noreferrer">
            Install Phantom
          </a>
        </Button>
      </div>
    );
  }

  // w-full: the kit PopoverContent aligns its children to the start, so the list stretches itself.
  // Each wallet button then spans the popover, with its icon and name in the center.
  return (
    <div className="flex w-full flex-col gap-2">
      {installable.map((w) => (
        <Button
          key={w.adapter.name}
          variant="tertiary"
          className="w-full"
          startIcon={
            // A data URL icon, so next/image does not apply.
            // eslint-disable-next-line @next/next/no-img-element
            <img src={w.adapter.icon} alt="" className="size-5" />
          }
          onClick={() => {
            select(w.adapter.name);
            onSelected?.();
          }}
        >
          {w.adapter.name}
        </Button>
      ))}
    </div>
  );
}
