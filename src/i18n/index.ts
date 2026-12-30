import { getLocales } from 'expo-localization';
import { countryFlag, countryNameIn, type CountryCode } from '../countries';
import { da, type Translation } from './da';
import { en } from './en';

/**
 * Sprog i appen. Nyt sprog: lav en fil som en.ts, tilføj den her,
 * tilføj landenes navne i countries.ts, og tilføj sproget i app.json og mappen languages/ (se README).
 */
const translations: Record<string, Translation> = { da, en };
const FALLBACK = 'en';

const locales = getLocales();

/** Det første af telefonens sprog, som appen kan. Ellers engelsk. */
export const language =
  locales.map((l) => l.languageCode ?? '').find((code) => translations[code]) ?? FALLBACK;

export const t = translations[language];

/** Landets navn på appens sprog. Tom, når landet er ukendt. */
export const countryName = (code: CountryCode | '') => countryNameIn(language, code);

/** Fx "🇮🇹 Italien" */
export const countryLabel = (code: CountryCode | '') => (code ? `${countryFlag(code)} ${countryName(code)}` : '');

// Valuta og komma følger telefonens region, så en dansker med engelsk telefon stadig ser kroner.
const device = locales[0];
export const currency = device?.currencyCode ?? 'DKK';
/** Valutaens tegn, fx "kr." eller "$" */
export const currencySymbol = device?.currencySymbol ?? currency;
export const decimalSeparator = device?.decimalSeparator === '.' ? '.' : ',';
export const formatLocale = device?.regionCode ? `${language}-${device.regionCode}` : language;
