import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { MetricCard } from "@/components/validator-detail/MetricsSection";

describe("MetricCard help", () => {
  it("renders the help as a button that opens a popover (works on touch), at least 24 px", () => {
    const html = renderToStaticMarkup(<MetricCard label="Skip Rate" value="1%" help="Lower is better." />);
    const button = html.match(/<button[^>]*aria-label="About Skip Rate"[^>]*>/)?.[0] ?? "";
    expect(button).toContain('aria-expanded="false"');
    expect(button).toContain('aria-haspopup="dialog"');
    expect(button).toMatch(/\bsize-6\b/);
  });

  it("renders no help button without a help text", () => {
    expect(renderToStaticMarkup(<MetricCard label="Skip Rate" value="1%" />)).not.toContain("About Skip Rate");
  });
});
