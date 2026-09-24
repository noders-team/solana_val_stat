"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useNetwork } from "@/context/NetworkContext";
import NetworkSelector from "@/components/NetworkSelector";
import ThemeToggle from "@/components/ThemeToggle";
import { NETWORKS } from "@/lib/networks";

export default function AppHeader() {
  const pathname = usePathname();
  const { network } = useNetwork();
  const poolsActive = pathname.includes("/pools");
  const toolsActive = pathname.includes("/tools");
  const rpcSnapshotsActive = pathname.includes("/rpc-snapshots");

  return (
    <header className="app-header">
      <nav aria-label="Main navigation" className="app-navigation">
        <Link href={`/${network}`} aria-current={!poolsActive && !toolsActive && !rpcSnapshotsActive ? "page" : undefined}>Validators</Link>
        {NETWORKS[network].supportsPools && (
          <Link href={`/${network}/pools`} aria-current={poolsActive ? "page" : undefined}>Stake pools</Link>
        )}
        <Link href={`/${network}/tools`} aria-current={toolsActive ? "page" : undefined}>Validator Tools</Link>
        <Link href={`/${network}/rpc-snapshots`} aria-current={rpcSnapshotsActive ? "page" : undefined}>RPC &amp; Snapshots</Link>
      </nav>
      <NetworkSelector />
      <ThemeToggle />
    </header>
  );
}
