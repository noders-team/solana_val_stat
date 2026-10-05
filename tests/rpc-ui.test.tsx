import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import RpcDirectoryClient, { RpcNodeCard } from "@/app/[network]/rpc-snapshots/RpcDirectoryClient";
import { NetworkProvider } from "@/context/NetworkContext";

vi.mock("next/navigation", () => ({
  usePathname: () => "/mainnet/rpc-snapshots",
  useRouter: () => ({ push() {}, replace() {}, prefetch() {} }),
  useSearchParams: () => new URLSearchParams(),
}));

describe("RpcDirectoryClient", () => {
  const html = renderToStaticMarkup(<NetworkProvider><RpcDirectoryClient network="mainnet" /></NetworkProvider>);

  it("shows the title, the search label, and the loading state", () => {
    expect(html).toContain("Cluster RPC nodes");
    expect(html).toContain("Find a node");
    expect(html).toContain("Live directory");
    expect(html).toContain('aria-busy="true"');
    expect(html).toContain('data-slot="skeleton"');
  });

  it("has no NaN", () => {
    expect(html).not.toContain("NaN");
  });
});

describe("RpcNodeCard", () => {
  const node = {
    identity: "9rkJMARqK6VBkcxGfKBAwnA44gPAfGxPbPsfsggFNDSQ",
    name: "Alpha Node",
    votePubkey: null,
    stake: 1234.4,
    version: "4.3.0",
    rpcUrl: "http://1.2.3.4:8899",
    fullSnapshotUrl: "http://1.2.3.4:8899/snapshot.tar.bz2",
    incrementalSnapshotUrl: "http://1.2.3.4:8899/incremental-snapshot.tar.bz2",
  };
  const html = renderToStaticMarkup(<RpcNodeCard node={node} network="mainnet" defaultOpen />);
  const unnamed = renderToStaticMarkup(<RpcNodeCard node={{ ...node, name: null }} network="mainnet" defaultOpen />);

  it("names each copy button after its node", () => {
    expect(html).toContain('aria-label="Copy RPC address for Alpha Node"');
    expect(html).toContain('aria-label="Copy full snapshot URL for Alpha Node"');
    expect(html).toContain('aria-label="Copy incremental snapshot URL for Alpha Node"');
    expect(unnamed).toContain(`aria-label="Copy RPC address for ${node.identity}"`);
  });

  it("keeps the visible texts", () => {
    expect(html).toContain("Copy address");
    expect(html).toContain("Copy URL");
    expect(html).toContain("1,234 SOL stake");
  });
});
