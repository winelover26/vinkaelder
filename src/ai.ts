import { cleanCountry, splitRegion, type CountryCode } from './countries';
import { language } from './i18n';
import type { WineType } from './types';
import { WINE_TYPES } from './types';

/**
 * Etiket-scanning med AI.
 *
 * Appen sender billedet til en lille server (sættes op i trin 2), som kalder AI'en.
 * API-nøglen ligger kun på serveren, aldrig i appen.
 * Adressen sættes i filen .env som EXPO_PUBLIC_SCAN_URL=https://...
 */
const SCAN_URL = process.env.EXPO_PUBLIC_SCAN_URL;
/** Supabases offentlige nøgle (sb_publishable_…). Den må gerne ligge i appen. */
const SUPABASE_KEY = process.env.EXPO_PUBLIC_SUPABASE_KEY;

export const scanningEnabled = Boolean(SCAN_URL);

export type LabelResult = {
  name: string;
  producer: string;
  vintage: string;
  type: WineType | '';
  grape: string;
  country: CountryCode | '';
  region: string;
};

export async function scanLabel(base64Jpeg: string): Promise<LabelResult> {
  if (!SCAN_URL) throw new Error('Scanning er ikke sat op endnu.');

  const res = await fetch(SCAN_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      // x-region sørger for, at billedet behandles på serveren i Frankfurt.
      ...(SUPABASE_KEY ? { apikey: SUPABASE_KEY, 'x-region': 'eu-central-1' } : {}),
    },
    body: JSON.stringify({ image: base64Jpeg, language, splitCountry: true }),
  });
  if (!res.ok) throw new Error(`Serveren svarede ${res.status}`);

  const data = await res.json();
  const str = (v: unknown) => (typeof v === 'string' ? v.trim() : '');
  const type = str(data.type) as WineType;
  const country = cleanCountry(data.country);

  return {
    name: str(data.name),
    producer: str(data.producer),
    vintage: str(data.vintage).replace(/\D/g, '').slice(0, 4),
    type: WINE_TYPES.includes(type) ? type : '',
    grape: str(data.grape),
    // Mangler landekoden, findes landet ud fra området, hvis det kan.
    ...(country ? { country, region: str(data.region) } : splitRegion(str(data.region))),
  };
}
