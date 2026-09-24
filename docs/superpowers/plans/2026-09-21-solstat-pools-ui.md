# SolStat Pools UI Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Дать SolStat страницу `/mainnet/pools`, где оператор вводит vote account и видит по каждому из двенадцати каналов делегирования, состоит он в нём, проходит или что именно блокирует — плюс компактный блок тех же вердиктов на странице валидатора.

**Architecture:** Вся доменная логика уже живёт в пакете `solana-pool-fit`; SolStat не повторяет её, а подключает зависимостью. Индекс пулов читается из сети одним тяжёлым запросом и кэшируется в SQLite на эпоху по существующему в проекте паттерну save/load; вердикт считается на лету для любого запрошенного vote account, потому что страница должна отвечать не только про наш валидатор.

**Tech Stack:** Next.js 16.1.6 (App Router, Turbopack), React 19.2, better-sqlite3 12, Tailwind 4, TypeScript 5, vitest 2 (ставится этим планом — тестов в проекте сейчас нет).

**Spec:** `docs/superpowers/specs/2026-09-21-pool-fit-design.md`

**Предыдущий план:** `docs/superpowers/plans/2026-09-21-solana-pool-fit.md` — пакет, 29 коммитов, 116 тестов, репозиторий `noders-team/solana-pool-fit` (приватный).

## Global Constraints

- Пулы существуют только на мейннете. Раздел доступен исключительно при `supportsPools`, на остальных сетях — 404.
- `src/components/ValidatorDetail.tsx` **не трогать**: 1422 строки при потолке 800 по правилам проекта. Новый блок — отдельный компонент, монтируется в `ValidatorPageClient.tsx`.
- Новые файлы ≤400 строк, функции ≤50 строк.
- Доменную логику не дублировать: вердикты, критерии и членство приходят только из `solana-pool-fit`.
- `getProgramAccounts` по программе стейк-пулов возвращает ~17.5 МБ за 3.6 с. Запрещено вызывать его на запрос страницы; только через кэш с TTL в эпоху.
- Тесты не ходят в сеть. Ончейн-ответы — записанные фикстуры.
- Комментарии и сообщения коммитов по-английски, формат `<type>: <description>`.
- RPC-эндпоинт берётся из существующего `getRpcUrl(network)` в `src/lib/networks.ts`; новых захардкоженных URL не добавлять.

## Проверенные факты (получены живыми запусками 2026-09-21)

- SolStat поднимается: `npm run dev` → `http://localhost:3000`, Next.js 16.1.6 + Turbopack, готов за 1.2 с. `/mainnet` и `/mainnet/validator/<id>` отдают 200, `/mainnet/pools` — 404.
- Пакет импортируется из внешнего ESM-проекта: 11 экспортов, среди них `evaluatePool`, `buildSnapshot`, `loadRegistry`, `findMemberships`, `findStale`, `buildPoolIndex`, `fetchPoolAccounts`, `fetchEpoch`, `SPL_STAKE_POOL_PROGRAM_ID`.
- **Пробел в публичном API пакета:** `loadRegistry(dir)` принимает путь, но ни один экспорт не сообщает, где лежит встроенный реестр. Эта логика заперта в неэкспортированном `cli/registry-path.ts`. Закрывается в Task 1.
- Живой снапшот по `94EhHE7MaKHq4p8oFADeyizDjwYwgFn1YBYGky8mR35z`: 12 вердиктов, статусы `in` 6, `eligible` 5, `blocked` 1, epoch 1039.
- Паттерны SolStat: `db.ts` — пары save/load с JSON-блобом и `updated_at`; роуты — `export const dynamic = "force-dynamic"` плюс `revalidate = 0` и try/catch с `NextResponse.json`; страницы — `generateStaticParams`, `generateMetadata`, `await params`, `notFound()` на неверной сети, рендер делегируется клиентскому компоненту.
- Тема тёмная: `text-gray-400`, `text-white`, `text-gray-500`, размеры через `text-xs`/`text-base sm:text-xl`.

## Решения, принятые до написания плана

- **Подключение пакета — `file:../solana-pool-fit`.** Локальная разработка этим закрывается полностью. Прод (PM2 на сервере) потребует либо публикации в npm после открытия репозитория, либо git-зависимости с токеном. Этот выбор сознательно отложен и в объём плана не входит; Task 1 фиксирует его в README раздела.
- **Тестируем слой данных, а не разметку.** vitest с окружением `node` покрывает `src/lib/pools.ts`, изменения в `db.ts` и оба API-роута — там вся логика. Для страниц вводится HTTP-проверка против dev-сервера (страница отвечает 200 и содержит ожидаемые строки). Ставить jsdom и @testing-library ради двух презентационных таблиц — несоразмерно.

## File Structure

```
package.json                                     +solana-pool-fit, +vitest, +scripts
vitest.config.ts                                 новый, окружение node
src/lib/networks.ts                              +supportsPools в NetworkConfig и в три записи
src/lib/db.ts                                    +таблица pool_index_cache, +save/load
src/lib/pools.ts                                 новый: кэш индекса + расчёт вердиктов
src/app/api/pools/route.ts                       новый: каталог, без валидатора
src/app/api/pools/[vote]/route.ts                новый: вердикты по vote account
src/app/[network]/pools/page.tsx                 новый: роут, метаданные, гейт по supportsPools
src/app/[network]/pools/PoolsClient.tsx          новый: два режима
src/components/PoolCatalogueTable.tsx            новый: каталог
src/components/PoolVerdictTable.tsx              новый: таблица вердиктов
src/components/ValidatorPoolsCard.tsx            новый: компактный блок
src/app/[network]/validator/[identity]/ValidatorPageClient.tsx   монтаж карточки
tests/                                           новый каталог
```

Границы: `src/lib/pools.ts` — единственный модуль SolStat, знающий про пакет. Компоненты получают уже готовые структуры и ничего не вычисляют.

---

### Task 1: Экспорт пути к реестру из пакета

Задача выполняется в **другом репозитории**: `~/dev/noders/solana-pool-fit`.

**Files:**
- Create: `src/registry/bundled.ts`
- Modify: `src/index.ts`, `cli/registry-path.ts`
- Test: `tests/bundled-registry.test.ts`

**Interfaces:**
- Produces: `bundledRegistryDir(): string` — абсолютный путь к каталогу `registry/` внутри установленного пакета.

- [ ] **Step 1: Написать падающий тест**

`tests/bundled-registry.test.ts`:
```typescript
import { describe, expect, it } from "vitest";
import { existsSync, readdirSync } from "node:fs";
import { isAbsolute } from "node:path";
import { bundledRegistryDir, loadRegistry } from "../src/index.js";

describe("bundledRegistryDir", () => {
  it("returns an absolute path that exists", () => {
    const dir = bundledRegistryDir();
    expect(isAbsolute(dir)).toBe(true);
    expect(existsSync(dir)).toBe(true);
  });

  it("points at the twelve shipped channel files", () => {
    const files = readdirSync(bundledRegistryDir()).filter((f) => f.endsWith(".yaml"));
    expect(files).toHaveLength(12);
  });

  it("is loadable without the caller knowing any path", () => {
    const entries = loadRegistry(bundledRegistryDir());
    expect(entries.map((e) => e.pool).sort()).toEqual([
      "blazestake", "doublezero", "dynosol", "firedancer", "jagpool", "jito",
      "jpool", "marinade", "phase", "shinobi", "stke", "vault",
    ]);
  });

  it("does not depend on the process working directory", () => {
    const before = process.cwd();
    process.chdir("/");
    try {
      expect(readdirSync(bundledRegistryDir()).length).toBeGreaterThan(0);
    } finally {
      process.chdir(before);
    }
  });
});
```

- [ ] **Step 2: Запустить тест, убедиться что падает**

Run: `cd ~/dev/noders/solana-pool-fit && npx vitest run tests/bundled-registry.test.ts`
Expected: FAIL — `bundledRegistryDir` не экспортирован из `src/index.js`

- [ ] **Step 3: Вынести резолвинг в src/**

`src/registry/bundled.ts`:
```typescript
import { fileURLToPath } from "node:url";

/**
 * Absolute path to the registry shipped inside this package.
 *
 * Consumers get `loadRegistry(dir)` but have no way to learn where the bundled
 * registry lives, so every library user would otherwise have to guess a path
 * relative to node_modules. Resolving from `import.meta.url` keeps it correct
 * under npm, pnpm and a file: dependency alike, and independent of the caller's
 * working directory.
 *
 * Built output lives at dist/src/registry/bundled.js, so the package root is
 * three levels up; from the TypeScript source it is two. Both resolve to the
 * same directory because `registry/` sits at the package root either way.
 */
export function bundledRegistryDir(): string {
  const here = fileURLToPath(new URL(".", import.meta.url));
  const fromBuilt = new URL("../../../registry/", new URL(".", import.meta.url));
  const fromSource = new URL("../../registry/", new URL(".", import.meta.url));
  void here;
  const builtPath = fileURLToPath(fromBuilt);
  const sourcePath = fileURLToPath(fromSource);
  // Prefer the built layout; fall back to the source layout when running from src.
  return existsSyncSafe(builtPath) ? builtPath : sourcePath;
}

function existsSyncSafe(path: string): boolean {
  try {
    // Imported lazily so the module stays cheap for consumers that never call it.
    return require("node:fs").existsSync(path);
  } catch {
    return false;
  }
}
```

Замечание для исполнителя: `require` внутри ESM-модуля недоступен. Реализуй `existsSyncSafe` через статический `import { existsSync } from "node:fs"` в начале файла и убери заглушку `void here`. Приведённый код — эскиз намерения, а не образец для копирования; напиши чистую версию и убедись, что оба layout'а (`dist/src/...` и `src/...`) резолвятся.

- [ ] **Step 4: Переключить CLI на общий резолвер**

`cli/registry-path.ts` должен теперь делегировать в `bundledRegistryDir()` вместо собственного расчёта смещений, чтобы источник истины был один. Существующие тесты `tests/registry-path.test.ts` должны остаться зелёными без правок — они и есть доказательство, что поведение CLI не изменилось.

- [ ] **Step 5: Экспортировать из публичного API**

В `src/index.ts` добавить:
```typescript
export { bundledRegistryDir } from "./registry/bundled.js";
```

- [ ] **Step 6: Запустить всё, убедиться что зелено**

Run: `npx vitest run && npm run lint && npm run build && npm run check:dist`
Expected: все тесты проходят, включая прежние `tests/registry-path.test.ts` и `tests/public-api.test.ts` (последний фиксирует список экспортов — его нужно обновить, добавив `bundledRegistryDir`).

- [ ] **Step 7: Коммит**

```bash
git add -A
git commit -m "feat: export bundledRegistryDir for library consumers"
```

---

### Task 2: Зависимость, vitest и флаг supportsPools

**Files:**
- Modify: `package.json`, `src/lib/networks.ts`
- Create: `vitest.config.ts`, `tests/networks.test.ts`

**Interfaces:**
- Consumes: `bundledRegistryDir` из Task 1.
- Produces: `NetworkConfig.supportsPools: boolean`; рабочий `npm test`.

- [ ] **Step 1: Установить зависимости**

```bash
cd /Users/aleksejmoskalev/dev/noders/solana_val_stat_testnet
npm install ../../noders/solana-pool-fit
npm install -D vitest@^2.1.0 @vitest/coverage-v8@^2.1.0
```
Ожидается строка `"solana-pool-fit": "file:../solana-pool-fit"` в `dependencies`.

- [ ] **Step 2: Добавить скрипты в package.json**

```json
    "test": "vitest run",
    "test:cov": "vitest run --coverage"
```

- [ ] **Step 3: Создать vitest.config.ts**

```typescript
import { defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";

export default defineConfig({
  test: {
    environment: "node",
    include: ["tests/**/*.test.ts"],
  },
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
});
```

- [ ] **Step 4: Написать падающий тест**

`tests/networks.test.ts`:
```typescript
import { describe, expect, it } from "vitest";
import { NETWORKS, NETWORK_LIST } from "@/lib/networks";

describe("supportsPools", () => {
  it("is enabled only on mainnet", () => {
    expect(NETWORKS.mainnet.supportsPools).toBe(true);
    expect(NETWORKS.testnet.supportsPools).toBe(false);
    expect(NETWORKS.alpenglow.supportsPools).toBe(false);
  });

  it("is declared on every network, so a new one cannot silently omit it", () => {
    for (const n of NETWORK_LIST) {
      expect(typeof NETWORKS[n.key].supportsPools).toBe("boolean");
    }
  });
});
```

- [ ] **Step 5: Запустить тест, убедиться что падает**

Run: `npx vitest run tests/networks.test.ts`
Expected: FAIL — свойства `supportsPools` нет в типе и в объектах

- [ ] **Step 6: Добавить флаг**

В `src/lib/networks.ts` в интерфейс `NetworkConfig`:
```typescript
  /** Stake pools exist on mainnet only; the /pools section is gated on this. */
  supportsPools: boolean;
```
и в три записи: `mainnet: true`, `testnet: false`, `alpenglow: false`.

- [ ] **Step 7: Запустить тесты и типизацию**

Run: `npx vitest run && npx tsc --noEmit`
Expected: зелено

- [ ] **Step 8: Коммит**

```bash
git add -A
git commit -m "chore: add solana-pool-fit dependency, vitest and supportsPools flag"
```

---

### Task 3: Кэш индекса пулов в SQLite

**Files:**
- Modify: `src/lib/db.ts`
- Test: `tests/db-pools.test.ts`

**Interfaces:**
- Produces: `savePoolIndex(network: Network, epoch: number, payload: unknown): void` и `loadPoolIndex(network: Network): { epoch: number; payload: unknown; updatedAt: number } | null`.

- [ ] **Step 1: Написать падающий тест**

`tests/db-pools.test.ts`:
```typescript
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

let dir: string;
beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), "solstat-db-"));
  // SOLSTAT_DB_PATH is the full path to the database FILE, not its directory.
  process.env.SOLSTAT_DB_PATH = join(dir, "test.db");
  // db.ts caches the connection in a module-level singleton, and vitest isolates
  // per file rather than per test — without this reset every test after the first
  // would keep using the first temp database and the env var would look ignored.
  vi.resetModules();
});
afterEach(() => {
  delete process.env.SOLSTAT_DB_PATH;
  rmSync(dir, { recursive: true, force: true });
});

describe("pool index cache", () => {
  it("returns null before anything is stored", async () => {
    const { loadPoolIndex } = await import("@/lib/db");
    expect(loadPoolIndex("mainnet")).toBeNull();
  });

  it("round-trips a payload with its epoch", async () => {
    const { savePoolIndex, loadPoolIndex } = await import("@/lib/db");
    savePoolIndex("mainnet", 1039, { pools: [{ poolMint: "abc", totalSol: 1 }] });
    const got = loadPoolIndex("mainnet");
    expect(got).not.toBeNull();
    expect(got!.epoch).toBe(1039);
    expect(got!.payload).toEqual({ pools: [{ poolMint: "abc", totalSol: 1 }] });
    expect(got!.updatedAt).toBeGreaterThan(0);
  });

  it("overwrites the previous epoch rather than accumulating rows", async () => {
    const { savePoolIndex, loadPoolIndex } = await import("@/lib/db");
    savePoolIndex("mainnet", 1039, { pools: [] });
    savePoolIndex("mainnet", 1040, { pools: [{ poolMint: "x", totalSol: 2 }] });
    expect(loadPoolIndex("mainnet")!.epoch).toBe(1040);
  });

  it("keeps networks separate", async () => {
    const { savePoolIndex, loadPoolIndex } = await import("@/lib/db");
    savePoolIndex("mainnet", 1039, { pools: [{ poolMint: "m", totalSol: 1 }] });
    expect(loadPoolIndex("testnet")).toBeNull();
  });
});
```

- [ ] **Step 2: Запустить тест, убедиться что падает**

Run: `npx vitest run tests/db-pools.test.ts`
Expected: FAIL — `savePoolIndex` не экспортирован

- [ ] **Step 3: Добавить таблицу**

В строку `CREATE TABLE` внутри инициализации `src/lib/db.ts` добавить:
```sql
    CREATE TABLE IF NOT EXISTS pool_index_cache (
      network TEXT PRIMARY KEY,
      epoch INTEGER NOT NULL,
      payload_json TEXT NOT NULL,
      updated_at INTEGER NOT NULL
    );
```

**Правка пути к базе — самое рискованное изменение во всём плане.** Сейчас `getDb()` в `src/lib/db.ts` делает так:

```typescript
  const dataDir = path.join(process.cwd(), "data");
  if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });
  db = new Database(path.join(dataDir, "validators.db"));
```

Переменная `SOLSTAT_DB_PATH` задаёт **полный путь к файлу** базы, а не каталог. Реализация обязана вывести каталог из этого пути и создать именно его, иначе получится `test.db/validators.db`:

```typescript
  const dbFile = process.env.SOLSTAT_DB_PATH ?? path.join(process.cwd(), "data", "validators.db");
  const dataDir = path.dirname(dbFile);
  if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });
  db = new Database(dbFile);
```

При незаданной переменной путь обязан совпадать с текущим до символа: `<cwd>/data/validators.db`. Живая база там уже лежит и занимает 5.1 МБ — ошибка здесь означает, что прод потеряет данные из вида и начнёт с пустой базы. Соединение кэшируется в синглтоне `db` на уровне модуля, поэтому переменная читается один раз за процесс; это нормально для прода и именно поэтому тест вызывает `vi.resetModules()`.

- [ ] **Step 4: Добавить save/load**

```typescript
export function savePoolIndex(network: Network, epoch: number, payload: unknown): void {
  const db = getDb();
  db.prepare(
    `INSERT INTO pool_index_cache (network, epoch, payload_json, updated_at)
     VALUES (?, ?, ?, ?)
     ON CONFLICT(network) DO UPDATE SET
       epoch = excluded.epoch,
       payload_json = excluded.payload_json,
       updated_at = excluded.updated_at`,
  ).run(network, epoch, JSON.stringify(payload), Date.now());
}

export function loadPoolIndex(
  network: Network,
): { epoch: number; payload: unknown; updatedAt: number } | null {
  const db = getDb();
  const row = db
    .prepare(`SELECT epoch, payload_json, updated_at FROM pool_index_cache WHERE network = ?`)
    .get(network) as { epoch: number; payload_json: string; updated_at: number } | undefined;
  if (!row) return null;
  return { epoch: row.epoch, payload: JSON.parse(row.payload_json), updatedAt: row.updated_at };
}
```

Имя функции получения соединения (`getDb`) уточни по существующему коду `db.ts` и используй его, не заводя второе.

- [ ] **Step 5: Запустить тесты**

Run: `npx vitest run && npx tsc --noEmit`
Expected: зелено

- [ ] **Step 6: Коммит**

```bash
git add -A
git commit -m "feat: cache the stake pool index per epoch in SQLite"
```

---

### Task 4: Слой src/lib/pools.ts

**Files:**
- Create: `src/lib/pools.ts`
- Test: `tests/pools.test.ts`, фикстура `tests/fixtures/pool-index.json`

**Interfaces:**
- Consumes: `bundledRegistryDir`, `loadRegistry`, `buildPoolIndex`, `findMemberships`, `evaluatePool`, `fetchPoolAccounts`, `fetchEpoch`, `SPL_STAKE_POOL_PROGRAM_ID` из пакета; `savePoolIndex`/`loadPoolIndex` из Task 3.
- Produces: `getPoolCatalogue(): PoolCatalogueEntry[]`; `getPoolIndex(network: Network): Promise<PoolIndex>` (асинхронная, ходит в сеть только при промахе кэша); `verdictsFor(index: PoolIndex, metrics: ValidatorMetrics): PoolVerdict[]` (чистая, сети не касается — именно поэтому её можно тестировать на фикстуре); тип `PoolCatalogueEntry`. `PoolIndex`, `PoolVerdict`, `ValidatorMetrics` импортируются из пакета и здесь не переобъявляются.

- [ ] **Step 1: Записать фикстуру индекса**

```bash
mkdir -p tests/fixtures
node --input-type=module -e '
import { fetchPoolAccounts, buildPoolIndex, SPL_STAKE_POOL_PROGRAM_ID } from "solana-pool-fit";
import fs from "node:fs";
const acc = await fetchPoolAccounts(process.env.POOL_FIT_RPC_URL ?? "https://api.mainnet-beta.solana.com", SPL_STAKE_POOL_PROGRAM_ID);
const idx = buildPoolIndex(acc);
// Тащить все 237 пулов в репозиторий незачем: оставляем только те двенадцать,
// на которые ссылается реестр, плюс их валидаторов.
fs.writeFileSync("tests/fixtures/pool-index.json", JSON.stringify(idx));
console.log("pools:", idx.pools.length);
'
```
Если файл выходит больше 2 МБ, отфильтруй `idx.pools` по минтам из реестра перед записью и зафиксируй в отчёте итоговый размер.

- [ ] **Step 2: Написать падающий тест**

`tests/pools.test.ts`:
```typescript
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { getPoolCatalogue, verdictsFor } from "@/lib/pools";

const NODERS = "94EhHE7MaKHq4p8oFADeyizDjwYwgFn1YBYGky8mR35z";
const index = JSON.parse(readFileSync("tests/fixtures/pool-index.json", "utf8"));

const metrics = {
  voteAccount: NODERS,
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

describe("getPoolCatalogue", () => {
  it("lists all twelve channels with their application mode", () => {
    const c = getPoolCatalogue();
    expect(c).toHaveLength(12);
    const byPool = Object.fromEntries(c.map((e) => [e.pool, e]));
    expect(byPool.shinobi.application).toBe("none");
    expect(byPool.phase.application).toBe("form");
  });

  it("reports how many criteria of each kind a channel carries", () => {
    const jito = getPoolCatalogue().find((e) => e.pool === "jito")!;
    expect(jito.criteriaCounts.auto + jito.criteriaCounts.attested + jito.criteriaCounts.human)
      .toBe(jito.criteriaTotal);
    expect(jito.criteriaTotal).toBeGreaterThan(0);
  });

  it("carries the oldest verification date so the UI can flag staleness", () => {
    for (const e of getPoolCatalogue()) {
      expect(e.oldestVerifiedAt).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
  });
});

describe("verdictsFor", () => {
  it("returns one verdict per channel", () => {
    expect(verdictsFor(index, metrics)).toHaveLength(12);
  });

  it("reports the pools NODERS actually holds stake in", () => {
    const v = verdictsFor(index, metrics);
    const inPools = v.filter((x) => x.status === "in").map((x) => x.pool).sort();
    expect(inPools).toEqual(
      ["blazestake", "doublezero", "jagpool", "jito", "jpool", "vault"],
    );
  });

  it("blocks STKE on the Wiz Score cutoff and names the criterion", () => {
    const stke = verdictsFor(index, metrics).find((x) => x.pool === "stke")!;
    expect(stke.status).toBe("blocked");
    expect(stke.failed[0].criterionId).toBe("selection_metric");
  });

  it("never reports blocked for a channel with no machine-checkable criteria", () => {
    const v = verdictsFor(index, metrics);
    const shinobi = v.find((x) => x.pool === "shinobi")!;
    expect(shinobi.status).not.toBe("blocked");
    expect(shinobi.failed).toHaveLength(0);
  });

  it("does not invent a blocker from a metric the caller did not supply", () => {
    const partial = { voteAccount: NODERS, commission: 0 };
    for (const v of verdictsFor(index, partial)) {
      for (const f of v.failed) {
        expect(f.actual).not.toBeUndefined();
      }
    }
  });
});
```

- [ ] **Step 3: Запустить тест, убедиться что падает**

Run: `npx vitest run tests/pools.test.ts`
Expected: FAIL — `@/lib/pools` не существует

- [ ] **Step 4: Реализовать модуль**

`src/lib/pools.ts`:
```typescript
import {
  SPL_STAKE_POOL_PROGRAM_ID,
  buildPoolIndex,
  bundledRegistryDir,
  evaluatePool,
  fetchEpoch,
  fetchPoolAccounts,
  findMemberships,
  loadRegistry,
  type PoolEntry,
  type PoolIndex,
  type PoolVerdict,
  type ValidatorMetrics,
} from "solana-pool-fit";
import { loadPoolIndex, savePoolIndex } from "./db";
import { getRpcUrl } from "./networks";
import type { Network } from "./types";

export interface PoolCatalogueEntry {
  pool: string;
  label: string;
  kind: "pool" | "program";
  application: "none" | "form" | "invite";
  applicationUrl?: string;
  criteriaTotal: number;
  criteriaCounts: { auto: number; attested: number; human: number };
  oldestVerifiedAt: string;
}

// The registry is a dozen small YAML files that never change at runtime, so it is
// parsed once per process rather than on every request.
let registryCache: PoolEntry[] | null = null;

function registry(): PoolEntry[] {
  if (!registryCache) registryCache = loadRegistry(bundledRegistryDir());
  return registryCache;
}

export function getPoolCatalogue(): PoolCatalogueEntry[] {
  return registry().map((entry) => {
    const counts = { auto: 0, attested: 0, human: 0 };
    for (const c of entry.criteria) counts[c.kind] += 1;
    return {
      pool: entry.pool,
      label: entry.label,
      kind: entry.kind,
      application: entry.application,
      applicationUrl: entry.application_url,
      criteriaTotal: entry.criteria.length,
      criteriaCounts: counts,
      oldestVerifiedAt: entry.criteria.map((c) => c.verified_at).sort()[0] ?? "1970-01-01",
    };
  });
}

/** Pure: verdicts for an already-loaded index, so tests need no network. */
export function verdictsFor(index: PoolIndex, metrics: ValidatorMetrics): PoolVerdict[] {
  const memberships = findMemberships(index, metrics.voteAccount);
  const byMint = new Map(memberships.map((m) => [m.poolMint, m]));
  return registry().map((entry) =>
    evaluatePool(entry, metrics, entry.mint ? byMint.get(entry.mint) : undefined),
  );
}

/**
 * Reads the pool index from cache, refetching only when the cached epoch is
 * behind the chain. getProgramAccounts on this program returns ~17.5MB in about
 * 3.6s, and membership changes at most once per epoch, so calling it per request
 * would be indefensible.
 */
export async function getPoolIndex(network: Network): Promise<PoolIndex> {
  const rpc = getRpcUrl(network);
  const epoch = await fetchEpoch(rpc);
  const cached = loadPoolIndex(network);
  if (cached && cached.epoch === epoch) return cached.payload as PoolIndex;

  const accounts = await fetchPoolAccounts(rpc, SPL_STAKE_POOL_PROGRAM_ID);
  const index = buildPoolIndex(accounts);
  savePoolIndex(network, epoch, index);
  return index;
}
```

- [ ] **Step 5: Запустить тесты**

Run: `npx vitest run && npx tsc --noEmit`
Expected: зелено

- [ ] **Step 6: Коммит**

```bash
git add -A
git commit -m "feat: add pools data layer over solana-pool-fit"
```

---

### Task 5: API-роуты

**Files:**
- Create: `src/app/api/pools/route.ts`, `src/app/api/pools/[vote]/route.ts`
- Test: `tests/api-pools.test.ts`

**Interfaces:**
- Consumes: `getPoolCatalogue`, `getPoolIndex`, `verdictsFor` из Task 4.
- Produces: `GET /api/pools?network=mainnet` → `{ catalogue: PoolCatalogueEntry[] }`; `GET /api/pools/<vote>?network=mainnet` → `{ voteAccount, epoch, verdicts }`.

- [ ] **Step 1: Написать падающий тест**

`tests/api-pools.test.ts`:
```typescript
import { describe, expect, it } from "vitest";
import { GET as catalogueGET } from "@/app/api/pools/route";

describe("GET /api/pools", () => {
  it("returns the twelve-channel catalogue on mainnet", async () => {
    const res = await catalogueGET(new Request("http://localhost/api/pools?network=mainnet"));
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.catalogue).toHaveLength(12);
  });

  it("rejects a network where pools do not exist", async () => {
    const res = await catalogueGET(new Request("http://localhost/api/pools?network=testnet"));
    expect(res.status).toBe(404);
  });

  it("rejects an unknown network", async () => {
    const res = await catalogueGET(new Request("http://localhost/api/pools?network=bogus"));
    expect(res.status).toBe(400);
  });
});
```

- [ ] **Step 2: Запустить тест, убедиться что падает**

Run: `npx vitest run tests/api-pools.test.ts`
Expected: FAIL — модуль роута не существует

- [ ] **Step 3: Реализовать каталог**

`src/app/api/pools/route.ts`:
```typescript
import { NextResponse } from "next/server";
import { getPoolCatalogue } from "@/lib/pools";
import { NETWORKS, isValidNetwork } from "@/lib/networks";
import type { Network } from "@/lib/types";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const network = (searchParams.get("network") || "mainnet") as Network;

    if (!isValidNetwork(network)) {
      return NextResponse.json({ error: "Invalid network" }, { status: 400 });
    }
    if (!NETWORKS[network].supportsPools) {
      return NextResponse.json({ error: "Stake pools exist on mainnet only" }, { status: 404 });
    }

    return NextResponse.json({ catalogue: getPoolCatalogue() });
  } catch (error) {
    console.error("Failed to build pool catalogue:", error);
    return NextResponse.json({ error: "Failed to load pool catalogue" }, { status: 500 });
  }
}
```

- [ ] **Step 4: Реализовать вердикты**

`src/app/api/pools/[vote]/route.ts` — та же форма, плюс: валидация `vote` как base58 длиной 43–44 символа (иначе 400); поиск валидатора по vote account среди `loadValidatorSnapshots(network)` (таблица `validator_snapshots` ключуется по `vote_pubkey`, так что поиск по нему корректен); вызов `getPoolIndex` и `verdictsFor`; ответ `{ voteAccount, epoch, verdicts }`. Если валидатор в снапшотах не найден — 404.

**Отображение метрик — точный список, отклонения запрещены.** Перепись полей реестра показала, что `auto`-правила используют десять полей, а `ValidatorData` в SolStat покрывает не все. Передавать `undefined` для непокрытых обязательно: подстановка «худших» значений создаёт ложные блокировки, и пакет на этом уже терял раунд.

| Поле `ValidatorMetrics` | Источник в `ValidatorData` |
|---|---|
| `activated_stake` | `activatedStake` |
| `commission` | `commission` |
| `skip_rate` | `skipRate` |
| `superminority` | `inSuperminority` |
| `mev_commission_bps` | **`undefined`** — у SolStat нет |
| `epochs_active` | **`undefined`** — у SolStat нет |
| `is_jito` | **`undefined`** — у SolStat нет |
| `vote_success` | **`undefined`** — см. запрет ниже |
| `wiz_score_30d_mean` | **`undefined`** — см. запрет ниже |

**Запрещено под видом этих полей передавать похожие.** `ValidatorData.totalScore` — это оценка validators.app, а не Wiz Score от Stakewiz; критерий STKE сравнивает с 90.83, то есть с порогом ранга 80 именно в шкале Stakewiz, и подстановка чужой шкалы даст уверенно неверный вердикт. `creditEfficiency` и `tvcPercent` семантически близки к `vote_success`, но не равны ему. Ни одно из трёх не подставлять.

Следствие, которое надо принять осознанно: восемь из пятнадцати `auto`-критериев окажутся измеренными, семь — «не измерено». Это честный результат на имеющихся данных, а не недоделка. Полную картину даёт Task 8.

- [ ] **Step 5: Запустить тесты**

Run: `npx vitest run && npx tsc --noEmit`
Expected: зелено

- [ ] **Step 6: Коммит**

```bash
git add -A
git commit -m "feat: add pools catalogue and verdict API routes"
```

---

### Task 6: Страница /mainnet/pools

**Files:**
- Create: `src/app/[network]/pools/page.tsx`, `src/app/[network]/pools/PoolsClient.tsx`, `src/components/PoolCatalogueTable.tsx`, `src/components/PoolVerdictTable.tsx`
- Test: `tests/pages-pools.test.ts`

**Interfaces:**
- Consumes: роуты из Task 5.
- Produces: маршрут `/<network>/pools`, 404 на сетях без `supportsPools`.

- [ ] **Step 1: Написать страницу и гейт**

`src/app/[network]/pools/page.tsx` по образцу `src/app/[network]/page.tsx`: `generateStaticParams` только по сетям с `supportsPools`, `generateMetadata` с заголовком `Stake Pool Eligibility — Solana <label> — NODERS`, `notFound()` если сеть неверна **или** `!NETWORKS[network].supportsPools`, рендер `<PoolsClient network={network} />`.

- [ ] **Step 2: Написать клиентский компонент с двумя режимами**

`PoolsClient.tsx` — `"use client"`, состояние `mode: "operator" | "catalogue"`, переключатель; в режиме оператора поле ввода vote account и кнопка, запрос к `/api/pools/<vote>?network=…`, рендер `<PoolVerdictTable />`; в режиме каталога запрос к `/api/pools?network=…` и рендер `<PoolCatalogueTable />`. Состояния загрузки и ошибки обязательны: ошибку показывать текстом из ответа, а не «что-то пошло не так».

- [ ] **Step 3: Написать таблицы**

`PoolVerdictTable.tsx` — строка на канал: статус (`in` с суммой SOL, `eligible`, `blocked`), для `blocked` — список невыполненных критериев с требуемым и фактическим значением и ссылкой `source_url`; отдельной строкой «not measured (N)» и «requires application» со ссылкой. Возраст критерия старше 90 дней помечать как несвежий.

`PoolCatalogueTable.tsx` — строка на канал: label, тип (`pool`/`program`), режим подачи, разбивка критериев auto/attested/human, дата самой старой проверки.

Тёмная тема проекта: `text-gray-400` для подписей, `text-white` для значений, `text-gray-500` для второстепенного.

- [ ] **Step 4: Проверить вживую**

```bash
# Сервер разработки может быть уже поднят на :3000. Поднимать второй незачем —
# Turbopack подхватывает изменения, включая переключение ветки.
curl -s -o /dev/null --max-time 3 http://localhost:3000/ || { npm run dev & sleep 12; }
for u in /mainnet/pools /testnet/pools; do
  echo "$u -> $(curl -s -o /dev/null -w '%{http_code}' -L http://localhost:3000$u)"
done
curl -s http://localhost:3000/api/pools?network=mainnet | head -c 200
```
Expected: `/mainnet/pools` → 200, `/testnet/pools` → 404, каталог отдаёт JSON с двенадцатью записями.

- [ ] **Step 5: Зафиксировать маршрутный гейт тестом**

`tests/pages-pools.test.ts` — проверить, что `generateStaticParams` возвращает только `mainnet`.

- [ ] **Step 6: Коммит**

```bash
git add -A
git commit -m "feat: add the pools page with operator and catalogue modes"
```

---

### Task 7: Блок вердиктов на странице валидатора

**Files:**
- Create: `src/components/ValidatorPoolsCard.tsx`
- Modify: `src/app/[network]/validator/[identity]/ValidatorPageClient.tsx`

**Interfaces:**
- Consumes: `GET /api/pools/<vote>` из Task 5; `PoolVerdictTable` из Task 6.

- [ ] **Step 1: Написать карточку**

`ValidatorPoolsCard.tsx` — `"use client"`, принимает `network` и `voteAccount`, запрашивает вердикты, показывает компактную сводку: сколько каналов `in` с суммарным стейком из пулов, сколько `eligible`, сколько `blocked`, и ссылку «см. подробно» на `/<network>/pools`. Рендерится только при `NETWORKS[network].supportsPools`.

- [ ] **Step 2: Смонтировать её**

В `ValidatorPageClient.tsx` добавить `<ValidatorPoolsCard … />` рядом с существующим содержимым. **`ValidatorDetail.tsx` не открывать и не править** — в нём 1422 строки при потолке 800, и любое расширение усугубляет уже имеющееся нарушение.

- [ ] **Step 3: Проверить вживую**

```bash
curl -s -o /dev/null -w '%{http_code}\n' -L \
  "http://localhost:3000/mainnet/validator/94EhHE7MaKHq4p8oFADeyizDjwYwgFn1YBYGky8mR35z"
```
Expected: 200, а на самой странице видна карточка с шестью каналами `in`.

- [ ] **Step 4: Прогнать всё**

Run: `npx vitest run && npx tsc --noEmit && npm run lint && npm run build`
Expected: зелено

- [ ] **Step 5: Коммит**

```bash
git add -A
git commit -m "feat: show pool verdicts on the validator page"
```

---

---

### Task 8: Метрики Stakewiz для полноты вердиктов

**Files:**
- Create: `src/lib/validatorMetrics.ts`
- Modify: `src/lib/db.ts` (таблица кэша метрик), `src/app/api/pools/[vote]/route.ts`
- Test: `tests/validator-metrics.test.ts`

**Interfaces:**
- Consumes: `savePoolIndex`-подобный паттерн кэша из Task 3; `ValidatorMetrics` из пакета.
- Produces: `getValidatorMetrics(network: Network, voteAccount: string): Promise<ValidatorMetrics>`.

**Зачем задача существует.** После Task 5 семь из пятнадцати машинных критериев остаются неизмеренными, потому что `ValidatorData` в SolStat не содержит `mev_commission_bps`, `epochs_active`, `is_jito`, и не содержит Wiz Score в шкале Stakewiz. Именно из-за последнего STKE — единственный канал с реальной блокировкой у нашего валидатора — показывает «не измерено» вместо «не хватает 11 432 SOL до порога». Эта задача возвращает ту самую конкретику, ради которой инструмент и делался.

- [ ] **Step 1: Написать падающий тест**

`tests/validator-metrics.test.ts` должен покрыть: маппинг ответа Stakewiz в `ValidatorMetrics`; передачу `undefined` для отсутствующего в ответе поля (а не «худшего» значения); пустую или пробельную строку, приходящую как `undefined`; сохранение настоящего нуля как `0`; кэш-хит без повторного сетевого вызова; и очистку in-flight записи при отказе. Сеть подменяется через `vi.stubGlobal("fetch", …)` с восстановлением в `afterEach` — в сеть тесты не ходят.

- [ ] **Step 2: Запустить тест, убедиться что падает**

Run: `export NVM_DIR="$HOME/.nvm"; . "$NVM_DIR/nvm.sh"; nvm use 22 && npx vitest run tests/validator-metrics.test.ts`
Expected: FAIL — модуль не существует

- [ ] **Step 3: Реализовать загрузку и маппинг**

Взять за образец `loadMetrics` в `cli/pool-fit.ts` пакета — там этот маппинг уже написан и уже проходил ревью, включая правку, запретившую подстановку худших значений. Скопировать семантику, не изобретая свою: отсутствующее, `null`, нечисловое и пробельное становится `undefined`; настоящий `0` остаётся `0`.

- [ ] **Step 4: Добавить кэш метрик**

Метрики меняются каждую эпоху, поэтому кэшировать в SQLite по паре (network, voteAccount) с полем epoch и тем же коалесингом in-flight запросов, что в `getPoolIndex` — Stakewiz отвечает на один валидатор быстро, но страница валидатора и страница пулов могут запросить одновременно.

- [ ] **Step 5: Подключить к роуту**

В `src/app/api/pools/[vote]/route.ts` заменить метрики из `ValidatorData` на `getValidatorMetrics`, оставив `activated_stake` и `commission` из локальных данных, если Stakewiz недоступен. При полном отказе Stakewiz роут обязан отвечать вердиктами на неполных метриках, а не 500 — «не измерено» полезнее ошибки.

- [ ] **Step 6: Проверить вживую**

```bash
curl -s "http://localhost:3000/api/pools/94EhHE7MaKHq4p8oFADeyizDjwYwgFn1YBYGky8mR35z?network=mainnet" \
  | python3 -c "import json,sys,collections; d=json.load(sys.stdin); print(collections.Counter(v['status'] for v in d['verdicts']))"
```
Expected: `Counter({'in': 6, 'eligible': 5, 'blocked': 1})` — то же распределение, что даёт CLI, и STKE со статусом `blocked`.

- [ ] **Step 7: Коммит**

```bash
git add -A
git commit -m "feat: fetch Stakewiz metrics so pool verdicts are fully measured"
```

---

## Self-Review

**Покрытие спеки:**

| Требование спеки | Задача |
|---|---|
| SolStat потребляет снапшот/индекс, не дублируя логику | Task 4 |
| Страница `/mainnet/pools`, два режима | Task 6 |
| Компактный блок на странице валидатора отдельным компонентом | Task 7 |
| `supportsPools` по образцу существующих флагов | Task 2 |
| Индекс по расписанию, а не на запрос | Task 3, 4 |
| Несвежие критерии помечаются в UI | Task 6 (шаг 3) |
| `ValidatorDetail.tsx` не трогается | Task 7 (шаг 2), глобальное ограничение |
| Вердикт `in`/`eligible`/`blocked` с конкретным критерием | Task 4 (тесты), Task 6 (рендер) |

**Пробел, найденный при написании и закрытый планом:** публичный API пакета не давал способа узнать путь к встроенному реестру — Task 1.

**Вне объёма (осознанно):** дайджест изменений между снапшотами (v1.5 спеки); автоклассификация ~77 некурируемых пулов (v1.1); выбор способа поставки пакета на прод — сейчас `file:` для разработки.

**Согласованность типов:** `PoolVerdict`, `ValidatorMetrics`, `PoolIndex`, `PoolEntry` берутся из пакета и не переобъявляются. `PoolCatalogueEntry` определён в Task 4 и потребляется в Task 5 и 6. `savePoolIndex`/`loadPoolIndex` — Task 3 → Task 4. `bundledRegistryDir` — Task 1 → Task 4.

**Риск, который исполнителю надо иметь в виду:** в Task 1 приведён эскиз `bundled.ts` с намеренной ошибкой (`require` внутри ESM) и указанием переписать его начисто. Это единственное место в плане, где код не готов к копированию, и там стоит явное предупреждение.
