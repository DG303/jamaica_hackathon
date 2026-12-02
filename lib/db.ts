import Database from 'better-sqlite3';
import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { drizzle, type BetterSQLite3Database } from 'drizzle-orm/better-sqlite3';
import { sqliteTable, integer, text } from 'drizzle-orm/sqlite-core';
import type { NeedRecord } from './schema';

export const needs = sqliteTable('needs', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  parish: text('parish').notNull(),
  sector: text('sector').notNull(),
  damage_category: text('damage_category').notNull(),
  need_band: text('need_band').notNull(),
  hurricane_impact: integer('hurricane_impact', { mode: 'boolean' }).notNull(),
  recovery_status: text('recovery_status'),
  aware_of_any_programme: integer('aware_of_any_programme', { mode: 'boolean' }).notNull(),
  has_collateral: integer('has_collateral', { mode: 'boolean' }).notNull(),
  missing_docs: text('missing_docs').notNull(), // JSON array text
  owner_category: text('owner_category'),
  synthetic: integer('synthetic', { mode: 'boolean' }).notNull().default(false),
});
export const publications = sqliteTable('publications', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  published_at: integer('published_at').notNull(),
  payload: text('payload').notNull(), // JSON text
});

export type Db = BetterSQLite3Database;
const cache = new Map<string, Db>();

// ponytail: CREATE TABLE IF NOT EXISTS instead of drizzle-kit migrations; add drizzle-kit when moving to Postgres.
export function getDb(path: string = process.env.DB_PATH ?? resolve(process.cwd(), 'data/app.db')): Db {
  let db = cache.get(path);
  if (!db) {
    if (path !== ':memory:') mkdirSync(dirname(resolve(path)), { recursive: true });
    const sqlite = new Database(path);
    sqlite.exec(`
      CREATE TABLE IF NOT EXISTS needs (
        id INTEGER PRIMARY KEY AUTOINCREMENT, parish TEXT NOT NULL, sector TEXT NOT NULL,
        damage_category TEXT NOT NULL, need_band TEXT NOT NULL, hurricane_impact INTEGER NOT NULL,
        recovery_status TEXT, aware_of_any_programme INTEGER NOT NULL, has_collateral INTEGER NOT NULL,
        missing_docs TEXT NOT NULL, owner_category TEXT, synthetic INTEGER NOT NULL DEFAULT 0);
      CREATE TABLE IF NOT EXISTS publications (
        id INTEGER PRIMARY KEY AUTOINCREMENT, published_at INTEGER NOT NULL, payload TEXT NOT NULL);`);
    db = drizzle(sqlite);
    cache.set(path, db);
  }
  return db;
}

export function insertNeed(db: Db, rec: NeedRecord, synthetic = false): void {
  db.insert(needs).values({ ...rec, missing_docs: JSON.stringify(rec.missing_docs), synthetic }).run();
}

export function allNeeds(db: Db): NeedRecord[] {
  return db.select().from(needs).all().map(({ id, synthetic, missing_docs, ...r }) => ({
    ...r, missing_docs: JSON.parse(missing_docs),
  })) as NeedRecord[];
}
