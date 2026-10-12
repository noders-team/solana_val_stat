import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { NetworkProvider } from "@/context/NetworkContext";

const ADDR = "7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU";
vi.mock("next/navigation", () => ({
  usePathname: () => "/mainnet",
  useRouter: () => ({ push() {}, replace() {} }),
  useSearchParams: () => new URLSearchParams(),
}));
vi.mock("@solana/wallet-adapter-react", async () => {
  const { PublicKey } = await import("@solana/web3.js");
  return {
    useWallet: () => ({
      publicKey: new PublicKey("7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU"),
      connected: true,
      connecting: false,
      disconnect() {},
    }),
  };
});

import ConnectWalletButton, { WalletTrigger } from "@/components/ConnectWalletButton";

describe("connected wallet trigger", () => {
  it("renders the dot as a sized icon and the short address as its own element", () => {
    const html = renderToStaticMarkup(
      <NetworkProvider>
        <ConnectWalletButton />
      </NetworkProvider>,
    );
    expect(html).toMatch(/data-slot="button-icon"[^>]*><span[^>]*class="[^"]*size-2/);
    expect(html).toContain("7xKX");
  });

  it("puts the balance in its own element, hidden below sm", () => {
    const html = renderToStaticMarkup(<WalletTrigger addr={ADDR} balance={12.3456} />);
    expect(html).toMatch(/<span class="[^"]*hidden[^"]*sm:inline[^"]*">12\.3456 SOL<\/span>/);
  });
});
