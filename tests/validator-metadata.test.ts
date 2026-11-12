import { afterEach, describe, expect, it, vi } from "vitest";
import { makeValidator } from "./fixtures/validators";

const lib = vi.hoisted(() => ({
  fetchValidatorsData: vi.fn(),
  loadValidatorByNodePubkey: vi.fn(),
  loadNetworkStats: vi.fn(),
}));
vi.mock("@/lib/solana", () => ({ fetchValidatorsData: lib.fetchValidatorsData }));
vi.mock("@/lib/db", () => ({ loadValidatorByNodePubkey: lib.loadValidatorByNodePubkey, loadNetworkStats: lib.loadNetworkStats }));
vi.mock("next/navigation", () => ({ notFound: () => { throw new Error("not found"); } }));

const IDENTITY = "3Pfubj3ytkRxFAGwFb5vtacuZJUxko5Du39xie9MBXuC";
const params = (network = "mainnet", identity = IDENTITY) => Promise.resolve({ network, identity });

async function metadata(network?: string, identity?: string) {
  const { generateMetadata } = await import("@/app/[network]/validator/[identity]/page");
  return generateMetadata({ params: params(network, identity) });
}

afterEach(() => {
  vi.useRealTimers();
  vi.clearAllMocks();
});

describe("validator page metadata", () => {
  it("names the validator from the in-process validator data, with no HTTP call to our own API", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    const validator = makeValidator({ name: "[NODERS]", nodePubkey: IDENTITY, tvcPercent: 99.1 });
    lib.fetchValidatorsData.mockResolvedValue({ validators: [validator], networkStats: { creditMode: "stake-weighted" } });
    const meta = await metadata();
    expect(meta.title).toBe("[NODERS] — Solana Mainnet Validator — NODERS");
    expect(meta.description).toContain("Vote efficiency: 99.1%");
    expect(lib.fetchValidatorsData).toHaveBeenCalledWith("mainnet");
    expect(fetchSpy).not.toHaveBeenCalled();
    fetchSpy.mockRestore();
  });

  it("falls back to the SQLite snapshot when the live data fails", async () => {
    lib.fetchValidatorsData.mockRejectedValue(new Error("rpc down"));
    lib.loadValidatorByNodePubkey.mockReturnValue({ validator: makeValidator({ name: "Stored", nodePubkey: IDENTITY }), network: "mainnet" });
    lib.loadNetworkStats.mockReturnValue(null);
    expect((await metadata()).title).toBe("Stored — Solana Mainnet Validator — NODERS");
  });

  it("does not wait for a slow refetch: the SQLite snapshot, else the short-key title, after 1.5 s", async () => {
    vi.useFakeTimers();
    lib.fetchValidatorsData.mockReturnValue(new Promise(() => {}));
    lib.loadValidatorByNodePubkey.mockReturnValueOnce({ validator: makeValidator({ name: "Stored", nodePubkey: IDENTITY }), network: "mainnet" });
    const stored = metadata();
    await vi.advanceTimersByTimeAsync(1_500);
    expect((await stored).title).toBe("Stored — Solana Mainnet Validator — NODERS");

    lib.loadValidatorByNodePubkey.mockReturnValue(null);
    const fallback = metadata();
    await vi.advanceTimersByTimeAsync(1_500);
    expect((await fallback).title).toBe("Validator 3Pfubj3y...BXuC — Solana Mainnet — NODERS");
  });

  it("skips the lookup for a key that is not a public key", async () => {
    expect((await metadata("mainnet", "not-a-key")).title).toContain("Validator not-a-ke");
    expect(lib.fetchValidatorsData).not.toHaveBeenCalled();
  });
});
