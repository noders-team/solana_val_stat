"use client";

import Image from "next/image";
import Link from "next/link";
import { useNetwork } from "@/context/NetworkContext";
import { NETWORKS } from "@/lib/networks";

export default function AppFooter() {
  const { network } = useNetwork();

  return (
    <footer className="app-footer">
      <div className="app-footer-inner">
        <div className="app-footer-main">
          <div className="app-footer-intro">
            <div className="app-footer-identity">
              <Image src="/noders-logo.png" alt="NODERS" width={42} height={42} />
              <span>SolStat</span>
            </div>
            <p>Validator performance, stake-pool criteria and operator resources for the Solana network.</p>
          </div>

          <nav aria-label="Footer navigation" className="app-footer-links">
            <h2>Explore</h2>
            <Link href={`/${network}`}>Validators</Link>
            {NETWORKS[network].supportsPools && <Link href={`/${network}/pools`}>Stake pools</Link>}
            <Link href={`/${network}/tools`}>Validator Tools</Link>
            <Link href={`/${network}/rpc-snapshots`}>RPC &amp; Snapshots</Link>
          </nav>

          <div className="app-footer-links">
            <h2>Resources</h2>
            <a href="https://noders.team" target="_blank" rel="noopener noreferrer">NODERS</a>
            <a href="https://github.com/noders-team/solana_val_stat" target="_blank" rel="noopener noreferrer">Source code</a>
            <a href="https://solana.com/docs" target="_blank" rel="noopener noreferrer">Solana documentation</a>
          </div>
        </div>

        <div className="app-footer-bottom">
          <span>© {new Date().getFullYear()} NODERS LLC</span>
          <span>Network metrics from Solana RPC · Pool criteria from published sources</span>
        </div>
      </div>
    </footer>
  );
}
