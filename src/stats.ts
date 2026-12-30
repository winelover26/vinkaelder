import type { CountryCode } from './countries';
import { WINE_TYPES, bottlesDrunk, inStock, wineKey, type Wine, type WineType } from './types';

export type StatFilter = 'stock' | 'drunk' | 'all';

/** Flasker, der tæller med. Er der ved en fejl drukket flere, end der er købt, tæller lageret som 0. */
export const bottleCount = (w: Wine, filter: StatFilter) =>
  (filter === 'drunk' ? 0 : Math.max(0, inStock(w))) + (filter === 'stock' ? 0 : bottlesDrunk(w));

/** Flasker og forskellige vine. To årgange af samme vin tæller som to vine. */
export function countWines(wines: Wine[], filter: StatFilter) {
  const counted = wines.filter((w) => bottleCount(w, filter) > 0);
  return {
    bottles: counted.reduce((sum, w) => sum + bottleCount(w, filter), 0),
    wines: new Set(counted.map(wineKey)).size,
  };
}

export type RegionStat = { region: string; bottles: number };
export type CountryStat = { country: CountryCode | ''; bottles: number; regions: RegionStat[] };

/** Flest flasker først. Vine uden land eller område (tom tekst) står altid sidst. */
export function bottlesByCountry(wines: Wine[], filter: StatFilter): CountryStat[] {
  const countries = new Map<CountryCode | '', Map<string, RegionStat>>();
  for (const w of wines) {
    const n = bottleCount(w, filter);
    if (!n) continue;
    const regions = countries.get(w.country) ?? new Map<string, RegionStat>();
    countries.set(w.country, regions);
    const region = w.region.trim();
    const key = region.toLowerCase(); // "piemonte" og "Piemonte" er det samme
    regions.set(key, { region: regions.get(key)?.region ?? region, bottles: (regions.get(key)?.bottles ?? 0) + n });
  }
  const order = (a: { bottles: number }, b: { bottles: number }, aName: string, bName: string) =>
    Number(!aName) - Number(!bName) || b.bottles - a.bottles || aName.localeCompare(bName);
  return [...countries]
    .map(([country, regions]) => ({
      country,
      bottles: [...regions.values()].reduce((sum, r) => sum + r.bottles, 0),
      regions: [...regions.values()].sort((a, b) => order(a, b, a.region, b.region)),
    }))
    .sort((a, b) => order(a, b, a.country, b.country));
}

/** Flasker pr. vintype i fanen og de vine, der passer. En valgt type uden flasker i fanen springes over. */
export function filterByType(wines: Wine[], stat: StatFilter, type: WineType | null) {
  const inTab = wines.filter((w) => bottleCount(w, stat) > 0);
  const activeType = inTab.some((w) => w.type === type) ? type : null;
  return {
    activeType,
    types: WINE_TYPES
      .map((t) => ({ type: t, bottles: inTab.reduce((sum, w) => sum + (w.type === t ? bottleCount(w, stat) : 0), 0) }))
      .filter((t) => t.bottles > 0),
    matching: inTab.filter((w) => !activeType || w.type === activeType),
  };
}
