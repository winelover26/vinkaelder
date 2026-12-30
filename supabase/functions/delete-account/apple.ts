/**
 * Fjerner appens adgang til brugerens Apple-konto. Det kræver Apple, når en konto med
 * "Log ind med Apple" slettes. Koden kommer fra et nyt Apple-login lige før sletningen.
 */
export type AppleKey = { teamId: string; keyId: string; privateKey: string; clientId: string };

const base64url = (bytes: Uint8Array) =>
  btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const encode = (value: unknown) => base64url(new TextEncoder().encode(JSON.stringify(value)));

/** Apple bruger en kortlivet, signeret tekst i stedet for en fast adgangskode. */
export async function clientSecret({ teamId, keyId, privateKey, clientId }: AppleKey): Promise<string> {
  // Nøglen kan være indsat med rigtige linjeskift eller med \n.
  const der = atob(privateKey.replace(/\\n/g, '').replace(/-----[^-]+-----/g, '').replace(/\s/g, ''));
  const key = await crypto.subtle.importKey(
    'pkcs8', Uint8Array.from(der, (c) => c.charCodeAt(0)), { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign'],
  );
  const now = Math.floor(Date.now() / 1000);
  const head = encode({ alg: 'ES256', kid: keyId });
  const body = encode({ iss: teamId, iat: now, exp: now + 300, aud: 'https://appleid.apple.com', sub: clientId });
  const signature = await crypto.subtle.sign(
    { name: 'ECDSA', hash: 'SHA-256' }, key, new TextEncoder().encode(`${head}.${body}`),
  );
  return `${head}.${body}.${base64url(new Uint8Array(signature))}`;
}

async function post(path: string, fields: Record<string, string>): Promise<Response> {
  const res = await fetch(`https://appleid.apple.com/auth/${path}`, {
    method: 'POST', body: new URLSearchParams(fields), signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) throw new Error(`Apple ${path} svarede ${res.status}`);
  return res;
}

export async function revokeApple(code: string, key: AppleKey): Promise<void> {
  const client = { client_id: key.clientId, client_secret: await clientSecret(key) };
  const tokens = await (await post('token', { ...client, code, grant_type: 'authorization_code' })).json();
  await post('revoke', { ...client, token: tokens.refresh_token, token_type_hint: 'refresh_token' });
}
