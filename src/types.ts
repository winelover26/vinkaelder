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

export type Wine = {
  id: number;
  name: string;
  producer: string;
  vintage: string;
  type: WineType;
  grape: string;
  region: string;
  price: number | null;
  bought: string | null; // YYYY-MM-DD
  drunk: string | null; // YYYY-MM-DD, null = stadig på lager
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
  price: null,
  bought: today(),
  drunk: null,
  rating: 0,
  notes: '',
});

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
