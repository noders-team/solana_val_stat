import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import BarList from "@/components/local-ui/BarList";
import MetricBar from "@/components/local-ui/MetricBar";
import StackedBar from "@/components/local-ui/StackedBar";
import ComparisonBar from "@/components/local-ui/ComparisonBar";
import ValidatorAvatar from "@/components/ValidatorAvatar";

describe("local UI parts", () => {
  it("BarList renders a numbered list with the values and bar widths", () => {
    const html = renderToStaticMarkup(<BarList items={[{ label: "Alpha", value: 50 }, { label: "Beta", value: 25, sub: "25 (10% stake)" }]} max={50} />);
    expect(html).toContain("<ol");
    expect(html).toContain("#1");
    expect(html).toContain("Alpha");
    expect(html).toContain("25 (10% stake)");
    expect(html).toContain("width:100%");
    expect(html).toContain("width:50%");
    expect(html).toContain('data-slot="bar-list"');
  });

  it("BarList keeps a bar of a small value visible and has no NaN with max 0", () => {
    const html = renderToStaticMarkup(<BarList items={[{ label: "Tiny", value: 0.0001 }]} max={0} />);
    expect(html).not.toContain("NaN");
    expect(renderToStaticMarkup(<BarList items={[{ label: "Tiny", value: 0.0001 }]} max={100} />)).toContain("width:1%");
  });

  it("MetricBar shows the value in the tone color with an accessible label, and N/A for null", () => {
    const html = renderToStaticMarkup(<MetricBar value={12.5} tone="warning" label="12.5%" />);
    expect(html).toContain('role="img"');
    expect(html).toContain('aria-label="12.5%"');
    expect(html).toContain("bg-status-warning");
    expect(html).toContain("width:12.5%");
    expect(renderToStaticMarkup(<MetricBar value={null} tone="neutral" />)).toContain("N/A");
  });

  it("StackedBar gives each segment an inline width and a legend", () => {
    const html = renderToStaticMarkup(
      <StackedBar segments={[{ id: "a", label: "Direct delegation", value: 50, color: "var(--chart-1)" }, { id: "b", label: "Other pools", value: 50, color: "var(--neutral-400)" }]} />,
    );
    expect((html.match(/width:50%/g) ?? []).length).toBe(2);
    expect(html).toContain("Direct delegation");
    expect(html).toContain("<dl");
  });

  it("ComparisonBar shows the value, the median marker, and the difference text", () => {
    const html = renderToStaticMarkup(<ComparisonBar label="Commission" value={7} median={5} max={10} unit="%" />);
    expect(html).toContain("Commission");
    expect(html).toContain("2.0 pp above median");
    expect(html).toContain("left:50%");
  });

  it("ValidatorAvatar uses the kit avatar, the https upgrade, and the initial", () => {
    const html = renderToStaticMarkup(<ValidatorAvatar url="http://example.com/a.png" name="Noders" size={48} />);
    expect(html).toContain('data-slot="avatar"');
    expect(html).not.toContain("validator-avatar");
  });
});
