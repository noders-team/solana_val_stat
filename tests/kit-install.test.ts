import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { Button } from "@/components/ui/ui-kit/components/button";
import { StatCard } from "@/components/ui/ui-kit/components/stat-card";
import { LineChart } from "@/components/ui/ui-kit/components/line-chart";

describe("kit install", () => {
  it("renders kit parts in Node", () => {
    expect(renderToStaticMarkup(createElement(Button, { variant: "accent" }, "Connect wallet"))).toContain("Connect wallet");
    expect(renderToStaticMarkup(createElement(StatCard, { label: "Epoch", value: "Epoch 700" }))).toContain("Epoch 700");
    expect(renderToStaticMarkup(createElement(LineChart, { "aria-label": "TVC", series: [] }))).toContain("No data");
  });

  it("keeps the client directive in the kit parts with state", () => {
    for (const file of ["button", "dialog", "data-table", "line-chart", "sidebar"]) {
      const source = readFileSync(`src/components/ui/ui-kit/components/${file}.tsx`, "utf8");
      expect(source.startsWith("'use client';"), file).toBe(true);
    }
  });

  it("imports the kit theme and the Solana network in globals.css", () => {
    const css = readFileSync("src/app/globals.css", "utf8");
    expect(css).toContain('@import "../components/ui/ui-kit/styles/theme.css";');
    expect(css).toContain('@import "../components/ui/ui-kit/styles/networks/solana.css";');
    expect(css).not.toContain("--color-ink");
  });
});
