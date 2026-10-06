import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

function files(dir: string): string[] {
  return readdirSync(dir).flatMap(name => {
    const path = join(dir, name);
    if (path.includes("components/ui/ui-kit")) return [];
    return statSync(path).isDirectory() ? files(path) : /\.tsx?$/.test(name) ? [path] : [];
  });
}

// The text size, weight, line height, and letter spacing come from the kit type utilities (headline-*, subtitle-*,
// body-*, caption, overline-text, button-*, table-*, chip-text, code-text). font-mono sets only the family.
const PLAIN = /\b(text-(xs|sm|base|lg|xl|[2-9]xl)|text-\[\d[^\]]*\]|leading-[\w[\].]+|tracking-[\w[\].-]+|font-(thin|extralight|light|normal|medium|semibold|bold|extrabold|black))(?![\w-])/;

describe("the plain text class guard", () => {
  it.each(["text-xs", "text-sm", "text-2xl", "text-[13px]", "leading-6", "leading-[22px]", "tracking-wide", "font-medium", "font-normal", "font-bold"])(
    "matches %s",
    text => expect(PLAIN.test(text)).toBe(true),
  );
  it.each(["text-foreground", "text-muted-foreground", "text-status-warning", "font-mono", "font-body", "body-sm", "caption", "text-sm-foo"])(
    "does not match %s",
    text => expect(PLAIN.test(text)).toBe(false),
  );
});

describe("kit typography in SolStat", () => {
  it("uses no plain Tailwind text size, weight, line height, or letter spacing classes in src", () => {
    const hits = files("src").flatMap(path =>
      readFileSync(path, "utf8").split("\n").flatMap((line, index) => (PLAIN.test(line) ? [`${path}:${index + 1}: ${line.match(PLAIN)?.[0]}`] : [])),
    );
    expect(hits).toEqual([]);
  });

  it("has the kit type utilities that came from the super-app", () => {
    const theme = readFileSync("src/components/ui/ui-kit/styles/theme.css", "utf8");
    for (const name of ["body-default", "label-text", "body-lg", "body-article", "body-xs", "table-link", "table-header", "chip-text", "code-text", "gradient-text"]) {
      expect(theme, name).toContain(`@utility ${name} {`);
    }
  });

  it("imports the opt-in default text after the theme, and points the kit mono font to the loaded JetBrains Mono", () => {
    const css = readFileSync("src/app/globals.css", "utf8");
    const theme = css.indexOf('@import "../components/ui/ui-kit/styles/theme.css";');
    expect(theme).toBeGreaterThan(-1);
    expect(css.indexOf('@import "../components/ui/ui-kit/styles/typography-base.css";')).toBeGreaterThan(theme);
    expect(css).toContain("--mono-font-family: var(--font-jetbrains-mono);");
    const layout = readFileSync("src/app/layout.tsx", "utf8");
    expect(layout).toMatch(/JetBrains_Mono\(\{[^}]*variable: "--font-jetbrains-mono"/);
    expect(layout).toMatch(/className=\{`[^`]*\$\{jetbrainsMono\.variable\}/);
  });
});
