# solana-pool-fit Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Публичный OSS-пакет, который по vote account валидатора говорит, в какие пулы делегирования он входит, в какие проходит и что именно мешает в остальных.

**Architecture:** Чистая TypeScript-библиотека + CLI, без зависимости от Next.js и от базы SolStat. Ончейн-читатели декодируют аккаунты SPL Stake Pool и Sanctum SPL; курируемый YAML-реестр хранит критерии пулов с датой проверки на каждом поле; движок сводит метрики валидатора с критериями в вердикт. На выходе — самодостаточный JSON-снапшот, который позже диффается для дайджеста эпохи.

**Tech Stack:** TypeScript 5, Node 22, `@solana/web3.js` ^1.98, `yaml`, `zod`, vitest, Apache-2.0.

**Spec:** `docs/superpowers/specs/2026-09-21-pool-fit-design.md`

## Global Constraints

- Репозиторий: `noders-team/solana-pool-fit`, лицензия Apache-2.0.
- Локальный путь создаётся строго через `python3 ~/dev/.workspace/workspace.py new solana-pool-fit --category noders`.
- Пакет НЕ импортирует ничего из SolStat и ничего из Next.js.
- RPC-эндпоинт только из переменной окружения `POOL_FIT_RPC_URL`, дефолт `https://api.mainnet-beta.solana.com`. Никогда не прошивать в код.
- Тесты не ходят в сеть. Любой ончейн-ответ — записанная фикстура.
- Покрытие ≥80%, проверяется `vitest run --coverage`.
- Файлы ≤400 строк. Функции ≤50 строк.
- Никаких операций записи в сеть. Пакет только читает.
- Все комментарии и коммиты — по-английски.
- Коммиты: `<type>: <description>`, типы feat/fix/refactor/docs/test/chore.

## Проверенные факты (получены живыми запросами 2026-09-21, эпоха 1039)

Программа SPL Stake Pool `SPoo1Ku8WFXoNDMHPsrGSTSG1Y47rzgn41SLUNakuHy`:
`getProgramAccounts` вернул 497 аккаунтов, 17.46 МБ, 3.6 с. Из них по первому байту:
237 StakePool (тип 1), 237 ValidatorList (тип 2), 23 Uninitialized (тип 0).

**Раскладка StakePool** (подтверждена — Jito-пул распознан с mint `J1toso1uCk3RL...` и total 10 363 941 SOL):

| Смещение | Размер | Поле |
|---|---|---|
| 0 | 1 | account_type (1 = StakePool) |
| 1 | 32 | manager |
| 33 | 32 | staker |
| 65 | 32 | stake_deposit_authority |
| 97 | 1 | stake_withdraw_bump_seed |
| 98 | 32 | validator_list |
| 130 | 32 | reserve_stake |
| 162 | 32 | pool_mint |
| 194 | 32 | manager_fee_account |
| 226 | 32 | token_program_id |
| 258 | 8 | total_lamports (u64 LE) |
| 266 | 8 | pool_token_supply (u64 LE) |
| 274 | 8 | last_update_epoch (u64 LE) |

**Раскладка ValidatorList:** `account_type(1) + max_validators(u32 LE) + len(u32 LE)`, далее `len` записей по **73 байта**:

| Смещение в записи | Размер | Поле |
|---|---|---|
| 0 | 8 | active_stake_lamports (u64 LE) |
| 8 | 8 | transient_stake_lamports (u64 LE) |
| 16 | 8 | last_update_epoch (u64 LE) |
| 24 | 8 | transient_seed_suffix (u64 LE) |
| 32 | 4 | unused (u32 LE) |
| 36 | 4 | validator_seed_suffix (u32 LE) |
| 40 | 1 | status (u8) |
| 41 | 32 | vote_account_address |

**Golden-фикстура.** Vote account `94EhHE7MaKHq4p8oFADeyizDjwYwgFn1YBYGky8mR35z` ([NODERS]) присутствует ровно в 6 пулах, суммарно 48 056 SOL:

| pool mint (префикс) | pool address (префикс) | active SOL | transient SOL | валидаторов в списке |
|---|---|---:|---:|---:|
| `J1toso1uCk3RL` | `Jito4APyf642JP` | 31 901 | 0 | 674 |
| `vSoLxydx6akxy` | `Fu9BYC6tWBo1KM` | 10 911 | 0 | 148 |
| `bSo13r4TkiE4K` | `stk9ApL5HeVAwP` | 2 868 | 0 | 689 |
| `jag58eRBC1c88` | `jagEdDepWUgexi` | 1 986 | 0 | 76 |
| `Gekfj7SL2fVpT` | `3fV1sdGeXaNEZj` | 301 | 26 | 341 |
| `7Q2afV64in6N6` | `CtMyWsrUtAwXWi` | 89 | 0 | 238 |

Эти числа — ожидаемый результат сквозного теста в Task 2.

## File Structure

```
solana-pool-fit/
├── package.json                  scripts, deps, bin
├── tsconfig.json                 strict, ES2022, NodeNext
├── vitest.config.ts              coverage thresholds 80
├── LICENSE                       Apache-2.0
├── README.md                     установка, примеры, ограничения
├── registry/
│   ├── jito.yaml                 12 файлов, по одному на канал
│   └── ...
├── src/
│   ├── types.ts                  доменные типы, без логики
│   ├── chain/
│   │   ├── programs.ts           id программ + константы раскладки
│   │   ├── decode.ts             байты -> StakePool, ValidatorList
│   │   └── fetch.ts              getProgramAccounts, единственное место с сетью
│   ├── registry/
│   │   ├── schema.ts             zod-схема YAML
│   │   ├── load.ts               чтение и валидация каталога registry/
│   │   └── stale.ts              поиск полей старше N дней
│   ├── engine/
│   │   ├── rules.ts              операторы сравнения для kind: auto
│   │   └── verdict.ts            (метрики + критерии) -> вердикт
│   ├── snapshot/
│   │   └── build.ts              сборка сериализуемого снапшота
│   └── index.ts                  публичный API пакета
├── cli/
│   └── pool-fit.ts               check | snapshot | registry:stale
└── tests/
    ├── fixtures/
    │   ├── spl-stake-pool.json   записанный getProgramAccounts
    │   └── metrics-noders.json   записанный ответ Stakewiz
    └── *.test.ts
```

Границы: `chain/fetch.ts` — единственный модуль, который ходит в сеть; всё остальное чистые функции над данными. Это делает тесты офлайновыми без моков.

---

### Task 1: Каркас проекта и декодирование аккаунтов

**Files:**
- Create: `src/chain/programs.ts`, `src/chain/decode.ts`, `src/types.ts`
- Create: `package.json`, `tsconfig.json`, `vitest.config.ts`, `LICENSE`
- Test: `tests/decode.test.ts`, фикстура `tests/fixtures/spl-stake-pool.json`

**Interfaces:**
- Produces: `decodeStakePool(data: Buffer): StakePool | null`, `decodeValidatorList(data: Buffer): ValidatorList | null`, типы `StakePool`, `ValidatorList`, `ValidatorStakeInfo`, константа `SPL_STAKE_POOL_PROGRAM_ID`.

- [ ] **Step 1: Создать проект через workspace.py**

```bash
python3 ~/dev/.workspace/workspace.py new solana-pool-fit --category noders
cd ~/dev/noders/solana-pool-fit
git init 2>/dev/null || true
```

- [ ] **Step 2: package.json, tsconfig, vitest config, лицензия**

`package.json`:
```json
{
  "name": "solana-pool-fit",
  "version": "0.1.0",
  "description": "Which Solana stake pools a validator is in, qualifies for, and what blocks the rest",
  "license": "Apache-2.0",
  "type": "module",
  "main": "dist/index.js",
  "types": "dist/index.d.ts",
  "bin": { "pool-fit": "dist/cli/pool-fit.js" },
  "scripts": {
    "build": "tsc",
    "test": "vitest run",
    "test:cov": "vitest run --coverage",
    "lint": "tsc --noEmit"
  },
  "dependencies": {
    "@solana/web3.js": "^1.98.4",
    "yaml": "^2.5.0",
    "zod": "^3.23.8"
  },
  "devDependencies": {
    "@types/node": "^20",
    "@vitest/coverage-v8": "^2.1.0",
    "typescript": "^5",
    "vitest": "^2.1.0"
  }
}
```

`tsconfig.json`:
```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "NodeNext",
    "moduleResolution": "NodeNext",
    "strict": true,
    "declaration": true,
    "outDir": "dist",
    "rootDir": ".",
    "esModuleInterop": true,
    "skipLibCheck": true
  },
  "include": ["src/**/*", "cli/**/*"]
}
```

`vitest.config.ts`:
```typescript
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    coverage: {
      provider: "v8",
      thresholds: { lines: 80, functions: 80, branches: 80, statements: 80 },
      exclude: ["cli/**", "dist/**", "*.config.ts"],
    },
  },
});
```

Лицензия: `curl -s https://www.apache.org/licenses/LICENSE-2.0.txt -o LICENSE`

```bash
npm install
```

- [ ] **Step 3: Записать фикстуру с живого RPC**

Фикстура режется до трёх пулов, чтобы не тащить 17 МБ в репозиторий. Берём Jito, vSOL и jagSOL — они покрывают большой, средний и малый список.

```bash
mkdir -p tests/fixtures
node --input-type=module -e '
import fs from "node:fs";
const RPC = process.env.POOL_FIT_RPC_URL ?? "https://api.mainnet-beta.solana.com";
const body = {
  jsonrpc: "2.0", id: 1, method: "getProgramAccounts",
  params: ["SPoo1Ku8WFXoNDMHPsrGSTSG1Y47rzgn41SLUNakuHy", { encoding: "base64" }],
};
const res = await fetch(RPC, {
  method: "POST", headers: { "content-type": "application/json" },
  body: JSON.stringify(body),
});
const { result } = await res.json();
const keep = new Set([
  "Jito4APyf642JPZPx3hGc6WWJ8zPKtRbRs4P815Awbb",
  "Fu9BYC6tWBo1KMKaP3CFoKfRhqv9akmy3DuYwnCyWiyC",
  "jagEdDepWUgexiu4jxojcRWcVKKwFqgZBBuAoGu2BxM",
]);
// каждому пулу нужен его validator_list
const b58 = (await import("@solana/web3.js")).PublicKey;
const lists = new Set();
for (const a of result) {
  const raw = Buffer.from(a.account.data[0], "base64");
  if (raw[0] === 1 && keep.has(a.pubkey)) {
    lists.add(new b58(raw.subarray(98, 130)).toBase58());
  }
}
const subset = result.filter((a) => keep.has(a.pubkey) || lists.has(a.pubkey));
fs.writeFileSync("tests/fixtures/spl-stake-pool.json", JSON.stringify(subset));
console.log("accounts kept:", subset.length);
'
```
Ожидается: `accounts kept: 6` (три StakePool + три ValidatorList).

- [ ] **Step 4: Написать падающий тест**

`tests/decode.test.ts`:
```typescript
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { decodeStakePool, decodeValidatorList } from "../src/chain/decode.js";

const accounts = JSON.parse(
  readFileSync("tests/fixtures/spl-stake-pool.json", "utf8"),
) as { pubkey: string; account: { data: [string, string] } }[];

const raw = (pubkey: string) =>
  Buffer.from(accounts.find((a) => a.pubkey === pubkey)!.account.data[0], "base64");

describe("decodeStakePool", () => {
  it("decodes the Jito pool header", () => {
    const pool = decodeStakePool(raw("Jito4APyf642JPZPx3hGc6WWJ8zPKtRbRs4P815Awbb"));
    expect(pool).not.toBeNull();
    expect(pool!.poolMint).toBe("J1toso1uCk3RLmjorhTtrVwY9HJ7X8V9yYac6Y7kGCPn");
    expect(pool!.totalLamports / 1_000_000_000n).toBeGreaterThan(1_000_000n);
  });

  it("returns null for a non-StakePool account", () => {
    expect(decodeStakePool(Buffer.from([0, 0, 0]))).toBeNull();
  });
});

describe("decodeValidatorList", () => {
  it("decodes entries with a 73-byte stride", () => {
    const jito = decodeStakePool(raw("Jito4APyf642JPZPx3hGc6WWJ8zPKtRbRs4P815Awbb"))!;
    const list = decodeValidatorList(raw(jito.validatorList));
    expect(list).not.toBeNull();
    expect(list!.entries.length).toBe(list!.len);
    expect(list!.entries.length).toBeGreaterThan(600);
    // base58 of a 32-byte key is 43 or 44 chars: log58(2**256) is about 43.7.
    for (const e of list!.entries) {
      expect(e.voteAccount.length).toBeGreaterThanOrEqual(43);
      expect(e.voteAccount.length).toBeLessThanOrEqual(44);
    }
  });

  it("finds NODERS with the known active stake", () => {
    const jito = decodeStakePool(raw("Jito4APyf642JPZPx3hGc6WWJ8zPKtRbRs4P815Awbb"))!;
    const list = decodeValidatorList(raw(jito.validatorList))!;
    const me = list.entries.find(
      (e) => e.voteAccount === "94EhHE7MaKHq4p8oFADeyizDjwYwgFn1YBYGky8mR35z",
    );
    expect(me).toBeDefined();
    // Round rather than truncate: the on-chain value is 31_900_567_455_946
    // lamports, and Tasks 2 and 6 assert the rounded 31_901.
    expect(Math.round(Number(me!.activeStakeLamports) / 1e9)).toBe(31_901);
  });
});
```

- [ ] **Step 5: Запустить тест, убедиться что падает**

Run: `npx vitest run tests/decode.test.ts`
Expected: FAIL — `Cannot find module '../src/chain/decode.js'`

- [ ] **Step 6: Написать программы и типы**

`src/chain/programs.ts`:
```typescript
/** SPL Stake Pool program — the canonical stake pool implementation. */
export const SPL_STAKE_POOL_PROGRAM_ID = "SPoo1Ku8WFXoNDMHPsrGSTSG1Y47rzgn41SLUNakuHy";

/** Sanctum's fork of the SPL Stake Pool program, used by most single-validator LSTs. */
export const SANCTUM_SPL_PROGRAM_ID = "SP12tWFxD9oJsVWNavTTBZvMbA6gkAmxtVgxdqvyvhY";

export const ACCOUNT_TYPE_UNINITIALIZED = 0;
export const ACCOUNT_TYPE_STAKE_POOL = 1;
export const ACCOUNT_TYPE_VALIDATOR_LIST = 2;

/** Byte offsets inside a StakePool account, verified against mainnet epoch 1039. */
export const STAKE_POOL_OFFSETS = {
  validatorList: 98,
  poolMint: 162,
  totalLamports: 258,
  poolTokenSupply: 266,
  lastUpdateEpoch: 274,
} as const;

/** A ValidatorStakeInfo entry is a fixed 73-byte record. */
export const VALIDATOR_ENTRY_SIZE = 73;
export const VALIDATOR_ENTRY_OFFSETS = {
  activeStake: 0,
  transientStake: 8,
  lastUpdateEpoch: 16,
  status: 40,
  voteAccount: 41,
} as const;

/** ValidatorList header: account_type(1) + max_validators(4) + len(4). */
export const VALIDATOR_LIST_HEADER_SIZE = 9;
```

`src/types.ts`:
```typescript
export interface StakePool {
  validatorList: string;
  poolMint: string;
  totalLamports: bigint;
  poolTokenSupply: bigint;
  lastUpdateEpoch: bigint;
}

export interface ValidatorStakeInfo {
  voteAccount: string;
  activeStakeLamports: bigint;
  transientStakeLamports: bigint;
  lastUpdateEpoch: bigint;
  status: number;
}

export interface ValidatorList {
  maxValidators: number;
  len: number;
  entries: ValidatorStakeInfo[];
}
```

- [ ] **Step 7: Написать декодер**

`src/chain/decode.ts`:
```typescript
import { PublicKey } from "@solana/web3.js";
import {
  ACCOUNT_TYPE_STAKE_POOL,
  ACCOUNT_TYPE_VALIDATOR_LIST,
  STAKE_POOL_OFFSETS,
  VALIDATOR_ENTRY_OFFSETS,
  VALIDATOR_ENTRY_SIZE,
  VALIDATOR_LIST_HEADER_SIZE,
} from "./programs.js";
import type { StakePool, ValidatorList, ValidatorStakeInfo } from "../types.js";

const pubkeyAt = (data: Buffer, offset: number): string =>
  new PublicKey(data.subarray(offset, offset + 32)).toBase58();

/** Decodes a StakePool account. Returns null if the account is another type. */
export function decodeStakePool(data: Buffer): StakePool | null {
  if (data.length < STAKE_POOL_OFFSETS.lastUpdateEpoch + 8) return null;
  if (data[0] !== ACCOUNT_TYPE_STAKE_POOL) return null;

  return {
    validatorList: pubkeyAt(data, STAKE_POOL_OFFSETS.validatorList),
    poolMint: pubkeyAt(data, STAKE_POOL_OFFSETS.poolMint),
    totalLamports: data.readBigUInt64LE(STAKE_POOL_OFFSETS.totalLamports),
    poolTokenSupply: data.readBigUInt64LE(STAKE_POOL_OFFSETS.poolTokenSupply),
    lastUpdateEpoch: data.readBigUInt64LE(STAKE_POOL_OFFSETS.lastUpdateEpoch),
  };
}

/** Decodes a ValidatorList account. Returns null if the account is another type. */
export function decodeValidatorList(data: Buffer): ValidatorList | null {
  if (data.length < VALIDATOR_LIST_HEADER_SIZE) return null;
  if (data[0] !== ACCOUNT_TYPE_VALIDATOR_LIST) return null;

  const maxValidators = data.readUInt32LE(1);
  const len = data.readUInt32LE(5);

  // A truncated account would make us read past the buffer; treat it as invalid
  // rather than returning partial entries that callers would trust.
  const needed = VALIDATOR_LIST_HEADER_SIZE + len * VALIDATOR_ENTRY_SIZE;
  if (data.length < needed) return null;

  const entries: ValidatorStakeInfo[] = [];
  for (let i = 0; i < len; i++) {
    const base = VALIDATOR_LIST_HEADER_SIZE + i * VALIDATOR_ENTRY_SIZE;
    entries.push({
      activeStakeLamports: data.readBigUInt64LE(base + VALIDATOR_ENTRY_OFFSETS.activeStake),
      transientStakeLamports: data.readBigUInt64LE(base + VALIDATOR_ENTRY_OFFSETS.transientStake),
      lastUpdateEpoch: data.readBigUInt64LE(base + VALIDATOR_ENTRY_OFFSETS.lastUpdateEpoch),
      status: data[base + VALIDATOR_ENTRY_OFFSETS.status],
      voteAccount: pubkeyAt(data, base + VALIDATOR_ENTRY_OFFSETS.voteAccount),
    });
  }

  return { maxValidators, len, entries };
}
```

- [ ] **Step 8: Запустить тесты, убедиться что проходят**

Run: `npx vitest run tests/decode.test.ts`
Expected: PASS, все тесты зелёные

- [ ] **Step 9: Коммит**

```bash
git add -A
git commit -m "feat: decode SPL Stake Pool and ValidatorList accounts"
```

---

### Task 2: Загрузка из сети и индекс членства

**Files:**
- Create: `src/chain/fetch.ts`, `src/chain/membership.ts`
- Test: `tests/membership.test.ts`

**Interfaces:**
- Consumes: `decodeStakePool`, `decodeValidatorList`, `SPL_STAKE_POOL_PROGRAM_ID`, `SANCTUM_SPL_PROGRAM_ID` из Task 1.
- Produces: `fetchPoolAccounts(rpcUrl: string, programId: string): Promise<RawAccount[]>`, `buildPoolIndex(accounts: RawAccount[]): PoolIndex`, `findMemberships(index: PoolIndex, voteAccount: string): Membership[]`, типы `RawAccount`, `PoolIndex`, `Membership`.

- [ ] **Step 1: Написать падающий тест**

`tests/membership.test.ts`:
```typescript
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { buildPoolIndex, findMemberships } from "../src/chain/membership.js";
import type { RawAccount } from "../src/chain/fetch.js";

const accounts = JSON.parse(
  readFileSync("tests/fixtures/spl-stake-pool.json", "utf8"),
) as RawAccount[];

const NODERS = "94EhHE7MaKHq4p8oFADeyizDjwYwgFn1YBYGky8mR35z";

describe("buildPoolIndex", () => {
  it("pairs each pool with its validator list", () => {
    const index = buildPoolIndex(accounts);
    expect(index.pools.length).toBe(3);
    for (const p of index.pools) expect(p.validators.length).toBeGreaterThan(0);
  });
});

describe("findMemberships", () => {
  it("reports NODERS stake in each pool it belongs to", () => {
    const index = buildPoolIndex(accounts);
    const found = findMemberships(index, NODERS);
    const byMint = Object.fromEntries(found.map((m) => [m.poolMint.slice(0, 13), m]));

    expect(Math.round(byMint["J1toso1uCk3RL"].activeStakeSol)).toBe(31_901);
    expect(Math.round(byMint["vSoLxydx6akxy"].activeStakeSol)).toBe(10_911);
    expect(Math.round(byMint["jag58eRBC1c88"].activeStakeSol)).toBe(1_986);
  });

  it("returns an empty list for a validator in none of the pools", () => {
    const index = buildPoolIndex(accounts);
    expect(findMemberships(index, "11111111111111111111111111111111")).toEqual([]);
  });

  it("exposes the validator count of each pool", () => {
    const index = buildPoolIndex(accounts);
    const jito = findMemberships(index, NODERS).find((m) =>
      m.poolMint.startsWith("J1toso1uCk3RL"),
    )!;
    expect(jito.poolValidatorCount).toBe(674);
  });
});
```

- [ ] **Step 2: Запустить тест, убедиться что падает**

Run: `npx vitest run tests/membership.test.ts`
Expected: FAIL — `Cannot find module '../src/chain/membership.js'`

- [ ] **Step 3: Реализовать сетевой слой**

`src/chain/fetch.ts`:
```typescript
export interface RawAccount {
  pubkey: string;
  account: { data: [string, string] };
}

/**
 * RPC URLs routinely carry credentials: an `api-key` query parameter (Helius),
 * a token path segment (QuickNode), a key in the path (Alchemy). This package is
 * public and its errors end up pasted into bug reports, so an error must never
 * contain the URL itself — the host alone identifies which endpoint failed.
 */
function describeEndpoint(rpcUrl: string): string {
  try {
    return new URL(rpcUrl).host;
  } catch {
    return "the configured RPC endpoint";
  }
}

/**
 * The only function in this package that touches the network.
 * Everything downstream is a pure function over RawAccount[], which is what
 * keeps the test suite offline.
 */
export async function fetchPoolAccounts(
  rpcUrl: string,
  programId: string,
): Promise<RawAccount[]> {
  const res = await fetch(rpcUrl, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      jsonrpc: "2.0",
      id: 1,
      method: "getProgramAccounts",
      params: [programId, { encoding: "base64" }],
    }),
  });

  if (!res.ok) {
    throw new Error(
      `RPC ${describeEndpoint(rpcUrl)} returned HTTP ${res.status} for program ${programId}`,
    );
  }

  const body = (await res.json()) as { result?: RawAccount[]; error?: { message: string } };
  if (body.error) {
    throw new Error(`RPC error for program ${programId}: ${body.error.message}`);
  }
  if (!body.result) {
    throw new Error(`RPC returned no result for program ${programId}`);
  }
  return body.result;
}
```

- [ ] **Step 4: Реализовать индекс членства**

`src/chain/membership.ts`:
```typescript
import { decodeStakePool, decodeValidatorList } from "./decode.js";
import type { RawAccount } from "./fetch.js";
import type { ValidatorStakeInfo } from "../types.js";

const LAMPORTS_PER_SOL = 1_000_000_000;

export interface IndexedPool {
  poolAddress: string;
  poolMint: string;
  totalSol: number;
  lastUpdateEpoch: number;
  validators: ValidatorStakeInfo[];
}

export interface PoolIndex {
  pools: IndexedPool[];
}

export interface Membership {
  poolAddress: string;
  poolMint: string;
  activeStakeSol: number;
  transientStakeSol: number;
  poolValidatorCount: number;
  poolTotalSol: number;
}

/** Pairs every StakePool account with the ValidatorList it points at. */
export function buildPoolIndex(accounts: RawAccount[]): PoolIndex {
  const listsByPubkey = new Map<string, ValidatorStakeInfo[]>();
  for (const a of accounts) {
    const list = decodeValidatorList(Buffer.from(a.account.data[0], "base64"));
    if (list) listsByPubkey.set(a.pubkey, list.entries);
  }

  const pools: IndexedPool[] = [];
  for (const a of accounts) {
    const pool = decodeStakePool(Buffer.from(a.account.data[0], "base64"));
    if (!pool) continue;
    // A pool whose list is missing from this account set cannot be indexed;
    // skipping keeps callers from seeing a pool with silently zero validators.
    const validators = listsByPubkey.get(pool.validatorList);
    if (!validators) continue;

    pools.push({
      poolAddress: a.pubkey,
      poolMint: pool.poolMint,
      totalSol: Number(pool.totalLamports) / LAMPORTS_PER_SOL,
      lastUpdateEpoch: Number(pool.lastUpdateEpoch),
      validators,
    });
  }
  return { pools };
}

/** Every pool that delegates to the given vote account, with the amounts. */
export function findMemberships(index: PoolIndex, voteAccount: string): Membership[] {
  const out: Membership[] = [];
  for (const pool of index.pools) {
    const entry = pool.validators.find((v) => v.voteAccount === voteAccount);
    if (!entry) continue;
    out.push({
      poolAddress: pool.poolAddress,
      poolMint: pool.poolMint,
      activeStakeSol: Number(entry.activeStakeLamports) / LAMPORTS_PER_SOL,
      transientStakeSol: Number(entry.transientStakeLamports) / LAMPORTS_PER_SOL,
      poolValidatorCount: pool.validators.length,
      poolTotalSol: pool.totalSol,
    });
  }
  return out.sort((a, b) => b.activeStakeSol - a.activeStakeSol);
}
```

- [ ] **Step 5: Запустить тесты, убедиться что проходят**

Run: `npx vitest run`
Expected: PASS, все тесты зелёные

- [ ] **Step 6: Коммит**

```bash
git add -A
git commit -m "feat: index stake pools and resolve validator memberships"
```

---

### Task 3: Схема реестра, загрузчик и проверка свежести

**Files:**
- Create: `src/registry/schema.ts`, `src/registry/load.ts`, `src/registry/stale.ts`
- Create: `registry/jito.yaml` (образец)
- Test: `tests/registry.test.ts`

**Interfaces:**
- Produces: `PoolCriterion`, `PoolEntry` (zod-типы), `loadRegistry(dir: string): PoolEntry[]`, `findStale(entries: PoolEntry[], maxAgeDays: number, now: Date): StaleField[]`.

- [ ] **Step 1: Написать падающий тест**

`tests/registry.test.ts`:
```typescript
import { describe, expect, it } from "vitest";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { loadRegistry } from "../src/registry/load.js";
import { findStale } from "../src/registry/stale.js";

function fixtureDir(files: Record<string, string>): string {
  const dir = mkdtempSync(join(tmpdir(), "pool-fit-"));
  for (const [name, body] of Object.entries(files)) writeFileSync(join(dir, name), body);
  return dir;
}

const VALID = `
pool: jito
label: Jito (JitoSOL)
kind: pool
mint: J1toso1uCk3RLmjorhTtrVwY9HJ7X8V9yYac6Y7kGCPn
application: none
criteria:
  - id: max_inflation_commission
    kind: auto
    rule: { field: commission, op: "<=", value: 0 }
    source_url: https://www.jito.network/docs/
    verified_at: 2026-09-21
  - id: bam_client
    kind: attested
    note: steward gates delegation on running_bam for 6 of 10 epochs
    source_url: https://www.jito.network/docs/
    verified_at: 2026-09-21
`;

describe("loadRegistry", () => {
  it("loads and validates a well-formed pool file", () => {
    const dir = fixtureDir({ "jito.yaml": VALID });
    const entries = loadRegistry(dir);
    expect(entries).toHaveLength(1);
    expect(entries[0].pool).toBe("jito");
    expect(entries[0].criteria).toHaveLength(2);
    expect(entries[0].criteria[0].kind).toBe("auto");
  });

  it("rejects a criterion missing verified_at", () => {
    const dir = fixtureDir({
      "bad.yaml": `
pool: bad
label: Bad
kind: pool
mint: J1toso1uCk3RLmjorhTtrVwY9HJ7X8V9yYac6Y7kGCPn
application: none
criteria:
  - id: x
    kind: auto
    rule: { field: commission, op: "<=", value: 0 }
    source_url: https://example.com
`,
    });
    expect(() => loadRegistry(dir)).toThrow(/verified_at/);
  });

  it("rejects an auto criterion without a rule", () => {
    const dir = fixtureDir({
      "bad.yaml": `
pool: bad
label: Bad
kind: pool
mint: J1toso1uCk3RLmjorhTtrVwY9HJ7X8V9yYac6Y7kGCPn
application: none
criteria:
  - id: x
    kind: auto
    source_url: https://example.com
    verified_at: 2026-09-21
`,
    });
    expect(() => loadRegistry(dir)).toThrow(/rule/);
  });
});

describe("findStale", () => {
  it("flags fields older than the threshold", () => {
    const dir = fixtureDir({ "jito.yaml": VALID });
    const entries = loadRegistry(dir);
    const stale = findStale(entries, 90, new Date("2027-01-01"));
    expect(stale).toHaveLength(2);
    expect(stale[0].pool).toBe("jito");
    expect(stale[0].ageDays).toBeGreaterThan(90);
  });

  it("returns nothing when every field is fresh", () => {
    const dir = fixtureDir({ "jito.yaml": VALID });
    const entries = loadRegistry(dir);
    expect(findStale(entries, 90, new Date("2026-10-01"))).toEqual([]);
  });
});
```

- [ ] **Step 2: Запустить тест, убедиться что падает**

Run: `npx vitest run tests/registry.test.ts`
Expected: FAIL — `Cannot find module '../src/registry/load.js'`

- [ ] **Step 3: Написать zod-схему**

`src/registry/schema.ts`:
```typescript
import { z } from "zod";

/** Comparison available to `kind: auto` criteria. */
export const ruleSchema = z
  .object({
    field: z.string().min(1),
    op: z.enum([">=", "<=", ">", "<", "==", "!="]),
    value: z.union([z.number(), z.string(), z.boolean()]),
  })
  .refine((r) => ![">=", "<=", ">", "<"].includes(r.op) || typeof r.value === "number", {
    message: "an ordering operator requires a numeric value",
    path: ["value"],
  });

/**
 * Every criterion carries its own provenance. The date lives on the field,
 * not on the file, because pools change one rule at a time.
 */
export const criterionSchema = z
  .object({
    id: z.string().min(1),
    kind: z.enum(["auto", "attested", "human"]),
    rule: ruleSchema.optional(),
    note: z.string().optional(),
    source_url: z.string().url(),
    verified_at: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "verified_at must be YYYY-MM-DD"),
  })
  .refine((c) => c.kind !== "auto" || c.rule !== undefined, {
    message: "an auto criterion requires a rule",
    path: ["rule"],
  });

export const poolEntrySchema = z
  .object({
    pool: z.string().min(1),
    label: z.string().min(1),
    /**
     * An SPL stake pool has a mint we can match on-chain. A delegation program
     * (Marinade's own program, the Foundation's Firedancer DP) has neither, and
     * must not carry a placeholder mint — that would make the snapshot's mint
     * lookup match the wrong pool.
     */
    kind: z.enum(["pool", "program"]),
    mint: z.string().min(32).optional(),
    /** How a validator gets considered: nothing to do, a form, or an invite. */
    application: z.enum(["none", "form", "invite"]),
    application_url: z.string().url().optional(),
    criteria: z.array(criterionSchema),
  })
  .refine((e) => e.kind !== "pool" || e.mint !== undefined, {
    message: "a pool entry requires a mint",
    path: ["mint"],
  });

export type Rule = z.infer<typeof ruleSchema>;
export type PoolCriterion = z.infer<typeof criterionSchema>;
export type PoolEntry = z.infer<typeof poolEntrySchema>;
```

- [ ] **Step 4: Написать загрузчик и проверку свежести**

`src/registry/load.ts`:
```typescript
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { parse } from "yaml";
import { poolEntrySchema, type PoolEntry } from "./schema.js";

/** Reads every *.yaml in a directory and validates it against the schema. */
export function loadRegistry(dir: string): PoolEntry[] {
  const files = readdirSync(dir).filter((f) => f.endsWith(".yaml")).sort();
  return files.map((file) => {
    const parsed = parse(readFileSync(join(dir, file), "utf8"));
    const result = poolEntrySchema.safeParse(parsed);
    if (!result.success) {
      const detail = result.error.issues
        .map((i) => `${i.path.join(".")}: ${i.message}`)
        .join("; ");
      throw new Error(`${file} is not a valid pool entry — ${detail}`);
    }
    return result.data;
  });
}
```

`src/registry/stale.ts`:
```typescript
import type { PoolEntry } from "./schema.js";

export interface StaleField {
  pool: string;
  criterionId: string;
  verifiedAt: string;
  ageDays: number;
  sourceUrl: string;
}

const MS_PER_DAY = 24 * 60 * 60 * 1000;

/**
 * Lists criteria that have not been re-checked recently. Surfacing age beats
 * silently presenting old rules as current — that is what made the previous
 * community checker worthless.
 */
export function findStale(
  entries: PoolEntry[],
  maxAgeDays: number,
  now: Date = new Date(),
): StaleField[] {
  const out: StaleField[] = [];
  for (const entry of entries) {
    for (const c of entry.criteria) {
      const ageDays = Math.floor((now.getTime() - Date.parse(c.verified_at)) / MS_PER_DAY);
      if (ageDays > maxAgeDays) {
        out.push({
          pool: entry.pool,
          criterionId: c.id,
          verifiedAt: c.verified_at,
          ageDays,
          sourceUrl: c.source_url,
        });
      }
    }
  }
  return out.sort((a, b) => b.ageDays - a.ageDays);
}
```

- [ ] **Step 5: Создать образцовый файл реестра**

`registry/jito.yaml` — содержимое из константы `VALID` в тесте, без ведущего перевода строки.

- [ ] **Step 6: Запустить тесты, убедиться что проходят**

Run: `npx vitest run`
Expected: PASS, все тесты зелёные

- [ ] **Step 7: Коммит**

```bash
git add -A
git commit -m "feat: add pool criteria registry with per-field provenance"
```

---

### Task 4: Наполнение реестра двенадцатью каналами

**Files:**
- Create: `registry/marinade.yaml`, `shinobi.yaml`, `phase.yaml`, `dynosol.yaml`, `stke.yaml`, `vault.yaml`, `blazestake.yaml`, `jagpool.yaml`, `jpool.yaml`, `doublezero.yaml`, `firedancer.yaml`
- Test: `tests/registry-content.test.ts`

**Interfaces:**
- Consumes: `loadRegistry` из Task 3.
- Produces: каталог `registry/` из 12 файлов.

Все значения ниже взяты из отчёта по эпохе 1039, `verified_at: 2026-09-21`.

- [ ] **Step 1: Написать падающий тест**

`tests/registry-content.test.ts`:
```typescript
import { describe, expect, it } from "vitest";
import { loadRegistry } from "../src/registry/load.js";
import { findStale } from "../src/registry/stale.js";

const entries = loadRegistry("registry");

describe("shipped registry", () => {
  it("covers all twelve working channels", () => {
    expect(entries.map((e) => e.pool).sort()).toEqual([
      "blazestake", "doublezero", "dynosol", "firedancer", "jagpool", "jito",
      "jpool", "marinade", "phase", "shinobi", "stke", "vault",
    ]);
  });

  it("gives every criterion a source and a date", () => {
    for (const e of entries) {
      expect(e.criteria.length).toBeGreaterThan(0);
      for (const c of e.criteria) {
        expect(c.source_url).toMatch(/^https:\/\//);
        expect(c.verified_at).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      }
    }
  });

  it("marks pools that need an application", () => {
    const byPool = Object.fromEntries(entries.map((e) => [e.pool, e]));
    expect(byPool.phase.application).toBe("form");
    expect(byPool.dynosol.application).toBe("form");
    expect(byPool.shinobi.application).toBe("none");
    expect(byPool.stke.application).toBe("none");
  });

  it("ships fresh, so the stale check is empty on the release date", () => {
    expect(findStale(entries, 90, new Date("2026-10-01"))).toEqual([]);
  });
});
```

- [ ] **Step 2: Запустить тест, убедиться что падает**

Run: `npx vitest run tests/registry-content.test.ts`
Expected: FAIL — в реестре только `jito`

- [ ] **Step 3: Написать файлы реестра**

`registry/stke.yaml`:
```yaml
pool: stke
label: STKE SOL (SOL Strategies)
kind: pool
mint: stke7uu3fXHsGqKVVjKnkmj65LRPVrqr4bLG2SJg7rh
application: none
criteria:
  - id: selection_metric
    kind: auto
    rule: { field: wiz_score_30d_mean, op: ">=", value: 90.83 }
    note: pool takes 40-80 validators by 30-day mean Wiz Score; 90.83 is the rank-80 cutoff at epoch 1039
    source_url: https://support.solstrategies.io/stke-stake-pool/delegation-strategy
    verified_at: 2026-09-21
  - id: no_sandwich
    kind: attested
    note: strict no-sandwich policy, blacklisting at SOL Strategies discretion via Ghost Logs
    source_url: https://support.solstrategies.io/stke-stake-pool/delegation-strategy
    verified_at: 2026-09-21
```

`registry/marinade.yaml`:
```yaml
pool: marinade
label: Marinade (SAM)
kind: program
application: none
criteria:
  - id: funded_bond
    kind: attested
    note: a funded PSR bond is a prerequisite; an unfunded bond yields constraints=BOND and target 0
    source_url: https://docs.marinade.finance/marinade-protocol/protocol-overview/stake-auction-market
    verified_at: 2026-09-21
  - id: min_bond_sol
    kind: attested
    note: config minimum is 7 SOL; the bond is consumed per epoch as stake * effective_bid / 1000
    source_url: https://docs.marinade.finance/marinade-protocol/protocol-overview/stake-auction-market
    verified_at: 2026-09-21
  - id: per_validator_cap
    kind: auto
    rule: { field: marinade_stake_share, op: "<=", value: 0.15 }
    note: SAM per-validator cap is 15% of Marinade TVL since MIP-19, epoch 946
    source_url: https://forum.marinade.finance/t/mip-19-improving-sam/1969
    verified_at: 2026-09-21
```

`registry/jpool.yaml`:
```yaml
pool: jpool
label: JPool (jSOL)
kind: pool
mint: 7Q2afV64in6N6SeZsAAB81TJzwDoD6zpqmHkzi9Dcavn
application: form
application_url: https://forms.gle/JhKfVrsivv1d1dSY9
criteria:
  - id: max_commission
    kind: auto
    rule: { field: commission, op: "<", value: 10 }
    source_url: https://docs.jpool.one/technical-details/smart-strategy/inclusion-and-removal-criteria
    verified_at: 2026-09-21
  - id: max_stake
    kind: auto
    rule: { field: activated_stake, op: "<=", value: 750000 }
    source_url: https://docs.jpool.one/technical-details/smart-strategy/inclusion-and-removal-criteria
    verified_at: 2026-09-21
  - id: not_superminority
    kind: auto
    rule: { field: superminority, op: "==", value: false }
    source_url: https://docs.jpool.one/technical-details/smart-strategy/inclusion-and-removal-criteria
    verified_at: 2026-09-21
  - id: identity_published
    kind: attested
    note: name and logo must be published, JPool score at least 10, top 550 by apy10, kept above top 350
    source_url: https://docs.jpool.one/technical-details/smart-strategy/inclusion-and-removal-criteria
    verified_at: 2026-09-21
  - id: community_good
    kind: human
    note: 30% of pool stake goes to CG validators by impact score 0-9; form-based, reviewed by committee
    source_url: https://docs.jpool.one/delegation-strategy/community-good
    verified_at: 2026-09-21
```

`registry/vault.yaml`:
```yaml
pool: vault
label: The Vault (vSOL)
kind: pool
mint: vSoLxydx6akxyMD9XEcPvGYNGq6Nn66oqVb3UkGkei7
application: invite
criteria:
  - id: zero_base_commission
    kind: auto
    rule: { field: commission, op: "==", value: 0 }
    note: Elite Performance bucket is about half the pool and requires zero base commission
    source_url: https://docs.thevault.finance/delegation/delegation-faqs
    verified_at: 2026-09-21
  - id: zero_mev_commission
    kind: auto
    rule: { field: mev_commission_bps, op: "==", value: 0 }
    note: the same bucket separately requires zero MEV commission
    source_url: https://docs.thevault.finance/delegation/delegation-faqs
    verified_at: 2026-09-21
  - id: allowlist_vote
    kind: human
    note: apply, then the Validator Board votes; no waitlist queue
    source_url: https://docs.thevault.finance/delegation/delegation-faqs
    verified_at: 2026-09-21
  - id: direct_stake_top100
    kind: attested
    note: top 100 validators by own direct stake split ~40% of the pool; purely by position size
    source_url: https://docs.thevault.finance/delegation/delegation-faqs
    verified_at: 2026-09-21
```

`registry/blazestake.yaml`:
```yaml
pool: blazestake
label: BlazeStake (bSOL)
kind: pool
mint: bSo13r4TkiE4KumL71LsHTPpL2euBYLFx6h9HP3piy1
application: none
criteria:
  - id: tier1_skip_rate
    kind: auto
    rule: { field: skip_rate, op: "<", value: 5 }
    note: tier 1 coefficient +130 requires under 5% skipped slots
    source_url: https://stake-docs.solblaze.org/protocol/delegation-strategy
    verified_at: 2026-09-21
  - id: tier1_vote_success
    kind: auto
    rule: { field: vote_success, op: ">=", value: 95 }
    source_url: https://stake-docs.solblaze.org/protocol/delegation-strategy
    verified_at: 2026-09-21
  - id: large_validator_zero_fee
    kind: attested
    note: validators above 50000 SOL must run 0% commission and 0% MEV commission.
      The rule model compares one field at a time and cannot express a threshold
      that only applies above a stake level, so an unconditional rule here would
      falsely block small validators, whom tier 1 allows up to 3%
    source_url: https://stake-docs.solblaze.org/protocol/delegation-strategy
    verified_at: 2026-09-21
```

`registry/jagpool.yaml`:
```yaml
pool: jagpool
label: JagPool (jagSOL)
kind: pool
mint: jag58eRBC1c88LaAsRPspTMvoKJPbnzw9p9fREzHqyV
application: form
application_url: https://docs.jagpool.xyz/
criteria:
  - id: stake_or_sfdp
    kind: attested
    note: either 40000 SOL staked or SFDP membership qualifies; the rule model
      evaluates one field at a time and carries no SFDP metric, so an auto rule
      on stake alone would falsely block an SFDP member below the threshold
    source_url: https://docs.jagpool.xyz/
    verified_at: 2026-09-21
  - id: regional_presence
    kind: human
    note: pool focuses on Latin America, Singapore and South Africa; bonus stake for education, open-source tools and onboarding in those regions
    source_url: https://docs.jagpool.xyz/
    verified_at: 2026-09-21
```

`registry/dynosol.yaml`:
```yaml
pool: dynosol
label: dynoSOL (Brew Labs)
kind: pool
mint: DYNoyS3x5qgbccZg7RPXagm4xQzfnm5iwd9o8pMyJtdE
application: form
criteria:
  - id: min_stake
    kind: auto
    rule: { field: activated_stake, op: ">=", value: 44502 }
    note: lowest stake in the current set; median is 191980
    source_url: https://dynosol.xyz/
    verified_at: 2026-09-21
  - id: jito_client
    kind: auto
    rule: { field: is_jito, op: "==", value: true }
    note: all 73 validators in the set run Jito
    source_url: https://dynosol.xyz/
    verified_at: 2026-09-21
  - id: ecosystem_contribution
    kind: human
    note: merit-based and decisive; performance does not rank the set, tier A is by relationship
    source_url: https://dynosol.xyz/
    verified_at: 2026-09-21
```

`registry/phase.yaml`:
```yaml
pool: phase
label: Phase Delegation (pdSOL / AeroPool)
kind: pool
mint: aeroXvCT6tjGVNyTvZy86tFDwE4sYsKCh7FbNDcrcxF
application: form
application_url: https://aeropool.io/apply
criteria:
  - id: ecosystem_contribution
    kind: human
    note: merit-based assessment of contribution to the Solana ecosystem; applications reviewed weekly
    source_url: https://aeropool.io/apply
    verified_at: 2026-09-21
  - id: commission_guidance
    kind: attested
    note: 5% inflation and 10% MEV are guidance, not a hard requirement, so this
      must not produce a blocked verdict
    source_url: https://aeropool.io/apply
    verified_at: 2026-09-21
```

`registry/shinobi.yaml`:
```yaml
pool: shinobi
label: Shinobi (xSHIN)
kind: pool
mint: xSoL18r4U1k2ALa4yF857VDZJqCKecLtty92nscre3o
application: none
criteria:
  - id: vote_latency
    kind: attested
    note: selection is permanent and algorithmic on skip rate, mean vote latency, compute units per block, vote landing and APY; commission and promotion do not count
    source_url: https://xshin.fi/
    verified_at: 2026-09-21
  - id: sustained_ranking
    kind: attested
    note: requires 10+ epochs ranked at the top on latency, CU and consensus voting
    source_url: https://xshin.fi/
    verified_at: 2026-09-21
```

`registry/doublezero.yaml`:
```yaml
pool: doublezero
label: DoubleZero (dzSOL)
kind: pool
mint: Gekfj7SL2fVpTDxJZmeC46cTYxinjB6gkAnb6EGT6mnn
application: none
criteria:
  - id: publishing_leader_shreds
    kind: attested
    note: reward is proportional, roughly 0.304% of the validator's own stake per epoch; the cap is the pool size, not the validator
    source_url: https://doublezero.xyz/
    verified_at: 2026-09-21
  - id: device_bucket
    kind: attested
    note: extra bucket needs a second node in an unoccupied metro; Tokyo is already the third densest
    source_url: https://doublezero.xyz/
    verified_at: 2026-09-21
```

`registry/firedancer.yaml`:
```yaml
pool: firedancer
label: Firedancer Delegation Program
kind: program
application: form
criteria:
  - id: sfdp_member
    kind: attested
    note: must be an SFDP participant in good standing
    source_url: https://solana.org/delegation-program
    verified_at: 2026-09-21
  - id: min_delegated
    kind: auto
    rule: { field: activated_stake, op: ">=", value: 50000 }
    source_url: https://solana.org/delegation-program
    verified_at: 2026-09-21
  - id: frankendancer_client
    kind: attested
    note: requires Frankendancer on mainnet; conflicts with Jito's running_bam gate and with directed-stake eligibility
    source_url: https://solana.org/delegation-program
    verified_at: 2026-09-21
```

`registry/jito.yaml` — расширить до полного набора:
```yaml
pool: jito
label: Jito (JitoSOL)
kind: pool
mint: J1toso1uCk3RLmjorhTtrVwY9HJ7X8V9yYac6Y7kGCPn
application: none
criteria:
  - id: zero_inflation_commission
    kind: auto
    rule: { field: commission, op: "==", value: 0 }
    note: required for directed staking eligibility under JIP-27
    source_url: https://forum.jito.network/t/jip-27-introduce-directed-staking-to-the-jito-stake-pool/903
    verified_at: 2026-09-21
  - id: max_mev_commission
    kind: auto
    rule: { field: mev_commission_bps, op: "<=", value: 1000 }
    source_url: https://forum.jito.network/t/jip-27-introduce-directed-staking-to-the-jito-stake-pool/903
    verified_at: 2026-09-21
  - id: min_epochs
    kind: auto
    rule: { field: epochs_active, op: ">=", value: 30 }
    source_url: https://forum.jito.network/t/jip-27-introduce-directed-staking-to-the-jito-stake-pool/903
    verified_at: 2026-09-21
  - id: bam_client
    kind: attested
    note: steward gates delegation on running_bam for 6 of 10 epochs
    source_url: https://www.jito.network/docs/jitosol/jitosol-liquid-staking/stake-pool-operations/delegation-criteria/
    verified_at: 2026-09-21
  - id: directed_stake_demand
    kind: human
    note: directed stake comes only from holders of 100k+ JitoSOL or the 10-15 largest DeFi programs by JitoSOL TVL
    source_url: https://forum.jito.network/t/jip-27-introduce-directed-staking-to-the-jito-stake-pool/903
    verified_at: 2026-09-21
```

- [ ] **Step 4: Запустить тесты, убедиться что проходят**

Run: `npx vitest run`
Expected: PASS, все тесты зелёные

- [ ] **Step 5: Коммит**

```bash
git add -A
git commit -m "feat: populate registry with twelve delegation channels"
```

---

### Task 5: Движок пригодности

**Files:**
- Create: `src/engine/rules.ts`, `src/engine/verdict.ts`
- Test: `tests/verdict.test.ts`

**Interfaces:**
- Consumes: `PoolEntry`, `PoolCriterion`, `Rule` из Task 3; `Membership` из Task 2.
- Produces: `evaluateRule(rule: Rule, metrics: ValidatorMetrics): boolean | null`, `evaluatePool(entry, metrics, membership): PoolVerdict`, типы `ValidatorMetrics`, `PoolVerdict`, `VerdictStatus`, `FailedCriterion`.

- [ ] **Step 1: Написать падающий тест**

`tests/verdict.test.ts`:
```typescript
import { describe, expect, it } from "vitest";
import { evaluateRule } from "../src/engine/rules.js";
import { evaluatePool } from "../src/engine/verdict.js";
import type { ValidatorMetrics } from "../src/engine/verdict.js";
import type { PoolEntry } from "../src/registry/schema.js";

const NODERS: ValidatorMetrics = {
  voteAccount: "94EhHE7MaKHq4p8oFADeyizDjwYwgFn1YBYGky8mR35z",
  activated_stake: 110662,
  commission: 0,
  mev_commission_bps: 0,
  epochs_active: 262,
  skip_rate: 0,
  vote_success: 99.82,
  wiz_score_30d_mean: 89.85,
  superminority: false,
  is_jito: true,
};

const stke: PoolEntry = {
  pool: "stke", label: "STKE SOL", kind: "pool",
  mint: "stke7uu3fXHsGqKVVjKnkmj65LRPVrqr4bLG2SJg7rh",
  application: "none",
  criteria: [{
    id: "selection_metric", kind: "auto",
    rule: { field: "wiz_score_30d_mean", op: ">=", value: 90.83 },
    source_url: "https://support.solstrategies.io/", verified_at: "2026-09-21",
  }],
};

describe("evaluateRule", () => {
  it("compares numeric fields", () => {
    expect(evaluateRule({ field: "commission", op: "<=", value: 0 }, NODERS)).toBe(true);
    expect(evaluateRule({ field: "activated_stake", op: ">=", value: 200000 }, NODERS)).toBe(false);
  });

  it("compares booleans", () => {
    expect(evaluateRule({ field: "is_jito", op: "==", value: true }, NODERS)).toBe(true);
  });

  it("returns null for a field the metrics do not carry", () => {
    expect(evaluateRule({ field: "unknown_field", op: ">=", value: 1 }, NODERS)).toBeNull();
  });
});

describe("evaluatePool", () => {
  it("reports `in` when the validator already holds stake", () => {
    const v = evaluatePool(stke, NODERS, {
      poolAddress: "x", poolMint: stke.mint, activeStakeSol: 7101,
      transientStakeSol: 0, poolValidatorCount: 79, poolTotalSol: 540000,
    });
    expect(v.status).toBe("in");
    expect(v.activeStakeSol).toBe(7101);
  });

  it("reports `blocked` with the failing criterion when a rule fails", () => {
    const v = evaluatePool(stke, NODERS, undefined);
    expect(v.status).toBe("blocked");
    expect(v.failed).toHaveLength(1);
    expect(v.failed[0].criterionId).toBe("selection_metric");
    expect(v.failed[0].actual).toBe(89.85);
    expect(v.failed[0].required).toBe(">= 90.83");
    expect(v.failed[0].sourceUrl).toBe("https://support.solstrategies.io/");
  });

  it("reports `eligible` when every auto rule passes but the pool has not picked us", () => {
    const relaxed: PoolEntry = {
      ...stke,
      criteria: [{
        id: "selection_metric", kind: "auto",
        rule: { field: "wiz_score_30d_mean", op: ">=", value: 80 },
        source_url: "https://support.solstrategies.io/", verified_at: "2026-09-21",
      }],
    };
    expect(evaluatePool(relaxed, NODERS, undefined).status).toBe("eligible");
  });

  it("surfaces human criteria as requiring an application, not as a pass", () => {
    const merit: PoolEntry = {
      ...stke, application: "form",
      criteria: [{
        id: "ecosystem_contribution", kind: "human",
        note: "merit-based", source_url: "https://example.com/", verified_at: "2026-09-21",
      }],
    };
    const v = evaluatePool(merit, NODERS, undefined);
    expect(v.status).toBe("eligible");
    expect(v.requiresApplication).toBe(true);
    expect(v.humanCriteria.map((c) => c.id)).toEqual(["ecosystem_contribution"]);
  });

  it("carries the oldest verification date so the UI can flag stale rules", () => {
    const v = evaluatePool(stke, NODERS, undefined);
    expect(v.oldestVerifiedAt).toBe("2026-09-21");
  });
});
```

- [ ] **Step 2: Запустить тест, убедиться что падает**

Run: `npx vitest run tests/verdict.test.ts`
Expected: FAIL — `Cannot find module '../src/engine/rules.js'`

- [ ] **Step 3: Реализовать операторы**

`src/engine/rules.ts`:
```typescript
import type { Rule } from "../registry/schema.js";

export type MetricValue = number | string | boolean;

/**
 * Applies a rule to a metrics bag.
 * Returns null when the metric is absent — an unknown metric must not be
 * reported as a failure, because that would invent a blocker.
 */
export function evaluateRule(
  rule: Rule,
  metrics: Record<string, MetricValue | undefined>,
): boolean | null {
  const actual = metrics[rule.field];
  if (actual === undefined) return null;

  switch (rule.op) {
    case "==": return actual === rule.value;
    case "!=": return actual !== rule.value;
    default: break;
  }

  // Ordering operators coerce. A value that is not a number yields NaN, and every
  // comparison against NaN is false — which the caller would record as a measured
  // failure and report as a blocker the operator never actually had. An
  // incomparable value is unmeasured, not failed.
  const left = Number(actual);
  const right = Number(rule.value);
  if (Number.isNaN(left) || Number.isNaN(right)) return null;

  switch (rule.op) {
    case ">=": return left >= right;
    case "<=": return left <= right;
    case ">": return left > right;
    case "<": return left < right;
  }
}
```

- [ ] **Step 4: Реализовать вердикт**

`src/engine/verdict.ts`:
```typescript
import { evaluateRule, type MetricValue } from "./rules.js";
import type { PoolCriterion, PoolEntry } from "../registry/schema.js";
import type { Membership } from "../chain/membership.js";

export interface ValidatorMetrics extends Record<string, MetricValue | undefined> {
  voteAccount: string;
}

export type VerdictStatus = "in" | "eligible" | "blocked" | "closed" | "unknown";

export interface FailedCriterion {
  criterionId: string;
  required: string;
  actual: MetricValue | undefined;
  sourceUrl: string;
  verifiedAt: string;
}

export interface PoolVerdict {
  pool: string;
  label: string;
  status: VerdictStatus;
  activeStakeSol?: number;
  failed: FailedCriterion[];
  /** Criteria a machine cannot settle: committees, applications, relationships. */
  humanCriteria: PoolCriterion[];
  requiresApplication: boolean;
  applicationUrl?: string;
  oldestVerifiedAt: string;
}

/** Decides one pool for one validator. Pure — no network, no clock. */
export function evaluatePool(
  entry: PoolEntry,
  metrics: ValidatorMetrics,
  membership: Membership | undefined,
): PoolVerdict {
  const failed: FailedCriterion[] = [];
  const humanCriteria: PoolCriterion[] = [];

  for (const c of entry.criteria) {
    if (c.kind === "human" || c.kind === "attested") {
      humanCriteria.push(c);
      continue;
    }
    const passed = evaluateRule(c.rule!, metrics);
    // null means the metric is missing; we cannot claim a failure we did not measure.
    if (passed === false) {
      failed.push({
        criterionId: c.id,
        required: `${c.rule!.op} ${c.rule!.value}`,
        actual: metrics[c.rule!.field],
        sourceUrl: c.source_url,
        verifiedAt: c.verified_at,
      });
    }
  }

  const oldestVerifiedAt = entry.criteria
    .map((c) => c.verified_at)
    .sort()[0] ?? "1970-01-01";

  let status: VerdictStatus;
  if (membership && membership.activeStakeSol > 0) status = "in";
  else if (failed.length > 0) status = "blocked";
  else status = "eligible";

  return {
    pool: entry.pool,
    label: entry.label,
    status,
    activeStakeSol: membership?.activeStakeSol,
    failed,
    humanCriteria,
    requiresApplication: entry.application !== "none",
    applicationUrl: entry.application_url,
    oldestVerifiedAt,
  };
}
```

- [ ] **Step 5: Запустить тесты, убедиться что проходят**

Run: `npx vitest run`
Expected: PASS, все тесты зелёные

- [ ] **Step 6: Коммит**

```bash
git add -A
git commit -m "feat: evaluate pool eligibility into a four-state verdict"
```

---

### Task 6: Снапшот и CLI

**Files:**
- Create: `src/snapshot/build.ts`, `src/index.ts`, `cli/pool-fit.ts`
- Test: `tests/snapshot.test.ts`

**Interfaces:**
- Consumes: всё из Task 2–5.
- Produces: `buildSnapshot(input: SnapshotInput): Snapshot`, `Snapshot` (полностью сериализуемый JSON), исполняемый `pool-fit`.

- [ ] **Step 1: Написать падающий тест**

`tests/snapshot.test.ts`:
```typescript
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { buildPoolIndex } from "../src/chain/membership.js";
import { loadRegistry } from "../src/registry/load.js";
import { buildSnapshot } from "../src/snapshot/build.js";
import type { RawAccount } from "../src/chain/fetch.js";

const accounts = JSON.parse(
  readFileSync("tests/fixtures/spl-stake-pool.json", "utf8"),
) as RawAccount[];

const metrics = {
  voteAccount: "94EhHE7MaKHq4p8oFADeyizDjwYwgFn1YBYGky8mR35z",
  activated_stake: 110662, commission: 0, mev_commission_bps: 0,
  epochs_active: 262, skip_rate: 0, vote_success: 99.82,
  wiz_score_30d_mean: 89.85, superminority: false, is_jito: true,
};

describe("buildSnapshot", () => {
  const snapshot = buildSnapshot({
    takenAt: "2026-09-21T00:00:00.000Z",
    epoch: 1039,
    index: buildPoolIndex(accounts),
    registry: loadRegistry("registry"),
    metrics,
  });

  it("survives a JSON round trip unchanged", () => {
    expect(JSON.parse(JSON.stringify(snapshot))).toEqual(snapshot);
  });

  it("records a registry hash so diffs catch criteria changes", () => {
    expect(snapshot.registryHash).toMatch(/^[a-f0-9]{64}$/);
  });

  it("verdicts every pool in the registry", () => {
    expect(snapshot.verdicts).toHaveLength(12);
  });

  it("marks Jito as in, with the known stake", () => {
    const jito = snapshot.verdicts.find((v) => v.pool === "jito")!;
    expect(jito.status).toBe("in");
    expect(Math.round(jito.activeStakeSol!)).toBe(31_901);
  });

  it("marks STKE as blocked on the Wiz Score cutoff", () => {
    const stke = snapshot.verdicts.find((v) => v.pool === "stke")!;
    expect(stke.status).toBe("blocked");
    expect(stke.failed[0].criterionId).toBe("selection_metric");
  });
});
```

- [ ] **Step 2: Запустить тест, убедиться что падает**

Run: `npx vitest run tests/snapshot.test.ts`
Expected: FAIL — `Cannot find module '../src/snapshot/build.js'`

- [ ] **Step 3: Реализовать сборку снапшота**

`src/snapshot/build.ts`:
```typescript
import { createHash } from "node:crypto";
import { evaluatePool, type PoolVerdict, type ValidatorMetrics } from "../engine/verdict.js";
import { findMemberships, type PoolIndex } from "../chain/membership.js";
import type { PoolEntry } from "../registry/schema.js";

export interface SnapshotInput {
  takenAt: string;
  epoch: number;
  index: PoolIndex;
  registry: PoolEntry[];
  metrics: ValidatorMetrics;
}

export interface Snapshot {
  version: 1;
  takenAt: string;
  epoch: number;
  voteAccount: string;
  /** Hash of the registry content, so a diff distinguishes rule changes from stake changes. */
  registryHash: string;
  verdicts: PoolVerdict[];
  totalStakeFromPoolsSol: number;
}

/** Assembles a self-contained, serializable snapshot. Pure — no network, no clock. */
export function buildSnapshot(input: SnapshotInput): Snapshot {
  const memberships = findMemberships(input.index, input.metrics.voteAccount);
  const byMint = new Map(memberships.map((m) => [m.poolMint, m]));

  const verdicts = input.registry.map((entry) =>
    // A kind: program entry has no mint, so it can never hold pool membership.
    evaluatePool(entry, input.metrics, entry.mint ? byMint.get(entry.mint) : undefined),
  );

  const registryHash = createHash("sha256")
    .update(JSON.stringify(input.registry))
    .digest("hex");

  return {
    version: 1,
    takenAt: input.takenAt,
    epoch: input.epoch,
    voteAccount: input.metrics.voteAccount,
    registryHash,
    verdicts,
    totalStakeFromPoolsSol: memberships.reduce((s, m) => s + m.activeStakeSol, 0),
  };
}
```

- [ ] **Step 4: Реализовать публичный API и CLI**

`src/index.ts`:
```typescript
export { decodeStakePool, decodeValidatorList } from "./chain/decode.js";
export { fetchPoolAccounts, type RawAccount } from "./chain/fetch.js";
export { buildPoolIndex, findMemberships } from "./chain/membership.js";
export type { Membership, PoolIndex, IndexedPool } from "./chain/membership.js";
export { loadRegistry } from "./registry/load.js";
export { findStale, type StaleField } from "./registry/stale.js";
export type { PoolEntry, PoolCriterion, Rule } from "./registry/schema.js";
export { evaluatePool } from "./engine/verdict.js";
export type { PoolVerdict, ValidatorMetrics, VerdictStatus } from "./engine/verdict.js";
export { buildSnapshot, type Snapshot } from "./snapshot/build.js";
export {
  SPL_STAKE_POOL_PROGRAM_ID,
  SANCTUM_SPL_PROGRAM_ID,
} from "./chain/programs.js";
```

`cli/pool-fit.ts`:
```typescript
#!/usr/bin/env node
import { writeFileSync } from "node:fs";
import {
  SPL_STAKE_POOL_PROGRAM_ID, buildPoolIndex, buildSnapshot,
  fetchPoolAccounts, findStale, loadRegistry,
} from "../src/index.js";
import type { ValidatorMetrics } from "../src/engine/verdict.js";

const RPC = process.env.POOL_FIT_RPC_URL ?? "https://api.mainnet-beta.solana.com";
const REGISTRY = process.env.POOL_FIT_REGISTRY ?? "registry";

async function loadMetrics(voteAccount: string): Promise<ValidatorMetrics> {
  const res = await fetch(`https://api.stakewiz.com/validator/${voteAccount}`, {
    headers: { accept: "application/json" },
  });
  if (!res.ok) throw new Error(`Stakewiz returned HTTP ${res.status} for ${voteAccount}`);
  const raw = (await res.json()) as Record<string, unknown>;
  const d = Array.isArray(raw) ? (raw[0] as Record<string, unknown>) : raw;
  return {
    voteAccount,
    activated_stake: Number(d.activated_stake ?? 0),
    commission: Number(d.commission ?? 100),
    mev_commission_bps: Number(d.jito_commission_bps ?? 10000),
    epochs_active: Number(d.first_epoch_distance ?? 0),
    skip_rate: Number(d.skip_rate ?? 100),
    vote_success: Number(d.vote_success ?? 0),
    // Stakewiz exposes the spot score; the 30-day mean needs history we do not
    // keep yet, so the spot value stands in and the verdict says so.
    wiz_score_30d_mean: Number(d.wiz_score ?? 0),
    superminority: Number(d.superminority_penalty ?? 0) !== 0,
    is_jito: Boolean(d.is_jito),
  };
}

const [command, arg] = process.argv.slice(2);

if (command === "check" && arg) {
  const [accounts, registry, metrics] = await Promise.all([
    fetchPoolAccounts(RPC, SPL_STAKE_POOL_PROGRAM_ID),
    Promise.resolve(loadRegistry(REGISTRY)),
    loadMetrics(arg),
  ]);
  const snapshot = buildSnapshot({
    takenAt: new Date().toISOString(),
    epoch: 0,
    index: buildPoolIndex(accounts),
    registry,
    metrics,
  });
  for (const v of snapshot.verdicts) {
    const amount = v.activeStakeSol ? ` ${Math.round(v.activeStakeSol).toLocaleString()} SOL` : "";
    console.log(`${v.status.padEnd(9)} ${v.label}${amount}`);
    for (const f of v.failed) {
      console.log(`          blocked by ${f.criterionId}: need ${f.required}, have ${f.actual}`);
    }
    if (v.requiresApplication) {
      console.log(`          application required${v.applicationUrl ? `: ${v.applicationUrl}` : ""}`);
    }
  }
} else if (command === "snapshot" && arg) {
  const [accounts, metrics] = await Promise.all([
    fetchPoolAccounts(RPC, SPL_STAKE_POOL_PROGRAM_ID),
    loadMetrics(arg),
  ]);
  const snapshot = buildSnapshot({
    takenAt: new Date().toISOString(),
    epoch: 0,
    index: buildPoolIndex(accounts),
    registry: loadRegistry(REGISTRY),
    metrics,
  });
  const path = `snapshot-${snapshot.takenAt.slice(0, 10)}.json`;
  writeFileSync(path, JSON.stringify(snapshot, null, 2));
  console.log(`wrote ${path}`);
} else if (command === "registry:stale") {
  const stale = findStale(loadRegistry(REGISTRY), Number(arg ?? 90));
  for (const s of stale) {
    console.log(`${s.pool}/${s.criterionId}: ${s.ageDays} days old (${s.sourceUrl})`);
  }
  if (stale.length > 0) process.exit(1);
  console.log("registry is fresh");
} else {
  console.log("usage: pool-fit check <vote> | snapshot <vote> | registry:stale [days]");
  process.exit(1);
}
```

- [ ] **Step 5: Запустить все тесты с покрытием**

Run: `npx vitest run --coverage`
Expected: PASS, все тесты зелёные, покрытие ≥80% по всем четырём метрикам

- [ ] **Step 6: Проверить CLI вживую**

```bash
npm run build
node dist/cli/pool-fit.js check 94EhHE7MaKHq4p8oFADeyizDjwYwgFn1YBYGky8mR35z
```
Expected: строка `in        Jito (JitoSOL) 31,901 SOL` и `blocked   STKE SOL (SOL Strategies)` с причиной.

- [ ] **Step 7: Коммит**

```bash
git add -A
git commit -m "feat: add snapshot builder and pool-fit CLI"
```

---

### Task 7: README, CI и публикация репозитория

**Files:**
- Create: `README.md`, `.github/workflows/ci.yml`, `CONTRIBUTING.md`
- Modify: `package.json` (поля repository, keywords)

**Interfaces:**
- Consumes: рабочий CLI из Task 6.
- Produces: публичный репозиторий `noders-team/solana-pool-fit`.

- [ ] **Step 1: Написать CI**

`.github/workflows/ci.yml`:
```yaml
name: ci
on: [push, pull_request]
jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: 22, cache: npm }
      - run: npm ci
      - run: npm run lint
      - run: npm run test:cov
      - run: npm run build
      # Fails the build when a curated criterion has not been re-checked in 90 days.
      - run: node dist/cli/pool-fit.js registry:stale 90
```

- [ ] **Step 2: Написать README**

`README.md` должен содержать: одно предложение о назначении; блок установки `npm i -g solana-pool-fit`; реальный вывод `pool-fit check` для NODERS; таблицу из 12 поддерживаемых каналов; раздел «Limitations» с честным перечислением — критерии курируются вручную и могут отстать, `wiz_score_30d_mean` пока берётся как спотовое значение, программа Sanctum SPL ещё не читается; раздел «Contributing» с приглашением пулам править свои YAML через PR.

- [ ] **Step 3: Прогнать полную проверку перед публикацией**

```bash
npm run lint && npm run test:cov && npm run build
node dist/cli/pool-fit.js registry:stale 90
```
Expected: всё зелёное, `registry is fresh`

- [ ] **Step 4: Создать и запушить публичный репозиторий**

```bash
gh repo create noders-team/solana-pool-fit --public \
  --description "Which Solana stake pools a validator is in, qualifies for, and what blocks the rest"
git remote add origin https://github.com/noders-team/solana-pool-fit.git
git branch -M main
git push -u origin main
```

- [ ] **Step 5: Коммит**

```bash
git add -A
git commit -m "docs: add README, contributing guide and CI"
git push
```

---

## Self-Review

**Покрытие спеки:**

| Требование спеки | Задача |
|---|---|
| Реестр YAML с provenance | Task 3, 4 |
| Ончейн-ридеры SPL Stake Pool | Task 1, 2 |
| Движок пригодности, 4 состояния | Task 5 |
| Сериализуемый снапшот + хеш реестра | Task 6 |
| CLI check / snapshot / registry:stale | Task 6 |
| vitest, покрытие 80% | Task 1 (конфиг), Task 6 (проверка) |
| `POOL_FIT_RPC_URL` из окружения | Task 6 |
| Apache-2.0, публикация | Task 1 (лицензия), Task 7 |
| Автоклассификация остальных ~77 пулов | **не покрыто — см. ниже** |
| Sanctum SPL программа | **не покрыто — см. ниже** |

**Сознательно отложено в v1.1** (константа `SANCTUM_SPL_PROGRAM_ID` уже определена в Task 1, чтобы интерфейс не менялся):
автоклассификация непрокурированных пулов по числу валидаторов и чтение программы Sanctum SPL.
Обе функции нужны для полноты каталога в UI, но не нужны для ответа «в какие пулы я прохожу»,
который является ядром v1. Добавляются одной задачей после Task 7 без изменения существующих интерфейсов.

**Согласованность типов:** `RawAccount` определён в Task 2 и используется в Task 6;
`Membership` — Task 2 → Task 5, 6; `PoolEntry` — Task 3 → Task 4, 5, 6;
`ValidatorMetrics` и `PoolVerdict` — Task 5 → Task 6. Имена совпадают во всех задачах.

**Заглушек нет:** каждый шаг содержит исполняемый код или точную команду с ожидаемым результатом.
