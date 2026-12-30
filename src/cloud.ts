import { createClient, type User } from '@supabase/supabase-js';
import * as AppleAuthentication from 'expo-apple-authentication';
import { CryptoDigestAlgorithm, digestStringAsync, randomUUID } from 'expo-crypto';
import Storage from 'expo-sqlite/kv-store';
import * as WebBrowser from 'expo-web-browser';
import type { CloudStamp, CloudWine, Remote } from './sync';

/** Login og skyen (Supabase i Frankfurt). Samme projekt som etiket-scanningen. */
const URL_BASE = process.env.EXPO_PUBLIC_SCAN_URL?.match(/^https:\/\/[^/]+\.supabase\.co/)?.[0];
const KEY = process.env.EXPO_PUBLIC_SUPABASE_KEY;

/**
 * Login-beviset ligger i samme lager som samtykket. Alle bruger de synkrone kald:
 * blandes de med de asynkrone, kan lageret blive åbnet to gange på én gang og fejle ved opstart.
 */
const storage = {
  getItem: (key: string) => Storage.getItemSync(key),
  setItem: (key: string, value: string) => Storage.setItemSync(key, value),
  removeItem: (key: string) => { Storage.removeItemSync(key); },
};

/**
 * Login er skjult, indtil Apple, Google og mail er sat op i Supabase (se supabase/README.md).
 * Sæt til true for at vise det igen. Vinene på telefonen kommer med ved første login.
 */
const LOGIN_ENABLED: boolean = false;

/** Er login slået fra, eller serveren ikke sat op, virker appen kun på telefonen. */
export const supabase = LOGIN_ENABLED && URL_BASE && KEY
  ? createClient(URL_BASE, KEY, {
      auth: { storage, autoRefreshToken: true, persistSession: true, detectSessionInUrl: false, flowType: 'pkce' },
    })
  : null;

function client() {
  if (!supabase) throw new Error('Login er ikke sat op.');
  return supabase;
}

/** Hertil sender Google brugeren tilbage. Adressen skal stå under Redirect URLs i Supabase. */
const REDIRECT = 'dk.winelover26.vinkaelder://login';

const wasCancelled = (e: unknown) => (e as { code?: string } | null)?.code === 'ERR_REQUEST_CANCELED';

/** Login-funktionerne returnerer false, hvis brugeren selv fortryder. */
export async function signInWithApple(): Promise<boolean> {
  // Apple får kun et aftryk af koden, så et opsnappet svar ikke kan genbruges.
  const nonce = randomUUID();
  let token: string | null;
  try {
    ({ identityToken: token } = await AppleAuthentication.signInAsync({
      requestedScopes: [AppleAuthentication.AppleAuthenticationScope.EMAIL],
      nonce: await digestStringAsync(CryptoDigestAlgorithm.SHA256, nonce),
    }));
  } catch (e) {
    if (wasCancelled(e)) return false;
    throw e;
  }
  if (!token) throw new Error('Apple sendte intet login-bevis.');
  const { error } = await client().auth.signInWithIdToken({ provider: 'apple', token, nonce });
  if (error) throw error;
  return true;
}

export async function signInWithGoogle(): Promise<boolean> {
  const { data, error } = await client().auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo: REDIRECT, skipBrowserRedirect: true, queryParams: { prompt: 'select_account' } },
  });
  if (error) throw error;
  const result = await WebBrowser.openAuthSessionAsync(data.url, REDIRECT);
  if (result.type !== 'success') return false;
  const params = new URL(result.url).searchParams;
  if (params.get('error') === 'access_denied') return false;
  const code = params.get('code');
  if (!code) throw new Error(params.get('error_description') ?? 'Google sendte intet login-bevis.');
  const { error: codeError } = await client().auth.exchangeCodeForSession(code);
  if (codeError) throw codeError;
  return true;
}

export async function sendEmailCode(email: string) {
  const { error } = await client().auth.signInWithOtp({ email });
  if (error) throw error;
}

export async function verifyEmailCode(email: string, token: string) {
  const { error } = await client().auth.verifyOtp({ email, token, type: 'email' });
  if (error) throw error;
}

/** Logger kun denne telefon ud. */
export async function signOut() {
  const { error } = await client().auth.signOut({ scope: 'local' });
  if (error) throw error;
}

/** Sletter kontoen og alle vine i skyen. Returnerer false, hvis brugeren fortryder hos Apple. */
export async function deleteAccount(user: User): Promise<boolean> {
  let appleCode: string | null = null;
  const usesApple = user.identities?.some((i) => i.provider === 'apple') || user.app_metadata.provider === 'apple';
  if (usesApple && (await AppleAuthentication.isAvailableAsync())) {
    // Apple kræver et nyt login, før appens adgang kan fjernes.
    try {
      appleCode = (await AppleAuthentication.signInAsync()).authorizationCode;
    } catch (e) {
      if (wasCancelled(e)) return false;
      throw e;
    }
  }
  const { error } = await client().functions.invoke('delete-account', {
    body: appleCode ? { appleCode } : {},
    headers: { 'x-region': 'eu-central-1' },
  });
  if (error) throw error;
  await signOut().catch(() => {}); // Kontoen findes ikke mere, så serveren kan svare med en fejl.
  return true;
}

const PAGE = 1000;

export function remoteFor(userId: string): Remote {
  const wines = () => client().from('wines');
  return {
    async list() {
      const all: CloudStamp[] = [];
      for (;;) {
        const { data, error } = await wines()
          .select('id, updated_at, deleted').eq('user_id', userId).order('id').range(all.length, all.length + PAGE - 1);
        if (error) throw error;
        all.push(...data);
        if (data.length < PAGE) return all;
      }
    },
    async fetch(ids) {
      const { data, error } = await wines().select('id, updated_at, deleted, data').eq('user_id', userId).in('id', ids);
      if (error) throw error;
      return data as CloudWine[];
    },
    async push(rows) {
      const { error } = await wines().upsert(rows.map((r) => ({ ...r, user_id: userId })), { onConflict: 'user_id,id' });
      if (error) throw error;
    },
  };
}
