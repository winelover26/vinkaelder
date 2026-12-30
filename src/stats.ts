import type { CountryCode } from './countries';
import { bottlesDrunk, inStock, wineKey, type Wine } from './types';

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
