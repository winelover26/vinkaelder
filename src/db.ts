import { randomUUID } from 'expo-crypto';
import type { SQLiteDatabase } from 'expo-sqlite';
import { splitRegion } from './countries';
import type { Drink, Purchase, Wine, WineInput } from './types';

const DB_VERSION = 4;

/**
 * Alle opslag kører ét ad gangen. Synkroniseringen kan være i gang, mens brugeren gemmer,
 * og to transaktioner på samme forbindelse kan ikke være åbne samtidig.
 */
let queue: Promise<unknown> = Promise.resolve();
export function locked<T>(work: () => Promise<T>): Promise<T> {
  const run = queue.then(work);
  queue = run.catch(() => {});
  return run;
}

/** Alt eller intet, og aldrig samtidig med andre opslag. */
export const write = (db: SQLiteDatabase, work: () => Promise<void>) => locked(() => db.withTransactionAsync(work));

/** Nyt ændringstidspunkt, der altid er senere end det forrige, også hvis telefonens ur er stillet tilbage. */
export function nextStamp(previous?: string | null): string {
  const last = previous ? Date.parse(previous) : 0;
  return new Date(Math.max(Date.now(), last + 1)).toISOString();
}

/** Markerer vinen som ændret, så den bliver sendt til skyen ved næste synkronisering. */
async function touch(db: SQLiteDatabase, id: number) {
  const row = await db.getFirstAsync<{ updatedAt: string }>('SELECT updatedAt FROM wines WHERE id = ?', id);
  await db.runAsync('UPDATE wines SET updatedAt = ?, dirty = 1 WHERE id = ?', nextStamp(row?.updatedAt), id);
}

/** Opretter tabellerne første gang appen åbnes, og opgraderer ældre versioner uden at miste vine. */
export const migrateDbIfNeeded = (db: SQLiteDatabase) => locked(() => migrate(db));

async function migrate(db: SQLiteDatabase) {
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
    if (version < 3) {
      // Til synkronisering: et id, der er ens på alle telefoner, tidspunkt for seneste ændring,
      // og om vinen mangler at blive sendt (dirty). Slettede vine huskes, til skyen har fået besked.
      await db.execAsync(`
        ALTER TABLE wines ADD COLUMN uuid TEXT;
        ALTER TABLE wines ADD COLUMN updatedAt TEXT;
        ALTER TABLE wines ADD COLUMN dirty INTEGER NOT NULL DEFAULT 1;
        CREATE TABLE deleted_wines (uuid TEXT PRIMARY KEY, updatedAt TEXT NOT NULL);
      `);
      const rows = await db.getAllAsync<{ id: number }>('SELECT id FROM wines');
      for (const { id } of rows) {
        await db.runAsync('UPDATE wines SET uuid = ?, updatedAt = ? WHERE id = ?', randomUUID(), nextStamp(), id);
      }
      await db.execAsync('CREATE UNIQUE INDEX wines_uuid ON wines(uuid);');
    }
    if (version < 4) {
      // Før stod land og område i samme felt, fx "Piemonte, Italien". Nu har landet sit eget.
      // Kan landet hverken læses eller findes ud fra området, bliver det tomt.
      await db.execAsync("ALTER TABLE wines ADD COLUMN country TEXT NOT NULL DEFAULT '';");
      const rows = await db.getAllAsync<{ id: number; region: string }>('SELECT id, region FROM wines');
      for (const { id, region: text } of rows) {
        const { country, region } = splitRegion(text);
        if (!country) continue;
        await db.runAsync('UPDATE wines SET country = ?, region = ? WHERE id = ?', country, region, id);
        await touch(db, id);
      }
    }
    await db.execAsync(`PRAGMA user_version = ${DB_VERSION}`);
  });
}

export const getWines = (db: SQLiteDatabase) => locked(() => readWines(db));

/** Kun til brug inde i locked/write. */
export async function readWines(db: SQLiteDatabase): Promise<Wine[]> {
  const rows = await db.getAllAsync<Omit<Wine, 'purchases' | 'drinks'>>(
    'SELECT id, uuid, name, producer, vintage, type, grape, country, region, rating, notes, createdAt FROM wines',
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
  return write(db, async () => {
    await insertPurchase(db, wineId, p);
    await touch(db, wineId);
  });
}

function insertPurchase(db: SQLiteDatabase, wineId: number, p: Purchase) {
  return db.runAsync(
    'INSERT INTO purchases (wineId, quantity, price, bought) VALUES (?, ?, ?, ?)',
    wineId, p.quantity, p.price, p.bought,
  );
}

function addDrink(db: SQLiteDatabase, wineId: number, d: Drink) {
  return db.runAsync('INSERT INTO drinks (wineId, quantity, drunk) VALUES (?, ?, ?)', wineId, d.quantity, d.drunk);
}

export async function addBottles(db: SQLiteDatabase, wineId: number, w: Pick<WineInput, 'purchases' | 'drinks'>) {
  for (const p of w.purchases) await insertPurchase(db, wineId, p);
  for (const d of w.drinks) await addDrink(db, wineId, d);
}

/** Opretter en vin. Kun til brug inde i write. */
export async function insertWine(
  db: SQLiteDatabase, w: WineInput, meta: { uuid: string; createdAt: string; updatedAt: string; dirty: 0 | 1; id?: number },
) {
  const res = await db.runAsync(
    `INSERT INTO wines (id, uuid, name, producer, vintage, type, grape, country, region, rating, notes, createdAt, updatedAt, dirty)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    meta.id ?? null, meta.uuid, w.name, w.producer, w.vintage, w.type, w.grape, w.country, w.region, w.rating, w.notes,
    meta.createdAt, meta.updatedAt, meta.dirty,
  );
  await addBottles(db, res.lastInsertRowId, w);
}

const insertNew = (db: SQLiteDatabase, w: WineInput) =>
  insertWine(db, w, { uuid: randomUUID(), createdAt: new Date().toISOString(), updatedAt: nextStamp(), dirty: 1 });

export const addWine = (db: SQLiteDatabase, w: WineInput) => write(db, () => insertNew(db, w));

/** Overskriver felter og flasker. Returnerer false, hvis vinen ikke findes. Kun til brug inde i write. */
export async function replaceWine(db: SQLiteDatabase, id: number, w: WineInput): Promise<boolean> {
  const res = await db.runAsync(
    `UPDATE wines SET name = ?, producer = ?, vintage = ?, type = ?, grape = ?, country = ?, region = ?, rating = ?, notes = ?
     WHERE id = ?`,
    w.name, w.producer, w.vintage, w.type, w.grape, w.country, w.region, w.rating, w.notes, id,
  );
  if (res.changes === 0) return false;
  await db.runAsync('DELETE FROM purchases WHERE wineId = ?', id);
  await db.runAsync('DELETE FROM drinks WHERE wineId = ?', id);
  await addBottles(db, id, w);
  return true;
}

export const updateWine = (db: SQLiteDatabase, id: number, w: WineInput) =>
  write(db, async () => {
    if (await replaceWine(db, id, w)) await touch(db, id);
    // Vinen kan være slettet på en anden telefon, mens den blev redigeret. Så går det indtastede ikke tabt.
    else await insertNew(db, w);
  });

/** Lægger flaskerne fra en ny indtastning oven i en vin, der allerede findes. */
export const mergeIntoWine = (db: SQLiteDatabase, existing: Wine, w: WineInput) =>
  write(db, async () => {
    await addBottles(db, existing.id, w);
    await db.runAsync(
      'UPDATE wines SET rating = ?, notes = ? WHERE id = ?',
      w.rating || existing.rating, [existing.notes, w.notes].filter(Boolean).join('\n'), existing.id,
    );
    await touch(db, existing.id);
  });

/** Registrerer drukne flasker og gemmer samtidig stjerner og noter på vinen. */
export const drinkWine = (db: SQLiteDatabase, id: number, d: Drink, rating: number, notes: string) =>
  write(db, async () => {
    await addDrink(db, id, d);
    await db.runAsync('UPDATE wines SET rating = ?, notes = ? WHERE id = ?', rating, notes, id);
    await touch(db, id);
  });

/** Køb og drukne flasker slettes automatisk med (ON DELETE CASCADE). */
export const deleteWine = (db: SQLiteDatabase, id: number) =>
  write(db, async () => {
    const row = await db.getFirstAsync<{ uuid: string; updatedAt: string }>('SELECT uuid, updatedAt FROM wines WHERE id = ?', id);
    if (!row) return;
    await db.runAsync('INSERT OR REPLACE INTO deleted_wines (uuid, updatedAt) VALUES (?, ?)', row.uuid, nextStamp(row.updatedAt));
    await db.runAsync('DELETE FROM wines WHERE id = ?', id);
  });

/** Bruges til "Fortryd" efter sletning: lægger vinen og dens flasker tilbage med samme id. */
export const restoreWine = (db: SQLiteDatabase, w: Wine) =>
  write(db, async () => {
    const deleted = await db.getFirstAsync<{ updatedAt: string }>('SELECT updatedAt FROM deleted_wines WHERE uuid = ?', w.uuid);
    await db.runAsync('DELETE FROM deleted_wines WHERE uuid = ?', w.uuid);
    await insertWine(db, w, { id: w.id, uuid: w.uuid, createdAt: w.createdAt, updatedAt: nextStamp(deleted?.updatedAt), dirty: 1 });
  });
