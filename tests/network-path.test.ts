import { describe, expect, it } from "vitest";
import { switchNetworkPath } from "@/lib/network-path";

describe("switchNetworkPath", () => {
  it.each([
    ["/mainnet", "/testnet"],
    ["/mainnet/validators", "/testnet/validators"],
    ["/mainnet/validator/Abc123", "/testnet/validator/Abc123"],
    ["/mainnet/tools", "/testnet/tools"],
    ["/mainnet/tools/validator-lookup", "/testnet/tools/validator-lookup"],
    ["/mainnet/rpc-snapshots", "/testnet/rpc-snapshots"],
    ["/mainnet/pools", "/testnet"],
    ["/mainnet/pools/jito", "/testnet"],
    ["/mainnet/validatorsx", "/testnet"],
    [null, "/testnet"],
  ])("%s goes to %s", (from, to) => {
    expect(switchNetworkPath(from, "testnet")).toBe(to);
  });
});
