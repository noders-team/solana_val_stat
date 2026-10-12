import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({
  usePathname: () => "/mainnet",
  useRouter: () => ({ push() {}, replace() {}, prefetch() {} }),
  useSearchParams: () => new URLSearchParams(),
}));

describe("dashboard page", () => {
  it("opens with the hero h1, then the overview h2, the loading metrics with icons, and the lists, with no table", async () => {
    const { default: Dashboard } = await import("@/app/[network]/Dashboard");
    const { NetworkProvider } = await import("@/context/NetworkContext");
    const html = renderToStaticMarkup(<NetworkProvider><Dashboard /></NetworkProvider>);
    expect(html.match(/<h1[\s>]/g)).toHaveLength(1);
    const hero = html.indexOf("Validator performance and pool criteria, together.");
    const overview = html.search(/<h2[^>]*>Network overview<\/h2>/);
    const metrics = html.indexOf('data-slot="stat-card"');
    const lists = html.indexOf("Largest validators");
    expect(hero).toBeGreaterThan(-1);
    expect(overview).toBeGreaterThan(hero);
    expect(metrics).toBeGreaterThan(overview);
    expect(lists).toBeGreaterThan(metrics);
    expect(html).toContain("Top performers");
    expect(html.match(/data-slot="stat-card-icon"/g)).toHaveLength(12);
    expect(html).toContain('action="/mainnet/validators"');
    expect(html).toContain("Refresh");
    expect(html).not.toContain("Validator directory");
    expect(html).not.toContain("Show more metrics");
  });
});
