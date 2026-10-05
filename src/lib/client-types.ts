export const CLIENT_TYPE_NAMES: Record<number, string> = {
  0: "Solana Labs",
  1: "Jito Labs",
  2: "Frankendancer",
  3: "Agave",
  4: "Paladin",
  5: "Sig",
  6: "Jito BAM",
  7: "Firedancer",
};

export function getClientTypeName(clientType: number | string | null | undefined): string {
  if (clientType === null || clientType === undefined) return "Unknown";
  const num = typeof clientType === "string" ? parseInt(clientType, 10) : clientType;
  if (isNaN(num as number)) return String(clientType);
  return CLIENT_TYPE_NAMES[num as number] ?? `Type ${num}`;
}
