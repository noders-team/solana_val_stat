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

/** The class list of a start tag. The HTML escapes "&" and ">" in the attribute (for example in [&>…] classes). */
const classesOf = (tag: string | undefined) =>
  (tag?.match(/class="([^"]*)"/)?.[1] ?? "").replaceAll("&gt;", ">").replaceAll("&lt;", "<").replaceAll("&amp;", "&").split(/\s+/);

describe("WalletPicker", () => {
  it("fills the width of its box: the kit PopoverContent aligns its children to the start", async () => {
    const { default: WalletPicker } = await import("@/components/wallet/WalletPicker");
    const html = renderToStaticMarkup(<WalletPicker />);
    expect(classesOf(html.match(/^<div[^>]*>/)?.[0])).toContain("w-full");
    expect(html).toContain('src="data:image/svg+xml,phantom"');
    expect(html).toContain(">Solflare<");
  });

  it("puts the icons in 1 column and the names in 1 column, and centers that block in each button", async () => {
    const { default: WalletPicker } = await import("@/components/wallet/WalletPicker");
    const html = renderToStaticMarkup(<WalletPicker />);
    // The list: a spacer, the icon, the name, and a spacer. The 2 spacers are equal, so the block is in the center.
    expect(classesOf(html.match(/^<div[^>]*>/)?.[0])).toEqual(expect.arrayContaining(["grid", "grid-cols-[1fr_auto_auto_1fr]"]));
    const buttons = html.match(/<button[^>]*>/g) ?? [];
    expect(buttons).toHaveLength(2);
    for (const button of buttons) {
      const classes = classesOf(button);
      // Each button uses the 4 columns of the list, so a long name ("Brave Wallet") does not move its icon.
      expect(classes).toEqual(expect.arrayContaining([
        "col-span-4", "grid", "grid-cols-subgrid", "text-left", "data-start-icon:pl-5",
        "[&>[data-slot=button-icon]]:col-start-2", "[&>:not([data-slot=button-icon])]:col-start-3",
      ]));
      expect(classes).not.toContain("inline-flex");
      expect(classes).not.toContain("text-center");
    }
  });
});
