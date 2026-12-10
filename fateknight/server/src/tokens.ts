import { createHash, createHmac, randomBytes, randomInt } from 'node:crypto';

/** 256-bit opaque session token (base64url). Only its sha256 is stored. */
export const newToken = () => randomBytes(32).toString('base64url');
export const hashToken = (t: string) => createHash('sha256').update(t).digest('hex');

/** account ids: 128-bit random, not guessable, not sequential */
export const newAccountId = () => 'a_' + randomBytes(16).toString('base64url');

/** Crockford base32 (no I, L, O, U): easy to read aloud and type on a phone */
const ALPHA = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
export const TRANSFER_LEN = 12; // 60 bits

/** a one-time transfer code, shown as XXXX-XXXX-XXXX */
export function newTransferCode(): string {
  let s = '';
  for (let i = 0; i < TRANSFER_LEN; i++) s += ALPHA[randomInt(ALPHA.length)];
  return `${s.slice(0, 4)}-${s.slice(4, 8)}-${s.slice(8)}`;
}

/** accept what a player might type: lower case, spaces, dashes, O for 0, I/L for 1 */
export function normaliseTransferCode(input: string): string | undefined {
  const s = input.toUpperCase().replace(/[\s-]/g, '').replace(/O/g, '0').replace(/[IL]/g, '1');
  if (s.length !== TRANSFER_LEN) return undefined;
  for (const c of s) if (!ALPHA.includes(c)) return undefined;
  return s;
}

/** keyed hash of an IP (signals, IP bans): the raw address is never stored */
export const hashIp = (secret: string, ip: string) => createHmac('sha256', secret).update('ip:' + ip).digest('hex').slice(0, 32);

/** keyed hash so a stolen DB copy cannot be brute-forced back into live codes */
export const hashTransferCode = (secret: string, normalised: string) => createHmac('sha256', secret).update('transfer:' + normalised).digest('hex');
