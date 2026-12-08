import { DatabaseSync } from "node:sqlite";
import { Pool, type PoolClient } from "pg";
import fs from "node:fs";
import path from "node:path";
import {
  SCHEMA_SQLITE,
  SCHEMA_POSTGRES,
  DEFAULT_SETTINGS,
  DEFAULT_SECTIONS,
  DEFAULT_CATEGORIES,
  DEFAULT_AREAS,
} from "./schema";

export type Row = Record<string, any>;
type Params = unknown[];

export interface Executor {
  all<T = Row>(sql: string, params?: Params): Promise<T[]>;
  one<T = Row>(sql: string, params?: Params): Promise<T | undefined>;
  run(sql: string, params?: Params): Promise<{ changes: number }>;
}

const DATABASE_URL = process.env.DATABASE_URL ?? "";
const USE_PG = /^postgres(ql)?:\/\//.test(DATABASE_URL);

let sqliteHandle: DatabaseSync | null = null;
let pgPool: Pool | null = null;
let readyPromise: Promise<void> | null = null;

export function dialect(): "sqlite" | "postgres" {
  return USE_PG ? "postgres" : "sqlite";
}

export function dataDir(): string {
  const dir = process.env.ALS_DATA_DIR || path.join(process.cwd(), ".data");
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

function sqlite(): DatabaseSync {
  if (sqliteHandle) return sqliteHandle;
  const file = path.join(dataDir(), "alsoltan.db");
  const handle = new DatabaseSync(file);
  handle.exec("PRAGMA journal_mode = WAL;");
  handle.exec("PRAGMA foreign_keys = ON;");
  sqliteHandle = handle;
  return handle;
}

function pool(): Pool {
  if (pgPool) return pgPool;
  pgPool = new Pool({
    connectionString: DATABASE_URL,
    max: Number(process.env.PG_POOL_MAX ?? 3),
    ssl: /sslmode=require|neon\.tech|supabase/.test(DATABASE_URL) ? { rejectUnauthorized: false } : undefined,
  });
  return pgPool;
}

// Positional "?" placeholders are translated to $1..$n for PostgreSQL.
// No query in this project contains a literal question mark.
function toPg(sql: string): string {
  let i = 0;
  return sql.replace(/\?/g, () => `$${++i}`);
}

export const all = async <T = Row>(sql: string, params: Params = []): Promise<T[]> => {
  await ensureDb();
  if (USE_PG) {
    const res = await pool().query(toPg(sql), params);
    return res.rows as T[];
  }
  const rows = sqlite().prepare(sql).all(...(params as never[])) as T[];
  // node:sqlite returns null-prototype rows; React refuses those across the
  // server/client boundary, so hand back plain objects.
  return rows.map((row) => ({ ...row }) as T);
};

export const one = async <T = Row>(sql: string, params: Params = []): Promise<T | undefined> => {
  const rows = await all<T>(sql, params);
  return rows[0];
};

export const run = async (sql: string, params: Params = []): Promise<{ changes: number }> => {
  await ensureDb();
  if (USE_PG) {
    const res = await pool().query(toPg(sql), params);
    return { changes: res.rowCount ?? 0 };
  }
  const res = sqlite().prepare(sql).run(...(params as never[]));
  return { changes: Number(res.changes ?? 0) };
};

export const exec = async (sql: string): Promise<void> => {
  if (USE_PG) {
    await pool().query(sql);
    return;
  }
  sqlite().exec(sql);
};

export async function tx<T>(fn: (t: Executor) => Promise<T>): Promise<T> {
  await ensureDb();
  if (USE_PG) {
    const client: PoolClient = await pool().connect();
    try {
      await client.query("BEGIN");
      const out = await fn({
        all: async (sql, params = []) => (await client.query(toPg(sql), params)).rows as any,
        one: async (sql, params = []) => (await client.query(toPg(sql), params)).rows[0],
        run: async (sql, params = []) => ({ changes: (await client.query(toPg(sql), params)).rowCount ?? 0 }),
      });
      await client.query("COMMIT");
      return out;
    } catch (err) {
      await client.query("ROLLBACK");
      throw err;
    } finally {
      client.release();
    }
  }
  const handle = sqlite();
  handle.exec("BEGIN");
  try {
    const out = await fn({
      all: async (sql, params = []) => handle.prepare(sql).all(...(params as never[])) as any,
      one: async (sql, params = []) => handle.prepare(sql).get(...(params as never[])) as any,
      run: async (sql, params = []) => ({ changes: Number(handle.prepare(sql).run(...(params as never[])).changes ?? 0) }),
    });
    handle.exec("COMMIT");
    return out;
  } catch (err) {
    handle.exec("ROLLBACK");
    throw err;
  }
}

export function nowIso(): string {
  return new Date().toISOString();
}

export function newId(prefix: string): string {
  return `${prefix}_${crypto.randomUUID().replace(/-/g, "").slice(0, 20)}`;
}

// Raw helpers used only by migrate(): they never call ensureDb(), so schema
// setup cannot wait on the very promise it is fulfilling.
async function rawExec(sql: string): Promise<void> {
  if (USE_PG) {
    await pool().query(sql);
    return;
  }
  sqlite().exec(sql);
}

async function rawRun(sql: string, params: Params = []): Promise<void> {
  if (USE_PG) {
    await pool().query(toPg(sql), params);
    return;
  }
  sqlite().prepare(sql).run(...(params as never[]));
}

async function migrate(): Promise<void> {
  await rawExec(USE_PG ? SCHEMA_POSTGRES : SCHEMA_SQLITE);
  const stamp = nowIso();
  for (const [key, value, needsConfirmation] of DEFAULT_SETTINGS) {
    await rawRun(
      "INSERT INTO site_settings (key, value, needs_confirmation, updated_at) VALUES (?, ?, ?, ?) ON CONFLICT (key) DO NOTHING",
      [key, value, needsConfirmation, stamp]
    );
  }
  let i = 0;
  for (const s of DEFAULT_SECTIONS) {
    await rawRun(
      `INSERT INTO homepage_sections (key, visible, sort_order, title_ar, title_en, subtitle_ar, subtitle_en, body_ar, body_en, image_url, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT (key) DO NOTHING`,
      [s.key, s.visible, i++ * 10, s.title_ar, s.title_en, s.subtitle_ar, s.subtitle_en, s.body_ar, s.body_en, s.image_url, stamp]
    );
  }
  i = 0;
  for (const c of DEFAULT_CATEGORIES) {
    await rawRun(
      "INSERT INTO categories (slug, name_ar, name_en, sort_order) VALUES (?, ?, ?, ?) ON CONFLICT (slug) DO NOTHING",
      [c.slug, c.name_ar, c.name_en, i++ * 10]
    );
  }
  i = 0;
  for (const a of DEFAULT_AREAS) {
    await rawRun(
      "INSERT INTO areas (slug, name_ar, name_en, is_covered, sort_order) VALUES (?, ?, ?, ?, ?) ON CONFLICT (slug) DO NOTHING",
      [a.slug, a.name_ar, a.name_en, a.is_covered, i++ * 10]
    );
  }
}

export function ensureDb(): Promise<void> {
  if (!readyPromise) {
    readyPromise = (async () => {
      await migrate();
    })().catch((err) => {
      readyPromise = null;
      throw err;
    });
  }
  return readyPromise;
}

export async function count(sql: string, params: Params = []): Promise<number> {
  const row = await one<{ c: number | string }>(sql, params);
  return Number(row?.c ?? 0);
}
