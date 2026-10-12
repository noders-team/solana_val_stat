import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

function files(dir: string): string[] {
  return readdirSync(dir).flatMap(name => {
    const path = join(dir, name);
    if (path.includes("components/ui/ui-kit")) return [];
    return statSync(path).isDirectory() ? files(path) : /\.(tsx|ts|css)$/.test(name) ? [path] : [];
  });
}

const OLD = /\b(text-ink|bg-surface|bg-canvas|bg-subtle|border-line|text-muted(?![-\w])|text-brand|bg-brand|brand-loader|validator-avatar|pool-card|pool-catalogue|(?<![/@\w])rpc-directory(?!-note\b)|tool-row|network-selector|app-header|app-footer|route-frame|refined-chart|thead-follow|BrandLoader)\b/;

describe("the old class guard", () => {
  it.each(["rpc-directory", "rpc-directory-row", "rpc-directory-list", "text-muted", "text-muted/50", "pool-card", "BrandLoader"])(
    "matches %s",
    text => expect(OLD.test(text)).toBe(true),
  );
  it.each(["@/lib/rpc-directory", "/api/rpc-directory", "rpc-directory-note", "text-muted-foreground"])(
    "does not match %s",
    text => expect(OLD.test(text)).toBe(false),
  );
});

describe("no old UI", () => {
  it("has no old class names or the old loader in src", () => {
    const hits = files("src").flatMap(path => (OLD.test(readFileSync(path, "utf8")) ? [path] : []));
    expect(hits).toEqual([]);
  });
});
