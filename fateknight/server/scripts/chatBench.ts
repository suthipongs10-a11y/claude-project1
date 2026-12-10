/**
 * The cost of world chat polling and the tower board (src/social.ts) for N players, over real HTTP on loopback
 * against an in-process server (the same app, routes, auth and SQLite as production; no nginx).
 *
 *   node scripts/build.mjs chat && node dist/chatBench.js [--players 100] [--rounds 20]
 *
 * Each round every player polls once with the chat open (GET /chat?since=...); 10% of players post a message per
 * round; then every player does one closed-dock peek and one board read. Reported: server CPU per request
 * (process.cpuUsage over the burst / requests), wall latency p50 / p95, bytes per answer, and the extrapolation to
 * N players polling every 5 s with the dock open (or every 30 s closed).
 */
import { buildApp } from '../src/app.js';
import { loadConfig } from '../src/config.js';
import { noteProgress } from '../src/social.js';
import { veteran } from '../tests/fixtures.js';

const arg = (k: string, d: string) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const N = Number(arg('players', '100'));
const ROUNDS = Number(arg('rounds', '20'));

const cfg = { ...loadConfig({ NODE_ENV: 'test', PUBLIC_DIR: '' }) };
const { app, db } = await buildApp(cfg);
await app.listen({ port: 0, host: '127.0.0.1' });
const addr = app.server.address() as { port: number };
const base = `http://127.0.0.1:${addr.port}`;

interface P { token: string; ip: string; since: number }
const players: P[] = [];
for (let i = 0; i < N; i++) {
  const ip = `10.9.${i >> 8}.${i & 255}`;
  const g = await (await fetch(`${base}/api/v1/auth/guest`, { method: 'POST', headers: { 'x-real-ip': ip } })).json() as { accountId: string; token: string };
  const h = { authorization: `Bearer ${g.token}`, 'x-real-ip': ip, 'content-type': 'application/json' };
  await fetch(`${base}/api/v1/state/new`, { method: 'POST', headers: h, body: '{}' });
  db.prepare('UPDATE profiles SET data = json_set(data, \'$.stats.highestFloor\', 20) WHERE account_id = ?').run(g.accountId);
  noteProgress(db, g.accountId, 'sweepRun', undefined, { fights: [{ floor: 5 + (i % 40), won: true }] }, veteran('bench' + i, 20, 20), Date.now() - i);
  players.push({ token: g.token, ip, since: 0 });
}
// a full chat history (the kept maximum)
const ins = db.prepare("INSERT INTO chat_messages (ts, account_id, pub, name, text) VALUES (?, NULL, 'p', 'ผู้เล่นทดสอบ', ?)");
for (let i = 0; i < 500; i++) ins.run(Date.now() - (500 - i) * 1000, 'ข้อความทดสอบความยาวพอประมาณ สวัสดีทุกคน '.repeat(2));

const lat: Record<string, number[]> = { poll: [], first: [], post: [], peek: [], board: [] };
const bytes: Record<string, number[]> = { poll: [], first: [], post: [], peek: [], board: [] };
async function req(kind: string, p: P, path: string, body?: unknown) {
  const t = performance.now();
  const r = await fetch(base + path, { method: body ? 'POST' : 'GET', headers: { authorization: `Bearer ${p.token}`, 'x-real-ip': p.ip, ...(body ? { 'content-type': 'application/json' } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}) });
  const txt = await r.text();
  lat[kind].push(performance.now() - t);
  bytes[kind].push(txt.length);
  return { status: r.status, json: JSON.parse(txt) as Record<string, unknown> };
}

// first open (the last 50 messages) for everyone
const c0 = process.cpuUsage();
for (const p of players) { const r = await req('first', p, '/api/v1/chat'); p.since = r.json.last as number; }
const cFirst = process.cpuUsage(c0);

const c1 = process.cpuUsage();
let polls = 0, posts = 0;
const bad: string[] = [];
for (let r = 0; r < ROUNDS; r++) {
  await Promise.all(players.map(async (p, i) => {
    if ((i + r) % 10 === 0) { const s = await req('post', p, '/api/v1/chat', { text: `รอบ ${r} จาก ${i}` }); posts++; if (s.status !== 201) bad.push(s.status + ' ' + JSON.stringify(s.json)); }
    const a = await req('poll', p, `/api/v1/chat?since=${p.since}&dt=${Date.now() - 10_000}`);
    p.since = a.json.last as number;
    polls++;
  }));
}
const cPoll = process.cpuUsage(c1);
const c2 = process.cpuUsage();
await Promise.all(players.map(p => req('peek', p, '/api/v1/chat?peek=1')));
const cPeek = process.cpuUsage(c2);
const c3 = process.cpuUsage();
await Promise.all(players.map(p => req('board', p, '/api/v1/board/tower')));
const cBoard = process.cpuUsage(c3);

const ms = (c: NodeJS.CpuUsage) => (c.user + c.system) / 1000;
const q = (a: number[], f: number) => { const s = [...a].sort((x, y) => x - y); return +s[Math.min(s.length - 1, Math.floor(s.length * f))].toFixed(2); };
const avg = (a: number[]) => Math.round(a.reduce((s, x) => s + x, 0) / a.length);
const perPoll = ms(cPoll) / (polls + posts);
const out = {
  players: N, rounds: ROUNDS, polls, posts, refusedPosts: bad.length, ...(bad.length ? { firstRefusal: bad[0] } : {}),
  cpuMsPerRequest: { first: +(ms(cFirst) / N).toFixed(3), pollOrPost: +perPoll.toFixed(3), peek: +(ms(cPeek) / N).toFixed(3), board: +(ms(cBoard) / N).toFixed(3) },
  latencyMs: Object.fromEntries(Object.entries(lat).map(([k, v]) => [k, { p50: q(v, 0.5), p95: q(v, 0.95) }])),
  bytes: Object.fromEntries(Object.entries(bytes).map(([k, v]) => [k, avg(v)])),
  // N players with the dock open poll every 5 s; with it closed they peek every 30 s
  openEvery5s: { requestsPerSec: N / 5, cpuPctOfOneCore: +((N / 5) * perPoll / 10).toFixed(2), kbPerSec: +((N / 5) * avg(bytes.poll) / 1024).toFixed(1) },
  closedEvery30s: { requestsPerSec: +(N / 30).toFixed(2), cpuPctOfOneCore: +((N / 30) * (ms(cPeek) / N) / 10).toFixed(2) },
};
console.log(JSON.stringify(out, null, 2));
await app.close();
