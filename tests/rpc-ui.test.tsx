import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import RpcDirectoryClient from "@/app/[network]/rpc-snapshots/RpcDirectoryClient";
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
