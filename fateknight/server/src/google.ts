/**
 * "Sign in with Google": checks the ID token the browser's Google button hands to the page.
 * No Google SDK: the token is a signed JWT (RS256), checked against Google's published keys.
 * The server needs outbound HTTPS to www.googleapis.com (keys are cached as long as Google allows).
 */
import { createPublicKey, createVerify } from 'node:crypto';

export interface Jwk { kid: string; kty: string; n: string; e: string; alg?: string }
export type KeyFetcher = (fresh?: boolean) => Promise<Jwk[]>;
export interface GoogleIdentity { subject: string; /** when Google signed it, ms */ issuedAt?: number; email?: string; name?: string }

const CERTS = 'https://www.googleapis.com/oauth2/v3/certs';
const ISSUERS = ['accounts.google.com', 'https://accounts.google.com'];
let cache: { keys: Jwk[]; until: number } | undefined;

export const fetchGoogleKeys: KeyFetcher = async (fresh = false) => {
  const now = Date.now();
  if (!fresh && cache && cache.until > now) return cache.keys;
  const r = await fetch(CERTS, { signal: AbortSignal.timeout(5000) });
  if (!r.ok) throw new Error(`google keys: ${r.status}`);
  const keys = ((await r.json()) as { keys?: Jwk[] }).keys ?? [];
  const age = Number(/max-age=(\d+)/.exec(r.headers.get('cache-control') ?? '')?.[1] ?? 3600);
  cache = { keys, until: now + Math.min(86_400, Math.max(300, age)) * 1000 };
  return keys;
};

const part = (s: string): unknown => JSON.parse(Buffer.from(s, 'base64url').toString('utf8'));

export async function verifyGoogleIdToken(token: unknown, clientId: string, keys: KeyFetcher = fetchGoogleKeys, now = Date.now()): Promise<GoogleIdentity | { error: string }> {
  if (typeof token !== 'string' || token.length > 4096) return { error: 'bad token' };
  const seg = token.split('.');
  if (seg.length !== 3) return { error: 'bad token' };
  let head: { alg?: string; kid?: string };
  let c: { iss?: string; aud?: string; exp?: number; iat?: number; sub?: string; email?: string; email_verified?: boolean | string; name?: string };
  try { head = part(seg[0]) as typeof head; c = part(seg[1]) as typeof c; } catch { return { error: 'bad token' }; }
  if (head.alg !== 'RS256' || typeof head.kid !== 'string') return { error: 'bad token' };
  let key: Jwk | undefined;
  try {
    key = (await keys()).find(k => k.kid === head.kid);
    if (!key) key = (await keys(true)).find(k => k.kid === head.kid); // Google rotated its keys
  } catch { return { error: 'google keys unavailable' }; }
  if (!key || key.kty !== 'RSA') return { error: 'unknown key' };
  let ok = false;
  try {
    ok = createVerify('RSA-SHA256').update(`${seg[0]}.${seg[1]}`)
      .verify(createPublicKey({ key: { kty: 'RSA', n: key.n, e: key.e }, format: 'jwk' }), Buffer.from(seg[2], 'base64url'));
  } catch { ok = false; }
  if (!ok) return { error: 'bad signature' };
  if (!c.iss || !ISSUERS.includes(c.iss)) return { error: 'wrong issuer' };
  if (c.aud !== clientId) return { error: 'wrong audience' };
  if (typeof c.exp !== 'number' || c.exp * 1000 < now - 60_000) return { error: 'token expired' };
  if (typeof c.sub !== 'string' || !/^[0-9]{1,64}$/.test(c.sub)) return { error: 'bad subject' };
  const verified = c.email_verified === true || c.email_verified === 'true';
  return {
    subject: c.sub,
    issuedAt: typeof c.iat === 'number' ? c.iat * 1000 : undefined,
    email: verified && typeof c.email === 'string' ? c.email.toLowerCase().slice(0, 200) : undefined,
    name: typeof c.name === 'string' ? c.name.slice(0, 80) : undefined,
  };
}
