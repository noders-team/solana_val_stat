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
  // The list has 4 columns: a spacer, the icon, the name, and a spacer. Each button uses them (a subgrid), so the
  // icons are in 1 column and the names in 1 column for all wallets, and the 2 equal spacers center that block.
  // data-start-icon:pl-5 makes the padding equal on both sides, so the block is in the exact center.
  return (
    <div className="grid w-full grid-cols-[1fr_auto_auto_1fr] gap-y-2">
      {installable.map((w) => (
        <Button
          key={w.adapter.name}
          variant="tertiary"
          className="col-span-4 grid grid-cols-subgrid text-left data-start-icon:pl-5 [&>[data-slot=button-icon]]:col-start-2 [&>:not([data-slot=button-icon])]:col-start-3"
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
