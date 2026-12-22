/* One tiny query surface over two engines: real Postgres when DATABASE_URL is set (Neon, Supabase,
   any host), and an embedded PGlite file in local development so the app runs with zero setup. */
import { SCHEMA } from "./schema";

export type Db = { query<T = Record<string, unknown>>(text: string, params?: unknown[]): Promise<T[]> };

let ready: Promise<Db> | null = null;

export const dbConfigured = () => Boolean(process.env.DATABASE_URL) || process.env.NODE_ENV !== "production";

async function open(): Promise<Db> {
  const url = process.env.DATABASE_URL;
  if (url) return connectPostgres(url);
  if (process.env.NODE_ENV === "production") throw new DbMissing();
  const { PGlite } = await import("@electric-sql/pglite");
  const { mkdirSync } = await import("node:fs");
  const dir = process.env.FORSEMUS_PGLITE_DIR ?? "./.data/pglite";
  mkdirSync(dir, { recursive: true });
  const pg = new PGlite(dir);
  return wrapPglite(pg);
}

export async function connectPostgres(url: string, max = 5): Promise<Db> {
  const { default: postgres } = await import("postgres");
  const sql = postgres(url, { max, prepare: false, idle_timeout: 20, onnotice: () => {} });
  const db: Db = { query: async (text, params = []) => (await sql.unsafe(text, params as never[])) as never };
  await migrate(db);
  return db;
}

export async function wrapPglite(pg: { query: (t: string, p?: unknown[]) => Promise<{ rows: unknown[] }> }): Promise<Db> {
  const db: Db = { query: async (text, params = []) => (await pg.query(text, params)).rows as never };
  await migrate(db);
  return db;
}

async function migrate(db: Db) {
  for (const stmt of SCHEMA) await db.query(stmt);
}

export class DbMissing extends Error {
  constructor() { super("DATABASE_URL is not set"); }
}

export function db(): Promise<Db> {
  ready ??= open().catch(e => { ready = null; throw e; });
  return ready;
}
