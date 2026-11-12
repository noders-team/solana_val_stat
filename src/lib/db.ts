import Database from "better-sqlite3";
import path from "path";
import fs from "fs";
import type { ValidatorData, NetworkStats, EpochInfo, Network, EpochSnapshot, EpochValidatorHistoryEntry, EpochValidatorSnapshot, TrilliumData } from "./types";
import { snapshotVoteEfficiencies } from "./vote-credits";

// --- Singleton ---

let db: Database.Database | null = null;

function getDb(): Database.Database {
  if (db) return db;

  const dbFile = process.env.SOLSTAT_DB_PATH ?? path.join(process.cwd(), "data", "validators.db");
  const dataDir = path.dirname(dbFile);
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }

  db = new Database(dbFile);
  db.pragma("journal_mode = WAL");
  db.pragma("busy_timeout = 5000");

  // Create tables
  db.exec(`
    CREATE TABLE IF NOT EXISTS validator_snapshots (
      vote_pubkey TEXT NOT NULL,
      network TEXT NOT NULL,
      node_pubkey TEXT NOT NULL,
      data_json TEXT NOT NULL,
      updated_at INTEGER NOT NULL,
      PRIMARY KEY (vote_pubkey, network)
    );
    CREATE INDEX IF NOT EXISTS idx_vs_node ON validator_snapshots(node_pubkey, network);
    CREATE INDEX IF NOT EXISTS idx_vs_updated ON validator_snapshots(network, updated_at);

    CREATE TABLE IF NOT EXISTS network_stats (
      network TEXT PRIMARY KEY,
      stats_json TEXT NOT NULL,
      epoch_info_json TEXT NOT NULL,
      updated_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS epoch_history (
      epoch INTEGER NOT NULL,
      network TEXT NOT NULL,
      snapshot_json TEXT NOT NULL,
      updated_at INTEGER NOT NULL,
      PRIMARY KEY (epoch, network)
    );

    CREATE TABLE IF NOT EXISTS identity_cache (
      node_pubkey TEXT NOT NULL,
      network TEXT NOT NULL,
      identity_json TEXT NOT NULL,
      updated_at INTEGER NOT NULL,
      PRIMARY KEY (node_pubkey, network)
    );

    CREATE TABLE IF NOT EXISTS batch_buffer (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      network TEXT NOT NULL,
      epoch INTEGER NOT NULL,
      timestamp INTEGER NOT NULL,
      max_credits INTEGER NOT NULL,
      entries_json TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_bb_network ON batch_buffer(network, epoch, timestamp);

    CREATE TABLE IF NOT EXISTS trillium_cache (
      identity_pubkey TEXT PRIMARY KEY,
      data_json TEXT NOT NULL,
      updated_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS pool_index_cache (
      network TEXT PRIMARY KEY,
      epoch INTEGER NOT NULL,
      payload_json TEXT NOT NULL,
      updated_at INTEGER NOT NULL
    );
  `);

  return db;
}

// --- Validator Snapshots ---

export function saveValidatorSnapshots(
  network: Network,
  validators: ValidatorData[],
): void {
  try {
    const d = getDb();
    const now = Date.now();
    const stmt = d.prepare(
      `INSERT OR REPLACE INTO validator_snapshots (vote_pubkey, network, node_pubkey, data_json, updated_at)
       VALUES (?, ?, ?, ?, ?)`
    );
    const tx = d.transaction(() => {
      for (const v of validators) {
        stmt.run(v.votePubkey, network, v.nodePubkey, JSON.stringify(v), now);
      }
    });
    tx();
  } catch (err) {
    console.error("[db] saveValidatorSnapshots error:", err);
  }
}

export function loadValidatorSnapshots(network: Network): ValidatorData[] | null {
  try {
    const d = getDb();
    const rows = d
      .prepare("SELECT data_json FROM validator_snapshots WHERE network = ? ORDER BY updated_at DESC")
      .all(network) as { data_json: string }[];
    if (rows.length === 0) return null;
    return rows.map((r) => JSON.parse(r.data_json) as ValidatorData);
  } catch (err) {
    console.error("[db] loadValidatorSnapshots error:", err);
    return null;
  }
}

/** The last stored snapshot of a validator on a network, by its identity or its vote key. */
export function loadValidatorByKey(key: string, network: Network): ValidatorData | null {
  try {
    const row = getDb()
      .prepare("SELECT data_json FROM validator_snapshots WHERE network = ? AND (node_pubkey = ? OR vote_pubkey = ?) ORDER BY updated_at DESC LIMIT 1")
      .get(network, key, key) as { data_json: string } | undefined;
    return row ? (JSON.parse(row.data_json) as ValidatorData) : null;
  } catch (err) {
    console.error("[db] loadValidatorByKey error:", err);
    return null;
  }
}

export function loadValidatorByNodePubkey(
  nodePubkey: string,
  network?: Network,
): { validator: ValidatorData; network: Network } | null {
  try {
    const d = getDb();
    let row: { data_json: string; network: string } | undefined;
    if (network) {
      row = d
        .prepare("SELECT data_json, network FROM validator_snapshots WHERE node_pubkey = ? AND network = ?")
        .get(nodePubkey, network) as typeof row;
    } else {
      // Search all networks, most recently updated first
      row = d
        .prepare("SELECT data_json, network FROM validator_snapshots WHERE node_pubkey = ? ORDER BY updated_at DESC LIMIT 1")
        .get(nodePubkey) as typeof row;
    }
    if (!row) return null;
    return {
      validator: JSON.parse(row.data_json) as ValidatorData,
      network: row.network as Network,
    };
  } catch (err) {
    console.error("[db] loadValidatorByNodePubkey error:", err);
    return null;
  }
}

// --- Network Stats ---

export function saveNetworkStats(
  network: Network,
  stats: NetworkStats,
  epochInfo: EpochInfo,
): void {
  try {
    const d = getDb();
    d.prepare(
      `INSERT OR REPLACE INTO network_stats (network, stats_json, epoch_info_json, updated_at)
       VALUES (?, ?, ?, ?)`
    ).run(network, JSON.stringify(stats), JSON.stringify(epochInfo), Date.now());
  } catch (err) {
    console.error("[db] saveNetworkStats error:", err);
  }
}

export function loadNetworkStats(
  network: Network,
): { stats: NetworkStats; epochInfo: EpochInfo; timestamp: number } | null {
  try {
    const d = getDb();
    const row = d
      .prepare("SELECT stats_json, epoch_info_json, updated_at FROM network_stats WHERE network = ?")
      .get(network) as { stats_json: string; epoch_info_json: string; updated_at: number } | undefined;
    if (!row) return null;
    return {
      stats: JSON.parse(row.stats_json) as NetworkStats,
      epochInfo: JSON.parse(row.epoch_info_json) as EpochInfo,
      timestamp: row.updated_at,
    };
  } catch (err) {
    console.error("[db] loadNetworkStats error:", err);
    return null;
  }
}

// --- Epoch History ---

export function saveEpochSnapshot(network: Network, snapshot: EpochSnapshot): void {
  try {
    const d = getDb();
    d.prepare(
      `INSERT OR REPLACE INTO epoch_history (epoch, network, snapshot_json, updated_at)
       VALUES (?, ?, ?, ?)`
    ).run(snapshot.epoch, network, JSON.stringify(snapshot), Date.now());

    // Keep only last 50 epochs
    d.prepare(
      `DELETE FROM epoch_history WHERE network = ? AND epoch < (
        SELECT MIN(epoch) FROM (
          SELECT epoch FROM epoch_history WHERE network = ? ORDER BY epoch DESC LIMIT 50
        )
      )`
    ).run(network, network);
  } catch (err) {
    console.error("[db] saveEpochSnapshot error:", err);
  }
}

export function loadEpochHistory(network: Network): EpochSnapshot[] {
  try {
    const d = getDb();
    const rows = d
      .prepare("SELECT snapshot_json FROM epoch_history WHERE network = ? ORDER BY epoch ASC")
      .all(network) as { snapshot_json: string }[];
    return rows.map((r) => JSON.parse(r.snapshot_json) as EpochSnapshot);
  } catch (err) {
    console.error("[db] loadEpochHistory error:", err);
    return [];
  }
}

interface IndexedEpochSnapshot {
  epoch: number;
  timestamp: number;
  /** Each validator's entry with its vote efficiency (stake-weighted epochs; null otherwise). */
  entries: Map<string, { entry: EpochValidatorSnapshot; voteEfficiency: number | null }>;
}

// Parsed epoch snapshots with their vote efficiencies, by "<network>:<epoch>:<updated_at>". A snapshot row changes
// only when its epoch is written again (a new updated_at), so each one is parsed and scored once instead of on every
// /api/validator request. Keys of rows that were replaced or pruned are dropped on the next read of that network.
const indexedSnapshots = new Map<string, IndexedEpochSnapshot>();

function indexSnapshot(snapshot: EpochSnapshot): IndexedEpochSnapshot {
  const efficiencies = snapshotVoteEfficiencies(snapshot);
  return {
    epoch: snapshot.epoch,
    timestamp: snapshot.timestamp,
    entries: new Map(snapshot.entries.map((entry) => [entry.votePubkey, { entry, voteEfficiency: efficiencies.get(entry.votePubkey) ?? null }])),
  };
}

export function loadValidatorEpochHistory(
  votePubkey: string,
  network: Network,
): EpochValidatorHistoryEntry[] {
  try {
    const d = getDb();
    const rows = d
      .prepare("SELECT epoch, updated_at FROM epoch_history WHERE network = ? ORDER BY epoch ASC")
      .all(network) as { epoch: number; updated_at: number }[];
    const loadJson = d.prepare("SELECT snapshot_json FROM epoch_history WHERE network = ? AND epoch = ?");

    const current = new Set<string>();
    const result: EpochValidatorHistoryEntry[] = [];
    for (const row of rows) {
      const key = `${network}:${row.epoch}:${row.updated_at}`;
      current.add(key);
      let indexed = indexedSnapshots.get(key);
      if (!indexed) {
        const json = loadJson.get(network, row.epoch) as { snapshot_json: string } | undefined;
        if (!json) continue;
        indexed = indexSnapshot(JSON.parse(json.snapshot_json) as EpochSnapshot);
        indexedSnapshots.set(key, indexed);
      }
      const found = indexed.entries.get(votePubkey);
      if (found) {
        result.push({ ...found.entry, epoch: indexed.epoch, timestamp: indexed.timestamp, voteEfficiency: found.voteEfficiency });
      }
    }
    for (const key of indexedSnapshots.keys()) {
      if (key.startsWith(`${network}:`) && !current.has(key)) indexedSnapshots.delete(key);
    }
    return result;
  } catch (err) {
    console.error("[db] loadValidatorEpochHistory error:", err);
    return [];
  }
}

// --- Identity Cache ---

interface IdentityRow {
  node_pubkey: string;
  identity_json: string;
}

export interface StoredIdentity {
  name: string | null;
  avatarUrl: string | null;
  website: string | null;
  details: string | null;
  softwareVersion: string | null;
  dataCenterKey: string | null;
  totalScore: number | null;
}

export function saveIdentities(
  network: Network,
  identities: Map<string, StoredIdentity>,
): void {
  try {
    const d = getDb();
    const now = Date.now();
    const stmt = d.prepare(
      `INSERT OR REPLACE INTO identity_cache (node_pubkey, network, identity_json, updated_at)
       VALUES (?, ?, ?, ?)`
    );
    const tx = d.transaction(() => {
      for (const [key, val] of identities) {
        stmt.run(key, network, JSON.stringify(val), now);
      }
    });
    tx();
  } catch (err) {
    console.error("[db] saveIdentities error:", err);
  }
}

export function loadIdentities(network: Network): Map<string, StoredIdentity> | null {
  try {
    const d = getDb();
    const rows = d
      .prepare("SELECT node_pubkey, identity_json FROM identity_cache WHERE network = ?")
      .all(network) as IdentityRow[];
    if (rows.length === 0) return null;
    const map = new Map<string, StoredIdentity>();
    for (const row of rows) {
      map.set(row.node_pubkey, JSON.parse(row.identity_json) as StoredIdentity);
    }
    return map;
  } catch (err) {
    console.error("[db] loadIdentities error:", err);
    return null;
  }
}

/** Only proxy image IDs already supplied by the validator identity feed. */
export function hasValidatorLogoSource(id: string): boolean {
  try {
    const source = `prod-validators.nyc3.digitaloceanspaces.com/${id}`;
    return !!getDb().prepare(
      "SELECT 1 FROM identity_cache WHERE json_extract(identity_json, '$.avatarUrl') IN (?, ?) LIMIT 1"
    ).get(`https://${source}`, `http://${source}`);
  } catch (err) {
    console.error("[db] hasValidatorLogoSource error:", err);
    return false;
  }
}

// --- Batch Buffer ---

// Hard cap on retained snapshots per (network, epoch). loadBatchSnapshots only
// reads the most recent ~24, but epochs can run for days during outages, so this
// prevents unbounded row growth within a single epoch.
const BATCH_BUFFER_MAX_ROWS = 300;

interface BatchRow {
  id: number;
  network: string;
  epoch: number;
  timestamp: number;
  max_credits: number;
  entries_json: string;
}

export function saveBatchSnapshot(
  network: Network,
  epoch: number,
  timestamp: number,
  maxCredits: number,
  entries: Map<string, number>,
): void {
  try {
    const d = getDb();
    const entriesObj: Record<string, number> = {};
    for (const [k, v] of entries) {
      entriesObj[k] = v;
    }
    d.prepare(
      `INSERT INTO batch_buffer (network, epoch, timestamp, max_credits, entries_json)
       VALUES (?, ?, ?, ?, ?)`
    ).run(network, epoch, timestamp, maxCredits, JSON.stringify(entriesObj));

    // Trim to the most recent BATCH_BUFFER_MAX_ROWS rows for this epoch.
    d.prepare(
      `DELETE FROM batch_buffer
       WHERE network = ? AND epoch = ?
         AND id NOT IN (
           SELECT id FROM batch_buffer
           WHERE network = ? AND epoch = ?
           ORDER BY timestamp DESC LIMIT ?
         )`
    ).run(network, epoch, network, epoch, BATCH_BUFFER_MAX_ROWS);
  } catch (err) {
    console.error("[db] saveBatchSnapshot error:", err);
  }
}

export function loadBatchSnapshots(
  network: Network,
  epoch: number,
  limit: number = 24,
): { timestamp: number; epoch: number; maxCredits: number; entries: Map<string, number> }[] {
  try {
    const d = getDb();
    const rows = d
      .prepare(
        `SELECT timestamp, epoch, max_credits, entries_json FROM batch_buffer
         WHERE network = ? AND epoch = ?
         ORDER BY timestamp DESC LIMIT ?`
      )
      .all(network, epoch, limit) as BatchRow[];

    return rows.reverse().map((r) => {
      const obj = JSON.parse(r.entries_json) as Record<string, number>;
      const entries = new Map<string, number>();
      for (const [k, v] of Object.entries(obj)) {
        entries.set(k, v);
      }
      return {
        timestamp: r.timestamp,
        epoch: r.epoch,
        maxCredits: r.max_credits,
        entries,
      };
    });
  } catch (err) {
    console.error("[db] loadBatchSnapshots error:", err);
    return [];
  }
}

export function cleanOldBatches(network: Network, currentEpoch: number): void {
  try {
    const d = getDb();
    d.prepare("DELETE FROM batch_buffer WHERE network = ? AND epoch < ?").run(
      network,
      currentEpoch,
    );
  } catch (err) {
    console.error("[db] cleanOldBatches error:", err);
  }
}

// --- Trillium Cache ---

export function saveTrilliumCache(identity: string, data: TrilliumData): void {
  try {
    const d = getDb();
    d.prepare(
      `INSERT OR REPLACE INTO trillium_cache (identity_pubkey, data_json, updated_at)
       VALUES (?, ?, ?)`
    ).run(identity, JSON.stringify(data), Date.now());
  } catch (err) {
    console.error("[db] saveTrilliumCache error:", err);
  }
}

export function loadTrilliumCache(identity: string): { data: TrilliumData; updatedAt: number } | null {
  try {
    const d = getDb();
    const row = d
      .prepare("SELECT data_json, updated_at FROM trillium_cache WHERE identity_pubkey = ?")
      .get(identity) as { data_json: string; updated_at: number } | undefined;
    if (!row) return null;
    return { data: JSON.parse(row.data_json) as TrilliumData, updatedAt: row.updated_at };
  } catch (err) {
    console.error("[db] loadTrilliumCache error:", err);
    return null;
  }
}

// --- Pool Index Cache ---

export function savePoolIndex(network: Network, epoch: number, payload: unknown): void {
  try {
    const d = getDb();
    d.prepare(
      `INSERT INTO pool_index_cache (network, epoch, payload_json, updated_at)
       VALUES (?, ?, ?, ?)
       ON CONFLICT(network) DO UPDATE SET
         epoch = excluded.epoch,
         payload_json = excluded.payload_json,
         updated_at = excluded.updated_at`
    ).run(network, epoch, JSON.stringify(payload), Date.now());
  } catch (err) {
    console.error("[db] savePoolIndex error:", err);
  }
}

export function loadPoolIndex(
  network: Network,
): { epoch: number; payload: unknown; updatedAt: number } | null {
  try {
    const d = getDb();
    const row = d
      .prepare("SELECT epoch, payload_json, updated_at FROM pool_index_cache WHERE network = ?")
      .get(network) as { epoch: number; payload_json: string; updated_at: number } | undefined;
    if (!row) return null;
    return { epoch: row.epoch, payload: JSON.parse(row.payload_json), updatedAt: row.updated_at };
  } catch (err) {
    console.error("[db] loadPoolIndex error:", err);
    return null;
  }
}
