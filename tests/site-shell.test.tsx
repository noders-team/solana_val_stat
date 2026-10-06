import { renderToStaticMarkup } from "react-dom/server";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({
  usePathname: () => "/mainnet/pools",
  useRouter: () => ({ push() {}, replace() {}, prefetch() {} }),
  useSearchParams: () => new URLSearchParams(),
}));

describe("SiteShell", () => {
  // The wallet adapter logs an error when its context has no provider. Here that is the case under test.
  const errorSpy = vi.spyOn(console, "error");
  beforeAll(() => {
    errorSpy.mockImplementation(() => {});
  });
  afterAll(() => {
    errorSpy.mockRestore();
  });

  it("renders the kit shell with the nav links of the network, the network switcher, the wallet button, and the footer", async () => {
    const { default: SiteShell } = await import("@/components/SiteShell");
    const { NetworkProvider } = await import("@/context/NetworkContext");
    const html = renderToStaticMarkup(<NetworkProvider><SiteShell><p>Page</p></SiteShell></NetworkProvider>);
    for (const text of ["Validators", "Stake pools", "Validator tools", "RPC &amp; snapshots", "Connect wallet", "NODERS LLC", "Page", "SolStat"]) {
      expect(html, text).toContain(text);
    }
    expect(html).toContain('href="/mainnet/pools"');
    expect(html).toContain('data-slot="top-bar"');
    expect(html).toContain('id="main"');
  });

  it("shows the network type and the cluster name on the network switcher, with no logo", async () => {
    const { default: SiteShell } = await import("@/components/SiteShell");
    const { NetworkProvider } = await import("@/context/NetworkContext");
    const html = renderToStaticMarkup(<NetworkProvider><SiteShell><p>Page</p></SiteShell></NetworkProvider>);
    const trigger = html.match(/<button[^>]*data-slot="network-switcher"[^>]*>([\s\S]*?)<\/button>/);
    expect(trigger?.[0]).toContain("w-full");
    const text = trigger?.[1].replace(/<[^>]+>/g, "|").split("|").filter(part => part.trim()).join(" ");
    expect(text).toBe("Mainnet mainnet-beta");
    expect(trigger?.[1]).toContain('data-icon="change-2"');
    expect(trigger?.[1]).not.toContain('data-slot="avatar"');
  });
});
