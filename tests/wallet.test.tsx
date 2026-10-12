import { renderToStaticMarkup } from "react-dom/server";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import ConnectWalletButton, { StakeAccountRow } from "@/components/ConnectWalletButton";
import WalletPicker from "@/components/wallet/WalletPicker";
import StakeForm from "@/components/StakeForm";
import { NetworkProvider } from "@/context/NetworkContext";

vi.mock("next/navigation", () => ({
  usePathname: () => "/mainnet",
  useRouter: () => ({ push() {}, replace() {} }),
  useSearchParams: () => new URLSearchParams(),
}));

describe("wallet parts without a wallet", () => {
  // The wallet adapter logs an error when its context has no provider. Here that is the case under test.
  const errorSpy = vi.spyOn(console, "error");
  beforeAll(() => {
    errorSpy.mockImplementation(() => {});
  });
  afterAll(() => {
    errorSpy.mockRestore();
  });

  it("renders the connect button without a wallet provider", () => {
    const html = renderToStaticMarkup(<NetworkProvider><ConnectWalletButton /></NetworkProvider>);
    expect(html).toContain("Connect wallet");
    expect(html).not.toContain("undefined");
  });

  it("renders the picker empty text when no wallet is detected", () => {
    const html = renderToStaticMarkup(<WalletPicker />);
    expect(html).toContain("No wallets detected.");
    expect(html).toContain("Install Phantom");
  });

  it("renders the stake form connect step without a wallet", () => {
    const html = renderToStaticMarkup(
      <NetworkProvider>
        <StakeForm votePubkey="Vote1111111111111111111111111111111111111111" validatorName="Noders" commission={5} estimatedAPY={6.8} onClose={() => {}} />
      </NetworkProvider>,
    );
    expect(html).toContain("Connect your wallet");
  });

  it("shows the visible status text of each stake account", () => {
    for (const status of ["active", "activating", "deactivating", "inactive"] as const) {
      const html = renderToStaticMarkup(
        <ul><StakeAccountRow account={{ pubkey: "S1", lamports: 1_500_000_000, votePubkey: null, status }} name="Noders" /></ul>,
      );
      expect(html).toContain(`>${status}</span>`);
      expect(html).toContain("1.50 SOL");
    }
  });
});
