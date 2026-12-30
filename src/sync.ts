import type { SQLiteDatabase } from 'expo-sqlite';
import { cleanCountry, splitRegion } from './countries';
import { insertWine, locked, readWines, replaceWine, write } from './db';
import { WINE_TYPES, type Drink, type Purchase, type Wine, type WineInput, type WineType } from './types';

/**
 * Synkronisering mellem telefonen og brugerens konto.
 *
 * Telefonen har altid alle vine, så appen virker uden net. Hver vin har et ændringstidspunkt,
 * og er den ændret to steder, vinder den nyeste udgave.
 */
export type CloudStamp = { id: string; updated_at: string; deleted: boolean };
export type CloudWine = CloudStamp & { data: (WineInput & { createdAt: string }) | null };

/** Det, synkroniseringen skal bruge fra serveren. Se cloud.ts. */
export type Remote = {
  list: () => Promise<CloudStamp[]>;
  fetch: (ids: string[]) => Promise<CloudWine[]>;
  push: (wines: CloudWine[]) => Promise<void>;
};

type LocalStamp = { uuid: string; updatedAt: string; dirty: number; deleted: number };

const CHUNK = 100;
const chunks = <T,>(list: T[]) =>
  Array.from({ length: Math.ceil(list.length / CHUNK) }, (_, i) => list.slice(i * CHUNK, (i + 1) * CHUNK));

const readStamps = (db: SQLiteDatabase) =>
  db.getAllAsync<LocalStamp>(`
    SELECT uuid, updatedAt, dirty, 0 AS deleted FROM wines
    UNION ALL
    SELECT uuid, updatedAt, 1 AS dirty, 1 AS deleted FROM deleted_wines
  `);

const time = (stamp: string) => Date.parse(stamp);

/** Returnerer true, hvis noget på telefonen blev ændret. */
export async function syncWines(db: SQLiteDatabase, remote: Remote): Promise<boolean> {
  const cloud = new Map((await remote.list()).map((c) => [c.id, c]));
  const local = new Map((await locked(() => readStamps(db))).map((l) => [l.uuid, l]));

  // Hent det, der er nyere i skyen. En slettet vin, telefonen ikke kender, er ligegyldig.
  const newer = [...cloud.values()].filter((c) => {
    const mine = local.get(c.id);
    return mine ? time(c.updated_at) > time(mine.updatedAt) : !c.deleted;
  });
  for (const part of chunks(newer.map((c) => c.id))) {
    const wines = await remote.fetch(part);
    await write(db, async () => {
      for (const wine of wines) await applyCloudWine(db, wine);
    });
  }

  // Send det, der er ændret på telefonen.
  const outgoing = [...local.values()].filter((l) => {
    const theirs = cloud.get(l.uuid);
    return l.dirty && (!theirs || time(l.updatedAt) >= time(theirs.updated_at));
  });
  for (const part of chunks(outgoing.map((l) => l.uuid))) {
    const wines = await locked(() => readForCloud(db, new Set(part)));
    if (!wines.length) continue;
    await remote.push(wines);
    await write(db, async () => {
      // Er vinen ændret igen imens, passer tidspunktet ikke, og så sendes den næste gang.
      for (const { id, updated_at } of wines) {
        await db.runAsync('UPDATE wines SET dirty = 0 WHERE uuid = ? AND updatedAt = ?', id, updated_at);
        await db.runAsync('DELETE FROM deleted_wines WHERE uuid = ? AND updatedAt = ?', id, updated_at);
      }
    });
  }

  return newer.length > 0;
}

/** Alt på telefonen skal sendes igen, fx fordi en anden konto er logget ind. */
export const resetSync = (db: SQLiteDatabase) =>
  write(db, async () => {
    await db.runAsync('UPDATE wines SET dirty = 1');
    await db.runAsync('DELETE FROM deleted_wines');
  });

async function readForCloud(db: SQLiteDatabase, uuids: Set<string>): Promise<CloudWine[]> {
  const stamps = (await readStamps(db)).filter((s) => uuids.has(s.uuid));
  const wines = new Map((await readWines(db)).map((w) => [w.uuid, w]));
  return stamps.map((s) => {
    const wine = wines.get(s.uuid);
    return { id: s.uuid, updated_at: s.updatedAt, deleted: !wine, data: wine ? toCloud(wine) : null };
  });
}

function toCloud({ id: _id, uuid: _uuid, ...data }: Wine): WineInput & { createdAt: string } {
  return data;
}

async function applyCloudWine(db: SQLiteDatabase, cloud: CloudWine) {
  // Brugeren kan have ændret vinen, siden vi sammenlignede. Så vinder den nyeste stadig.
  const mine = (await readStamps(db)).find((s) => s.uuid === cloud.id);
  if (mine && time(mine.updatedAt) >= time(cloud.updated_at)) return;

  await db.runAsync('DELETE FROM deleted_wines WHERE uuid = ?', cloud.id);
  if (cloud.deleted || !cloud.data) {
    await db.runAsync('DELETE FROM wines WHERE uuid = ?', cloud.id);
    return;
  }
  const wine = cleanWine(cloud.data);
  const updatedAt = new Date(cloud.updated_at).toISOString();
  const row = await db.getFirstAsync<{ id: number }>('SELECT id FROM wines WHERE uuid = ?', cloud.id);
  if (row) {
    await replaceWine(db, row.id, wine);
    await db.runAsync('UPDATE wines SET updatedAt = ?, dirty = 0 WHERE id = ?', updatedAt, row.id);
  } else {
    await insertWine(db, wine, { uuid: cloud.id, createdAt: wine.createdAt, updatedAt, dirty: 0 });
  }
}

/** Data kan komme fra en nyere version af appen. Ukendte værdier må ikke stoppe synkroniseringen. */
function cleanWine(data: Partial<Record<keyof WineInput | 'createdAt', unknown>>): WineInput & { createdAt: string } {
  const str = (v: unknown) => (typeof v === 'string' ? v : '');
  const strOrNull = (v: unknown) => (typeof v === 'string' ? v : null);
  const bottles = (v: unknown) =>
    (Array.isArray(v) ? (v as Record<string, unknown>[]) : []).filter((b) => Number.isInteger(b?.quantity) && Number(b.quantity) > 0);
  const rating = Number(data.rating);
  // Vine fra ældre versioner har land og område i samme felt.
  const place = data.country == null ? splitRegion(str(data.region)) : { country: cleanCountry(data.country), region: str(data.region) };
  return {
    name: str(data.name),
    producer: str(data.producer),
    vintage: str(data.vintage),
    type: WINE_TYPES.includes(data.type as WineType) ? (data.type as WineType) : 'Andet',
    grape: str(data.grape),
    ...place,
    rating: rating >= 0 && rating <= 5 ? Math.round(rating) : 0,
    notes: str(data.notes),
    createdAt: str(data.createdAt) || new Date().toISOString(),
    purchases: bottles(data.purchases).map((p): Purchase => ({
      quantity: Number(p.quantity), price: typeof p.price === 'number' ? p.price : null, bought: strOrNull(p.bought),
    })),
    drinks: bottles(data.drinks).map((d): Drink => ({ quantity: Number(d.quantity), drunk: strOrNull(d.drunk) })),
  };
}
