import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { SCHEMA_SQL } from "./schema";
import { seedIfEmpty } from "./seed";

declare global {
  // A single connection per process, shared by Server Components and route handlers.
  // eslint-disable-next-line no-var
  var __brightPathDb: DatabaseSync | undefined;
  // eslint-disable-next-line no-var
  var __brightPathTxDepth: number | undefined;
}

export function databasePath(): string {
  return process.env.DATABASE_PATH ?? path.join(process.cwd(), "data", "brightpath.db");
}

/** Add a column to a table created by an earlier version of the schema. */
function ensureColumn(db: DatabaseSync, table: string, column: string, definition: string): void {
  const columns = db.prepare(`PRAGMA table_info(${table})`).all() as unknown as { name: string }[];
  if (!columns.some((existing) => existing.name === column)) {
    db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`);
  }
}

export function getDb(): DatabaseSync {
  if (!globalThis.__brightPathDb) {
    const file = databasePath();
    if (file !== ":memory:") {
      // The path comes from the environment, so it is not traced as a project file.
      fs.mkdirSync(path.dirname(path.resolve(/*turbopackIgnore: true*/ file)), { recursive: true });
    }
    const db = new DatabaseSync(file);
    db.exec("PRAGMA journal_mode = WAL;");
    db.exec("PRAGMA busy_timeout = 5000;");
    db.exec("PRAGMA foreign_keys = ON;");
    db.exec(SCHEMA_SQL);
    ensureColumn(db, "tutor_sessions", "extra_minutes", "INTEGER NOT NULL DEFAULT 0");
    ensureColumn(db, "submissions", "ai_use_note", "TEXT");
    ensureColumn(db, "messages", "reader_translated", "INTEGER NOT NULL DEFAULT 0");
    // How far coaching may go on an assignment: 0 off, 1 a guiding question, 2 the question and its own hint.
    ensureColumn(db, "assignments", "starter_level", "INTEGER NOT NULL DEFAULT 0");
    // An agent's run keeps the Pi transcript the model has seen.
    ensureColumn(db, "agent_runs", "transcript_json", "TEXT NOT NULL DEFAULT '[]'");
    ensureColumn(db, "agent_runs", "blocked_calls", "INTEGER NOT NULL DEFAULT 0");
    seedIfEmpty(db);
    globalThis.__brightPathDb = db;
  }
  return globalThis.__brightPathDb;
}

/** Close the connection. Used by tests between runs. */
export function closeDb(): void {
  globalThis.__brightPathDb?.close();
  globalThis.__brightPathDb = undefined;
  globalThis.__brightPathTxDepth = 0;
}

/** Run `fn` in a write transaction. Nested calls join the outer transaction. */
export function withTransaction<T>(fn: (db: DatabaseSync) => T): T {
  const db = getDb();
  const depth = globalThis.__brightPathTxDepth ?? 0;
  if (depth > 0) {
    return fn(db);
  }
  db.exec("BEGIN IMMEDIATE");
  globalThis.__brightPathTxDepth = 1;
  try {
    const result = fn(db);
    db.exec("COMMIT");
    return result;
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  } finally {
    globalThis.__brightPathTxDepth = 0;
  }
}

export function newId(prefix: string): string {
  return `${prefix}_${crypto.randomUUID().replace(/-/g, "").slice(0, 16)}`;
}

export function nowIso(): string {
  return new Date().toISOString();
}
