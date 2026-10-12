import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({
  usePathname: () => "/mainnet/validators",
  useRouter: () => ({ push() {}, replace() {}, prefetch() {} }),
  useSearchParams: () => new URLSearchParams("q=noders"),
}));

describe("validators page", () => {
  it("has the h1, the update actions, and the full table with the search of the URL", async () => {
    const { ValidatorsSearchPage } = await import("@/app/[network]/validators/ValidatorsPage");
    const { NetworkProvider } = await import("@/context/NetworkContext");
    const html = renderToStaticMarkup(<NetworkProvider><ValidatorsSearchPage /></NetworkProvider>);
    expect(html).toMatch(/<h1[^>]*>Solana validators<\/h1>/);
    expect(html).toContain("Refresh");
    expect(html).toContain("Validator directory");
    expect(html).toContain('id="validator-directory"');
    expect(html).toMatch(/<input[^>]*value="noders"/);
    expect(html).not.toContain('data-slot="stat-card"');
  });

  it("starts with an empty search with no query", async () => {
    const { ValidatorsPage } = await import("@/app/[network]/validators/ValidatorsPage");
    const { NetworkProvider } = await import("@/context/NetworkContext");
    const html = renderToStaticMarkup(<NetworkProvider><ValidatorsPage initialSearch="" /></NetworkProvider>);
    expect(html).toMatch(/<input[^>]*value=""/);
  });
});
