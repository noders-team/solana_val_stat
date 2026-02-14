"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { useWallet, useConnection } from "@solana/wallet-adapter-react";
import { LAMPORTS_PER_SOL } from "@solana/web3.js";
import { useNetwork } from "@/context/NetworkContext";
import type { ValidatorData } from "@/lib/types";

interface StakeAccountInfo {
  pubkey: string;
  lamports: number;
  votePubkey: string | null;
  status: "active" | "activating" | "deactivating" | "inactive";
}

interface Props {
  validators?: ValidatorData[];
  onSelectValidator?: (votePubkey: string) => void;
}

const NODERS_NAME = "NODERS";

export default function ConnectWalletButton({ validators, onSelectValidator }: Props) {
  const { select, wallets, publicKey, disconnect, connected, connecting } =
    useWallet();
  const { connection } = useConnection();
  const { network } = useNetwork();

  const [balance, setBalance] = useState<number | null>(null);
  const [stakeAccounts, setStakeAccounts] = useState<StakeAccountInfo[]>([]);
  const [stakesLoading, setStakesLoading] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  // Close dropdown on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  // Fetch wallet data via server-side API (avoids CORS blocks on public RPCs)
  const fetchWalletData = useCallback(async () => {
    if (!publicKey) {
      setBalance(null);
      setStakeAccounts([]);
      return;
    }
    try {
      const res = await fetch(
        `/api/wallet?address=${publicKey.toBase58()}&network=${network}`,
      );
      if (!res.ok) throw new Error("API error");
      const data = await res.json();
      setBalance(data.balance ?? null);
      setStakeAccounts(data.stakeAccounts ?? []);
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

  // Also refresh when dropdown opens
  useEffect(() => {
    if (connected && dropdownOpen) {
      fetchWalletData();
    }
  }, [connected, dropdownOpen, fetchWalletData]);

  const addr = publicKey?.toBase58() ?? "";
  const truncated = addr ? `${addr.slice(0, 4)}...${addr.slice(-4)}` : "";

  const handleCopy = () => {
    navigator.clipboard.writeText(addr);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  // Helper: find validator name by vote pubkey
  const getValidatorName = (votePubkey: string): string => {
    const v = validators?.find((val) => val.votePubkey === votePubkey);
    return v?.name || `${votePubkey.slice(0, 6)}...${votePubkey.slice(-4)}`;
  };

  // Find NODERS validator
  const nodersValidator = validators?.find(
    (v) => v.name && v.name.toUpperCase().includes(NODERS_NAME),
  );

  // Total staked
  const totalStaked = stakeAccounts.reduce((sum, s) => sum + s.lamports, 0) / LAMPORTS_PER_SOL;

  // Check if already staking to NODERS
  const stakingToNoders = nodersValidator
    ? stakeAccounts.some((s) => s.votePubkey === nodersValidator.votePubkey)
    : false;

  const statusColors: Record<string, string> = {
    active: "text-[#14f195]",
    activating: "text-yellow-400",
    deactivating: "text-orange-400",
    inactive: "text-gray-500",
  };

  const statusDots: Record<string, string> = {
    active: "bg-[#14f195]",
    activating: "bg-yellow-400",
    deactivating: "bg-orange-400",
    inactive: "bg-gray-600",
  };

  // Not connected — show wallet picker
  if (!connected) {
    const seen = new Set<string>();
    const installable = wallets.filter((w) => {
      if (w.readyState !== "Installed" && w.readyState !== "Loadable") return false;
      if (seen.has(w.adapter.name)) return false;
      seen.add(w.adapter.name);
      return true;
    });

    return (
      <div className="relative" ref={ref}>
        <button
          onClick={() => setDropdownOpen((o) => !o)}
          disabled={connecting}
          className="px-4 py-2 text-sm bg-[#1a1f2e] border border-[#14f195]/40 rounded-lg text-[#14f195] hover:bg-[#14f195]/10 transition-colors disabled:opacity-50"
        >
          {connecting ? "Connecting..." : "Connect Wallet"}
        </button>

        {dropdownOpen && (
          <div className="absolute right-0 mt-2 w-56 bg-[#1a1f2e] border border-gray-700 rounded-xl shadow-xl z-50 overflow-hidden">
            {installable.length === 0 && (
              <div className="px-4 py-3 text-xs text-gray-500">
                No wallets found.{" "}
                <a
                  href="https://phantom.app"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#14f195] hover:underline"
                >
                  Install Phantom
                </a>
              </div>
            )}
            {installable.map((w) => (
              <button
                key={w.adapter.name}
                onClick={() => {
                  select(w.adapter.name);
                  setDropdownOpen(false);
                }}
                className="w-full flex items-center gap-3 px-4 py-3 text-sm text-gray-300 hover:bg-[#0d1117] transition-colors"
              >
                {w.adapter.icon && (
                  <img
                    src={w.adapter.icon}
                    alt={w.adapter.name}
                    className="w-5 h-5"
                  />
                )}
                {w.adapter.name}
              </button>
            ))}
          </div>
        )}
      </div>
    );
  }

  // Connected
  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setDropdownOpen((o) => !o)}
        className="flex items-center gap-2 px-3 py-2 text-sm bg-[#1a1f2e] border border-gray-700 rounded-lg hover:border-[#14f195]/50 transition-colors"
      >
        <span className="w-2 h-2 rounded-full bg-[#14f195]" />
        <span className="text-gray-300 font-mono text-xs">{truncated}</span>
        {balance !== null && (
          <span className="text-[#14f195] text-xs font-mono">
            {balance.toFixed(2)} SOL
          </span>
        )}
      </button>

      {dropdownOpen && (
        <div className="absolute right-0 mt-2 w-80 max-w-[calc(100vw-2rem)] bg-[#1a1f2e] border border-gray-700 rounded-xl shadow-xl z-50 overflow-hidden">
          {/* Balance section */}
          <div className="px-4 pt-4 pb-3 border-b border-gray-800">
            <div className="text-gray-500 text-[9px] uppercase tracking-wider mb-1">
              Wallet Balance
            </div>
            <div className="text-white text-lg font-mono font-semibold">
              {balance !== null ? `${balance.toFixed(4)} SOL` : "..."}
            </div>
            <div className="text-gray-600 text-[10px] font-mono mt-0.5 break-all">
              {addr}
            </div>
          </div>

          {/* Active Stakes */}
          <div className="px-4 py-3 border-b border-gray-800">
            <div className="text-gray-500 text-[9px] uppercase tracking-wider mb-2">
              Active Stakes {stakeAccounts.length > 0 && (
                <span className="text-gray-600">
                  ({totalStaked.toFixed(2)} SOL total)
                </span>
              )}
            </div>
            {stakesLoading ? (
              <div className="text-gray-600 text-xs py-1">Loading stakes...</div>
            ) : stakeAccounts.length === 0 ? (
              <div className="text-gray-600 text-xs py-1">No active stake accounts</div>
            ) : (
              <div className="space-y-1.5 max-h-40 overflow-y-auto">
                {stakeAccounts.map((s) => (
                  <div
                    key={s.pubkey}
                    className="flex items-center justify-between bg-[#0d1117] rounded-lg px-3 py-2 group"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${statusDots[s.status]}`} />
                      <span className="text-gray-300 text-xs truncate max-w-[100px] sm:max-w-[140px]">
                        {s.votePubkey ? getValidatorName(s.votePubkey) : "No delegation"}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 flex-shrink-0">
                      <span className="text-white text-xs font-mono">
                        {(s.lamports / LAMPORTS_PER_SOL).toFixed(2)}
                      </span>
                      <span className={`text-[9px] uppercase ${statusColors[s.status]}`}>
                        {s.status}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Recommended: NODERS */}
          {nodersValidator && !stakingToNoders && (
            <div className="px-4 py-3 border-b border-gray-800">
              <div className="text-gray-500 text-[9px] uppercase tracking-wider mb-2">
                Recommended Validator
              </div>
              <div
                className="bg-[#14f195]/5 border border-[#14f195]/20 rounded-lg px-3 py-2.5 cursor-pointer hover:bg-[#14f195]/10 transition-colors"
                onClick={() => {
                  onSelectValidator?.(nodersValidator.votePubkey);
                  setDropdownOpen(false);
                }}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    {nodersValidator.avatarUrl ? (
                      <img
                        src={nodersValidator.avatarUrl}
                        alt={nodersValidator.name || "NODERS"}
                        className="w-6 h-6 rounded-full bg-gray-800 object-cover"
                      />
                    ) : (
                      <div className="w-6 h-6 rounded-full bg-gradient-to-br from-[#14f195]/30 to-[#9945ff]/30 flex items-center justify-center text-[10px] text-[#14f195] font-bold">
                        N
                      </div>
                    )}
                    <div>
                      <div className="text-[#14f195] text-xs font-medium">
                        {nodersValidator.name}
                      </div>
                      <div className="text-gray-500 text-[10px]">
                        {nodersValidator.commission}% comm.
                        {nodersValidator.estimatedAPY !== null && (
                          <> · {nodersValidator.estimatedAPY.toFixed(2)}% APY</>
                        )}
                      </div>
                    </div>
                  </div>
                  <span className="text-[#14f195] text-[10px]">
                    Stake &#x2197;
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* Actions */}
          <div>
            <button
              onClick={handleCopy}
              className="w-full flex items-center gap-2 px-4 py-3 text-sm text-gray-300 hover:bg-[#0d1117] transition-colors"
            >
              {copied ? "Copied!" : "Copy Address"}
            </button>
            <button
              onClick={() => {
                disconnect();
                setDropdownOpen(false);
              }}
              className="w-full flex items-center gap-2 px-4 py-3 text-sm text-red-400 hover:bg-[#0d1117] transition-colors border-t border-gray-800"
            >
              Disconnect
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
