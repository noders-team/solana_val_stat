import { renderToStaticMarkup } from "react-dom/server";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

const nav = vi.hoisted(() => ({ path: "/mainnet/pools" }));

vi.mock("next/navigation", () => ({
  usePathname: () => nav.path,
  useRouter: () => ({ push() {}, replace() {}, prefetch() {} }),
  useSearchParams: () => new URLSearchParams(),
}));

/** The <a> start tags with the href. */
const linkTags = (html: string, href: string) => [...html.matchAll(new RegExp(`<a[^>]*href="${href}"[^>]*>`, "g"))].map(match => match[0]);
const isActive = (html: string, href: string) => linkTags(html, href).some(tag => tag.includes('aria-current="page"'));

async function renderShell(path: string) {
  nav.path = path;
  const { default: SiteShell } = await import("@/components/SiteShell");
  const { NetworkProvider } = await import("@/context/NetworkContext");
  return renderToStaticMarkup(<NetworkProvider><SiteShell><p>Page</p></SiteShell></NetworkProvider>);
}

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
    const html = await renderShell("/mainnet/pools");
    for (const text of ["Validators", "Stake pools", "Validator tools", "RPC &amp; snapshots", "Connect wallet", "NODERS LLC", "Page", "SolStat"]) {
      expect(html, text).toContain(text);
    }
    expect(html).toContain('href="/mainnet/pools"');
    expect(html).toContain('data-slot="top-bar"');
    expect(html).toContain('id="main"');
  });

  it("links NODERS and the Solana documentation in the sidebar and the footer, with no source code link", async () => {
    const html = await renderShell("/mainnet/pools");
    expect(linkTags(html, "https://noders.team")).toHaveLength(2);
    expect(linkTags(html, "https://solana.com/docs")).toHaveLength(2);
    expect(html).not.toContain("github.com/noders-team/solana_val_stat");
    expect(html).not.toContain("Source code");
  });

  it("shows the network type and the cluster name on the network switcher, with no logo", async () => {
    const html = await renderShell("/mainnet/pools");
    const trigger = html.match(/<button[^>]*data-slot="network-switcher"[^>]*>([\s\S]*?)<\/button>/);
    expect(trigger?.[0]).toContain("w-full");
    const text = trigger?.[1].replace(/<[^>]+>/g, "|").split("|").filter(part => part.trim()).join(" ");
    expect(text).toBe("Mainnet mainnet-beta");
    expect(trigger?.[1]).toContain('data-icon="change-2"');
    expect(trigger?.[1]).not.toContain('data-slot="avatar"');
  });

  it("has Dashboard and Validators first in the Explore links", async () => {
    const html = await renderShell("/mainnet");
    const order = ["Dashboard", "Validators", "Stake pools", "Validator tools", "RPC &amp; snapshots"].map(text => html.indexOf(`>${text}<`));
    expect(order.every(index => index > -1)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
    expect(linkTags(html, "/mainnet/validators").length).toBeGreaterThan(0);
  });

  it.each([
    ["/mainnet", "/mainnet"],
    ["/mainnet/validators", "/mainnet/validators"],
    ["/mainnet/validator/Abc123", "/mainnet/validators"],
  ])("marks the active link on %s", async (path, activeHref) => {
    const html = await renderShell(path);
    expect(isActive(html, activeHref)).toBe(true);
    const other = activeHref === "/mainnet" ? "/mainnet/validators" : "/mainnet";
    expect(isActive(html, other)).toBe(false);
  });
});
