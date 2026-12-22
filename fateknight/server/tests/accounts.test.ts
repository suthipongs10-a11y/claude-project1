import { generateKeyPairSync, createSign } from 'node:crypto';
import { afterEach, describe, expect, it } from 'vitest';
import { makeServer } from './helpers.js';
import { runAdmin } from '../src/admin.js';
import Fastify from 'fastify';
import { ADMIN_TTL, registerAuth } from '../src/auth.js';
import { verifyGoogleIdToken, type Jwk } from '../src/google.js';

let close: (() => Promise<unknown>) | undefined;
afterEach(async () => { await close?.(); close = undefined; });

const CLIENT = 'test-client.apps.googleusercontent.com';
const { publicKey, privateKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
const jwk = { ...(publicKey.export({ format: 'jwk' }) as { n: string; e: string }), kty: 'RSA', kid: 'k1' } as Jwk;
const keys = async () => [jwk];
const b64 = (o: unknown) => Buffer.from(JSON.stringify(o)).toString('base64url');
const IAT = Math.floor(Date.now() / 1000);
function idToken(claims: Record<string, unknown> = {}, head: Record<string, unknown> = {}, key = privateKey) {
  const h = b64({ alg: 'RS256', kid: 'k1', typ: 'JWT', ...head });
  const p = b64({ iss: 'https://accounts.google.com', aud: CLIENT, sub: '1234567890', email: 'Owner@Example.com', email_verified: true,
    name: 'Owner', iat: IAT, exp: Math.floor(Date.now() / 1000) + 600, ...claims });
  return `${h}.${p}.${createSign('RSA-SHA256').update(`${h}.${p}`).sign(key).toString('base64url')}`;
}
const setup = async (over = {}) => {
  const s = await makeServer({ googleClientId: CLIENT, googleKeys: keys, adminEmails: ['owner@example.com'], ...over });
  close = () => s.app.close();
  const login = (payload: Record<string, unknown>, headers: Record<string, string> = {}) =>
    s.app.inject({ method: 'POST', url: '/api/v1/auth/login/google', payload, headers: { 'x-real-ip': '10.9.9.9', ...headers } });
  const verify = (token: string, claims: Record<string, unknown> = {}) =>
    s.app.inject({ method: 'POST', url: '/api/v1/admin/verify', headers: { ...s.auth(token), 'x-real-ip': '10.9.9.9' }, payload: { credential: idToken(claims) } });
  const overview = async (token: string) => { const r = await s.app.inject({ url: '/api/v1/admin/overview', headers: s.auth(token) }); return r.statusCode === 200 ? 200 : r.json().error as string; };
  return { ...s, login, verify, overview };
};

describe('Google ID token check', () => {
  it('accepts a good token and lower-cases the verified email', async () => {
    expect(await verifyGoogleIdToken(idToken(), CLIENT, keys)).toEqual({ subject: '1234567890', issuedAt: IAT * 1000, email: 'owner@example.com', name: 'Owner' });
  });
  it('refuses a wrong audience, issuer, expiry, algorithm, signature and an unverified email is dropped', async () => {
    expect(await verifyGoogleIdToken(idToken({ aud: 'someone-else' }), CLIENT, keys)).toEqual({ error: 'wrong audience' });
    expect(await verifyGoogleIdToken(idToken({ iss: 'https://evil.example' }), CLIENT, keys)).toEqual({ error: 'wrong issuer' });
    expect(await verifyGoogleIdToken(idToken({ exp: Math.floor(Date.now() / 1000) - 3600 }), CLIENT, keys)).toEqual({ error: 'token expired' });
    expect(await verifyGoogleIdToken(idToken({}, { alg: 'none' }), CLIENT, keys)).toEqual({ error: 'bad token' });
    expect(await verifyGoogleIdToken(idToken({}, { alg: 'HS256' }), CLIENT, keys)).toEqual({ error: 'bad token' });
    const other = generateKeyPairSync('rsa', { modulusLength: 2048 }).privateKey;
    expect(await verifyGoogleIdToken(idToken({}, {}, other), CLIENT, keys)).toEqual({ error: 'bad signature' });
    const t = idToken();
    const forged = `${t.split('.')[0]}.${b64({ iss: 'accounts.google.com', aud: CLIENT, sub: '999', exp: 9e9 })}.${t.split('.')[2]}`;
    expect(await verifyGoogleIdToken(forged, CLIENT, keys)).toEqual({ error: 'bad signature' });
    expect(await verifyGoogleIdToken(idToken({ email_verified: false }), CLIENT, keys)).toEqual({ subject: '1234567890', issuedAt: IAT * 1000, email: undefined, name: 'Owner' });
    expect(await verifyGoogleIdToken(idToken({}, { kid: 'nope' }), CLIENT, keys)).toEqual({ error: 'unknown key' });
    expect(await verifyGoogleIdToken(42, CLIENT, keys)).toEqual({ error: 'bad token' });
  });
});

describe('Google sign-in', () => {
  it('is off without a client id, and says so in /auth/config', async () => {
    const s = await setup({ googleClientId: '' });
    expect((await s.app.inject({ url: '/api/v1/auth/config' })).json()).toEqual({ google: null });
    expect((await s.login({ credential: idToken() })).statusCode).toBe(404);
  });
  it('attaches Google to the guest that is playing, keeping the account', async () => {
    const s = await setup();
    expect((await s.app.inject({ url: '/api/v1/auth/config' })).json()).toEqual({ google: CLIENT });
    const g = await s.guest();
    const r = await s.login({ credential: idToken({ sub: '42', email: 'p@example.com' }) }, s.auth(g.token));
    expect(r.statusCode).toBe(200);
    expect(r.json()).toEqual({ status: 'linked', accountId: g.accountId });
    const me = (await s.app.inject({ url: '/api/v1/me', headers: s.auth(g.token) })).json();
    expect(me).toMatchObject({ accountId: g.accountId, kind: 'linked', providers: ['google'], email: 'p@example.com', isAdmin: false });
    // the same Google user again on the same account: nothing changes
    expect((await s.login({ credential: idToken({ sub: '42', email: 'p@example.com' }) }, s.auth(g.token))).json().status).toBe('same');
    // a second Google user cannot be attached to it
    expect((await s.login({ credential: idToken({ sub: '43' }) }, s.auth(g.token))).statusCode).toBe(409);
  });
  it('signs in to the Google account from a new device, asking before it replaces a playing guest', async () => {
    const s = await setup();
    const g = await s.guest();
    await s.login({ credential: idToken({ sub: '42' }) }, s.auth(g.token));
    // a device with no session: straight in
    const fresh = await s.login({ credential: idToken({ sub: '42' }) });
    expect(fresh.json()).toMatchObject({ status: 'switched', accountId: g.accountId });
    expect((await s.app.inject({ url: '/api/v1/me', headers: s.auth(fresh.json().token) })).json().accountId).toBe(g.accountId);
    // a device playing another guest: 409 first, then the switch
    const other = await s.guest();
    const ask = await s.login({ credential: idToken({ sub: '42' }) }, s.auth(other.token));
    expect(ask.statusCode).toBe(409);
    expect(ask.json().error).toBe('has_account');
    const sw = await s.login({ credential: idToken({ sub: '42' }), switch: true }, s.auth(other.token));
    expect(sw.json()).toMatchObject({ status: 'switched', accountId: g.accountId });
    expect((s.db.prepare('SELECT COUNT(*) AS n FROM identities').get() as { n: number }).n).toBe(1);
  });
  it('creates an account for a new Google user with no session, and refuses a bad token or a banned account', async () => {
    const s = await setup();
    const r = await s.login({ credential: idToken({ sub: '77', email: 'n@example.com' }) });
    expect(r.statusCode).toBe(201);
    expect(r.json().status).toBe('created');
    expect((await s.login({ credential: 'x.y.z' })).statusCode).toBe(401);
    expect((await s.login({})).statusCode).toBe(401);
    runAdmin(['ban', r.json().accountId, 'test'], s.db);
    expect((await s.login({ credential: idToken({ sub: '77' }) })).statusCode).toBe(403);
  });
  it('makes an ADMIN_EMAILS user an admin, and only with a verified email', async () => {
    const s = await setup();
    const a = await s.login({ credential: idToken() });
    expect((await s.app.inject({ url: '/api/v1/me', headers: s.auth(a.json().token) })).json().isAdmin).toBe(true);
    const b = await s.login({ credential: idToken({ sub: '555', email: 'owner@example.com', email_verified: false }) });
    expect((await s.app.inject({ url: '/api/v1/me', headers: s.auth(b.json().token) })).json().isAdmin).toBe(false);
  });
  it('allows Google in the page policy only when it is on', async () => {
    const on = await setup();
    const csp = String((await on.app.inject({ url: '/api/v1/health' })).headers['content-security-policy']);
    expect(csp).toContain('https://accounts.google.com/gsi/client');
    await close!();
    const off = await setup({ googleClientId: '' });
    expect(String((await off.app.inject({ url: '/api/v1/health' })).headers['content-security-policy'])).not.toContain('google');
  });
});

describe('messages to the team', () => {
  it('a player writes, an admin answers, the player sees the answer and the unread count', async () => {
    const s = await setup();
    const g = await s.guest();
    const h = s.auth(g.token);
    const sent = await s.app.inject({ method: 'POST', url: '/api/v1/support', headers: h, payload: { body: '  ตัวละครหาย\r\n\r\n\r\n\r\nช่วยด้วย \u0007 ' } });
    expect(sent.statusCode).toBe(201);
    expect(sent.json().message.body).toBe('ตัวละครหาย\n\nช่วยด้วย');
    expect((await s.app.inject({ method: 'POST', url: '/api/v1/support', headers: h, payload: { body: '   ' } })).statusCode).toBe(400);
    expect((await s.app.inject({ method: 'POST', url: '/api/v1/support', headers: h, payload: { body: 'x'.repeat(1001) } })).statusCode).toBe(400);
    expect((await s.app.inject({ method: 'POST', url: '/api/v1/support', payload: { body: 'hi' } })).statusCode).toBe(401);

    const admin = (await s.login({ credential: idToken() })).json();
    const ah = s.auth(admin.token);
    expect((await s.verify(admin.token)).statusCode).toBe(200);
    const threads = (await s.app.inject({ url: '/api/v1/admin/support', headers: ah })).json().threads;
    expect(threads).toHaveLength(1);
    expect(threads[0]).toMatchObject({ account: g.accountId, unread: 1, last_dir: 'in' });
    expect((await s.app.inject({ url: `/api/v1/admin/support/${g.accountId}`, headers: ah })).json().messages).toHaveLength(1);
    expect((await s.app.inject({ url: '/api/v1/admin/support', headers: ah })).json().threads[0].unread).toBe(0);
    const rep = await s.app.inject({ method: 'POST', url: `/api/v1/admin/support/${g.accountId}/reply`, headers: ah, payload: { body: 'กำลังตรวจให้ครับ' } });
    expect(rep.statusCode).toBe(201);

    expect((await s.app.inject({ url: '/api/v1/me', headers: h })).json().supportUnread).toBe(1);
    const t = (await s.app.inject({ url: '/api/v1/support', headers: h })).json();
    expect(t.messages.map((m: { dir: string }) => m.dir)).toEqual(['in', 'out']);
    expect((await s.app.inject({ url: '/api/v1/me', headers: h })).json().supportUnread).toBe(0);
    // another player never sees this thread
    const o = await s.guest();
    expect((await s.app.inject({ url: '/api/v1/support', headers: s.auth(o.token) })).json().messages).toEqual([]);
  });
  it('limits how many messages an account can send in an hour', async () => {
    const s = await setup();
    const g = await s.guest();
    const send = () => s.app.inject({ method: 'POST', url: '/api/v1/support', headers: s.auth(g.token), payload: { body: 'hi' } });
    for (let i = 0; i < 5; i++) expect((await send()).statusCode).toBe(201);
    expect((await send()).statusCode).toBe(429);
  });
});

describe('admin panel API', () => {
  it('refuses everyone who is not an admin', async () => {
    const s = await setup();
    const g = await s.guest();
    for (const url of ['/api/v1/admin/overview', '/api/v1/admin/accounts', `/api/v1/admin/accounts/${g.accountId}`, '/api/v1/admin/support', '/api/v1/admin/log']) {
      expect((await s.app.inject({ url })).statusCode).toBe(401);
      expect((await s.app.inject({ url, headers: s.auth(g.token) })).statusCode).toBe(403);
    }
    for (const p of ['ban', 'unban', 'signout', 'transfer']) {
      expect((await s.app.inject({ method: 'POST', url: `/api/v1/admin/accounts/${g.accountId}/${p}`, headers: s.auth(g.token), payload: { reason: 'x' } })).statusCode).toBe(403);
    }
    expect((await s.app.inject({ method: 'POST', url: `/api/v1/admin/support/${g.accountId}/reply`, headers: s.auth(g.token), payload: { body: 'x' } })).statusCode).toBe(403);
  });
  it('the CLI grants and revokes admin for a guest account', async () => {
    const s = await setup({ googleClientId: '' });
    const g = await s.guest();
    runAdmin(['grant-admin', g.accountId], s.db);
    expect((await s.app.inject({ url: '/api/v1/admin/overview', headers: s.auth(g.token) })).statusCode).toBe(200);
    expect(runAdmin(['admins'], s.db)).toHaveLength(1);
    runAdmin(['revoke-admin', g.accountId], s.db);
    expect((await s.app.inject({ url: '/api/v1/admin/overview', headers: s.auth(g.token) })).statusCode).toBe(403);
    expect(() => runAdmin(['grant-admin', 'a_missing'], s.db)).toThrow();
  });
  it('lists and finds accounts, bans, signs out, makes a move-device code, and logs it all', async () => {
    const s = await setup();
    const admin = (await s.login({ credential: idToken() })).json();
    const ah = s.auth(admin.token);
    expect((await s.verify(admin.token)).statusCode).toBe(200);
    const p = await s.player();
    await s.login({ credential: idToken({ sub: '42', email: 'friend@example.com', name: 'Friend' }) }, p.h);

    const ov = (await s.app.inject({ url: '/api/v1/admin/overview', headers: ah })).json();
    expect(ov).toMatchObject({ accounts: 2, linked: 2, online: 1, banned: 0, googleOn: true });
    const all = (await s.app.inject({ url: '/api/v1/admin/accounts', headers: ah })).json();
    expect(all.total).toBe(2);
    const found = (await s.app.inject({ url: '/api/v1/admin/accounts?q=FRIEND%40', headers: ah })).json();
    expect(found.rows.map((r: { id: string }) => r.id)).toEqual([p.accountId]);
    expect((await s.app.inject({ url: '/api/v1/admin/accounts?q=%25', headers: ah })).json().total).toBe(0);
    expect((await s.app.inject({ url: '/api/v1/admin/accounts?filter=admin', headers: ah })).json().total).toBe(1);
    const one = (await s.app.inject({ url: `/api/v1/admin/accounts/${p.accountId}`, headers: ah })).json();
    expect(one.identities[0]).toMatchObject({ provider: 'google', email: 'friend@example.com' });
    expect(one.profile).toBeTruthy();
    expect((await s.app.inject({ url: '/api/v1/admin/accounts/a_nope', headers: ah })).statusCode).toBe(404);

    const code = (await s.app.inject({ method: 'POST', url: `/api/v1/admin/accounts/${p.accountId}/transfer`, headers: ah })).json();
    const red = await s.app.inject({ method: 'POST', url: '/api/v1/auth/transfer/redeem', payload: { code: code.code }, headers: { 'x-real-ip': '10.7.7.7' } });
    expect(red.json().accountId).toBe(p.accountId);

    expect((await s.app.inject({ method: 'POST', url: `/api/v1/admin/accounts/${p.accountId}/signout`, headers: ah })).json().sessions).toBe(2);
    expect((await s.app.inject({ url: '/api/v1/me', headers: p.h })).statusCode).toBe(401);

    expect((await s.app.inject({ method: 'POST', url: `/api/v1/admin/accounts/${admin.accountId}/ban`, headers: ah, payload: { reason: 'self' } })).statusCode).toBe(400);
    expect((await s.app.inject({ method: 'POST', url: `/api/v1/admin/accounts/${p.accountId}/ban`, headers: ah, payload: { reason: 'โกง' } })).statusCode).toBe(200);
    expect((await s.login({ credential: idToken({ sub: '42' }) })).statusCode).toBe(403);
    expect((await s.app.inject({ method: 'POST', url: `/api/v1/admin/accounts/${p.accountId}/unban`, headers: ah, payload: {} })).statusCode).toBe(200);
    expect((await s.login({ credential: idToken({ sub: '42' }) })).statusCode).toBe(200);

    const log = (await s.app.inject({ url: '/api/v1/admin/log', headers: ah })).json().rows;
    expect(log.map((r: { action: string }) => r.action).reverse()).toEqual(['verify', 'transfer_code', 'signout', 'ban', 'unban']);
  });
});

describe('admin panel: Google again', () => {
  it('opens only after a fresh confirmation, for 30 minutes, for that session alone', async () => {
    const s = await setup();
    const a = (await s.login({ credential: idToken() })).json();
    expect(await s.overview(a.token)).toBe('admin_verify');
    const v = await s.verify(a.token);
    expect(v.json().until - Date.now()).toBeGreaterThan(ADMIN_TTL - 5000);
    expect(ADMIN_TTL).toBe(30 * 60_000);
    expect(await s.overview(a.token)).toBe(200);
    // using it does not make it longer
    expect((await s.app.inject({ url: '/api/v1/admin/overview', headers: s.auth(a.token) })).headers['x-admin-until']).toBe(String(v.json().until));
    // another device of the same account, signed in with Google too
    const b = (await s.login({ credential: idToken() })).json();
    expect(await s.overview(b.token)).toBe('admin_verify');
    s.db.prepare('UPDATE sessions SET admin_until = ? WHERE admin_until IS NOT NULL').run(Date.now() - 1);
    expect(await s.overview(a.token)).toBe('admin_verify');
    expect(s.db.prepare("SELECT COUNT(*) AS n FROM admin_log WHERE action = 'verify'").get()).toEqual({ n: 1 });
  });
  it('refuses an old token, another Google user, a bad token, and a player', async () => {
    const s = await setup();
    const a = (await s.login({ credential: idToken() })).json();
    expect((await s.verify(a.token, { iat: IAT - 600 })).json().error).toBe('verify_failed');
    expect((await s.verify(a.token, { iat: undefined })).json().error).toBe('verify_failed');
    expect((await s.verify(a.token, { sub: '777', email: 'thief@example.com' })).json().error).toBe('verify_failed');
    expect((await s.verify(a.token, { aud: 'x' })).json().error).toBe('verify_failed');
    expect(await s.overview(a.token)).toBe('admin_verify');
    const g = await s.guest();
    expect((await s.verify(g.token)).json().error).toBe('forbidden');
    expect((await s.app.inject({ method: 'POST', url: '/api/v1/admin/verify', payload: { credential: idToken() } })).statusCode).toBe(401);
  });
  it('a transfer code of the admin account gives no admin access', async () => {
    const s = await setup();
    const a = (await s.login({ credential: idToken() })).json();
    await s.verify(a.token);
    const { code } = (await s.app.inject({ method: 'POST', url: '/api/v1/auth/transfer', headers: s.auth(a.token) })).json();
    const t = (await s.app.inject({ method: 'POST', url: '/api/v1/auth/transfer/redeem', payload: { code }, headers: { 'x-real-ip': '10.6.6.6' } })).json();
    expect(t.accountId).toBe(a.accountId);
    expect(await s.overview(t.token)).toBe('admin_verify');
    expect((await s.verify(t.token, { sub: '777', email: 'thief@example.com' })).json().error).toBe('verify_failed');
    // an admin with no Google yet: the holder of the session cannot attach their own
    const g = await s.guest();
    runAdmin(['grant-admin', g.accountId], s.db);
    expect((await s.login({ credential: idToken({ sub: '777', email: 'thief@example.com' }) }, s.auth(g.token))).json().error).toBe('admin_link');
    expect(await s.overview(g.token)).toBe('admin_verify');
  });
  it('the right ends when the email leaves ADMIN_EMAILS; one given with the CLI stays', async () => {
    const s = await setup();
    const a = (await s.login({ credential: idToken() })).json();
    const c = (await s.login({ credential: idToken({ sub: '55', email: 'helper@example.com' }) })).json();
    runAdmin(['grant-admin', c.accountId], s.db);
    const old = (await s.login({ credential: idToken({ sub: '56', email: 'old@example.com' }) })).json();
    s.db.prepare('UPDATE accounts SET is_admin = 1 WHERE id = ?').run(old.accountId); // from before admin_via
    const via = () => Object.fromEntries((s.db.prepare('SELECT id, is_admin, admin_via FROM accounts').all() as { id: string; is_admin: number; admin_via: string | null }[]).map(r => [r.id, `${r.is_admin}${r.admin_via ?? ''}`]));
    const restart = async (adminEmails: string[]) => { const app = Fastify(); registerAuth(app, s.db, { ...s.cfg, adminEmails }); await app.close(); };
    expect(via()).toEqual({ [a.accountId]: '1email', [c.accountId]: '1cli', [old.accountId]: '1' });
    await restart(['owner@example.com', 'old@example.com']);
    expect(via()).toEqual({ [a.accountId]: '1email', [c.accountId]: '1cli', [old.accountId]: '1email' });
    await restart([]);
    expect(via()).toEqual({ [a.accountId]: '0', [c.accountId]: '1cli', [old.accountId]: '0' });
    expect(await s.overview(a.token)).toBe('forbidden');
  });
});
