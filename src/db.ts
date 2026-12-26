import type { SQLiteDatabase } from 'expo-sqlite';
import type { Drink, Purchase, Wine, WineInput } from './types';

const DB_VERSION = 2;

/** Opretter tabellerne første gang appen åbnes, og opgraderer ældre versioner uden at miste vine. */
export async function migrateDbIfNeeded(db: SQLiteDatabase) {
  await db.execAsync('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');
  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  const version = row?.user_version ?? 0;
  if (version >= DB_VERSION) return;

  // Alt eller intet: går noget galt, bliver databasen, som den var.
  await db.withTransactionAsync(async () => {
    if (version < 1) {
      await db.execAsync(`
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
    }
    if (version < 2) {
      // Før var hver række én flaske. Nu har en vin flere køb og flere drukne flasker.
      // De gamle kolonner price, bought og drunk bruges ikke mere, men bliver stående som sikkerhed.
      await db.execAsync(`
        CREATE TABLE purchases (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          wineId INTEGER NOT NULL REFERENCES wines(id) ON DELETE CASCADE,
          quantity INTEGER NOT NULL CHECK (quantity > 0),
          price REAL,
          bought TEXT
        );
        CREATE TABLE drinks (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          wineId INTEGER NOT NULL REFERENCES wines(id) ON DELETE CASCADE,
          quantity INTEGER NOT NULL CHECK (quantity > 0),
          drunk TEXT
        );
        CREATE INDEX purchases_wineId ON purchases(wineId);
        CREATE INDEX drinks_wineId ON drinks(wineId);
        INSERT INTO purchases (wineId, quantity, price, bought) SELECT id, 1, price, bought FROM wines;
        INSERT INTO drinks (wineId, quantity, drunk) SELECT id, 1, drunk FROM wines WHERE drunk IS NOT NULL AND drunk <> '';
      `);
    }
    await db.execAsync(`PRAGMA user_version = ${DB_VERSION}`);
  });
}

export async function getWines(db: SQLiteDatabase): Promise<Wine[]> {
  const rows = await db.getAllAsync<Omit<Wine, 'purchases' | 'drinks'>>(
    'SELECT id, name, producer, vintage, type, grape, region, rating, notes, createdAt FROM wines',
  );
  const wines = new Map<number, Wine>(rows.map((r) => [r.id, { ...r, purchases: [], drinks: [] }]));

  const purchases = await db.getAllAsync<Purchase & { wineId: number }>(
    'SELECT wineId, quantity, price, bought FROM purchases ORDER BY bought, id',
  );
  for (const { wineId, ...p } of purchases) wines.get(wineId)?.purchases.push(p);

  const drinks = await db.getAllAsync<Drink & { wineId: number }>(
    'SELECT wineId, quantity, drunk FROM drinks ORDER BY drunk, id',
  );
  for (const { wineId, ...d } of drinks) wines.get(wineId)?.drinks.push(d);

  return [...wines.values()];
}

export function addPurchase(db: SQLiteDatabase, wineId: number, p: Purchase) {
  return db.runAsync(
    'INSERT INTO purchases (wineId, quantity, price, bought) VALUES (?, ?, ?, ?)',
    wineId, p.quantity, p.price, p.bought,
  );
}

function addDrink(db: SQLiteDatabase, wineId: number, d: Drink) {
  return db.runAsync('INSERT INTO drinks (wineId, quantity, drunk) VALUES (?, ?, ?)', wineId, d.quantity, d.drunk);
}

async function addBottles(db: SQLiteDatabase, wineId: number, w: Pick<WineInput, 'purchases' | 'drinks'>) {
  for (const p of w.purchases) await addPurchase(db, wineId, p);
  for (const d of w.drinks) await addDrink(db, wineId, d);
}

export async function addWine(db: SQLiteDatabase, w: WineInput) {
  await db.withTransactionAsync(async () => {
    const res = await db.runAsync(
      `INSERT INTO wines (name, producer, vintage, type, grape, region, rating, notes, createdAt)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      w.name, w.producer, w.vintage, w.type, w.grape, w.region, w.rating, w.notes, new Date().toISOString(),
    );
    await addBottles(db, res.lastInsertRowId, w);
  });
}

export async function updateWine(db: SQLiteDatabase, id: number, w: WineInput) {
  await db.withTransactionAsync(async () => {
    await db.runAsync(
      `UPDATE wines SET name = ?, producer = ?, vintage = ?, type = ?, grape = ?, region = ?, rating = ?, notes = ?
       WHERE id = ?`,
      w.name, w.producer, w.vintage, w.type, w.grape, w.region, w.rating, w.notes, id,
    );
    await db.runAsync('DELETE FROM purchases WHERE wineId = ?', id);
    await db.runAsync('DELETE FROM drinks WHERE wineId = ?', id);
    await addBottles(db, id, w);
  });
}

/** Lægger flaskerne fra en ny indtastning oven i en vin, der allerede findes. */
export async function mergeIntoWine(db: SQLiteDatabase, existing: Wine, w: WineInput) {
  await db.withTransactionAsync(async () => {
    await addBottles(db, existing.id, w);
    await db.runAsync(
      'UPDATE wines SET rating = ?, notes = ? WHERE id = ?',
      w.rating || existing.rating, [existing.notes, w.notes].filter(Boolean).join('\n'), existing.id,
    );
  });
}

/** Registrerer drukne flasker og gemmer samtidig stjerner og noter på vinen. */
export async function drinkWine(db: SQLiteDatabase, id: number, d: Drink, rating: number, notes: string) {
  await db.withTransactionAsync(async () => {
    await addDrink(db, id, d);
    await db.runAsync('UPDATE wines SET rating = ?, notes = ? WHERE id = ?', rating, notes, id);
  });
}

/** Køb og drukne flasker slettes automatisk med (ON DELETE CASCADE). */
export function deleteWine(db: SQLiteDatabase, id: number) {
  return db.runAsync('DELETE FROM wines WHERE id = ?', id);
}

/** Bruges til "Fortryd" efter sletning: lægger vinen og dens flasker tilbage med samme id. */
export async function restoreWine(db: SQLiteDatabase, w: Wine) {
  await db.withTransactionAsync(async () => {
    await db.runAsync(
      `INSERT INTO wines (id, name, producer, vintage, type, grape, region, rating, notes, createdAt)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      w.id, w.name, w.producer, w.vintage, w.type, w.grape, w.region, w.rating, w.notes, w.createdAt,
    );
    await addBottles(db, w.id, w);
  });
}
