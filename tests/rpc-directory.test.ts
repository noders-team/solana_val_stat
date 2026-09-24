import { describe, expect, it } from "vitest";
import type { ValidatorData } from "@/lib/types";
import { buildRpcDirectory, displayRpcVersion, rpcLinks } from "@/lib/rpc-directory";

describe("displayRpcVersion", () => {
  it("does not present malformed gossip data as a software version", () => {
    expect(displayRpcVersion("4.0.0")).toBe("4.0.0");
    expect(displayRpcVersion("hello<script>")).toBe("Version unverified");
    expect(displayRpcVersion(null)).toBe("Version unverified");
  });
});

describe("rpcLinks", () => {
  it("builds the advertised RPC and conventional snapshot URLs", () => {
    expect(rpcLinks("206.223.224.53:8899")).toEqual({
      rpcUrl: "http://206.223.224.53:8899",
      fullSnapshotUrl: "http://206.223.224.53:8899/snapshot.tar.bz2",
      incrementalSnapshotUrl: "http://206.223.224.53:8899/incremental-snapshot.tar.bz2",
    });
  });

  it("rejects private, reserved and malformed addresses", () => {
    for (const address of ["127.0.0.1:8899", "10.0.0.1:8899", "192.168.1.1:8899", "169.254.1.1:8899", "100.64.0.1:8899", "198.51.100.1:8899", "1.2.3.4:65536", "evil.example:8899", "1.2.3.4:8899/path"]) {
      expect(rpcLinks(address)).toBeNull();
    }
  });
});

describe("buildRpcDirectory", () => {
  it("joins validator names by identity and excludes nodes without public RPC", () => {
    const identity = "11111111111111111111111111111111";
    const validators = [{ nodePubkey: identity, votePubkey: "vote", name: "Known node", activatedStake: 42 }] as ValidatorData[];
    expect(buildRpcDirectory([
      { pubkey: identity, rpc: "206.223.224.53:8899", version: "4.0.0" },
      { pubkey: identity, rpc: "206.223.224.54:8899" },
      { pubkey: "22222222222222222222222222222222", rpc: "10.0.0.2:8899" },
    ], validators)).toMatchObject([{ identity, name: "Known node", votePubkey: "vote", stake: 42, version: "4.0.0" }]);
  });
});
