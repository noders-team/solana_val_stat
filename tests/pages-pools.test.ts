import { describe, expect, it } from "vitest";
import { generateStaticParams } from "@/app/[network]/pools/page";

describe("generateStaticParams for /[network]/pools", () => {
  it("yields only mainnet — the network where pools actually exist", () => {
    const params = generateStaticParams();
    expect(params).toEqual([{ network: "mainnet" }]);
  });
});
