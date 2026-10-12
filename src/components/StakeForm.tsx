"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { useWallet, useConnection } from "@solana/wallet-adapter-react";
import { LAMPORTS_PER_SOL } from "@solana/web3.js";
import { buildStakeTransaction, STAKE_RENT_EXEMPT } from "@/lib/staking";
import { FEE_RESERVE_LAMPORTS, maxStakeLamports, validateStakeAmount } from "@/lib/stake-amount";
import { useNetwork } from "@/context/NetworkContext";
import { Alert, AlertTitle } from "@/components/ui/ui-kit/components/alert";
import { AmountInput, amountToBaseUnits } from "@/components/ui/ui-kit/components/amount-input";
import { Button } from "@/components/ui/ui-kit/components/button";
import { DetailItem, DetailList } from "@/components/ui/ui-kit/components/detail-list";
import { Label } from "@/components/ui/ui-kit/components/label";
import WalletPicker from "@/components/wallet/WalletPicker";

interface Props {
  votePubkey: string;
  validatorName: string;
  commission: number;
  estimatedAPY: number | null;
  inSuperminority?: boolean;
  onClose: () => void;
}

type Status = "idle" | "building" | "signing" | "confirming" | "success" | "error";

export default function StakeForm({
  votePubkey,
  validatorName,
  commission,
  estimatedAPY,
  inSuperminority,
  onClose,
}: Props) {
  const { publicKey, signTransaction, connected } = useWallet();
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

  // The balance, the max, and the checks are in lamports (bigint): a float max can sit below the exact Max text.
  const maxLamports = maxStakeLamports(balance !== null ? BigInt(Math.round(balance * LAMPORTS_PER_SOL)) : null);
  const amountLamports = amountToBaseUnits(amount, 9);
  const amountNum = Math.max(Number(amount) || 0, 0);
  const amountIssue = validateStakeAmount(amountLamports, maxLamports);
  const isValid =
    amountLamports !== null && maxLamports !== null && amountIssue === null && connected && !!signTransaction;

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

  const who = validatorName || `${votePubkey.slice(0, 8)}…`;

  // Not connected — prompt to connect
  if (!connected) {
    return (
      <div className="mt-4 flex flex-col gap-3">
        <p className="body-sm text-foreground">Connect your wallet to stake with {who}.</p>
        <WalletPicker />
      </div>
    );
  }

  // Success
  if (status === "success") {
    return (
      <div className="mt-4 flex flex-col items-start gap-3">
        <Alert tone="success" className="w-full">
          <AlertTitle>Stake Successful!</AlertTitle>
          <p className="body-sm text-muted-foreground">
            {amountNum > 0 ? `Staked ${amountNum.toFixed(4)} SOL to ` : "Staked to "}
            {who}. Stake will activate at the start of the next epoch.
          </p>
        </Alert>
        {explorerUrl && (
          <Button variant="text" asChild>
            <a href={explorerUrl} target="_blank" rel="noopener noreferrer">
              View on Solscan &#x2197;
            </a>
          </Button>
        )}
        <Button variant="tertiary" onClick={onClose}>
          Close
        </Button>
      </div>
    );
  }

  const busy = status !== "idle" && status !== "error";
  const stepText =
    status === "building"
      ? "Building Transaction..."
      : status === "signing"
        ? "Approve in Wallet..."
        : "Confirming...";
  const amountError =
    amountIssue === "min" || (amount && amountLamports === null)
      ? `Minimum stake is ${STAKE_RENT_EXEMPT} SOL (rent-exempt).`
      : amountIssue === "max" && maxLamports !== null
        ? `Exceeds max (${(Number(maxLamports) / LAMPORTS_PER_SOL).toFixed(4)} SOL). ${Number(FEE_RESERVE_LAMPORTS) / LAMPORTS_PER_SOL} SOL reserved for fees.`
        : null;

  return (
    <div className="mt-4 flex flex-col gap-4">
      {network === "testnet" && (
        <Alert tone="warning">You are on Testnet. Staked SOL has no real value.</Alert>
      )}

      {inSuperminority && (
        <Alert tone="warning">
          This validator already has a large amount of stake. To help decentralize the network, consider staking with a smaller validator instead.
        </Alert>
      )}

      <DetailList>
        <DetailItem label="Balance">{balance !== null ? `${balance.toFixed(4)} SOL` : "..."}</DetailItem>
        <DetailItem label="Commission">{commission}%</DetailItem>
        <DetailItem label="Est. APY">{estimatedAPY !== null ? `${estimatedAPY.toFixed(2)}%` : "N/A"}</DetailItem>
      </DetailList>

      <div className="flex flex-col gap-1">
        <Label htmlFor="stake-amount">Amount</Label>
        <AmountInput
          id="stake-amount"
          decimals={9}
          denom="SOL"
          max={maxLamports ?? undefined}
          value={amount}
          onValueChange={setAmount}
          placeholder={`Min ${STAKE_RENT_EXEMPT} SOL`}
          disabled={busy}
          aria-invalid={amountError ? true : undefined}
          aria-describedby="stake-amount-hint"
        />
        <p
          id="stake-amount-hint"
          className={amountError ? "caption text-status-error" : "caption text-subtle-foreground"}
        >
          {amountError ?? `Min ${STAKE_RENT_EXEMPT} SOL`}
        </p>
      </div>

      {status === "error" && errorMsg && (
        <Alert tone="error">
          <span className="break-all">{errorMsg}</span>
        </Alert>
      )}

      <div className="flex flex-col gap-2">
        <Button
          variant="accent"
          className="w-full"
          onClick={handleStake}
          disabled={!isValid}
          loading={busy}
          loadingLabel={stepText}
        >
          {`Stake ${amountNum > 0 ? amountNum.toFixed(4) : ""} SOL`}
        </Button>
        <Button variant="tertiary" className="w-full" onClick={onClose}>
          Cancel
        </Button>
      </div>
    </div>
  );
}
