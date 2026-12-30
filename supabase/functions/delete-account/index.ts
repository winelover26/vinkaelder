import '@supabase/functions-js/edge-runtime.d.ts';
import { withSupabase } from '@supabase/server';
import { revokeApple } from './apple.ts';

/**
 * Sletter den bruger, der er logget ind. Brugerens vine i skyen slettes automatisk med.
 * Hvem der slettes, afgøres kun af login-beviset, aldrig af indholdet i kaldet.
 */
const REGION = 'eu-central-1';
const APP_ID = 'dk.winelover26.vinkaelder';

const fail = (status: number, error: string) => Response.json({ error }, { status });

export default {
  fetch: withSupabase({ auth: 'user' }, async (request, ctx) => {
    if (request.method !== 'POST') return fail(405, 'Brug POST');

    const region = Deno.env.get('SB_REGION');
    if (region && region !== REGION) return fail(400, `Kald funktionen med x-region: ${REGION}`);

    const userId = ctx.userClaims?.id;
    if (!userId) return fail(401, 'Du er ikke logget ind');

    const body = (await request.json().catch(() => null)) as { appleCode?: unknown } | null;
    if (typeof body?.appleCode === 'string') {
      const teamId = Deno.env.get('APPLE_TEAM_ID');
      const keyId = Deno.env.get('APPLE_KEY_ID');
      const privateKey = Deno.env.get('APPLE_PRIVATE_KEY');
      // Brugeren har ret til at blive slettet, så en fejl hos Apple stopper ikke sletningen.
      if (!teamId || !keyId || !privateKey) {
        console.error('APPLE_TEAM_ID, APPLE_KEY_ID eller APPLE_PRIVATE_KEY mangler. Apple-adgangen er ikke fjernet.');
      } else {
        await revokeApple(body.appleCode, { teamId, keyId, privateKey, clientId: APP_ID }).catch((error) =>
          console.error('Apple-adgangen blev ikke fjernet:', error instanceof Error ? error.message : error),
        );
      }
    }

    const { error } = await ctx.supabaseAdmin.auth.admin.deleteUser(userId);
    if (error) {
      console.error('Kontoen blev ikke slettet:', error.message);
      return fail(500, 'Kontoen kunne ikke slettes');
    }
    return Response.json({ deleted: true });
  }),
};
