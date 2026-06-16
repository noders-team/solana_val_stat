// Shared input validation for trust boundaries (API routes).

// Solana public keys are base58-encoded Ed25519 keys, 32 bytes → 32-44 chars.
const BASE58_PUBKEY_RE = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;

/**
 * Returns true if the string looks like a valid base58 Solana public key.
 * This is a cheap format check used to reject garbage input before it reaches
 * the Solana RPC, the database, or upstream APIs.
 */
export function isValidPubkey(value: unknown): value is string {
  return typeof value === "string" && BASE58_PUBKEY_RE.test(value);
}
