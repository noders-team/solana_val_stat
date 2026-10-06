import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("@solana/wallet-adapter-react", () => ({
  useWallet: () => ({
    select() {},
    wallets: [
      { readyState: "Installed", adapter: { name: "Phantom", icon: "data:image/svg+xml,phantom" } },
      { readyState: "Loadable", adapter: { name: "Solflare", icon: "data:image/svg+xml,solflare" } },
    ],
  }),
}));

describe("WalletPicker", () => {
  it("fills the width of its box, so each wallet button and its centered icon and name span the popover", async () => {
    const { default: WalletPicker } = await import("@/components/wallet/WalletPicker");
    const html = renderToStaticMarkup(<WalletPicker />);
    // The kit PopoverContent aligns its children to the start (items-start): the list must stretch itself.
    expect(html).toMatch(/^<div class="[^"]*\bw-full\b[^"]*"/);
    const buttons = html.match(/<button[^>]*>/g) ?? [];
    expect(buttons).toHaveLength(2);
    for (const button of buttons) expect(button).toMatch(/class="[^"]*\bw-full\b[^"]*\bjustify-center\b|class="[^"]*\bjustify-center\b[^"]*\bw-full\b/);
    expect(html).toContain('src="data:image/svg+xml,phantom"');
    expect(html).toContain(">Solflare<");
  });
});
