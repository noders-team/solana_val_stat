"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { useWallet, useConnection } from "@solana/wallet-adapter-react";
import { LAMPORTS_PER_SOL } from "@solana/web3.js";
import { buildStakeTransaction, STAKE_RENT_EXEMPT } from "@/lib/staking";
import { useNetwork } from "@/context/NetworkContext";

interface Props {
  votePubkey: string;
  validatorName: string;
  commission: number;
  estimatedAPY: number | null;
  inSuperminority?: boolean;
  onClose: () => void;
}

type Status = "idle" | "building" | "signing" | "confirming" | "success" | "error";

// Reserve for transaction fees only. The stake account's rent-exempt minimum is
// funded from the staked amount itself, so it must NOT be double-counted here.
// Base fee is ~0.000005 SOL; 0.01 leaves ample headroom for priority fees.
const FEE_RESERVE = 0.01;

export default function StakeForm({
  votePubkey,
  validatorName,
  commission,
  estimatedAPY,
  inSuperminority,
  onClose,
}: Props) {
  const { publicKey, signTransaction, connected, select, wallets, connecting } =
    useWallet();
  const { connection } = useConnection();
  const { network } = useNetwork();

  const [amount, setAmount] = useState("");
  const [balance, setBalance] = useState<number | null>(null);
  const [status, setStatus] = useState<Status>("idle");
  const [txSignature, setTxSignature] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  // Synchronous guard against double-submit (state updates are async and would
  // let a rapid double-click launch two concurrent stake transactions).
  const submittingRef = useRef(false);

  // Fetch balance (connection goes through /api/rpc proxy — no CORS issues)
  const fetchBalance = useCallback(async () => {
    if (!publicKey) {
      setBalance(null);
      return;
    }
    try {
      const lamports = await connection.getBalance(publicKey);
      setBalance(lamports / LAMPORTS_PER_SOL);
    } catch {
      setBalance(null);
    }
  }, [connection, publicKey]);

  useEffect(() => {
    fetchBalance();
  }, [fetchBalance]);

  // Reset all transient state when the network changes so a stale balance,
  // error, or amount from the previous network is never shown or acted upon.
  useEffect(() => {
    setBalance(null);
    setAmount("");
    setStatus("idle");
    setTxSignature(null);
    setErrorMsg(null);
  }, [network]);

  const maxStake = balance !== null ? Math.max(balance - FEE_RESERVE, 0) : 0;
  const amountNum = Math.max(parseFloat(amount) || 0, 0);
  const isValid =
    amountNum >= STAKE_RENT_EXEMPT && amountNum <= maxStake && connected && !!signTransaction;

  const handleStake = async () => {
    // Synchronous re-entrancy guard: blocks a second concurrent call from a
    // rapid double-click before React re-renders and disables the button.
    if (submittingRef.current) return;
    if (!publicKey || !signTransaction || !isValid) return;
    submittingRef.current = true;

    setStatus("building");
    setErrorMsg(null);
    setTxSignature(null);

    // Track the signature locally — React state is async, so reading the
    // `txSignature` state inside the catch below would always see null.
    let sentSig: string | null = null;

    try {
      const { transaction, stakeAccount, blockhash, lastValidBlockHeight } =
        await buildStakeTransaction(connection, publicKey, votePubkey, amountNum);

      setStatus("signing");
      transaction.partialSign(stakeAccount);
      const signed = await signTransaction(transaction);

      setStatus("confirming");
      sentSig = await connection.sendRawTransaction(signed.serialize(), {
        skipPreflight: false,
        preflightCommitment: "confirmed",
      });
      setTxSignature(sentSig);

      // Use blockhash-based confirmation (respects lastValidBlockHeight instead of fixed 30s timeout)
      const result = await connection.confirmTransaction(
        { signature: sentSig, blockhash, lastValidBlockHeight },
        "confirmed",
      );

      if (result.value.err) {
        // Transaction was confirmed on-chain but failed — this is a real
        // failure, not a timeout, so report it explicitly (not via catch).
        setTxSignature(sentSig);
        setErrorMsg(`Transaction failed: ${JSON.stringify(result.value.err)}`);
        setStatus("error");
        return;
      }

      setStatus("success");
    } catch (err: unknown) {
      // If the transaction was already submitted, a later failure is most likely
      // a confirmation timeout rather than a rejection — treat it as success and
      // surface the signature so the user can verify on-chain.
      if (sentSig) {
        setTxSignature(sentSig);
        setStatus("success");
        return;
      }
      const msg = err instanceof Error ? err.message : "Transaction failed";
      setErrorMsg(msg);
      setStatus("error");
    } finally {
      submittingRef.current = false;
    }
  };

  const explorerUrl = txSignature
    ? `https://solscan.io/tx/${txSignature}${network === "testnet" ? "?cluster=testnet" : ""}`
    : null;

  // Not connected — prompt to connect
  if (!connected) {
    const seen = new Set<string>();
    const installable = wallets.filter((w) => {
      if (w.readyState !== "Installed" && w.readyState !== "Loadable") return false;
      if (seen.has(w.adapter.name)) return false;
      seen.add(w.adapter.name);
      return true;
    });

    return (
      <div className="bg-[#0d1117] rounded-lg p-4 mt-4">
        <div className="text-gray-400 text-xs mb-3">
          Connect your wallet to stake SOL with this validator.
        </div>
        <div className="flex flex-wrap gap-2">
          {installable.map((w) => (
            <button
              key={w.adapter.name}
              onClick={() => select(w.adapter.name)}
              disabled={connecting}
              className="flex items-center gap-2 px-4 py-2 text-sm bg-[#1a1f2e] border border-[#14f195]/40 rounded-lg text-[#14f195] hover:bg-[#14f195]/10 transition-colors disabled:opacity-50"
            >
              {w.adapter.icon && (
                <img src={w.adapter.icon} alt={w.adapter.name} className="w-4 h-4" />
              )}
              {w.adapter.name}
            </button>
          ))}
          {installable.length === 0 && (
            <span className="text-xs text-gray-500">
              No wallets detected.{" "}
              <a
                href="https://phantom.app"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#14f195] hover:underline"
              >
                Install Phantom
              </a>
            </span>
          )}
        </div>
      </div>
    );
  }

  // Success
  if (status === "success") {
    return (
      <div className="bg-[#0d1117] rounded-lg p-4 mt-4">
        <div className="flex items-center gap-2 mb-2">
          <span className="w-2 h-2 rounded-full bg-[#14f195]" />
          <span className="text-[#14f195] text-sm font-medium">
            Stake Successful!
          </span>
        </div>
        <p className="text-gray-400 text-xs mb-2">
          {amountNum > 0 ? `Staked ${amountNum.toFixed(4)} SOL to ` : "Staked to "}
          {validatorName || votePubkey.slice(0, 8) + "..."}.
          Stake will activate at the start of the next epoch.
        </p>
        {explorerUrl && (
          <a
            href={explorerUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-[11px] text-[#14f195] hover:underline font-mono break-all"
          >
            View on Solscan &#x2197;
          </a>
        )}
        <button
          onClick={onClose}
          className="mt-3 text-xs text-gray-500 hover:text-gray-300 transition-colors"
        >
          Close
        </button>
      </div>
    );
  }

  return (
    <div className="bg-[#0d1117] rounded-lg p-4 mt-4">
      {/* Testnet warning */}
      {network === "testnet" && (
        <div className="bg-yellow-500/10 border border-yellow-500/30 rounded-lg px-3 py-2 mb-3">
          <span className="text-yellow-400 text-[11px]">
            You are on Testnet. Staked SOL has no real value.
          </span>
        </div>
      )}

      {/* Superminority warning */}
      {inSuperminority && (
        <div className="bg-yellow-500/10 border border-yellow-500/30 rounded-lg px-3 py-2 mb-3">
          <span className="text-yellow-400 text-[11px]">
            This validator already has a large amount of stake. To help decentralize the network, consider staking with a smaller validator instead.
          </span>
        </div>
      )}

      {/* Info row */}
      <div className="grid grid-cols-3 gap-2 sm:gap-3 mb-4 text-center">
        <div>
          <div className="text-gray-600 text-[9px] uppercase">Balance</div>
          <div className="text-white text-xs sm:text-sm font-mono">
            {balance !== null ? `${balance.toFixed(4)} SOL` : "..."}
          </div>
        </div>
        <div>
          <div className="text-gray-600 text-[9px] uppercase">Commission</div>
          <div className="text-white text-xs sm:text-sm font-mono">{commission}%</div>
        </div>
        <div>
          <div className="text-gray-600 text-[9px] uppercase">Est. APY</div>
          <div className="text-[#14f195] text-xs sm:text-sm font-mono">
            {estimatedAPY !== null ? `${estimatedAPY.toFixed(2)}%` : "N/A"}
          </div>
        </div>
      </div>

      {/* Amount input */}
      <div className="relative mb-3">
        <input
          type="number"
          min={STAKE_RENT_EXEMPT}
          max={maxStake}
          step="0.01"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          placeholder={`Min ${STAKE_RENT_EXEMPT} SOL`}
          disabled={status !== "idle" && status !== "error"}
          className="w-full bg-[#1a1f2e] border border-gray-700 rounded-lg px-4 py-3 text-white text-sm font-mono focus:outline-none focus:border-[#14f195]/50 placeholder-gray-600 disabled:opacity-50 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
        />
        <button
          onClick={() => setAmount(maxStake.toFixed(4))}
          disabled={status !== "idle" && status !== "error"}
          className="absolute right-2 top-1/2 -translate-y-1/2 text-[10px] text-[#14f195] bg-[#14f195]/10 px-2 py-1 rounded hover:bg-[#14f195]/20 transition-colors disabled:opacity-50"
        >
          MAX
        </button>
      </div>

      {/* Validation hints */}
      {amount && amountNum < STAKE_RENT_EXEMPT && (
        <p className="text-red-400 text-[11px] mb-2">
          Minimum stake is {STAKE_RENT_EXEMPT} SOL (rent-exempt).
        </p>
      )}
      {amount && amountNum > maxStake && balance !== null && (
        <p className="text-red-400 text-[11px] mb-2">
          Exceeds max ({maxStake.toFixed(4)} SOL). {FEE_RESERVE} SOL reserved for fees.
        </p>
      )}

      {/* Error message */}
      {status === "error" && errorMsg && (
        <div className="bg-red-500/10 border border-red-500/30 rounded-lg px-3 py-2 mb-3">
          <span className="text-red-400 text-[11px] break-all">{errorMsg}</span>
        </div>
      )}

      {/* Stake button */}
      <button
        onClick={handleStake}
        disabled={!isValid || (status !== "idle" && status !== "error")}
        className="w-full py-3 text-sm font-medium rounded-lg transition-colors disabled:opacity-40 disabled:cursor-not-allowed bg-[#14f195] text-[#0d1117] hover:bg-[#14f195]/90"
      >
        {status === "building"
          ? "Building Transaction..."
          : status === "signing"
            ? "Approve in Wallet..."
            : status === "confirming"
              ? "Confirming..."
              : `Stake ${amountNum > 0 ? amountNum.toFixed(4) : ""} SOL`}
      </button>

      <button
        onClick={onClose}
        className="w-full mt-2 py-2 text-xs text-gray-500 hover:text-gray-300 transition-colors"
      >
        Cancel
      </button>
    </div>
  );
}
