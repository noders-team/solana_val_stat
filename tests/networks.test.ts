import { describe, expect, it } from "vitest";
import { NETWORKS, NETWORK_LIST } from "@/lib/networks";

describe("supportsPools", () => {
  it("is enabled only on mainnet", () => {
    expect(NETWORKS.mainnet.supportsPools).toBe(true);
    expect(NETWORKS.testnet.supportsPools).toBe(false);
    expect(NETWORKS.alpenglow.supportsPools).toBe(false);
  });

  it("is declared on every network, so a new one cannot silently omit it", () => {
    for (const n of NETWORK_LIST) {
      expect(typeof NETWORKS[n.key].supportsPools).toBe("boolean");
    }
  });
});
