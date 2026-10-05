# SolStat on the Noders UI kit — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rewrite the SolStat UI with the Noders UI kit (shadcn registry) and the Solana network theme, with the same features, texts, URLs, and data.

**Architecture:** The shadcn CLI copies the kit parts into `src/components/ui/ui-kit/`. A client `SiteShell` gives the kit AppShell (Sidebar, TopBar, Footer). Each page and part is rewritten with kit parts; the gaps are small local parts in `src/components/local-ui/` and `src/components/wallet/`. Pure logic (formats, thresholds, filters) moves to `src/lib/` with unit tests. The data layer does not change.

**Tech Stack:** Next.js 16.1 App Router, React 19.2, TypeScript, Tailwind CSS 4, Vitest 2 (Node), the Noders UI kit (Radix, cva, TanStack Table 8, sonner, cmdk, react-hook-form), @solana/wallet-adapter-react.

**Spec:** `docs/superpowers/specs/2026-10-05-solstat-ui-kit-design.md` (binding). Parity checklist: `docs/superpowers/specs/2026-10-05-solstat-ui-inventory.md`. Kit usage notes: `/Users/ruslanglaznyov/Documents/cosmos/noders/ui-kit/packages/ui/README.md` (after Task 1 the kit source is also in `src/components/ui/ui-kit/components/*.tsx`).

## Global Constraints

- Tasks 1–3 and 12 give the full code. Tasks 4–11 give the files, the interfaces, the test code, the checks, and the spec section of each requirement, but not the full JSX: the implementer writes the JSX from the spec, the inventory, today's file, and the kit source. A rewrite of about 5,700 lines of JSX in the plan would only be copied.
- Work in the worktree `/Users/ruslanglaznyov/Documents/cosmos/noders/solana_val_stat/.claude/worktrees/solstat-ui-kit` on branch `worktree-solstat-ui-kit`. Never `cd` to the main checkout. Never use a bare `git stash`.
- Do not change files in `src/components/ui/ui-kit/` after Task 1 (generated kit files). A kit gap is a local part in `src/components/local-ui/` or `src/components/wallet/`.
- Do not change `src/lib/*` (except the files that a task names), `src/app/api/**`, `src/context/**`, or `src/hooks/**` (except `useValidators.ts` in Task 2).
- Import kit parts from `@/components/ui/ui-kit/components/<file>` and `cn` from `@/components/ui/ui-kit/lib/utils`. Import kit format functions from `@/components/ui/ui-kit/lib/format`.
- No new npm package except the ones that the kit items install in Task 1.
- No hard-coded colors and no old class names (`text-ink`, `bg-surface`, `text-muted`, `border-line`, `text-brand`, `.validator-*`, `.pool-*`, …). Use the kit tokens: `bg-background`, `bg-card`, `text-foreground`, `text-muted-foreground`, `text-subtle-foreground`, `border-border`, `border-neutral-200`, `text-primary`, `bg-chart-1`, `text-status-success|warning|error|info`, `bg-status-*`, and the kit typography utilities `headline-1..5`, `subtitle-1..2`, `body-base`, `body-sm`, `body-sm-medium`, `caption`, `overline-text`.
- Keep every text of the inventory, unless the spec section 9 changes it.
- Client components start with `"use client";` (the SolStat style uses double quotes). Server pages stay server components.
- Each task ends with: `npm test` (all pass), `npm run lint` (0 errors), `npx tsc --noEmit` (0 errors). Tasks 1, 5, and 12 also run `npm run build`.
- Commit messages: `feat(ui): …`, `refactor(ui): …`, `test: …`, `chore: …`. 1 commit or more for each task.
- Write code comments in short, plain sentences.

## Review Focus

1. A validator with `name`, `dataCenterKey`, `softwareVersion`, `skipRate`, `tvcPercent`, `estimatedAPY`, or `avatarUrl` set to `null`: each cell and stat shows its placeholder ("-", "N/A", "Not recorded", the initial), never "null", "NaN", or "undefined" (Task 7 test "renders a validator with null fields").
2. Filters or a search that match nothing, and data that becomes shorter: the table shows the EmptyState with "Reset all filters", and the page index is valid (Task 7 tests "shows the empty state" and Task 2 filter tests).
3. The stake-weighted credit mode (`networkStats.creditMode === "stake-weighted"`): no Est. APY column, "Vote efficiency" and "Reward credits" headers, no projected credits (Task 7 test "uses the stake-weighted headers").
4. No wallet extension and no connected wallet during the server render: the wallet parts render "Connect wallet" and the picker texts without an error (Task 4 test "renders the connect button without a wallet").
5. The Alpenglow network (no identity data, no staking, no Trillium, live cluster data): the pages hide the parts that its config disables (Task 6 test "hides the parts that the network does not support" and Task 8 test "hides Trillium and staking parts").

---

### Task 1: Install the kit, the theme, and the fonts

**Files:**
- Create: `components.json`, `src/components/ui/ui-kit/**` (generated), `src/components/ui/ui-kit/README.md`, `tests/kit-install.test.ts`
- Modify: `src/app/globals.css` (replace all), `src/app/layout.tsx` (fonts, `data-network`, no theme script), `src/app/providers.tsx` (TooltipProvider, Toaster), `vitest.config.ts` (include `.tsx`), `eslint.config.mjs` (ignores), `tsconfig.json` (exclude), `package.json` and `package-lock.json` (kit dependencies)

**Interfaces:**
- Produces: the kit parts under `@/components/ui/ui-kit/components/*`, `cn` at `@/components/ui/ui-kit/lib/utils`, format functions at `@/components/ui/ui-kit/lib/format`, chart scale at `@/components/ui/ui-kit/lib/chart-scale`, icons at `@/components/ui/ui-kit/components/icons`.

- [ ] **Step 1: Write the failing test**

Create `tests/kit-install.test.ts`:

```ts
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
```

Note: `button.tsx` may not need the client directive (it can be server-safe). If `button.tsx` has no directive in the kit source, replace `"button"` with `"tooltip"` in the list and record a ruling.

- [ ] **Step 2: Run the test to make sure that it fails**

Run: `npx vitest run tests/kit-install.test.ts`
Expected: FAIL. Vitest does not collect `.ts` tests that import missing modules: `Failed to resolve import "@/components/ui/ui-kit/components/button"`.

- [ ] **Step 3: Configure the test, lint, and type check scopes**

`vitest.config.ts`: change `include: ["tests/**/*.test.ts"]` to `include: ["tests/**/*.test.{ts,tsx}"]`.

`eslint.config.mjs`: add to `globalIgnores([...])` the entries `"ui-kit/**"` and `".claude/**"` (the reference clone and the worktrees of the main checkout). If Step 6 shows lint errors in `src/components/ui/ui-kit/**`, also add `"src/components/ui/ui-kit/**"` (generated code) and record a ruling.

`tsconfig.json`: set `"exclude": ["node_modules", "ui-kit", ".claude"]` (keep the entries that exist).

- [ ] **Step 4: Install the kit**

1. Serve the kit registry (a separate shell, in the background): `python3 -m http.server 6018 --bind 127.0.0.1 --directory /Users/ruslanglaznyov/Documents/cosmos/noders/ui-kit/public/r`. Check `curl -s http://127.0.0.1:6018/line-chart.json | head -c 200`.
2. Create `components.json` with the content of spec section 3.1, but with `"url": "http://127.0.0.1:6018/{name}.json"` and no `headers`.
3. Run (answer "no" to questions that change files outside `src/components/ui/ui-kit/` except `package.json`; answer "yes" to install dependencies):
   ```bash
   npx shadcn@latest add @noders/theme @noders/network-solana @noders/format @noders/chart-scale @noders/icons @noders/button @noders/skeleton @noders/card @noders/input @noders/badge @noders/tabs @noders/copy-button @noders/address-display @noders/feedback-state @noders/spinner @noders/tooltip @noders/popover @noders/dropdown-menu @noders/dialog @noders/sheet @noders/toast @noders/alert @noders/progress @noders/amount @noders/time-ago @noders/status-chip @noders/avatar @noders/entity-identity @noders/chip-list @noders/panel @noders/detail-list @noders/stat-card @noders/code-block @noders/accordion @noders/view-more @noders/data-table @noders/data-table-cells @noders/pagination @noders/breadcrumb @noders/page-container @noders/page-header @noders/footer @noders/network-switcher @noders/sidebar @noders/top-bar @noders/app-shell @noders/label @noders/search-input @noders/checkbox @noders/switch @noders/segmented-control @noders/select @noders/amount-input @noders/chart @noders/line-chart --yes
   ```
4. If the CLI changes `src/app/globals.css` or another file outside the kit folder, revert that file (`git checkout -- <file>`).
5. Restore `components.json` to the exact content of spec section 3.1 (the GitHub URL and the headers). Stop the server.
6. If the CLI cannot install from the server, use spec section 3.3: a Node script in the worktree's `.superpowers` scratch area (not committed) that reads each `public/r/<item>.json` (with its `registryDependencies`, recursively), writes `files[].content` to `src/components/ui/ui-kit/<target without "@ui/ui-kit/">`, and collects `dependencies`; then `npm install <deps>`. Record a ruling.
7. Check: `ls src/components/ui/ui-kit/components | wc -l` (more than 50 files), `ls src/components/ui/ui-kit/styles/networks` (only `solana.css`), `head -1 src/components/ui/ui-kit/components/dialog.tsx` (`'use client';`).

Create `src/components/ui/ui-kit/README.md`:

```markdown
# Noders UI kit (generated)

The shadcn CLI installed these files from the `@noders` registry. Do not change them by hand.

- Source: noders/ui-kit, branch `feat/charts`, commit `956bab7` (2026-10-05). The branch has stage 6a (LineChart, ChartContainer, ChartTooltip, chart-scale) and the DataTable sticky header, which are not on `main` of the kit yet.
- Update: `npx shadcn@latest add @noders/<item> --overwrite` with `GITHUB_TOKEN` set (see `components.json`). Until the kit branch merges, an update from GitHub `main` removes the charts and the sticky header.
- Kit gaps: local parts in `src/components/local-ui/` and `src/components/wallet/`.
```

- [ ] **Step 5: Replace the global CSS, the fonts, and the providers**

`src/app/globals.css` (replace all):

```css
@import "tailwindcss";
@import "../components/ui/ui-kit/styles/base.css";
@import "../components/ui/ui-kit/styles/theme.css";
@import "../components/ui/ui-kit/styles/networks/solana.css";

/* next/font gives its own family names, so the Solana theme gets them here. */
html[data-network="solana"] {
  --Body-font-family: var(--font-inter);
  --Headline-font-family: var(--font-space-grotesk);
}
```

If the kit styles are not at these paths, use the real paths under `src/components/ui/ui-kit/styles/` and change the test.

`src/app/layout.tsx`: replace the Geist imports with

```tsx
import { Inter, Space_Grotesk } from "next/font/google";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const spaceGrotesk = Space_Grotesk({ subsets: ["latin"], variable: "--font-space-grotesk" });
```

and the `RootLayout` return with

```tsx
    <html lang="en" data-network="solana" className={`${inter.variable} ${spaceGrotesk.variable}`}>
      <body className="min-h-screen bg-background font-body text-foreground antialiased">
        <Providers>
          <AppHeader />
          <RouteFrame>{children}</RouteFrame>
          <AppFooter />
        </Providers>
      </body>
    </html>
```

(no `<head>` theme script, no `suppressHydrationWarning`). Keep `metadata`. Task 5 replaces the header and the footer with `SiteShell`.

`src/app/providers.tsx`: wrap the children:

```tsx
"use client";

import { Suspense, type ReactNode } from "react";
import { NetworkProvider } from "@/context/NetworkContext";
import { SolanaWalletProvider } from "@/context/WalletContext";
import { TooltipProvider } from "@/components/ui/ui-kit/components/tooltip";
import { Toaster } from "@/components/ui/ui-kit/components/toast";

export default function Providers({ children }: { children: ReactNode }) {
  // Client-side URL hooks (usePathname in NetworkProvider, wallet adapter
  // state) stay inside a Suspense boundary so static generation keeps working.
  return (
    <Suspense fallback={null}>
      <NetworkProvider>
        <SolanaWalletProvider>
          <TooltipProvider>
            {children}
            <Toaster />
          </TooltipProvider>
        </SolanaWalletProvider>
      </NetworkProvider>
    </Suspense>
  );
}
```

`ThemeToggle` in `AppHeader` reads `solstat-theme`; leave it until Task 5 removes it.

- [ ] **Step 6: Run the tests and the checks**

Run: `npx vitest run tests/kit-install.test.ts` → PASS.
Run: `npm test && npm run lint && npx tsc --noEmit && npm run build` → all pass (lint: 0 errors). The pages look unstyled until their tasks; that is expected.

- [ ] **Step 7: Commit**

```bash
git add components.json src/components/ui src/app/globals.css src/app/layout.tsx src/app/providers.tsx vitest.config.ts eslint.config.mjs tsconfig.json package.json package-lock.json tests/kit-install.test.ts
git commit -m "chore(ui): install the Noders UI kit with the Solana theme"
```

---

### Task 2: Shared formats, tones, filters, and data helpers

**Files:**
- Create: `src/lib/ui-format.ts`, `src/lib/metric-tones.ts`, `src/lib/validator-filters.ts`, `src/lib/client-types.ts`, `tests/fixtures/validators.ts`, `tests/ui-format.test.ts`, `tests/metric-tones.test.ts`, `tests/validator-filters.test.ts`
- Modify: `src/lib/tvc-batches.ts` (add `batchPerformance`), `src/components/ValidatorCharts.tsx` (import `batchPerformance` from the lib, no local copy), `tests/validator-charts.test.ts` (import from `@/lib/tvc-batches`), `src/hooks/useValidators.ts` (`enabled` option), `src/components/ValidatorDetail.tsx` (import `getClientTypeName` from the lib)

**Interfaces:**
- Produces:
  - `formatCompactStake(sol: number): string`, `formatSol(sol: number, digits?: number): string`, `truncateKey(key: string, head?: number, tail?: number): string`, `formatCompactNumber(value: number): string`, `formatEpochEta(seconds: number): string`, `formatUpdatedTime(timestamp: number | string): string`
  - `type MetricTone = "success" | "warning" | "error" | "neutral"`, `tvcTone`, `apyTone`, `commissionTone`, `skipRateTone`, `voteLagTone`, `epochTrendTone`, `identityBalanceTone`, `performanceScoreTone` (each `(value: number | null | undefined) => MetricTone`), `toneTextClass(tone: MetricTone): string`, `isReviewStale(date: string, now?: number, days?: number): boolean`
  - `type ValidatorFilterState`, `DEFAULT_FILTERS`, `type CommissionFilter`, `type StakeSizeFilter`, `type SuperminorityFilter`, `type FilterOption = { value: string; label: string; count: number }`, `countryOf`, `locationOf`, `versionOptions`, `countryOptions`, `filterValidators`, `activeFilterCount`, `COMMISSION_OPTIONS`, `STAKE_SIZE_OPTIONS`, `SUPERMINORITY_OPTIONS`
  - `getClientTypeName(clientType: number | string | null | undefined): string`
  - `batchPerformance(batches)` in `@/lib/tvc-batches`
  - `useValidators(network, { enabled?: boolean })`
  - `makeValidator(overrides?: Partial<ValidatorData>): ValidatorData` in `tests/fixtures/validators.ts`

- [ ] **Step 1: Write the fixture and the failing tests**

Create `tests/fixtures/validators.ts`:

```ts
import type { ValidatorData } from "@/lib/types";

let next = 0;

/** A complete validator with plain values. Each call gets new keys. */
export function makeValidator(overrides: Partial<ValidatorData> = {}): ValidatorData {
  next += 1;
  const id = String(next).padStart(4, "0");
  return {
    votePubkey: `Vote${id}AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA`.slice(0, 44),
    nodePubkey: `Node${id}BBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBB`.slice(0, 44),
    activatedStake: 150_000,
    commission: 5,
    lastVote: 1000,
    rootSlot: 970,
    currentEpochCredits: 200_000,
    epochCredits: 430_000,
    previousEpochCredits: 425_000,
    epochVoteAccount: true,
    delinquent: false,
    tvcPercent: 97.5,
    missedCredits: 1000,
    projectedEpochCredits: 430_000,
    skipRate: 2.5,
    leaderSlots: 40,
    blocksProduced: 39,
    voteCreditsRank: next,
    stakePercent: 0.04,
    estimatedAPY: 6.8,
    creditEfficiency: 98,
    voteLagSlots: 20,
    inSuperminority: false,
    epochCreditsHistory: [],
    tvcBatches: null,
    name: `Validator ${id}`,
    avatarUrl: null,
    website: null,
    details: null,
    softwareVersion: "2.2.1",
    dataCenterKey: "24940-DE-Falkenstein",
    totalScore: 9,
    ...overrides,
  };
}
```

Create `tests/ui-format.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { formatCompactNumber, formatCompactStake, formatEpochEta, formatSol, truncateKey } from "@/lib/ui-format";

describe("ui-format", () => {
  it.each([
    [2_345_678, "2.35M"],
    [1_000_000, "1.00M"],
    [456_700, "456.7K"],
    [1_000, "1.0K"],
    [12.3456, "12.35"],
    [0, "0.00"],
  ])("formatCompactStake(%s) is %s", (sol, text) => {
    expect(formatCompactStake(sol)).toBe(text);
  });

  it("formats SOL with en-US separators and fixed decimals", () => {
    expect(formatSol(1234.567)).toBe("1,234.57");
    expect(formatSol(0.5, 4)).toBe("0.5000");
  });

  it("shortens a key with an ellipsis and keeps a short key", () => {
    expect(truncateKey("Abcd1234567890wxyz")).toBe("Abcd…wxyz");
    expect(truncateKey("Abcd1234567890wxyz", 8, 6)).toBe("Abcd1234…90wxyz");
    expect(truncateKey("Abcdwxyz1")).toBe("Abcdwxyz1");
  });

  it("formats compact numbers in en-US", () => {
    expect(formatCompactNumber(1_234_567)).toBe("1.23M");
    expect(formatCompactNumber(950)).toBe("950");
  });

  it("gives the epoch ETA in hours and minutes, or days and hours from 24 h", () => {
    expect(formatEpochEta(3 * 3600 + 25 * 60)).toBe("3h 25m");
    expect(formatEpochEta(26 * 3600)).toBe("1d 2h");
    expect(formatEpochEta(0)).toBe("0h 0m");
  });
});
```

Create `tests/metric-tones.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import {
  apyTone, commissionTone, epochTrendTone, identityBalanceTone, isReviewStale, performanceScoreTone,
  skipRateTone, toneTextClass, tvcTone, voteLagTone,
} from "@/lib/metric-tones";

describe("metric tones", () => {
  it.each([[95, "success"], [94.9, "warning"], [80, "warning"], [79.9, "error"], [null, "neutral"], [Number.NaN, "neutral"]] as const)("tvcTone(%s) is %s", (value, tone) => {
    expect(tvcTone(value)).toBe(tone);
  });
  it.each([[6, "success"], [5.9, "neutral"], [4, "neutral"], [3.9, "warning"], [null, "neutral"]] as const)("apyTone(%s) is %s", (value, tone) => {
    expect(apyTone(value)).toBe(tone);
  });
  it.each([[10, "neutral"], [10.1, "warning"], [0, "neutral"]] as const)("commissionTone(%s) is %s", (value, tone) => {
    expect(commissionTone(value)).toBe(tone);
  });
  it.each([[10, "success"], [10.1, "warning"], [30, "warning"], [30.1, "error"], [null, "neutral"]] as const)("skipRateTone(%s) is %s", (value, tone) => {
    expect(skipRateTone(value)).toBe(tone);
  });
  it.each([[50, "success"], [51, "neutral"], [150, "neutral"], [151, "warning"]] as const)("voteLagTone(%s) is %s", (value, tone) => {
    expect(voteLagTone(value)).toBe(tone);
  });
  it.each([[-5, "neutral"], [-5.1, "error"], [0, "neutral"], [0.1, "success"]] as const)("epochTrendTone(%s) is %s", (value, tone) => {
    expect(epochTrendTone(value)).toBe(tone);
  });
  it.each([[0.49, "error"], [0.5, "neutral"], [null, "neutral"]] as const)("identityBalanceTone(%s) is %s", (value, tone) => {
    expect(identityBalanceTone(value)).toBe(tone);
  });
  it.each([[80, "success"], [79, "warning"], [50, "warning"], [49, "error"]] as const)("performanceScoreTone(%s) is %s", (value, tone) => {
    expect(performanceScoreTone(value)).toBe(tone);
  });

  it("maps a tone to a kit text class", () => {
    expect(toneTextClass("success")).toBe("text-status-success");
    expect(toneTextClass("warning")).toBe("text-status-warning");
    expect(toneTextClass("error")).toBe("text-status-error");
    expect(toneTextClass("neutral")).toBe("text-foreground");
  });

  it("marks a review date older than 90 days as stale, and an invalid date as not stale", () => {
    const now = Date.parse("2026-10-05T12:00:00Z");
    expect(isReviewStale("2026-07-06", now)).toBe(true);
    expect(isReviewStale("2026-07-08", now)).toBe(false);
    expect(isReviewStale("not a date", now)).toBe(false);
  });
});
```

Create `tests/validator-filters.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { activeFilterCount, countryOf, countryOptions, DEFAULT_FILTERS, filterValidators, locationOf, versionOptions } from "@/lib/validator-filters";
import { makeValidator } from "./fixtures/validators";

describe("validator filters", () => {
  const a = makeValidator({ name: "Alpha", commission: 0, activatedStake: 2_000_000, softwareVersion: "2.2.1", dataCenterKey: "24940-DE-Falkenstein", inSuperminority: true });
  const b = makeValidator({ name: "Beta", commission: 4, activatedStake: 500_000, softwareVersion: "2.2.1", dataCenterKey: "16509-US-Ashburn" });
  const c = makeValidator({ name: null, commission: 8, activatedStake: 50_000, softwareVersion: null, dataCenterKey: null, delinquent: true });
  const d = makeValidator({ name: "Delta", commission: 100, activatedStake: 5_000, softwareVersion: "0.505.2", dataCenterKey: "24940-DE-Nuremberg" });
  const all = [a, b, c, d];

  it("parses the country and the location of a data center key", () => {
    expect(countryOf("24940-DE-Falkenstein")).toBe("DE");
    expect(countryOf(null)).toBeNull();
    expect(countryOf("nodash")).toBeNull();
    expect(locationOf("24940-DE-Falkenstein")).toBe("DE-Falkenstein");
    expect(locationOf("24940-DE")).toBe("24940-DE");
    expect(locationOf(null)).toBeNull();
  });

  it("gives the version and the country options by count, with labels", () => {
    expect(versionOptions(all)).toEqual([
      { value: "2.2.1", label: "v2.2.1 (2)", count: 2 },
      { value: "unknown", label: "Unknown (1)", count: 1 },
      { value: "0.505.2", label: "v0.505.2 (1)", count: 1 },
    ]);
    expect(versionOptions(all, 1)).toHaveLength(1);
    expect(countryOptions(all)).toEqual([
      { value: "DE", label: "DE (2)", count: 2 },
      { value: "US", label: "US (1)", count: 1 },
    ]);
  });

  it("returns all validators with the default filters", () => {
    expect(filterValidators(all, DEFAULT_FILTERS)).toEqual(all);
    expect(activeFilterCount(DEFAULT_FILTERS)).toBe(0);
  });

  it("filters by commission, stake size, version, country, superminority, and delinquency", () => {
    expect(filterValidators(all, { ...DEFAULT_FILTERS, commission: "0" })).toEqual([a]);
    expect(filterValidators(all, { ...DEFAULT_FILTERS, commission: "0-5" })).toEqual([b]);
    expect(filterValidators(all, { ...DEFAULT_FILTERS, commission: "5-10" })).toEqual([c]);
    expect(filterValidators(all, { ...DEFAULT_FILTERS, commission: "10+" })).toEqual([d]);
    expect(filterValidators(all, { ...DEFAULT_FILTERS, stakeSize: "whale" })).toEqual([a]);
    expect(filterValidators(all, { ...DEFAULT_FILTERS, stakeSize: "mid" })).toEqual([b]);
    expect(filterValidators(all, { ...DEFAULT_FILTERS, stakeSize: "small" })).toEqual([c]);
    expect(filterValidators(all, { ...DEFAULT_FILTERS, stakeSize: "micro" })).toEqual([d]);
    expect(filterValidators(all, { ...DEFAULT_FILTERS, version: "unknown" })).toEqual([c]);
    expect(filterValidators(all, { ...DEFAULT_FILTERS, country: "DE" })).toEqual([a, d]);
    expect(filterValidators(all, { ...DEFAULT_FILTERS, superminority: "in" })).toEqual([a]);
    expect(filterValidators(all, { ...DEFAULT_FILTERS, superminority: "out" })).toEqual([b, c, d]);
    expect(filterValidators(all, { ...DEFAULT_FILTERS, showDelinquent: false })).toEqual([a, b, d]);
    expect(activeFilterCount({ ...DEFAULT_FILTERS, commission: "0", country: "DE", search: "x", showDelinquent: false })).toBe(2);
  });

  it("searches the vote key, the node key, the name, and the data center key, without case", () => {
    expect(filterValidators(all, { ...DEFAULT_FILTERS, search: "alpha" })).toEqual([a]);
    expect(filterValidators(all, { ...DEFAULT_FILTERS, search: "ashburn" })).toEqual([b]);
    expect(filterValidators(all, { ...DEFAULT_FILTERS, search: c.votePubkey.slice(0, 8).toLowerCase() })).toEqual([c]);
    expect(filterValidators(all, { ...DEFAULT_FILTERS, search: "no match" })).toEqual([]);
    expect(filterValidators([], DEFAULT_FILTERS)).toEqual([]);
  });
});
```

Change the import in `tests/validator-charts.test.ts` from `@/components/ValidatorCharts` to `@/lib/tvc-batches`.

- [ ] **Step 2: Run the tests to make sure that they fail**

Run: `npx vitest run tests/ui-format.test.ts tests/metric-tones.test.ts tests/validator-filters.test.ts tests/validator-charts.test.ts`
Expected: FAIL (the modules and `batchPerformance` in the lib do not exist).

- [ ] **Step 3: Write the implementation**

Create `src/lib/ui-format.ts`:

```ts
/** Compact SOL amount of the validator table: "2.35M", "456.7K", "12.35". */
export function formatCompactStake(sol: number): string {
  if (sol >= 1_000_000) return `${(sol / 1_000_000).toFixed(2)}M`;
  if (sol >= 1_000) return `${(sol / 1_000).toFixed(1)}K`;
  return sol.toFixed(2);
}

/** SOL with en-US separators and a fixed number of decimals: "1,234.57". */
export function formatSol(sol: number, digits = 2): string {
  return sol.toLocaleString("en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits });
}

/** "Abcd…wxyz". A key that is not longer than head + tail + 1 characters stays. */
export function truncateKey(key: string, head = 4, tail = 4): string {
  if (key.length <= head + tail + 1) return key;
  return `${key.slice(0, head)}…${key.slice(-tail)}`;
}

const compact = new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 2 });

/** "1.23M", "950". */
export function formatCompactNumber(value: number): string {
  return compact.format(value);
}

/** The time left in an epoch: "3h 25m", or "1d 2h" from 24 h. */
export function formatEpochEta(seconds: number): string {
  const hours = Math.floor(seconds / 3600);
  return hours >= 24 ? `${Math.floor(hours / 24)}d ${hours % 24}h` : `${hours}h ${Math.floor((seconds % 3600) / 60)}m`;
}

/** The "Updated" time of a client-side refresh, in the local time of the user (client components only). */
export function formatUpdatedTime(timestamp: number | string): string {
  return new Date(timestamp).toLocaleTimeString();
}
```

Create `src/lib/metric-tones.ts`:

```ts
/** The tone of a metric value. "neutral" is the normal text color. */
export type MetricTone = "success" | "warning" | "error" | "neutral";

const isNumber = (value: number | null | undefined): value is number => typeof value === "number" && Number.isFinite(value);

export function tvcTone(pct: number | null | undefined): MetricTone {
  if (!isNumber(pct)) return "neutral";
  return pct >= 95 ? "success" : pct >= 80 ? "warning" : "error";
}

export function apyTone(pct: number | null | undefined): MetricTone {
  if (!isNumber(pct)) return "neutral";
  return pct >= 6 ? "success" : pct >= 4 ? "neutral" : "warning";
}

export function commissionTone(pct: number | null | undefined): MetricTone {
  return isNumber(pct) && pct > 10 ? "warning" : "neutral";
}

export function skipRateTone(pct: number | null | undefined): MetricTone {
  if (!isNumber(pct)) return "neutral";
  return pct > 30 ? "error" : pct > 10 ? "warning" : "success";
}

export function voteLagTone(slots: number | null | undefined): MetricTone {
  if (!isNumber(slots)) return "neutral";
  return slots > 150 ? "warning" : slots > 50 ? "neutral" : "success";
}

export function epochTrendTone(pct: number | null | undefined): MetricTone {
  if (!isNumber(pct)) return "neutral";
  return pct < -5 ? "error" : pct > 0 ? "success" : "neutral";
}

export function identityBalanceTone(sol: number | null | undefined): MetricTone {
  return isNumber(sol) && sol < 0.5 ? "error" : "neutral";
}

export function performanceScoreTone(score: number | null | undefined): MetricTone {
  if (!isNumber(score)) return "neutral";
  return score >= 80 ? "success" : score >= 50 ? "warning" : "error";
}

const TEXT_CLASS: Record<MetricTone, string> = {
  success: "text-status-success",
  warning: "text-status-warning",
  error: "text-status-error",
  neutral: "text-foreground",
};

export function toneTextClass(tone: MetricTone): string {
  return TEXT_CLASS[tone];
}

/** A review date ("YYYY-MM-DD", UTC) older than `days` days. An invalid date is not stale. */
export function isReviewStale(date: string, now: number = Date.now(), days = 90): boolean {
  const reviewed = Date.parse(`${date}T00:00:00Z`);
  if (Number.isNaN(reviewed)) return false;
  return (now - reviewed) / 86_400_000 > days;
}
```

Create `src/lib/validator-filters.ts`:

```ts
import type { ValidatorData } from "./types";

export type CommissionFilter = "all" | "0" | "0-5" | "5-10" | "10+";
export type StakeSizeFilter = "all" | "whale" | "mid" | "small" | "micro";
export type SuperminorityFilter = "all" | "in" | "out";

export type ValidatorFilterState = {
  search: string;
  showDelinquent: boolean;
  commission: CommissionFilter;
  stakeSize: StakeSizeFilter;
  /** "all", a software version, or "unknown" for no version. */
  version: string;
  /** "all" or a country code of the data center key. */
  country: string;
  superminority: SuperminorityFilter;
};

export const DEFAULT_FILTERS: ValidatorFilterState = {
  search: "",
  showDelinquent: true,
  commission: "all",
  stakeSize: "all",
  version: "all",
  country: "all",
  superminority: "all",
};

export const COMMISSION_OPTIONS: { value: CommissionFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "0", label: "0%" },
  { value: "0-5", label: "0-5%" },
  { value: "5-10", label: "5-10%" },
  { value: "10+", label: "10%+" },
];

export const STAKE_SIZE_OPTIONS: { value: StakeSizeFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "whale", label: "Whale (1M+)" },
  { value: "mid", label: "Mid (100K-1M)" },
  { value: "small", label: "Small (10K-100K)" },
  { value: "micro", label: "Micro (<10K)" },
];

export const SUPERMINORITY_OPTIONS: { value: SuperminorityFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "in", label: "In superminority" },
  { value: "out", label: "Outside superminority" },
];

export type FilterOption = { value: string; label: string; count: number };

/** The country code of a data center key ("24940-DE-Falkenstein" → "DE"). */
export function countryOf(dataCenterKey: string | null): string | null {
  if (!dataCenterKey) return null;
  return dataCenterKey.split("-")[1] || null;
}

/** The location of a data center key ("24940-DE-Falkenstein" → "DE-Falkenstein"), or the key with fewer than 3 parts. */
export function locationOf(dataCenterKey: string | null): string | null {
  if (!dataCenterKey) return null;
  const parts = dataCenterKey.split("-");
  return parts.length >= 3 ? parts.slice(1).join("-") : dataCenterKey;
}

function countedOptions(values: string[], limit: number, label: (value: string, count: number) => string): FilterOption[] {
  const counts = new Map<string, number>();
  for (const value of values) counts.set(value, (counts.get(value) ?? 0) + 1);
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([value, count]) => ({ value, count, label: label(value, count) }));
}

export function versionOptions(validators: ValidatorData[], limit = 8): FilterOption[] {
  return countedOptions(
    validators.map(v => v.softwareVersion || "unknown"),
    limit,
    (value, count) => (value === "unknown" ? `Unknown (${count})` : `v${value} (${count})`),
  );
}

export function countryOptions(validators: ValidatorData[], limit = 12): FilterOption[] {
  return countedOptions(
    validators.flatMap(v => countryOf(v.dataCenterKey) ?? []),
    limit,
    (value, count) => `${value} (${count})`,
  );
}

function matchesCommission(commission: number, filter: CommissionFilter): boolean {
  switch (filter) {
    case "0": return commission === 0;
    case "0-5": return commission > 0 && commission <= 5;
    case "5-10": return commission > 5 && commission <= 10;
    case "10+": return commission > 10;
    default: return true;
  }
}

function matchesStakeSize(stake: number, filter: StakeSizeFilter): boolean {
  switch (filter) {
    case "whale": return stake >= 1_000_000;
    case "mid": return stake >= 100_000 && stake < 1_000_000;
    case "small": return stake >= 10_000 && stake < 100_000;
    case "micro": return stake < 10_000;
    default: return true;
  }
}

/** The validators that match the filters and the search, in the input order. */
export function filterValidators(validators: ValidatorData[], state: ValidatorFilterState): ValidatorData[] {
  const query = state.search.trim().toLowerCase();
  return validators.filter(v => {
    if (!state.showDelinquent && v.delinquent) return false;
    if (!matchesCommission(v.commission, state.commission)) return false;
    if (!matchesStakeSize(v.activatedStake, state.stakeSize)) return false;
    if (state.version !== "all" && (v.softwareVersion || "unknown") !== state.version) return false;
    if (state.country !== "all" && countryOf(v.dataCenterKey) !== state.country) return false;
    if (state.superminority === "in" && !v.inSuperminority) return false;
    if (state.superminority === "out" && v.inSuperminority) return false;
    if (!query) return true;
    return (
      v.votePubkey.toLowerCase().includes(query) ||
      v.nodePubkey.toLowerCase().includes(query) ||
      (v.name?.toLowerCase().includes(query) ?? false) ||
      (v.dataCenterKey?.toLowerCase().includes(query) ?? false)
    );
  });
}

/** The number of filter groups that are not "all" (the search and the delinquent toggle do not count). */
export function activeFilterCount(state: ValidatorFilterState): number {
  return [state.commission, state.stakeSize, state.version, state.country, state.superminority].filter(value => value !== "all").length;
}
```

Create `src/lib/client-types.ts` with `CLIENT_TYPE_NAMES` and `getClientTypeName`, moved without change from `src/components/ValidatorDetail.tsx` lines 19-35 (export both). In `ValidatorDetail.tsx`, delete the local copies and import `getClientTypeName` from `@/lib/client-types`.

Move `batchPerformance` (and its `Batch` type) from `src/components/ValidatorCharts.tsx` to the end of `src/lib/tvc-batches.ts` without change, with `export`. In `ValidatorCharts.tsx`, import it from `@/lib/tvc-batches`.

`src/hooks/useValidators.ts`: change the signature to `export function useValidators(network: Network, { enabled = true }: { enabled?: boolean } = {})`, and the effect to:

```ts
  useEffect(() => {
    if (!enabled) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setData(null);
    fetchData();
    const interval = setInterval(fetchData, 60_000);
    return () => clearInterval(interval);
  }, [fetchData, enabled]);
```

- [ ] **Step 4: Run the tests to make sure that they pass**

Run: `npx vitest run tests/ui-format.test.ts tests/metric-tones.test.ts tests/validator-filters.test.ts tests/validator-charts.test.ts` → PASS.
Run: `npm test && npm run lint && npx tsc --noEmit` → pass.

- [ ] **Step 5: Commit**

```bash
git add src/lib tests src/hooks/useValidators.ts src/components/ValidatorCharts.tsx src/components/ValidatorDetail.tsx
git commit -m "refactor(ui): move formats, metric tones, and validator filters into src/lib"
```

---

### Task 3: Local UI parts (kit gaps)

**Files:**
- Create: `src/components/local-ui/BarList.tsx`, `src/components/local-ui/MetricBar.tsx`, `src/components/local-ui/StackedBar.tsx`, `src/components/local-ui/ComparisonBar.tsx`, `src/components/local-ui/tones.ts`, `tests/local-ui.test.tsx`
- Modify: `src/components/ValidatorAvatar.tsx` (kit Avatar)

**Interfaces:**
- Consumes: `cn` (kit), `Avatar` (kit), `MetricTone` (Task 2), `validatorLogoId` (`@/lib/validator-logo-url`).
- Produces:
  - `BarList({ items: { label: string; value: number; sub?: string; tone?: "chart" | "muted" }[]; max: number; formatValue?: (value: number) => string; className? })`
  - `MetricBar({ value: number | null; max?: number; tone: MetricTone; label?: string; width?: number; className? })`
  - `StackedBar({ segments: { id: string; label: string; value: number; color: string }[]; className? })` — `color` is a CSS color or a kit token `var(--…)`
  - `ComparisonBar({ value: number; median: number; max: number; unit?: string; label: string; className? })`
  - `toneFillClass(tone: MetricTone): string` in `tones.ts`
  - `ValidatorAvatar({ url, name, size?: 28 | 36 | 48, eager? })` (same props as today)

- [ ] **Step 1: Write the failing test**

Create `tests/local-ui.test.tsx`:

```tsx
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
```

- [ ] **Step 2: Run the test to make sure that it fails**

Run: `npx vitest run tests/local-ui.test.tsx`
Expected: FAIL (`Failed to resolve import "@/components/local-ui/BarList"`).

- [ ] **Step 3: Write the implementation**

`src/components/local-ui/tones.ts`:

```ts
import type { MetricTone } from "@/lib/metric-tones";

const FILL: Record<MetricTone, string> = {
  success: "bg-status-success",
  warning: "bg-status-warning",
  error: "bg-status-error",
  neutral: "bg-neutral-500",
};

/** The fill class of a bar in the tone of a metric. */
export function toneFillClass(tone: MetricTone): string {
  return FILL[tone];
}
```

`src/components/local-ui/BarList.tsx`:

```tsx
import { cn } from "@/components/ui/ui-kit/lib/utils";

export type BarListItem = { label: string; value: number; sub?: string; tone?: "chart" | "muted" };

/** A ranked list of horizontal bars. A kit gap: the kit has no bar list. */
export default function BarList({ items, max, formatValue = value => value.toLocaleString("en-US"), className }: {
  items: BarListItem[];
  max: number;
  formatValue?: (value: number) => string;
  className?: string;
}) {
  return (
    <ol data-slot="bar-list" className={cn("m-0 flex list-none flex-col gap-2 p-0", className)}>
      {items.map((item, index) => {
        const width = max > 0 ? Math.min(100, Math.max(1, (item.value / max) * 100)) : 0;
        return (
          <li key={`${item.label}-${index}`} className="flex flex-col gap-1">
            <div className="flex items-center justify-between gap-3 caption">
              <span className="flex min-w-0 items-center gap-2">
                <span className="w-6 shrink-0 text-right font-mono text-subtle-foreground">#{index + 1}</span>
                <span className="truncate text-foreground">{item.label}</span>
              </span>
              <span className="shrink-0 font-mono text-subtle-foreground">{item.sub ?? formatValue(item.value)}</span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-[2px] bg-neutral-200" aria-hidden="true">
              <div className={cn("h-full rounded-[2px]", item.tone === "muted" ? "bg-neutral-500" : "bg-chart-1")} style={{ width: `${Number(width.toFixed(2))}%` }} />
            </div>
          </li>
        );
      })}
    </ol>
  );
}
```

`src/components/local-ui/MetricBar.tsx`:

```tsx
import { cn } from "@/components/ui/ui-kit/lib/utils";
import type { MetricTone } from "@/lib/metric-tones";
import { toneFillClass } from "./tones";

/** A small bar with a value text, for example the skip rate in a table cell. A kit gap: kit Progress has no tone. */
export default function MetricBar({ value, max = 100, tone, label, width = 64, className }: {
  value: number | null;
  max?: number;
  tone: MetricTone;
  label?: string;
  width?: number;
  className?: string;
}) {
  if (value === null || !Number.isFinite(value)) return <span className={cn("caption text-subtle-foreground", className)}>N/A</span>;
  const text = label ?? `${value.toFixed(1)}%`;
  const fill = max > 0 ? Math.min(100, Math.max(0, (value / max) * 100)) : 0;
  return (
    <span data-slot="metric-bar" className={cn("inline-flex items-center gap-2", className)}>
      <span role="img" aria-label={text} className="h-1.5 overflow-hidden rounded-[2px] bg-neutral-200" style={{ width }}>
        <span className={cn("block h-full rounded-[2px]", toneFillClass(tone))} style={{ width: `${Number(fill.toFixed(2))}%` }} />
      </span>
      <span aria-hidden="true" className="caption font-mono text-foreground">{text}</span>
    </span>
  );
}
```

`src/components/local-ui/StackedBar.tsx`:

```tsx
import { cn } from "@/components/ui/ui-kit/lib/utils";
import { DetailItem, DetailList } from "@/components/ui/ui-kit/components/detail-list";

export type StackedBarSegment = { id: string; label: string; value: number; color: string };

/** 1 bar with a segment for each share, and a legend. A kit gap: the kit has no stacked bar. The values are percents of the bar. */
export default function StackedBar({ segments, formatValue = value => value.toFixed(1), className }: {
  segments: StackedBarSegment[];
  formatValue?: (value: number) => string;
  className?: string;
}) {
  return (
    <div data-slot="stacked-bar" className={cn("flex flex-col gap-3", className)}>
      <div className="flex h-2 w-full overflow-hidden rounded-[2px] bg-neutral-200" aria-hidden="true">
        {segments.map(segment => (
          <span key={segment.id} className="block h-full" style={{ width: `${segment.value}%`, backgroundColor: segment.color }} />
        ))}
      </div>
      <DetailList orientation="horizontal">
        {segments.map(segment => (
          <DetailItem
            key={segment.id}
            label={
              <span className="inline-flex items-center gap-2">
                <span aria-hidden="true" className="size-2.5 shrink-0 rounded-[1px]" style={{ backgroundColor: segment.color }} />
                {segment.label}
              </span>
            }
          >
            {formatValue(segment.value)}%
          </DetailItem>
        ))}
      </DetailList>
    </div>
  );
}
```

If the kit `DetailItem` `label` prop accepts only a string, put the color square in the value instead and record a ruling.

`src/components/local-ui/ComparisonBar.tsx`:

```tsx
import { cn } from "@/components/ui/ui-kit/lib/utils";

/** A value bar with a median marker and the difference text. A kit gap. */
export default function ComparisonBar({ label, value, median, max, unit = "", className }: {
  label: string;
  value: number;
  median: number;
  max: number;
  unit?: string;
  className?: string;
}) {
  const scale = (n: number) => (max > 0 ? Math.min(100, Math.max(0, (n / max) * 100)) : 0);
  const difference = value - median;
  const text = difference === 0 ? "At the median" : `${Math.abs(difference).toFixed(1)} pp ${difference > 0 ? "above" : "below"} median`;
  return (
    <div data-slot="comparison-bar" className={cn("flex flex-col gap-2", className)}>
      <div className="flex items-baseline justify-between gap-3">
        <span className="body-sm-medium text-foreground">{label}</span>
        <span className="caption text-subtle-foreground">{value.toFixed(1)}{unit} · {text}</span>
      </div>
      <div role="img" aria-label={`${label} ${value.toFixed(1)}${unit}, ${text}`} className="relative h-2 w-full rounded-[2px] bg-neutral-200">
        <span className="absolute inset-y-0 left-0 rounded-[2px] bg-chart-1" style={{ width: `${scale(value)}%` }} />
        <span className="absolute -inset-y-1 w-0.5 bg-foreground" style={{ left: `${scale(median)}%` }} />
      </div>
    </div>
  );
}
```

Keep the texts of today's `NetworkComparison` where they differ ("x pp above/below"): read `src/components/ValidatorInsights.tsx` and use the same words in `text`; change the test if the words differ, and record a ruling.

`src/components/ValidatorAvatar.tsx` (replace all):

```tsx
import { Avatar } from "@/components/ui/ui-kit/components/avatar";
import { validatorLogoId } from "@/lib/validator-logo-url";

function avatarSource(url: string | null): string | null {
  if (!url) return null;
  try {
    const source = new URL(url);
    if (source.protocol !== "https:" && source.protocol !== "http:") return null;
    // The identity feed still contains HTTP links, which browsers block on HTTPS pages.
    source.protocol = "https:";
    const logoId = validatorLogoId(source.toString());
    return logoId ? `/api/validator-logo/${logoId}` : source.toString();
  } catch {
    return null;
  }
}

const SIZE = { 28: "small", 36: "default", 48: "big" } as const;

/** The kit Avatar with the SolStat logo rules: the https upgrade and the logo proxy. The initial shows until the image loads. */
export default function ValidatorAvatar({ url, name, size = 36 }: { url: string | null; name: string | null; size?: 28 | 36 | 48; eager?: boolean }) {
  return <Avatar src={avatarSource(url) ?? undefined} name={name || "?"} alt="" size={SIZE[size]} />;
}
```

If the kit Avatar `src` prop does not accept `undefined`, pass `null` or omit it; read `src/components/ui/ui-kit/components/avatar.tsx`.

- [ ] **Step 4: Run the tests to make sure that they pass**

Run: `npx vitest run tests/local-ui.test.tsx` → PASS. Then `npm test && npm run lint && npx tsc --noEmit`.

- [ ] **Step 5: Commit**

```bash
git add src/components/local-ui src/components/ValidatorAvatar.tsx tests/local-ui.test.tsx
git commit -m "feat(ui): add local bar parts and the kit validator avatar"
```

---

### Task 4: Wallet parts and the stake form

**Files:**
- Create: `src/components/wallet/WalletPicker.tsx`, `tests/wallet.test.tsx`
- Modify (rewrite): `src/components/ConnectWalletButton.tsx`, `src/components/StakeForm.tsx`

**Interfaces:**
- Consumes: kit `Button`, `Popover`, `DropdownMenu*`, `AddressDisplay`, `Alert`, `AmountInput`, `DetailList`, `toast` (sonner through the kit toast file: read `src/components/ui/ui-kit/components/toast.tsx` for the export), `ValidatorAvatar`, `useValidators(network, { enabled })`, `useNetwork`.
- Produces:
  - `WalletPicker({ onSelected?: () => void })` (default export) — the wallet list and the empty text.
  - `ConnectWalletButton()` (default export, no props) — for the TopBar.
  - `StakeForm` with the props of today: `{ votePubkey, validatorName, commission, estimatedAPY, inSuperminority?, onClose }`.

- [ ] **Step 1: Write the failing test**

Create `tests/wallet.test.tsx`:

```tsx
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import ConnectWalletButton from "@/components/ConnectWalletButton";
import WalletPicker from "@/components/wallet/WalletPicker";
import StakeForm from "@/components/StakeForm";
import { NetworkProvider } from "@/context/NetworkContext";

describe("wallet parts without a wallet", () => {
  it("renders the connect button without a wallet provider", () => {
    const html = renderToStaticMarkup(<NetworkProvider><ConnectWalletButton /></NetworkProvider>);
    expect(html).toContain("Connect wallet");
    expect(html).not.toContain("undefined");
  });

  it("renders the picker empty text when no wallet is detected", () => {
    const html = renderToStaticMarkup(<WalletPicker />);
    expect(html).toContain("No wallets detected.");
    expect(html).toContain("Install Phantom");
  });

  it("renders the stake form connect step without a wallet", () => {
    const html = renderToStaticMarkup(
      <NetworkProvider>
        <StakeForm votePubkey="Vote1111111111111111111111111111111111111111" validatorName="Noders" commission={5} estimatedAPY={6.8} onClose={() => {}} />
      </NetworkProvider>,
    );
    expect(html).toContain("Connect your wallet");
  });
});
```

If `NetworkProvider` needs the Next.js router (`usePathname`), it fails outside Next. In that case, mock it at the top of the test: `vi.mock("next/navigation", () => ({ usePathname: () => "/mainnet", useRouter: () => ({ push() {}, replace() {} }), useSearchParams: () => new URLSearchParams() }))` (import `vi` from vitest), and record a ruling.

- [ ] **Step 2: Run the test to make sure that it fails**

Run: `npx vitest run tests/wallet.test.tsx`
Expected: FAIL (`WalletPicker` does not exist; the old button has other texts).

- [ ] **Step 3: Write the implementation**

Spec section 6.2 and 7.8 are the requirements. Read today's `ConnectWalletButton.tsx` and `StakeForm.tsx` first and keep their logic: the wallet adapter calls, `/api/wallet` (on connect, every 30 s, on menu open), the stake account statuses, the NODERS detection (`name` contains "NODERS", not case-sensitive), "already staked with NODERS", `buildStakeTransaction`, the step texts, the double-submit ref, the success state with the Solscan link (`?cluster=testnet` on testnet), the reset on a network change, `STAKE_RENT_EXEMPT`, the 0.01 SOL fee reserve, the minimum and maximum hints.

`WalletPicker.tsx` (client): `useWallet()`; wallets with `readyState` `Installed` or `Loadable`; each a kit `Button variant="tertiary"` (full width, `startIcon` = `<img src={wallet.adapter.icon} alt="" className="size-5" />`, eslint `@next/next/no-img-element` disabled on that line with a comment: a data URL icon) that calls `select(wallet.adapter.name)` and then `onSelected?.()`. Empty: `<p className="body-sm text-muted-foreground">No wallets detected.</p>` and a kit `Button variant="text" asChild` link "Install Phantom" to `https://phantom.app/` (new tab).

`ConnectWalletButton.tsx` (client, no props): not connected → kit `Popover` with trigger `Button variant="accent"` "Connect wallet" (`loading` with `loadingLabel` "Connecting…" while `connecting`) and `PopoverContent aria-label="Choose a wallet"` with `WalletPicker onSelected` that closes the popover. Connected → kit `DropdownMenu`: trigger `Button variant="tertiary"` with a 8 px `bg-status-success` dot, `truncateKey(address)`, and "{balance} SOL" (4 decimals when known); content as spec 6.2 (labels "Wallet balance", "Active stakes", "Recommended validator"; menu items "Stake with NODERS" (`asChild` next/link to `/{network}/validator/{NODERS nodePubkey}`), "Copy address" (copies with `navigator.clipboard.writeText`, then `toast.success("Address copied")`), "Disconnect" (`className="text-status-error"`)). Validator names and NODERS: `useValidators(network, { enabled: connected })`. A stake row name: the validator name or `truncateKey(vote, 6, 4)`.

`StakeForm.tsx` (client): the kit parts of spec 7.8. The amount: kit `AmountInput` with `decimals={9}`, `denom="SOL"`, `max` = the balance minus the fee reserve (as a decimal string, never below "0"), `value`/`onValueChange` as a decimal string; the logic gets `Number(value)` SOL. The not-connected step: the text "Connect your wallet to stake with {validatorName or the vote key 8…}." and `WalletPicker`.

- [ ] **Step 4: Run the tests to make sure that they pass**

Run: `npx vitest run tests/wallet.test.tsx` → PASS. Then `npm test && npm run lint && npx tsc --noEmit`.

- [ ] **Step 5: Commit**

```bash
git add src/components/wallet src/components/ConnectWalletButton.tsx src/components/StakeForm.tsx tests/wallet.test.tsx
git commit -m "feat(ui): rebuild the wallet button and the stake form with kit parts"
```

---

### Task 5: App shell

**Files:**
- Create: `src/components/SiteShell.tsx`, `tests/site-shell.test.tsx`
- Modify: `src/app/layout.tsx` (use `SiteShell`)
- Delete: `src/components/AppHeader.tsx`, `src/components/AppFooter.tsx`, `src/components/RouteFrame.tsx`, `src/components/ThemeToggle.tsx`, `src/components/NetworkSelector.tsx`
- Modify: `src/app/[network]/Dashboard.tsx` (remove the `ConnectWalletButton` from the header actions and the `headerValidator` modal state; keep the rest for Task 6)

**Interfaces:**
- Consumes: kit `AppShell`, `Sidebar`, `SidebarHeader`, `SidebarContent`, `NavGroup`, `NavLink`, `TopBar`, `Footer`, `NetworkSwitcher`; `useNetwork` (`network`, `setNetwork`), `NETWORKS`, `NETWORK_LIST`; `ConnectWalletButton` (Task 4).
- Produces: `SiteShell({ children })` (default export, client).

- [ ] **Step 1: Write the failing test**

Create `tests/site-shell.test.tsx`:

```tsx
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({
  usePathname: () => "/mainnet/pools",
  useRouter: () => ({ push() {}, replace() {}, prefetch() {} }),
  useSearchParams: () => new URLSearchParams(),
}));

describe("SiteShell", () => {
  it("renders the kit shell with the nav links of the network, the network switcher, the wallet button, and the footer", async () => {
    const { default: SiteShell } = await import("@/components/SiteShell");
    const { NetworkProvider } = await import("@/context/NetworkContext");
    const html = renderToStaticMarkup(<NetworkProvider><SiteShell><p>Page</p></SiteShell></NetworkProvider>);
    for (const text of ["Validators", "Stake pools", "Validator tools", "RPC &amp; snapshots", "Connect wallet", "NODERS LLC", "Page", "SolStat"]) {
      expect(html, text).toContain(text);
    }
    expect(html).toContain('href="/mainnet/pools"');
    expect(html).toContain('data-slot="top-bar"');
    expect(html).toContain('id="main"');
  });
});
```

- [ ] **Step 2: Run the test to make sure that it fails**

Run: `npx vitest run tests/site-shell.test.tsx` → FAIL (no `SiteShell`).

- [ ] **Step 3: Write the implementation**

Spec section 5 is the requirement. Read the kit `app-shell.tsx`, `sidebar.tsx`, `top-bar.tsx`, `footer.tsx`, and `network-switcher.tsx` for the props, and `apps/storybook/stories/shell-parts.tsx` in `noders/ui-kit` for an example. The active rules of today's `AppHeader`: pools when the path contains `/pools`, tools when it contains `/tools`, RPC when it contains `/rpc-snapshots`, else Validators. The `NetworkSwitcher` value is `network`; `onValueChange` calls `setNetwork(value as Network)`. In `layout.tsx`, replace `<AppHeader /><RouteFrame>{children}</RouteFrame><AppFooter />` with `<SiteShell>{children}</SiteShell>`. Delete the 5 files; fix every import of them (search the repository). `OperatorToolDirectory` uses `--app-header-height` for its sticky top: change it to the classes `sticky top-16 lg:top-14` (Task 10 rewrites it).

- [ ] **Step 4: Run the tests and the build**

Run: `npx vitest run tests/site-shell.test.tsx` → PASS. Then `npm test && npm run lint && npx tsc --noEmit && npm run build`.

- [ ] **Step 5: Commit**

```bash
git add -A src/components src/app tests/site-shell.test.tsx
git commit -m "feat(ui): use the kit app shell with the sidebar, top bar, and footer"
```

---

### Task 6: Dashboard page and network parts

**Files:**
- Modify (rewrite): `src/app/[network]/Dashboard.tsx`, `src/components/NetworkStatsBar.tsx`, `src/components/DashboardIntro.tsx`, `src/components/AnalyticsDashboard.tsx`
- Create: `src/components/AlpenglowClusterPanel.tsx`, `src/lib/network-charts.ts`, `tests/network-charts.test.ts`, `tests/dashboard-parts.test.tsx`

**Interfaces:**
- Consumes: kit `PageHeader`, `Button`, `Badge`, `Alert`, `StatCard`, `Progress`, `Accordion*`, `DetailList`, `Panel`, `StatusChip`; `BarList`; `formatEpochEta`, `formatUpdatedTime`; `ValidatorTable` (unchanged until Task 7).
- Produces: `stakeDistribution(validators)`, `dataCenterDistribution(validators)`, `versionDistribution(networkStats)`, `commissionDistribution(validators)` in `src/lib/network-charts.ts`, each returning `{ items: BarListItem[]; max: number; sub?: string }`. They move the data code of today's `AnalyticsDashboard.tsx` without a change of rules (top 20 + "Others (n)", top 15 with "count (x% stake)", top 12 with the latest versions marked `tone: "chart"`, the 6 commission buckets).

- [ ] **Step 1: Write the failing tests**

Create `tests/network-charts.test.ts`. Read today's `AnalyticsDashboard.tsx` first, and write 1 test for each function with `makeValidator` fixtures that checks: the item order, the labels (for example "Others (2)"), the `sub` texts, and `max`; an empty list gives `items: []`. Example for the commission buckets:

```ts
import { describe, expect, it } from "vitest";
import { commissionDistribution } from "@/lib/network-charts";
import { makeValidator } from "./fixtures/validators";

describe("network charts data", () => {
  it("counts validators in the 6 commission buckets", () => {
    const result = commissionDistribution([0, 0, 3, 8, 15, 30, 100].map(commission => makeValidator({ commission })));
    expect(result.items.map(item => [item.label, item.value])).toEqual([
      ["0%", 2], ["1-5%", 1], ["6-10%", 1], ["11-20%", 1], ["21-50%", 1], ["51-100%", 1],
    ]);
    expect(result.max).toBe(2);
  });
});
```

(Use the exact bucket labels and rules of today's code; if they differ from the example, the code of today wins: change the example and record a ruling.)

Create `tests/dashboard-parts.test.tsx` with `renderToStaticMarkup` checks:
- `NetworkStatsBar` with a fixture `NetworkStats` and `EpochInfo` shows "Epoch", "Active validators", "Total stake", "Average skip rate", "More network metrics", and no "NaN".
- `AlpenglowClusterPanel` with a fixture cluster shows "Alpenglow Cluster", "Finality p50 (5m)", and "Anomalies".
- "hides the parts that the network does not support": `NetworkStatsBar` and `DashboardIntro` render without Trillium or identity data (build the fixtures from `src/lib/types.ts`).

- [ ] **Step 2: Run the tests to make sure that they fail**

Run: `npx vitest run tests/network-charts.test.ts tests/dashboard-parts.test.tsx` → FAIL.

- [ ] **Step 3: Write the implementation**

Spec section 7.1 is the requirement; the inventory "Route `/[network]`" and "Other parts" give the texts. Move the data code to `src/lib/network-charts.ts`. `AnalyticsDashboard` uses `BarList` for the 4 panels. `AlpenglowClusterPanel` receives `agLive` and renders the panel of today's `Dashboard.tsx` lines 107-190 with kit parts. `Dashboard.tsx` uses `PageHeader` (title, description, actions), the error `Alert`, the loading states (`StatCard loading`, `DataTable loading` through `ValidatorTable`), and the source line. Remove `BrandLoader` from `Dashboard.tsx` (the file stays until Task 12).

- [ ] **Step 4: Run the tests to make sure that they pass**

Run: `npx vitest run tests/network-charts.test.ts tests/dashboard-parts.test.tsx` → PASS. Then `npm test && npm run lint && npx tsc --noEmit`.

- [ ] **Step 5: Commit**

```bash
git add src/app/[network]/Dashboard.tsx src/components src/lib/network-charts.ts tests
git commit -m "feat(ui): rebuild the dashboard with kit parts"
```

---

### Task 7: Validator table and modal

**Files:**
- Modify (rewrite): `src/components/ValidatorTable.tsx`, `src/components/ValidatorModal.tsx`
- Create: `src/components/validator-table/columns.tsx`, `src/components/validator-table/ValidatorFilters.tsx`, `tests/validator-table.test.tsx`

**Interfaces:**
- Consumes: kit `Panel`, `SearchInput`, `Checkbox`, `Button`, `Badge`, `SegmentedControl`, `SegmentedControlItem`, `Select*`, `DataTable`, `RankCell`, `ChangeCell`, `StatusChip`, `Tooltip*`, `EmptyState`, `Pagination`, `Dialog*`; Task 2 filters, tones, and formats; `MetricBar`; `ValidatorAvatar`; `isValidatorVersionOutdated`, `referenceVersionForClient` (`@/lib/validator-versions`).
- Produces: `ValidatorTable({ validators, networkStats, epochInfo })` (the props of today), `validatorColumns(options: { creditMode: NetworkStats["creditMode"]; pageIndex: number; pageSize: number; referenceVersions: string[] }): ColumnDef<ValidatorData, any>[]`, `ValidatorModal` (the props of today).

- [ ] **Step 1: Write the failing test**

Create `tests/validator-table.test.tsx`:

```tsx
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import ValidatorTable from "@/components/ValidatorTable";
import type { EpochInfo, NetworkStats } from "@/lib/types";
import { makeValidator } from "./fixtures/validators";

const epochInfo = { epoch: 700, slotIndex: 1000, slotsInEpoch: 432000, absoluteSlot: 302401000, blockHeight: 280000000, transactionCount: null } as EpochInfo;
const stats = (creditMode: NetworkStats["creditMode"] = "per-slot") => ({ creditMode, latestVersions: ["2.2.1"] }) as unknown as NetworkStats;

describe("ValidatorTable", () => {
  it("renders the directory panel, the toolbar, and the column headers", () => {
    const html = renderToStaticMarkup(<ValidatorTable validators={[makeValidator(), makeValidator()]} networkStats={stats()} epochInfo={epochInfo} />);
    for (const text of ["Validator directory", "Search validators", "Include delinquent", "Show filters", "Validator", "Stake", "Comm.", "Est. APY", "TVC %", "Credits", "Skip Rate", "Version", "Status"]) {
      expect(html, text).toContain(text);
    }
    expect(html).toContain('data-slot="data-table"');
  });

  it("renders a validator with null fields without null, NaN, or undefined", () => {
    const v = makeValidator({ name: null, dataCenterKey: null, softwareVersion: null, skipRate: null, tvcPercent: null, estimatedAPY: null, avatarUrl: null, totalScore: null });
    const html = renderToStaticMarkup(<ValidatorTable validators={[v]} networkStats={stats()} epochInfo={epochInfo} />);
    expect(html).not.toMatch(/>null<|NaN|undefined/);
    expect(html).toContain("N/A");
  });

  it("uses the stake-weighted headers and hides Est. APY", () => {
    const html = renderToStaticMarkup(<ValidatorTable validators={[makeValidator()]} networkStats={stats("stake-weighted")} epochInfo={epochInfo} />);
    expect(html).toContain("Vote efficiency");
    expect(html).toContain("Reward credits");
    expect(html).not.toContain("Est. APY");
  });

  it("shows the empty state when there is no validator", () => {
    const html = renderToStaticMarkup(<ValidatorTable validators={[]} networkStats={stats()} epochInfo={epochInfo} />);
    expect(html).toContain("No validators match");
    expect(html).toContain("Reset all filters");
  });
});
```

Read the real `NetworkStats` fields in `src/lib/types.ts`: if the reference versions have another name than `latestVersions`, use it in the fixture and record a ruling.

- [ ] **Step 2: Run the test to make sure that it fails**

Run: `npx vitest run tests/validator-table.test.tsx` → FAIL.

- [ ] **Step 3: Write the implementation**

Spec sections 7.2 and 7.3 are the requirements; the inventory "ValidatorTable.tsx" gives the columns, the texts, and the thresholds. Keep `data` of the DataTable stable with `useMemo`. The sorting state is controlled: `useState<SortingState>([{ id: "activatedStake", desc: true }])`. A change of a filter or of the search sets `pageIndex` to 0. The `#` column uses `row.index` within the page: compute it in the cell as `pageIndex * pageSize + (position in the page) + 1` (TanStack `cell.row.index` is the index in the sorted model; read the kit `data-table.tsx` for what the cell context gives, and use the visible position). The Validator column `accessorFn` returns `name ?? votePubkey` for sorting. The skip rate and nullable columns sort with the kit `compareTableValues` (empty values last). `DataTable` `stickyHeader`, `cardsBelow="md"`, `onRowClick` opens `ValidatorModal`. Remove `useFollowingHeader` and the `.thead-follow` code.

- [ ] **Step 4: Run the tests to make sure that they pass**

Run: `npx vitest run tests/validator-table.test.tsx` → PASS. Then `npm test && npm run lint && npx tsc --noEmit`.

- [ ] **Step 5: Commit**

```bash
git add src/components/ValidatorTable.tsx src/components/ValidatorModal.tsx src/components/validator-table tests/validator-table.test.tsx
git commit -m "feat(ui): rebuild the validator table and modal with the kit DataTable and Dialog"
```

---

### Task 8: Validator detail and profile page

**Files:**
- Modify (rewrite): `src/components/ValidatorDetail.tsx`, `src/components/ValidatorInsights.tsx`, `src/components/EpochCarousel.tsx`, `src/components/ValidatorCharts.tsx`, `src/app/[network]/validator/[identity]/ValidatorPageClient.tsx`, `src/app/[network]/validator/[identity]/loading.tsx`
- Create: `src/components/validator-detail/IdentitySection.tsx`, `WarningsSection.tsx`, `MetricsSection.tsx`, `TrilliumSections.tsx`, `InfrastructureSection.tsx`, `AlpenglowSections.tsx`, `HistorySections.tsx`, `tests/validator-detail.test.tsx`
- Modify: `tests/validator-insights.test.ts` (remove the `EpochRibbon` test and its import), `tests/epoch-carousel.test.ts` (only if an import path changes)

**Interfaces:**
- Consumes: kit parts of spec 7.4–7.7; `LineChart`, `ChartTooltip`; `StackedBar`, `ComparisonBar`, `MetricBar`, `ValidatorAvatar`; Task 2 libs; `StakeForm` (Task 4).
- Produces: `ValidatorDetail` with the props of today; `NetworkComparison`, `StakeSources` (exports of `ValidatorInsights.tsx`, the props of today); `EpochCarousel` and `selectEpochs` (the exports of today); `TvcBatchChart({ batches })`.

- [ ] **Step 1: Write the failing test**

Create `tests/validator-detail.test.tsx` with `renderToStaticMarkup` checks (mock `next/navigation` as in Task 5, and wrap in `NetworkProvider`):
- The modal mode (`showFullPageLink`) shows the name, "Full Details", the primary metric labels (Activated Stake, Commission, Estimated APY, TVC %, Skip Rate, Vote Lag), and no "Alpenglow".
- "hides Trillium and staking parts": with `trilliumData` null, no "Revenue & APY"; the "Stake SOL" button follows `NETWORKS[network].supportsStaking`.
- With `tvcBatches` of 3 snapshots, the HTML has "TVC Batch Performance" and the line chart `aria-label` "Interval TVC compared with the network best".
- No "NaN", "undefined", or ">null<" with the null fixture of Task 7.

The existing tests `tests/epoch-carousel.test.ts` and `tests/validator-insights.test.ts` (without `EpochRibbon`) must pass after the rewrite with their strings.

- [ ] **Step 2: Run the test to make sure that it fails**

Run: `npx vitest run tests/validator-detail.test.tsx` → FAIL (the section files do not exist, or the texts differ).

- [ ] **Step 3: Write the implementation**

Spec sections 7.4–7.7 are the requirements; the inventory "ValidatorDetail.tsx" gives the sections, the texts, and the thresholds. Split the file as spec 7.5 says. `EpochRibbon` and `CreditChart` are removed. `TvcBatchChart` uses `batchPerformance` from `@/lib/tvc-batches` and the props of spec 7.7. Keep the `StakeSources` inline widths (the test counts `width:10%`).

- [ ] **Step 4: Run the tests to make sure that they pass**

Run: `npx vitest run tests/validator-detail.test.tsx tests/epoch-carousel.test.ts tests/validator-insights.test.ts tests/validator-charts.test.ts` → PASS. Then `npm test && npm run lint && npx tsc --noEmit`.

- [ ] **Step 5: Commit**

```bash
git add src/components src/app/[network]/validator tests
git commit -m "feat(ui): rebuild the validator detail and profile page with kit parts"
```

---

### Task 9: Stake pools pages

**Files:**
- Modify (rewrite): `src/app/[network]/pools/PoolsClient.tsx`, `src/app/[network]/pools/page.tsx` (only the markup), `src/app/[network]/pools/[pool]/page.tsx` (only the markup), `src/app/[network]/pools/[pool]/loading.tsx`, `src/components/PoolCatalogueTable.tsx`, `src/components/PoolVerdictTable.tsx`, `src/components/PoolMembers.tsx`, `src/components/PoolRequirements.tsx`
- Create: `tests/pools-ui.test.tsx`

**Interfaces:**
- Consumes: kit parts of spec 7.9–7.11; `isReviewStale`; `ValidatorAvatar`.
- Produces: the same exports and props of today for each file; `tests/pages-pools.test.ts` must pass without a change.

- [ ] **Step 1: Write the failing test**

Create `tests/pools-ui.test.tsx` with `renderToStaticMarkup` checks:
- `PoolVerdictTable` with 5 verdicts (statuses `in`, `eligible`, `blocked`, `closed`, `unknown`; build them from the types in `src/lib/pool-criteria.ts` or `src/lib/pools.ts`) shows "Listed in pool", "Potentially eligible", "Criteria not met", "Closed", "Needs review", and `data-slot="data-table"`; an empty list shows "No pool channels in the registry."
- `PoolCatalogueTable` with the fixture `tests/fixtures/pool-index.json` (read how `tests/api-pools.test.ts` or `tests/pools.test.ts` build a catalogue) shows "pools &amp; delegation programs", "Search pools", and "View criteria".
- `PoolRequirements` renders the "Requirements" button.

- [ ] **Step 2: Run the test to make sure that it fails**

Run: `npx vitest run tests/pools-ui.test.tsx` → FAIL (texts or slots differ).

- [ ] **Step 3: Write the implementation**

Spec sections 7.9–7.11 are the requirements; the inventory "Route `/[network]/pools`", "PoolCatalogueTable.tsx", "PoolVerdictTable.tsx", "Route `/[network]/pools/[pool]`", and "PoolMembers.tsx" give the texts. The criteria drawer and the requirements drawer are kit `Sheet`s (no `<dialog>` element, no body scroll code). Remove `BrandLoader` from these files.

- [ ] **Step 4: Run the tests to make sure that they pass**

Run: `npx vitest run tests/pools-ui.test.tsx tests/pages-pools.test.ts` → PASS. Then `npm test && npm run lint && npx tsc --noEmit`.

- [ ] **Step 5: Commit**

```bash
git add src/app/[network]/pools src/components tests/pools-ui.test.tsx
git commit -m "feat(ui): rebuild the stake pool pages with kit parts"
```

---

### Task 10: Validator tools pages

**Files:**
- Modify (rewrite): `src/app/[network]/tools/page.tsx` (markup), `src/app/[network]/tools/ValidatorToolsClient.tsx`, `src/app/[network]/tools/validator-lookup/page.tsx` (markup if any), `src/components/OperatorToolDirectory.tsx`
- Create: `tests/tools-ui.test.tsx`

**Interfaces:**
- Consumes: kit parts of spec 7.12; `PoolVerdictTable` (Task 9); `operator-tools` and `validator-tools` libs (no change).
- Produces: the same exports of today.

- [ ] **Step 1: Write the failing test**

Create `tests/tools-ui.test.tsx`: `OperatorToolDirectory` (with the real tool list of `src/lib/operator-tools.ts`) shows "All tools", each group name, "OPEN SOURCE", "Source code", a `data-slot="segmented-control"` filter (read the kit file for the slot name), and the sticky classes `sticky top-16 lg:top-14`.

- [ ] **Step 2: Run the test to make sure that it fails**

Run: `npx vitest run tests/tools-ui.test.tsx` → FAIL.

- [ ] **Step 3: Write the implementation**

Spec section 7.12 is the requirement; the inventory "Route `/[network]/tools`" gives the texts.

- [ ] **Step 4: Run the tests to make sure that they pass**

Run: `npx vitest run tests/tools-ui.test.tsx tests/validator-tools.test.ts` → PASS. Then `npm test && npm run lint && npx tsc --noEmit`.

- [ ] **Step 5: Commit**

```bash
git add src/app/[network]/tools src/components/OperatorToolDirectory.tsx tests/tools-ui.test.tsx
git commit -m "feat(ui): rebuild the validator tools pages with kit parts"
```

---

### Task 11: RPC and snapshots page

**Files:**
- Modify (rewrite): `src/app/[network]/rpc-snapshots/page.tsx` (markup), `src/app/[network]/rpc-snapshots/RpcDirectoryClient.tsx`
- Create: `tests/rpc-ui.test.tsx`

**Interfaces:**
- Consumes: kit parts of spec 7.13; `rpc-directory` lib (no change).
- Produces: the same exports of today.

- [ ] **Step 1: Write the failing test**

Create `tests/rpc-ui.test.tsx`: the server render of `RpcDirectoryClient` (mock `next/navigation`, wrap in `NetworkProvider`) shows "Cluster RPC nodes", "Find a node", and the loading state (`aria-busy="true"` or a kit Skeleton slot), with no "NaN".

- [ ] **Step 2: Run the test to make sure that it fails**

Run: `npx vitest run tests/rpc-ui.test.tsx` → FAIL.

- [ ] **Step 3: Write the implementation**

Spec section 7.13 is the requirement; the inventory "Route `/[network]/rpc-snapshots`" gives the texts. Use the kit `CopyButton` for the copy actions (it shows "Copied" and the failure text).

- [ ] **Step 4: Run the tests to make sure that they pass**

Run: `npx vitest run tests/rpc-ui.test.tsx tests/rpc-directory.test.ts` → PASS. Then `npm test && npm run lint && npx tsc --noEmit`.

- [ ] **Step 5: Commit**

```bash
git add src/app/[network]/rpc-snapshots tests/rpc-ui.test.tsx
git commit -m "feat(ui): rebuild the RPC and snapshots page with kit parts"
```

---

### Task 12: Clean-up, screenshots, and the final check

**Files:**
- Delete: `src/components/BrandLoader.tsx` and any file that no import uses any more (check with `grep -rn "from \"@/components/<Name>\"" src tests`).
- Modify: `src/app/globals.css` (only if old rules came back), `AGENTS.md` (the UI section: the kit, the shell, the local parts, the removed theme toggle), `.gitignore` (`/screenshots/`)
- Create: `scripts/screenshots.mjs`, `tests/no-old-classes.test.ts`

- [ ] **Step 1: Write the failing test**

Create `tests/no-old-classes.test.ts`:

```ts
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

const OLD = /\b(text-ink|bg-surface|bg-canvas|bg-subtle|border-line|text-muted\b|text-brand|bg-brand|brand-loader|validator-avatar|pool-card|pool-catalogue|rpc-directory|tool-row|network-selector|app-header|app-footer|route-frame|refined-chart|thead-follow|BrandLoader)\b/;

describe("no old UI", () => {
  it("has no old class names or the old loader in src", () => {
    const hits = files("src").flatMap(path => (OLD.test(readFileSync(path, "utf8")) ? [path] : []));
    expect(hits).toEqual([]);
  });
});
```

- [ ] **Step 2: Run the test to make sure that it fails**

Run: `npx vitest run tests/no-old-classes.test.ts` → FAIL if any old name remains (at least `BrandLoader.tsx`).

- [ ] **Step 3: Remove the rest**

Delete `BrandLoader.tsx` and the other unused files. Replace each old class name that the test finds with the kit token of the Global Constraints. Update `AGENTS.md` (the "Provider Hierarchy", "Component Relationships", and a new "UI kit" section: the install, `src/components/ui/ui-kit/README.md`, the local parts, the Solana theme, the sidebar shell). Add `/screenshots/` to `.gitignore`.

Create `scripts/screenshots.mjs` (spec 11.3): it takes the base URL from `process.argv[2]` (default `http://localhost:3000`), gets the first validator from `/api/validators?network=mainnet` and the first pool from `/api/pools`, visits the routes at 375 px and 1440 px with Playwright (`import { chromium } from "playwright"`; run it with `npx -y -p playwright@1 node scripts/screenshots.mjs`, `channel: "chrome"`), waits for `networkidle` (timeout 30 s, a timeout is not a failure), saves `screenshots/<route>-<width>.png`, and prints each route where `document.documentElement.scrollWidth > window.innerWidth`.

- [ ] **Step 4: Run all checks and the screenshots**

Run: `npx vitest run tests/no-old-classes.test.ts` → PASS.
Run: `npm test && npm run lint && npx tsc --noEmit && npm run build` → all pass.
Run the server: `npm run start -- -p 3100` (in the background), then `npx -y -p playwright@1 node scripts/screenshots.mjs http://localhost:3100`. Expected: the images exist and no route prints a horizontal scroll problem. Look at each image: the Solana theme, no overlap, no unstyled part. Stop the server.

- [ ] **Step 5: Commit**

```bash
git add -A src tests scripts AGENTS.md .gitignore
git commit -m "chore(ui): remove the old UI code and add the screenshot check"
```
