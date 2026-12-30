import { hasScanConsent } from './consent';
import { language } from './i18n';
import type { WineInput } from './types';

/** Samme server som scanningen, bare en anden funktion. */
const SAVE_URL = process.env.EXPO_PUBLIC_SCAN_URL?.match(/^(https:\/\/[^/]+\.supabase\.co\/functions\/v1)\/scan$/)?.[1];
const SUPABASE_KEY = process.env.EXPO_PUBLIC_SUPABASE_KEY;

/**
 * Sender fakta om en scannet vin til den fælles vindatabase, når brugeren har tjekket og gemt den.
 * Pris, antal, datoer, stjerner og noter sendes aldrig med. Kaldet går uden om login,
 * så serveren ikke får at vide, hvem der har scannet vinen.
 * Går det galt, fx uden net, kommer vinen bare ikke med i databasen denne gang.
 */
export async function shareScannedWine({ name, producer, vintage, type, grape, country, region }: WineInput) {
  if (!SAVE_URL || !SUPABASE_KEY || !hasScanConsent()) return;
  try {
    const res = await fetch(`${SAVE_URL}/save-wine`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', apikey: SUPABASE_KEY, 'x-region': 'eu-central-1' },
      // En halvt skrevet årgang sendes som ukendt, så resten af vinen stadig kommer med.
      body: JSON.stringify({ name, producer, vintage: /^\d{4}$/.test(vintage) ? vintage : '', type, grape, country, region, language }),
    });
    if (!res.ok) throw new Error(`Serveren svarede ${res.status}`);
  } catch (e) {
    console.warn('Vinen kom ikke med i vindatabasen:', e);
  }
}
