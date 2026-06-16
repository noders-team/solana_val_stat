import {
  Connection,
  PublicKey,
  Transaction,
  StakeProgram,
  Keypair,
  LAMPORTS_PER_SOL,
  SystemProgram,
} from "@solana/web3.js";

const STAKE_RENT_EXEMPT = 0.00228288; // minimum rent-exempt balance for stake account (in SOL)

export async function buildStakeTransaction(
  connection: Connection,
  fromPubkey: PublicKey,
  votePubkey: string,
  amountSOL: number,
): Promise<{ transaction: Transaction; stakeAccount: Keypair; blockhash: string; lastValidBlockHeight: number }> {
  const stakeAccount = Keypair.generate();
  const lamports = Math.round(amountSOL * LAMPORTS_PER_SOL);

  let voteKey: PublicKey;
  try {
    voteKey = new PublicKey(votePubkey);
  } catch {
    throw new Error("Invalid vote account address");
  }

  const { blockhash, lastValidBlockHeight } =
    await connection.getLatestBlockhash("confirmed");

  const transaction = new Transaction({
    feePayer: fromPubkey,
    blockhash,
    lastValidBlockHeight,
  });

  // 1. Create stake account
  transaction.add(
    StakeProgram.createAccount({
      fromPubkey,
      stakePubkey: stakeAccount.publicKey,
      authorized: {
        staker: fromPubkey,
        withdrawer: fromPubkey,
      },
      lamports,
    }),
  );

  // 2. Delegate
  transaction.add(
    StakeProgram.delegate({
      stakePubkey: stakeAccount.publicKey,
      authorizedPubkey: fromPubkey,
      votePubkey: voteKey,
    }),
  );

  return { transaction, stakeAccount, blockhash, lastValidBlockHeight };
}

export { STAKE_RENT_EXEMPT };
