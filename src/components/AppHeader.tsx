"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useNetwork } from "@/context/NetworkContext";
import NetworkSelector from "@/components/NetworkSelector";
import ThemeToggle from "@/components/ThemeToggle";
import { NETWORKS } from "@/lib/networks";

export default function AppHeader() {
  const headerRef = useRef<HTMLElement>(null);
  const pathname = usePathname();
  const { network } = useNetwork();
  const poolsActive = pathname.includes("/pools");
  const toolsActive = pathname.includes("/tools");
  const rpcSnapshotsActive = pathname.includes("/rpc-snapshots");

  useEffect(() => {
    const header = headerRef.current;
    if (!header) return;

    const updateHeight = () => {
      document.documentElement.style.setProperty("--app-header-height", `${header.offsetHeight}px`);
    };
    updateHeight();
    const observer = new ResizeObserver(updateHeight);
    observer.observe(header);
    return () => {
      observer.disconnect();
      document.documentElement.style.removeProperty("--app-header-height");
    };
  }, []);

  return (
    <header ref={headerRef} className="app-header">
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
