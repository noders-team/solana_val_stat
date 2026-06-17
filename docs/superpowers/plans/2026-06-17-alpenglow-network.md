# Alpenglow Testnet Support Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add Solana's Alpenglow volunteer testnet as a third view-only network on the dashboard, reusing the unified board.

**Architecture:** Introduce a central network registry (`src/lib/networks.ts`) holding RPC URL + capability flags per network, replacing the `RPC_URLS` constant currently duplicated across four files and scattered `network === "mainnet"` checks. Alpenglow is a registry entry with all capability flags off (no identity, no staking, no Trillium). The RPC returns standard Solana JSON-RPC, so all metric computation is reused unchanged.

**Tech Stack:** Next.js 16 (App Router), React 19, TypeScript, @solana/web3.js.

> **Testing note:** This project has no test framework (per CLAUDE.md). There is no `tsc`/`next` unless `npm install` has been run. Each task is verified with `node_modules/.bin/tsc --noEmit` (type check = our compile gate); the final task runs `npm run lint`, `npm run build`, and targeted manual/curl checks. Commit after each task.

---

## File Structure

- **Create** `src/lib/networks.ts` — single source of truth: `Network` type, `NETWORKS` registry, `NETWORK_LIST`, `isValidNetwork`, `getRpcUrl`.
- **Modify** `src/lib/types.ts` — import `Network` from `networks.ts` for local use and re-export it (keeps all existing `@/lib/types` imports working).
- **Modify** `src/lib/solana.ts` — use `getRpcUrl`; skip identity fetch when `!supportsIdentity`; suppress version-latest when `!supportsIdentity`.
- **Modify** `src/app/api/rpc/route.ts`, `src/app/api/wallet/route.ts`, `src/app/api/validator/[identity]/route.ts`, `src/app/api/validators/route.ts`, `src/app/api/epoch-history/route.ts` — use `getRpcUrl` / `isValidNetwork`.
- **Modify** `src/app/page.tsx` — render tabs from `NETWORK_LIST`.
- **Modify** `src/app/validator/[identity]/ValidatorPageClient.tsx` — render tabs from registry; gate Trillium on `supportsTrillium`.
- **Modify** `src/components/ValidatorDetail.tsx` — gate the Stake button on `supportsStaking`.

---

## Task 1: Central network registry

**Files:**
- Create: `src/lib/networks.ts`
- Modify: `src/lib/types.ts:96`

- [ ] **Step 1: Create the registry module**

Create `src/lib/networks.ts`:

```ts
// Single source of truth for supported networks.

export type Network = "mainnet" | "testnet" | "alpenglow";

export interface NetworkConfig {
  key: Network;
  label: string;
  rpcUrl: string;
  /** validators.app provides names/avatars/scores/software versions. */
  supportsIdentity: boolean;
  /** Wallet staking (StakeForm) is offered. */
  supportsStaking: boolean;
  /** Trillium rewards data is available. */
  supportsTrillium: boolean;
}

export const NETWORKS: Record<Network, NetworkConfig> = {
  mainnet: {
    key: "mainnet",
    label: "Mainnet",
    rpcUrl: "https://api.mainnet-beta.solana.com",
    supportsIdentity: true,
    supportsStaking: true,
    supportsTrillium: true,
  },
  testnet: {
    key: "testnet",
    label: "Testnet",
    rpcUrl: "https://api.testnet.solana.com",
    supportsIdentity: true,
    supportsStaking: true,
    supportsTrillium: false,
  },
  alpenglow: {
    key: "alpenglow",
    label: "Alpenglow",
    rpcUrl: "https://rpc.ag.validblocks.com/",
    supportsIdentity: false,
    supportsStaking: false,
    supportsTrillium: false,
  },
};

// Display/tab order.
export const NETWORK_LIST: NetworkConfig[] = [
  NETWORKS.mainnet,
  NETWORKS.testnet,
  NETWORKS.alpenglow,
];

export function isValidNetwork(value: unknown): value is Network {
  return typeof value === "string" && value in NETWORKS;
}

export function getRpcUrl(network: Network): string {
  return NETWORKS[network].rpcUrl;
}
```

- [ ] **Step 2: Re-point the `Network` type in types.ts**

In `src/lib/types.ts`, add this as the FIRST line of the file (before any type
definitions, to satisfy the `import/first` lint rule):

```ts
import type { Network } from "./networks";
```

Then replace the definition at line 96:

```ts
export type Network = "testnet" | "mainnet";
```

with the re-export:

```ts
export type { Network };
```

The `import type` gives local files-internal uses of `Network` (e.g. `network: Network` fields on interfaces) a binding, and the `export type { Network }` re-export keeps every existing `import { Network } from "@/lib/types"` working.

- [ ] **Step 3: Type-check**

Run: `node_modules/.bin/tsc --noEmit`
Expected: no errors. (All `Network` consumers now resolve to the 3-value union.)

- [ ] **Step 4: Commit**

```bash
git add src/lib/networks.ts src/lib/types.ts
git commit -m "feat: add central network registry with capability flags"
```

---

## Task 2: Wire solana.ts to the registry

**Files:**
- Modify: `src/lib/solana.ts` (RPC_URLS removal, identity gate, version gate)

- [ ] **Step 1: Replace the local RPC_URLS with the registry**

In `src/lib/solana.ts`, delete the local constant (lines 5-8):

```ts
const RPC_URLS: Record<Network, string> = {
  testnet: "https://api.testnet.solana.com",
  mainnet: "https://api.mainnet-beta.solana.com",
};
```

Add to the imports near the top:

```ts
import { NETWORKS, getRpcUrl } from "./networks";
```

Then change the connection construction (around line 364):

```ts
const connection = new Connection(RPC_URLS[network], "confirmed");
```

to:

```ts
const connection = new Connection(getRpcUrl(network), "confirmed");
```

- [ ] **Step 2: Skip identity fetch for networks without identity support**

In `fetchValidatorIdentities`, add this as the FIRST statement (before `const now = Date.now();`):

```ts
// Networks without an identity source (e.g. Alpenglow) get no names/avatars;
// returning empty here also prevents falling back to another network's data.
if (!NETWORKS[network].supportsIdentity) return new Map();
```

- [ ] **Step 3: Suppress version-latest detection when identity is unavailable**

Per-validator `softwareVersion` is identity-derived, so on identity-less networks it is all `null` and the version distribution naturally shows "unknown". The only thing to suppress is pushing the RPC `getVersion` string as the authoritative "latest". At the `computeVersionDistribution` call site (around line 571):

```ts
const { distribution: versionDistribution, latestVersions } =
  computeVersionDistribution(validators, rpcVersion);
```

change to:

```ts
const { distribution: versionDistribution, latestVersions } =
  computeVersionDistribution(
    validators,
    NETWORKS[network].supportsIdentity ? rpcVersion : null,
  );
```

- [ ] **Step 4: Type-check**

Run: `node_modules/.bin/tsc --noEmit`
Expected: no errors.

- [ ] **Step 5: Commit**

```bash
git add src/lib/solana.ts
git commit -m "feat: gate identity and version detection by network capability"
```

---

## Task 3: Wire API routes to the registry

**Files:**
- Modify: `src/app/api/rpc/route.ts`
- Modify: `src/app/api/wallet/route.ts`
- Modify: `src/app/api/validator/[identity]/route.ts`
- Modify: `src/app/api/validators/route.ts`
- Modify: `src/app/api/epoch-history/route.ts`

- [ ] **Step 1: rpc/route.ts**

Remove the local `RPC_URLS` constant (lines 6-9). Add import:

```ts
import { getRpcUrl, isValidNetwork } from "@/lib/networks";
```

Replace the validation:

```ts
if (network !== "testnet" && network !== "mainnet") {
  return NextResponse.json({ error: "invalid network" }, { status: 400 });
}
```

with:

```ts
if (!isValidNetwork(network)) {
  return NextResponse.json({ error: "invalid network" }, { status: 400 });
}
```

Replace `fetch(RPC_URLS[network], {` with `fetch(getRpcUrl(network), {`.

- [ ] **Step 2: wallet/route.ts**

Remove the local `RPC_URLS` constant. Add import:

```ts
import { getRpcUrl, isValidNetwork } from "@/lib/networks";
```

Replace the validation:

```ts
if (network !== "testnet" && network !== "mainnet") {
  return NextResponse.json({ error: "invalid network" }, { status: 400 });
}
```

with:

```ts
if (!isValidNetwork(network)) {
  return NextResponse.json({ error: "invalid network" }, { status: 400 });
}
```

Replace `new Connection(RPC_URLS[network], "confirmed")` with `new Connection(getRpcUrl(network), "confirmed")`.

- [ ] **Step 3: validator/[identity]/route.ts**

Remove the local `RPC_URLS` constant (lines 7-10). Add to imports:

```ts
import { NETWORKS, getRpcUrl, isValidNetwork } from "@/lib/networks";
```

Replace `new Connection(RPC_URLS[network], "confirmed")` (in `fetchAccountBalances`) with `new Connection(getRpcUrl(network), "confirmed")`.

Replace the network-param validation:

```ts
if (networkParam && networkParam !== "testnet" && networkParam !== "mainnet") {
  return NextResponse.json(
    { error: "Invalid network. Use 'testnet' or 'mainnet'" },
    { status: 400 },
  );
}
```

with:

```ts
if (networkParam && !isValidNetwork(networkParam)) {
  return NextResponse.json(
    { error: "Invalid network" },
    { status: 400 },
  );
}
```

Replace the default search list:

```ts
const networksToSearch: Network[] = networkParam
  ? [networkParam]
  : ["testnet", "mainnet"];
```

with:

```ts
const networksToSearch: Network[] = networkParam
  ? [networkParam]
  : (Object.keys(NETWORKS) as Network[]);
```

- [ ] **Step 4: validators/route.ts**

Add import:

```ts
import { isValidNetwork } from "@/lib/networks";
```

Replace the validation:

```ts
if (network !== "testnet" && network !== "mainnet") {
  return NextResponse.json(
    { error: "Invalid network. Use 'testnet' or 'mainnet'" },
    { status: 400 },
  );
}
```

with:

```ts
if (!isValidNetwork(network)) {
  return NextResponse.json(
    { error: "Invalid network" },
    { status: 400 },
  );
}
```

(Leave the default `searchParams.get("network") || "testnet"` as-is.)

- [ ] **Step 5: epoch-history/route.ts**

Add import:

```ts
import { isValidNetwork } from "@/lib/networks";
```

Replace the validation:

```ts
if (network !== "testnet" && network !== "mainnet") {
  return NextResponse.json(
    { error: "Invalid network. Use 'testnet' or 'mainnet'" },
    { status: 400 },
  );
}
```

with:

```ts
if (!isValidNetwork(network)) {
  return NextResponse.json(
    { error: "Invalid network" },
    { status: 400 },
  );
}
```

- [ ] **Step 6: Type-check**

Run: `node_modules/.bin/tsc --noEmit`
Expected: no errors.

- [ ] **Step 7: Commit**

```bash
git add src/app/api/rpc/route.ts src/app/api/wallet/route.ts "src/app/api/validator/[identity]/route.ts" src/app/api/validators/route.ts src/app/api/epoch-history/route.ts
git commit -m "refactor: drive API route RPC URLs and network validation from registry"
```

---

## Task 4: Add Alpenglow tab and gate Trillium in the UI

**Files:**
- Modify: `src/app/page.tsx:15-18,28,169`
- Modify: `src/app/validator/[identity]/ValidatorPageClient.tsx:11-14,25`

- [ ] **Step 1: page.tsx — render tabs from the registry**

Add import:

```ts
import { NETWORK_LIST } from "@/lib/networks";
```

Delete the local array (lines 15-18):

```ts
const NETWORKS: { key: Network; label: string; rpc: string }[] = [
  { key: "mainnet", label: "Mainnet", rpc: "api.mainnet-beta.solana.com" },
  { key: "testnet", label: "Testnet", rpc: "api.testnet.solana.com" },
];
```

Replace the `currentNet` lookup (line 28):

```ts
const currentNet = NETWORKS.find((n) => n.key === network)!;
```

with:

```ts
const currentNet = NETWORK_LIST.find((n) => n.key === network)!;
```

Update the tabs `.map` to iterate `NETWORK_LIST` instead of the deleted `NETWORKS` (the loop body uses `net.key` / `net.label`, both present on `NetworkConfig`):

```tsx
{NETWORK_LIST.map((net) => (
```

Update the RPC host display (line 169), since the registry field is `rpcUrl` (a full URL) not `rpc` (a bare host):

```tsx
Data source: Solana {currentNet.label} RPC ({currentNet.rpc})
```

becomes:

```tsx
Data source: Solana {currentNet.label} RPC ({new URL(currentNet.rpcUrl).host})
```

- [ ] **Step 2: ValidatorPageClient — render tabs from the registry and gate Trillium**

Add import:

```ts
import { NETWORK_LIST, NETWORKS } from "@/lib/networks";
```

Delete the local array (lines 11-14):

```ts
const NETWORKS: { key: Network; label: string }[] = [
  { key: "mainnet", label: "Mainnet" },
  { key: "testnet", label: "Testnet" },
];
```

Update the tabs `.map` (further down in the file) to iterate `NETWORK_LIST` instead of the deleted local `NETWORKS` (loop body uses `net.key` / `net.label`).

Replace the Trillium gate (line 25):

```ts
const trilliumIdentity = network === "mainnet" && data?.validator.nodePubkey ? data.validator.nodePubkey : null;
```

with:

```ts
const trilliumIdentity =
  NETWORKS[network].supportsTrillium && data?.validator.nodePubkey
    ? data.validator.nodePubkey
    : null;
```

- [ ] **Step 3: Type-check**

Run: `node_modules/.bin/tsc --noEmit`
Expected: no errors. (Note: deleting the local `NETWORKS` arrays may leave an unused `Network` import in `ValidatorPageClient.tsx` — if `Network` is still used elsewhere in that file it stays; if `tsc`/lint flags it as unused, remove it from the import.)

- [ ] **Step 4: Commit**

```bash
git add src/app/page.tsx "src/app/validator/[identity]/ValidatorPageClient.tsx"
git commit -m "feat: add Alpenglow network tab and gate Trillium by capability"
```

---

## Task 5: Gate staking by network capability

**Files:**
- Modify: `src/components/ValidatorDetail.tsx:684-690,1254`

- [ ] **Step 1: Make ValidatorDetail aware of the active network**

Add imports near the top of `src/components/ValidatorDetail.tsx`:

```ts
import { useNetwork } from "@/context/NetworkContext";
import { NETWORKS } from "@/lib/networks";
```

Inside the component body (next to the existing `const [showStakeForm, setShowStakeForm] = useState(false);` at line 551), add:

```ts
const { network } = useNetwork();
const stakingEnabled = NETWORKS[network].supportsStaking;
```

- [ ] **Step 2: Hide the Stake button on non-staking networks**

Replace the Stake/Cancel button block (lines 684-698):

```tsx
{!showStakeForm ? (
  <button
    onClick={() => setShowStakeForm(true)}
    className="px-3 py-1 text-[10px] font-medium rounded-md transition-colors bg-[#14f195]/10 border border-[#14f195]/30 text-[#14f195] hover:bg-[#14f195]/20"
  >
    Stake SOL
  </button>
) : (
  <button
    onClick={() => setShowStakeForm(false)}
    className="px-3 py-1 text-[10px] font-medium rounded-md transition-colors bg-gray-800 border border-gray-700 text-gray-400 hover:text-white"
  >
    Cancel
  </button>
)}
```

with (wrap the whole thing in `stakingEnabled &&`):

```tsx
{stakingEnabled &&
  (!showStakeForm ? (
    <button
      onClick={() => setShowStakeForm(true)}
      className="px-3 py-1 text-[10px] font-medium rounded-md transition-colors bg-[#14f195]/10 border border-[#14f195]/30 text-[#14f195] hover:bg-[#14f195]/20"
    >
      Stake SOL
    </button>
  ) : (
    <button
      onClick={() => setShowStakeForm(false)}
      className="px-3 py-1 text-[10px] font-medium rounded-md transition-colors bg-gray-800 border border-gray-700 text-gray-400 hover:text-white"
    >
      Cancel
    </button>
  ))}
```

- [ ] **Step 3: Guard the StakeForm render**

Replace the StakeForm render guard (line 1254):

```tsx
{showStakeForm && (
```

with:

```tsx
{stakingEnabled && showStakeForm && (
```

- [ ] **Step 4: Type-check**

Run: `node_modules/.bin/tsc --noEmit`
Expected: no errors.

- [ ] **Step 5: Commit**

```bash
git add src/components/ValidatorDetail.tsx
git commit -m "feat: hide staking UI on view-only networks (Alpenglow)"
```

---

## Task 6: Full verification

**Files:** none (verification only)

- [ ] **Step 1: Type check**

Run: `node_modules/.bin/tsc --noEmit`
Expected: no errors.

- [ ] **Step 2: Lint**

Run: `npm run lint`
Expected: 0 errors (pre-existing warnings about `<img>` / unused vars are acceptable; no NEW errors).

- [ ] **Step 3: Build**

Run: `VALIDATORS_APP_TOKEN=dummy_build_token npm run build`
Expected: `✓ Compiled successfully`, all routes listed including `/validator/[identity]`.

- [ ] **Step 4: Manual API check (dev server)**

Run: `npm run dev` then in another shell:

```bash
curl -s "http://localhost:3000/api/validators?network=alpenglow" | python3 -c "import sys,json; d=json.load(sys.stdin); print('validators:', len(d['validators']), 'epoch:', d['networkStats']['epoch']); print('sample name:', d['validators'][0].get('name'))"
```

Expected: non-zero validator count, a real epoch number, and `sample name: None` (no identities on Alpenglow — pubkey fallback in UI). Also confirm an invalid value is rejected:

```bash
curl -s -o /dev/null -w "%{http_code}\n" "http://localhost:3000/api/validators?network=bogus"
```

Expected: `400`.

- [ ] **Step 5: Manual visual check**

In the browser at `http://localhost:3000`:
- Three tabs appear: Mainnet, Testnet, Alpenglow.
- Selecting Alpenglow populates the table (validators shown as shortened pubkeys, with TVC %, stake, skip rate), and analytics/network-stats render without errors.
- Open a validator detail/modal on Alpenglow: no "Stake SOL" button, no Trillium sections.

- [ ] **Step 6: Final commit (if any verification fixups were needed)**

```bash
git add -A
git commit -m "chore: alpenglow verification fixups" || echo "nothing to commit"
```
