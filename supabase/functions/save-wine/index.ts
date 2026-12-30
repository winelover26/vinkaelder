import '@supabase/functions-js/edge-runtime.d.ts';
import { withSupabase } from '@supabase/server';

/**
 * Gemmer fakta om en scannet vin i den fælles vindatabase, når brugeren har tjekket og gemt den.
 * Kun felterne herunder gemmes. Pris, noter, stjerner og bruger bliver aldrig taget med, heller ikke hvis de sendes.
 */
const REGION = 'eu-central-1';
const TYPES = ['Rød', 'Hvid', 'Rosé', 'Mousserende', 'Dessert', 'Andet'];
const MAX_LENGTH = 200;

/** Så vi kan begrænse antallet pr. bruger uden at gemme IP-adressen. */
async function hashIp(ip: string): Promise<string> {
  const salt = Deno.env.get('ANTHROPIC_API_KEY') ?? '';
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(salt + ip));
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
}

/** Appens første versioner sender "Piemonte, Italien" i ét felt. Landet tages ud, hvis det står sidst. */
function splitLast(region: string, language: string): { country: string; region: string } {
  const parts = region.split(/\s*,\s*/);
  const last = parts.at(-1)?.toLowerCase();
  const names = new Intl.DisplayNames([language], { type: 'region', fallback: 'none' });
  const letters = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'];
  const country = last && letters.flatMap((a) => letters.map((b) => a + b)).find((code) => names.of(code)?.toLowerCase() === last);
  return country ? { country, region: parts.slice(0, -1).join(', ') } : { country: '', region };
}

const fail = (status: number, error: string) => Response.json({ error }, { status });

export default {
  fetch: withSupabase({ auth: 'publishable' }, async (request, ctx) => {
    if (request.method !== 'POST') return fail(405, 'Brug POST');

    const region = Deno.env.get('SB_REGION');
    if (region && region !== REGION) return fail(400, `Kald funktionen med x-region: ${REGION}`);
    if (Number(request.headers.get('content-length') ?? 0) > 10_000) return fail(413, 'For meget data');

    const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
    const text = (key: string) => {
      const value = body?.[key];
      return typeof value === 'string' ? value.replace(/\s+/g, ' ').trim() : '';
    };
    const wine = {
      p_language: text('language'),
      p_producer: text('producer'),
      p_name: text('name'),
      p_vintage: text('vintage'),
      p_type: text('type'),
      p_grape: text('grape'),
      p_country: text('country'),
      p_region: text('region'),
    };
    if (!wine.p_name || !/^[a-z]{2}$/.test(wine.p_language) || !TYPES.includes(wine.p_type)) {
      return fail(400, 'Navn, type eller sprog mangler');
    }
    if (!/^(\d{4})?$/.test(wine.p_vintage)) return fail(400, 'Årgangen skal have fire cifre');
    if (!/^([A-Z]{2})?$/.test(wine.p_country)) return fail(400, 'Landet skal være en kode med to bogstaver');
    if (Object.values(wine).some((value) => value.length > MAX_LENGTH)) return fail(400, 'En tekst er for lang');

    if (body?.country === undefined) {
      const place = splitLast(wine.p_region, wine.p_language);
      wine.p_country = place.country;
      wine.p_region = place.region;
    }

    const ip = request.headers.get('x-forwarded-for')?.split(',')[0].trim() || 'ukendt';
    const { data: saved, error } = await ctx.supabaseAdmin.rpc('confirm_wine', { p_key: await hashIp(ip), ...wine });
    if (error) {
      console.error('Vinen blev ikke gemt i vindatabasen:', error.message);
      return fail(500, 'Vinen kunne ikke gemmes');
    }
    if (!saved) return fail(429, 'For mange vine. Prøv igen senere.');
    return Response.json({ saved: true });
  }),
};
