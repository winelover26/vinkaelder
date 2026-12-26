import type { SQLiteDatabase } from 'expo-sqlite';
import type { Wine, WineInput } from './types';

const DB_VERSION = 1;

/** Opretter tabellen første gang appen åbnes, og opgraderer senere versioner. */
export async function migrateDbIfNeeded(db: SQLiteDatabase) {
  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  let version = row?.user_version ?? 0;
  if (version >= DB_VERSION) return;

  if (version === 0) {
    await db.execAsync(`
      PRAGMA journal_mode = WAL;
      CREATE TABLE IF NOT EXISTS wines (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        producer TEXT NOT NULL DEFAULT '',
        vintage TEXT NOT NULL DEFAULT '',
        type TEXT NOT NULL DEFAULT 'Rød',
        grape TEXT NOT NULL DEFAULT '',
        region TEXT NOT NULL DEFAULT '',
        price REAL,
        bought TEXT,
        drunk TEXT,
        rating INTEGER NOT NULL DEFAULT 0,
        notes TEXT NOT NULL DEFAULT '',
        createdAt TEXT NOT NULL
      );
    `);
    version = 1;
  }

  await db.execAsync(`PRAGMA user_version = ${DB_VERSION}`);
}

export function getWines(db: SQLiteDatabase) {
  return db.getAllAsync<Wine>('SELECT * FROM wines');
}

export async function addWine(db: SQLiteDatabase, w: WineInput) {
  const res = await db.runAsync(
    `INSERT INTO wines (name, producer, vintage, type, grape, region, price, bought, drunk, rating, notes, createdAt)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    w.name, w.producer, w.vintage, w.type, w.grape, w.region,
    w.price, w.bought, w.drunk, w.rating, w.notes, new Date().toISOString(),
  );
  return res.lastInsertRowId;
}

export function updateWine(db: SQLiteDatabase, id: number, w: WineInput) {
  return db.runAsync(
    `UPDATE wines SET name = ?, producer = ?, vintage = ?, type = ?, grape = ?, region = ?,
       price = ?, bought = ?, drunk = ?, rating = ?, notes = ? WHERE id = ?`,
    w.name, w.producer, w.vintage, w.type, w.grape, w.region,
    w.price, w.bought, w.drunk, w.rating, w.notes, id,
  );
}

export function deleteWine(db: SQLiteDatabase, id: number) {
  return db.runAsync('DELETE FROM wines WHERE id = ?', id);
}

/** Bruges til "Fortryd" efter sletning: lægger vinen tilbage med samme id. */
export function restoreWine(db: SQLiteDatabase, w: Wine) {
  return db.runAsync(
    `INSERT INTO wines (id, name, producer, vintage, type, grape, region, price, bought, drunk, rating, notes, createdAt)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    w.id, w.name, w.producer, w.vintage, w.type, w.grape, w.region,
    w.price, w.bought, w.drunk, w.rating, w.notes, w.createdAt,
  );
}
