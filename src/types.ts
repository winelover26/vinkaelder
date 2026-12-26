export type WineType = 'Rød' | 'Hvid' | 'Rosé' | 'Mousserende' | 'Dessert' | 'Andet';

export const WINE_TYPES: WineType[] = ['Rød', 'Hvid', 'Rosé', 'Mousserende', 'Dessert', 'Andet'];

export const TYPE_COLORS: Record<WineType, string> = {
  Rød: '#7d1734',
  Hvid: '#e2c65a',
  Rosé: '#f19bb0',
  Mousserende: '#b9c98a',
  Dessert: '#c98a2b',
  Andet: '#9a8a90',
};

/** Et køb: et antal flasker til samme pris på samme dag. */
export type Purchase = {
  quantity: number;
  price: number | null; // pr. flaske
  bought: string | null; // YYYY-MM-DD
};

export type Drink = {
  quantity: number;
  drunk: string | null; // YYYY-MM-DD
};

export type Wine = {
  id: number;
  name: string;
  producer: string;
  vintage: string;
  type: WineType;
  grape: string;
  region: string;
  purchases: Purchase[]; // ældste først
  drinks: Drink[]; // ældste først
  rating: number; // 0-5, 0 = ingen vurdering
  notes: string;
  createdAt: string;
};

export type WineInput = Omit<Wine, 'id' | 'createdAt'>;

export const emptyWine = (): WineInput => ({
  name: '',
  producer: '',
  vintage: '',
  type: 'Rød',
  grape: '',
  region: '',
  purchases: [{ quantity: 1, price: null, bought: today() }],
  drinks: [],
  rating: 0,
  notes: '',
});

type Bottles = Pick<Wine, 'purchases' | 'drinks'>;

const sumQuantity = (list: { quantity: number }[]) => list.reduce((sum, x) => sum + x.quantity, 0);

export const bottlesDrunk = (w: Bottles) => sumQuantity(w.drinks);
export const inStock = (w: Bottles) => sumQuantity(w.purchases) - bottlesDrunk(w);

/** Gennemsnitlig pris pr. flaske for de køb, der har en pris. */
export function averagePrice(w: Bottles): number | null {
  const priced = w.purchases.filter((p) => p.price != null);
  if (!priced.length) return null;
  return priced.reduce((sum, p) => sum + p.quantity * (p.price ?? 0), 0) / sumQuantity(priced);
}

export const stockValue = (w: Bottles) => inStock(w) * (averagePrice(w) ?? 0);

export const lastPrice = (w: Bottles) => w.purchases.findLast((p) => p.price != null)?.price ?? null;
export const lastBought = (w: Bottles) => w.purchases.reduce((max, p) => ((p.bought ?? '') > max ? p.bought! : max), '');
export const lastDrunk = (w: Bottles) => w.drinks.reduce((max, d) => ((d.drunk ?? '') > max ? d.drunk! : max), '');

export const formatBottles = (n: number) => `${n} ${n === 1 ? 'flaske' : 'flasker'}`;

/** Samme vin = samme navn, producent og årgang, uanset store og små bogstaver. */
export function isSameWine(a: WineInput, b: WineInput): boolean {
  const key = (w: WineInput) => [w.name, w.producer, w.vintage].map((s) => s.trim().toLowerCase()).join('|');
  return key(a) === key(b);
}

/** "149,50", "149.50" og "1.200" -> tal. Tom eller ugyldig tekst -> null. */
export function parseKr(text: string): number | null {
  const s = text.trim();
  const danish = s.includes(',') || /^\d{1,3}(\.\d{3})+$/.test(s);
  const n = parseFloat(danish ? s.replace(/\./g, '').replace(',', '.') : s);
  return Number.isFinite(n) ? n : null;
}

export const priceToText = (price: number | null) => (price != null ? String(price).replace('.', ',') : '');

/** Dagens dato i lokal tid som YYYY-MM-DD */
export function today(): string {
  const d = new Date();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${mm}-${dd}`;
}

/** "2026-12-26" -> "26. dec. 2026" */
export function formatDate(iso: string | null): string {
  if (!iso) return '';
  const [y, m, d] = iso.split('-').map(Number);
  if (!y || !m || !d) return iso;
  const months = ['jan.', 'feb.', 'mar.', 'apr.', 'maj', 'jun.', 'jul.', 'aug.', 'sep.', 'okt.', 'nov.', 'dec.'];
  return `${d}. ${months[m - 1]} ${y}`;
}

export function formatKr(n: number): string {
  return Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.') + ' kr.';
}

export function isValidDate(s: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const [y, m, d] = s.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.getFullYear() === y && dt.getMonth() === m - 1 && dt.getDate() === d;
}
