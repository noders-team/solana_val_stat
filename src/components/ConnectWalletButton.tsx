"use client";

import { useState, useEffect, useCallback, type ComponentProps } from "react";
import Link from "next/link";
import { useWallet } from "@solana/wallet-adapter-react";
import { LAMPORTS_PER_SOL } from "@solana/web3.js";
import { useNetwork } from "@/context/NetworkContext";
import { useValidators } from "@/hooks/useValidators";
import { truncateKey } from "@/lib/ui-format";
import { Button } from "@/components/ui/ui-kit/components/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/ui-kit/components/popover";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/ui-kit/components/dropdown-menu";
import { AddressDisplay } from "@/components/ui/ui-kit/components/address-display";
import { toast } from "@/components/ui/ui-kit/components/toast";
import { cn } from "@/components/ui/ui-kit/lib/utils";
import ValidatorAvatar from "@/components/ValidatorAvatar";
import WalletPicker from "@/components/wallet/WalletPicker";

interface StakeAccountInfo {
  pubkey: string;
  lamports: number;
  votePubkey: string | null;
  status: "active" | "activating" | "deactivating" | "inactive";
}

const NODERS_NAME = "NODERS";

const STATUS_DOT: Record<StakeAccountInfo["status"], string> = {
  active: "bg-status-success",
  activating: "bg-status-warning",
  deactivating: "bg-status-no",
  inactive: "bg-neutral-500",
};

const STATUS_TEXT: Record<StakeAccountInfo["status"], string> = {
  active: "text-status-success",
  activating: "text-status-warning",
  deactivating: "text-status-no",
  inactive: "text-subtle-foreground",
};

/** One stake account row: the status dot, the validator name, the SOL amount, and the status text. */
export function StakeAccountRow({ account, name }: { account: StakeAccountInfo; name: string }) {
  return (
    <li className="flex items-center justify-between gap-2">
      <span className="flex min-w-0 items-center gap-2">
        <span aria-hidden="true" className={cn("size-1.5 shrink-0 rounded-full", STATUS_DOT[account.status])} />
        <span className="body-sm truncate text-foreground">{name}</span>
      </span>
      <span className="flex shrink-0 items-center gap-2">
        <span className="body-sm-medium text-foreground">{(account.lamports / LAMPORTS_PER_SOL).toFixed(2)} SOL</span>
        <span className={cn("caption uppercase", STATUS_TEXT[account.status])}>{account.status}</span>
      </span>
    </li>
  );
}

/** The connected trigger: the success dot as the button icon, the short address, and the balance (hidden on phones; the menu has it). */
export function WalletTrigger({ addr, balance, ...props }: { addr: string; balance: number | null } & Omit<ComponentProps<typeof Button>, "children" | "startIcon">) {
  return (
    <Button
      variant="tertiary"
      startIcon={<span className="size-2 rounded-full bg-status-success" />}
      {...props}
    >
      <span className="flex items-center gap-2">
        <span>{truncateKey(addr)}</span>
        {balance !== null && <span className="hidden text-subtle-foreground sm:inline">{balance.toFixed(4)} SOL</span>}
      </span>
    </Button>
  );
}

export default function ConnectWalletButton() {
  const { publicKey, disconnect, connected, connecting } = useWallet();
  const { network } = useNetwork();
  const { data } = useValidators(network, { enabled: connected });
  const validators = data?.validators;

  const [balance, setBalance] = useState<number | null>(null);
  const [stakeAccounts, setStakeAccounts] = useState<StakeAccountInfo[]>([]);
  const [menuOpen, setMenuOpen] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);

  // Fetch wallet data via server-side API (avoids CORS blocks on public RPCs)
  const fetchWalletData = useCallback(async () => {
    if (!publicKey) {
      setBalance(null);
      setStakeAccounts([]);
      return;
    }
    try {
      const res = await fetch(`/api/wallet?address=${publicKey.toBase58()}&network=${network}`);
      if (!res.ok) throw new Error("API error");
      const json = await res.json();
      setBalance(json.balance ?? null);
      setStakeAccounts(json.stakeAccounts ?? []);
    } catch {
      // keep previous values on error
    }
  }, [publicKey, network]);

  // Fetch on connect / network change + poll every 30s
  useEffect(() => {
    fetchWalletData();
    if (!publicKey) return;
    const interval = setInterval(fetchWalletData, 30_000);
    return () => clearInterval(interval);
  }, [publicKey, fetchWalletData]);

  // Also refresh when the menu opens
  useEffect(() => {
    if (connected && menuOpen) fetchWalletData();
  }, [connected, menuOpen, fetchWalletData]);

  if (!connected) {
    return (
      <Popover open={pickerOpen} onOpenChange={setPickerOpen}>
        <PopoverTrigger asChild>
          <Button variant="accent" loading={connecting} loadingLabel="Connecting…">
            Connect wallet
          </Button>
        </PopoverTrigger>
        <PopoverContent aria-label="Choose a wallet" className="w-64">
          <WalletPicker onSelected={() => setPickerOpen(false)} />
        </PopoverContent>
      </Popover>
    );
  }

  const addr = publicKey?.toBase58() ?? "";

  const getValidatorName = (votePubkey: string): string => {
    const v = validators?.find((val) => val.votePubkey === votePubkey);
    return v?.name || truncateKey(votePubkey, 6, 4);
  };

  const nodersValidator = validators?.find((v) => v.name && v.name.toUpperCase().includes(NODERS_NAME));
  const totalStaked = stakeAccounts.reduce((sum, s) => sum + s.lamports, 0) / LAMPORTS_PER_SOL;
  const stakingToNoders = nodersValidator ? stakeAccounts.some((s) => s.votePubkey === nodersValidator.votePubkey) : false;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(addr);
      toast.success("Address copied");
    } catch {
      toast.error("Could not copy the address");
    }
  };

  return (
    <DropdownMenu open={menuOpen} onOpenChange={setMenuOpen}>
      <DropdownMenuTrigger asChild>
        <WalletTrigger addr={addr} balance={balance} />
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-80 max-w-[calc(100vw-2rem)]">
        <DropdownMenuGroup>
          <DropdownMenuLabel>Wallet balance</DropdownMenuLabel>
          <div className="flex flex-col gap-1 px-3 pb-2">
            <div className="headline-5 text-foreground">{balance !== null ? `${balance.toFixed(4)} SOL` : "…"}</div>
            <AddressDisplay value={addr} truncate={false} />
          </div>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuGroup>
          <DropdownMenuLabel>
            Active stakes{stakeAccounts.length > 0 ? ` (${totalStaked.toFixed(2)} SOL total)` : ""}
          </DropdownMenuLabel>
          {stakeAccounts.length === 0 ? (
            <p className="body-sm px-3 pb-2 text-muted-foreground">No active stake accounts</p>
          ) : (
            <ul className="flex max-h-40 flex-col gap-1 overflow-y-auto px-3 pb-2">
              {stakeAccounts.map((s) => (
                <StakeAccountRow key={s.pubkey} account={s} name={s.votePubkey ? getValidatorName(s.votePubkey) : "No delegation"} />
              ))}
            </ul>
          )}
        </DropdownMenuGroup>
        {nodersValidator && !stakingToNoders && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuGroup>
              <DropdownMenuLabel>Recommended validator</DropdownMenuLabel>
              <div className="flex items-center gap-2 px-3 pb-1">
                <ValidatorAvatar url={nodersValidator.avatarUrl} name={nodersValidator.name || NODERS_NAME} size={28} />
                <div className="min-w-0">
                  <div className="body-sm-medium text-foreground">{nodersValidator.name}</div>
                  <div className="caption text-subtle-foreground">
                    {nodersValidator.commission}% comm.
                    {nodersValidator.estimatedAPY !== null && <> · {nodersValidator.estimatedAPY.toFixed(2)}% APY</>}
                  </div>
                </div>
              </div>
              <DropdownMenuItem asChild>
                <Link href={`/${network}/validator/${nodersValidator.nodePubkey}`}>Stake with NODERS</Link>
              </DropdownMenuItem>
            </DropdownMenuGroup>
          </>
        )}
        <DropdownMenuSeparator />
        <DropdownMenuGroup>
          <DropdownMenuItem onSelect={handleCopy}>Copy address</DropdownMenuItem>
          <DropdownMenuItem className="text-status-error" onSelect={() => disconnect()}>
            Disconnect
          </DropdownMenuItem>
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
