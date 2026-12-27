import { currency, decimalSeparator, formatLocale } from './i18n';

const priceFormat = new Intl.NumberFormat(formatLocale, {
  style: 'currency', currency, minimumFractionDigits: 0, maximumFractionDigits: 0,
});
const dateFormat = new Intl.DateTimeFormat(formatLocale, { day: 'numeric', month: 'short', year: 'numeric' });

/** 1200 -> "1.200 kr." på dansk */
export const formatPrice = (n: number) => priceFormat.format(n);

/** "2026-12-26" -> "26. dec. 2026" på dansk */
export function formatDate(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  return y && m && d ? dateFormat.format(new Date(y, m - 1, d)) : iso;
}

export const formatDecimal = (n: number) => n.toFixed(1).replace('.', decimalSeparator);

export const priceToText = (price: number | null) =>
  price != null ? String(price).replace('.', decimalSeparator) : '';

/** Læser en pris med telefonens komma: på dansk er "149,50" = 149.5 og "1.200" = 1200. Ugyldig tekst -> null. */
export function parsePrice(text: string): number | null {
  const group = decimalSeparator === ',' ? '.' : ',';
  let s = text.trim();
  const hasThousands = s.includes(decimalSeparator) || new RegExp(`^\\d{1,3}(\\${group}\\d{3})+$`).test(s);
  s = hasThousands ? s.replaceAll(group, '').replace(decimalSeparator, '.') : s.replace(group, '.');
  const n = parseFloat(s);
  return Number.isFinite(n) ? n : null;
}
