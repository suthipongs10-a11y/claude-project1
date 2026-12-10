import { afterEach, describe, expect, it } from 'vitest';
import { makeServer } from './helpers.js';
import { hashToken, normaliseTransferCode } from '../src/tokens.js';

let close: (() => Promise<unknown>) | undefined;
afterEach(async () => { await close?.(); close = undefined; });
const setup = async (...a: Parameters<typeof makeServer>) => { const s = await makeServer(...a); close = () => s.app.close(); return s; };

describe('guest accounts', () => {
  it('creates an account, returns a token and sets an HttpOnly SameSite cookie', async () => {
    const { app } = await setup({ cookieSecure: true });
    const r = await app.inject({ method: 'POST', url: '/api/v1/auth/guest' });
    expect(r.statusCode).toBe(201);
    const body = r.json();
    expect(body.accountId).toMatch(/^a_/);
    expect(body.token.length).toBeGreaterThanOrEqual(40);
    const c = String(r.headers['set-cookie']);
    expect(c).toContain('fk_sid=');
    expect(c).toMatch(/HttpOnly/i);
    expect(c).toMatch(/Secure/i);
    expect(c).toMatch(/SameSite=Strict/i);
  });

  it('stores only a hash of the session token', async () => {
    const { db, guest } = await setup();
    const g = await guest();
    const rows = db.prepare('SELECT token_hash FROM sessions').all() as { token_hash: string }[];
    expect(rows).toHaveLength(1);
    expect(rows[0].token_hash).toBe(hashToken(g.token));
    expect(JSON.stringify(rows)).not.toContain(g.token);
  });

  it('authenticates by bearer token or by cookie', async () => {
    const { app, guest, auth } = await setup();
    const g = await guest();
    const a = await app.inject({ url: '/api/v1/me', headers: auth(g.token) });
    expect(a.statusCode).toBe(200);
    expect(a.json()).toMatchObject({ accountId: g.accountId, kind: 'guest', providers: [], save: null });
    const b = await app.inject({ url: '/api/v1/me', cookies: { fk_sid: g.token } });
    expect(b.json().accountId).toBe(g.accountId);
  });

  it('rejects missing, unknown and expired sessions', async () => {
    const { app, db, guest, auth } = await setup();
    expect((await app.inject({ url: '/api/v1/me' })).statusCode).toBe(401);
    expect((await app.inject({ url: '/api/v1/me', headers: auth('nope') })).statusCode).toBe(401);
    const g = await guest();
    db.prepare('UPDATE sessions SET expires_at = 1').run();
    expect((await app.inject({ url: '/api/v1/me', headers: auth(g.token) })).statusCode).toBe(401);
  });

  it('blocks cookie-authenticated writes from a foreign origin', async () => {
    const { app, guest } = await setup();
    const g = await guest();
    const r = await app.inject({ method: 'POST', url: '/api/v1/auth/transfer', cookies: { fk_sid: g.token }, headers: { origin: 'https://evil.example', host: 'game.example' } });
    expect(r.statusCode).toBe(403);
    const ok = await app.inject({ method: 'POST', url: '/api/v1/auth/transfer', cookies: { fk_sid: g.token }, headers: { origin: 'https://game.example', host: 'game.example' } });
    expect(ok.statusCode).toBe(200);
  });

  it('logout ends the session', async () => {
    const { app, guest, auth } = await setup();
    const g = await guest();
    expect((await app.inject({ method: 'POST', url: '/api/v1/auth/logout', headers: auth(g.token) })).statusCode).toBe(200);
    expect((await app.inject({ url: '/api/v1/me', headers: auth(g.token) })).statusCode).toBe(401);
  });

  it('banned accounts are refused', async () => {
    const { app, db, guest, auth } = await setup();
    const g = await guest();
    db.prepare('UPDATE accounts SET banned = 1').run();
    expect((await app.inject({ url: '/api/v1/me', headers: auth(g.token) })).statusCode).toBe(403);
  });

  it('third-party login is a disabled seam in stage 1', async () => {
    const { app } = await setup();
    const r = await app.inject({ method: 'POST', url: '/api/v1/auth/login/google', payload: {} });
    expect(r.statusCode).toBe(404);
    expect(r.json().error).toBe('provider_disabled');
  });
});

describe('transfer codes', () => {
  it('moves an account to a second device, once', async () => {
    const { app, guest, auth } = await setup();
    const g = await guest();
    const t = await app.inject({ method: 'POST', url: '/api/v1/auth/transfer', headers: auth(g.token) });
    expect(t.statusCode).toBe(200);
    const { code, expiresAt } = t.json();
    expect(code).toMatch(/^[0-9A-Z]{4}-[0-9A-Z]{4}-[0-9A-Z]{4}$/);
    expect(expiresAt).toBeGreaterThan(Date.now());

    // typed sloppily on the other phone
    const r = await app.inject({ method: 'POST', url: '/api/v1/auth/transfer/redeem', payload: { code: ' ' + code.toLowerCase().replace(/-/g, ' ') } });
    expect(r.statusCode).toBe(200);
    const s = r.json();
    expect(s.accountId).toBe(g.accountId);
    expect(s.token).not.toBe(g.token);
    expect((await app.inject({ url: '/api/v1/me', headers: auth(s.token) })).json().accountId).toBe(g.accountId);
    // the first device keeps working
    expect((await app.inject({ url: '/api/v1/me', headers: auth(g.token) })).statusCode).toBe(200);

    const again = await app.inject({ method: 'POST', url: '/api/v1/auth/transfer/redeem', payload: { code } });
    expect(again.statusCode).toBe(400);
    expect(again.json().error).toBe('invalid_code');
  });

  it('a new code replaces the previous unused one', async () => {
    const { app, guest, auth } = await setup();
    const g = await guest();
    const a = (await app.inject({ method: 'POST', url: '/api/v1/auth/transfer', headers: auth(g.token) })).json().code;
    const b = (await app.inject({ method: 'POST', url: '/api/v1/auth/transfer', headers: auth(g.token) })).json().code;
    expect((await app.inject({ method: 'POST', url: '/api/v1/auth/transfer/redeem', payload: { code: a } })).statusCode).toBe(400);
    expect((await app.inject({ method: 'POST', url: '/api/v1/auth/transfer/redeem', payload: { code: b } })).statusCode).toBe(200);
  });

  it('expired and malformed codes are rejected', async () => {
    const { app, db, guest, auth } = await setup();
    const g = await guest();
    const code = (await app.inject({ method: 'POST', url: '/api/v1/auth/transfer', headers: auth(g.token) })).json().code;
    db.prepare('UPDATE transfer_codes SET expires_at = 1').run();
    expect((await app.inject({ method: 'POST', url: '/api/v1/auth/transfer/redeem', payload: { code } })).statusCode).toBe(400);
    expect((await app.inject({ method: 'POST', url: '/api/v1/auth/transfer/redeem', payload: { code: 'short' } })).statusCode).toBe(400);
    expect((await app.inject({ method: 'POST', url: '/api/v1/auth/transfer/redeem', payload: {} })).statusCode).toBe(400);
  });

  it('codes are stored as a keyed hash, never in clear', async () => {
    const { app, db, guest, auth } = await setup();
    const g = await guest();
    const code: string = (await app.inject({ method: 'POST', url: '/api/v1/auth/transfer', headers: auth(g.token) })).json().code;
    const dump = JSON.stringify(db.prepare('SELECT * FROM transfer_codes').all());
    expect(dump).not.toContain(code);
    expect(dump).not.toContain(normaliseTransferCode(code)!);
  });

  it('normalises what players type', () => {
    expect(normaliseTransferCode('abcd-efgh-jkmn')).toBe('ABCDEFGHJKMN');
    expect(normaliseTransferCode('O0IL 1111 2222')).toBe('001111112222');
    expect(normaliseTransferCode('ABCD-EFGH-JKMU')).toBeUndefined(); // U is not in the alphabet
    expect(normaliseTransferCode('ABC')).toBeUndefined();
  });
});
