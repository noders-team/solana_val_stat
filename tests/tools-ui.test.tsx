import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import OperatorToolDirectory from "@/components/OperatorToolDirectory";
import { operatorToolGroups } from "@/lib/operator-tools";

describe("OperatorToolDirectory", () => {
  const html = renderToStaticMarkup(<OperatorToolDirectory />);

  it("shows the filter with All tools and each group", () => {
    expect(html).toContain("All tools");
    for (const group of operatorToolGroups) expect(html, group.title).toContain(group.title.replace("&", "&amp;"));
    expect(html).toContain('data-slot="segmented-control"');
  });

  it("keeps the filter bar sticky below the top bar", () => {
    expect(html).toContain("sticky top-16 lg:top-14");
  });

  it("shows the section index and the source links", () => {
    expect(html).toContain("OPEN SOURCE");
    expect(html).toContain("Source code");
  });
});
