/**
 * Load measurement: N simulated players against a REAL server process (dist/index.js), at a human pace,
 * through the same authenticated flows the client uses:
 *
 *   guest account -> new online profile -> summons + formation -> tower climb (every fight is verified by
 *   the server's worker; the player "watches" it at 2x speed and reports an honest claim) -> a quest
 *   (accept, start, watch, finish, claim) -> reopen the game (GET /state) -> again ...
 *
 *   node scripts/build.mjs load && node dist/load.js [options]
 *     --levels 20,50,100,200   concurrent players per step (a fresh server + database for each)
 *     --ramp 30                seconds over which the players of a step join
 *     --measure 90             seconds measured after the ramp
 *     --quota 50               CPU quota for the server in % of one core (0 = unconstrained)
 *     --port 18700             first port (each step uses the next one; 127.0.0.1 only)
 *     --speed 2                battle watching speed (the client offers 1x / 2x)
 *     --think 1.5,4            seconds between two actions of a player (uniform)
 *     --keep                   keep the step databases (printed paths) for size measurements
 *     --json out.json          also write the results as JSON
 *     --import 0.7             share of players that bring a played save (POST /state/import, floors 5-30)
 *     --debug                  print every refused command
 *
 * Confinement (--quota): systemd-run --scope -p CPUQuota=N% when systemd is running, else a cgroup
 * (v2 cpu.max or v1 cpu.cfs_quota_us: the same kernel CFS bandwidth limit CPUQuota= sets), else the
 * run is reported as NOT confined. Only processes this script started are ever signalled.
 *
 * Every player comes from its own address (X-Real-IP over loopback, exactly like nginx), so the
 * server's per-IP limits apply per player as in production.
 */
import { execFileSync, spawn, spawnSync, type ChildProcess } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Pool } from '../src/pool.js';
import { T, type BattleState } from '../src/shared.js';
import { veteran } from '../tests/fixtures.js';

const here = dirname(fileURLToPath(import.meta.url)); // dist/
const arg = (k: string, d: string) => { const i = process.argv.indexOf('--' + k); return i > 0 && process.argv[i + 1] && !process.argv[i + 1].startsWith('--') ? process.argv[i + 1] : d; };
const flag = (k: string) => process.argv.includes('--' + k);
const LEVELS = arg('levels', '20,50,100,200').split(',').map(Number);
const RAMP = Number(arg('ramp', '30'));
const MEASURE = Number(arg('measure', '90'));
const QUOTA = Number(arg('quota', '0'));
const PORT0 = Number(arg('port', '18700'));
const SPEED = Number(arg('speed', '2'));
const [THINK_MIN, THINK_MAX] = arg('think', '1.5,4').split(',').map(Number);
const KEEP = flag('keep');
const JSON_OUT = arg('json', '');
/** print every refused / failed command (to check the simulated players behave like the client) */
const DEBUG = flag('debug');
/** share of players that import a played save (floors 5-30) instead of starting fresh */
const IMPORT_SHARE = Number(arg('import', '0.7'));

const sleep = (ms: number) => new Promise(r => setTimeout(r, ms));
const think = () => sleep((THINK_MIN + Math.random() * (THINK_MAX - THINK_MIN)) * 1000);
const CLK_TCK = (() => { try { return Number(execFileSync('getconf', ['CLK_TCK']).toString().trim()) || 100; } catch { return 100; } })();

// ------------------------------------------------------------------ the server under test
interface Confined { how: string; cleanup: () => void }

function systemdRunning(): boolean {
  const r = spawnSync('systemctl', ['is-system-running'], { encoding: 'utf8' });
  return r.status !== null && /^(running|degraded)/.test((r.stdout || '').trim());
}

/** put `pid` (all its threads) under a CFS quota of `pct`% of one core */
function confine(pid: number, pct: number): Confined | undefined {
  const quota = Math.round(pct * 1000); // per 100 ms period
  const name = `fkload-${process.pid}-${pid}`;
  const v2 = '/sys/fs/cgroup';
  if (existsSync(join(v2, 'cgroup.controllers')) && readFileSync(join(v2, 'cgroup.controllers'), 'utf8').includes('cpu')) {
    try {
      const d = join(v2, name);
      mkdirSync(d);
      writeFileSync(join(d, 'cpu.max'), `${quota} 100000`);
      writeFileSync(join(d, 'cgroup.procs'), String(pid));
      return { how: `cgroup v2 cpu.max=${quota}/100000`, cleanup: () => { try { rmdirSync(d); } catch { /* still busy */ } } };
    } catch { /* fall through */ }
  }
  const v1 = '/sys/fs/cgroup/cpu';
  if (existsSync(join(v1, 'cpu.cfs_quota_us')) || existsSync(join(v1, 'cgroup.procs'))) {
    try {
      const d = join(v1, name);
      mkdirSync(d);
      writeFileSync(join(d, 'cpu.cfs_period_us'), '100000');
      writeFileSync(join(d, 'cpu.cfs_quota_us'), String(quota));
      writeFileSync(join(d, 'cgroup.procs'), String(pid));
      return {
        how: `cgroup v1 cpu.cfs_quota_us=${quota}/100000`,
        cleanup: () => { try { rmdirSync(d); } catch { /* still busy */ } },
      };
    } catch { /* fall through */ }
  }
  return undefined;
}

interface Server { proc: ChildProcess; pid: number; port: number; dataDir: string; confined: string; stop: () => Promise<void> }

async function startServer(port: number): Promise<Server> {
  const dataDir = mkdtempSync(join(tmpdir(), 'fk-load-'));
  const env = {
    PATH: process.env.PATH, NODE_ENV: 'production', HOST: '127.0.0.1', PORT: String(port), DATA_DIR: dataDir, PUBLIC_DIR: '',
    SERVER_SECRET: randomBytes(32).toString('hex'), COOKIE_SECURE: 'false', TRUST_LOCAL_PROXY: 'true', LOG_LEVEL: 'warn',
    VERIFY_WORKERS: '1', APP_VERSION: 'load-test', NODE_OPTIONS: '--max-old-space-size=384',
  };
  const index = join(here, 'index.js');
  let cmd = process.execPath, args = [index], confined = 'no (unconstrained)';
  const useSystemd = QUOTA > 0 && systemdRunning();
  if (useSystemd) { cmd = 'systemd-run'; args = ['--scope', '--quiet', '-p', `CPUQuota=${QUOTA}%`, process.execPath, index]; confined = `systemd-run --scope CPUQuota=${QUOTA}%`; }
  const proc = spawn(cmd, args, { env, stdio: ['ignore', 'inherit', 'inherit'] });
  const pid = proc.pid!;
  let cg: Confined | undefined;
  if (QUOTA > 0 && !useSystemd) {
    cg = confine(pid, QUOTA);
    confined = cg ? cg.how : 'NOT CONFINED (no systemd, no writable cgroup)';
  }
  for (let i = 0; i < 100; i++) {
    try { const r = await fetch(`http://127.0.0.1:${port}/api/v1/health`); if (r.ok) break; } catch { /* starting */ }
    await sleep(100);
  }
  const stop = async () => {
    if (proc.exitCode === null) {
      const gone = new Promise(r => proc.once('exit', r));
      proc.kill('SIGTERM');
      await Promise.race([gone, sleep(15_000)]);
      if (proc.exitCode === null) proc.kill('SIGKILL');
    }
    cg?.cleanup();
  };
  return { proc, pid, port, dataDir, confined, stop };
}

const cpuTicks = (pid: number) => { const f = readFileSync(`/proc/${pid}/stat`, 'utf8').split(') ')[1].split(' '); return Number(f[11]) + Number(f[12]); };
const rssKb = (pid: number, key = 'VmRSS') => Number(new RegExp(`${key}:\\s+(\\d+)`).exec(readFileSync(`/proc/${pid}/status`, 'utf8'))?.[1] ?? 0);

// ------------------------------------------------------------------ measurements
interface Rec { t: number; ms: number; status: number; path: string }
class Stats {
  recs: Rec[] = [];
  measuring = false;
  add(r: Rec) { if (this.measuring) this.recs.push(r); }
}

// ------------------------------------------------------------------ one simulated player
type Obj = Record<string, any>;
const claimOf = (s: BattleState) => ({
  result: s.result === 'win' ? 'win' : 'loss',
  time: Math.round(s.time * 100) / 100,
  units: s.units.filter(u => u.side === 'p').map(u => ({ id: u.id, hp: Math.round(u.hp), alive: u.alive })),
});

class Player {
  token = '';
  rev = 0;
  view: Obj = {};
  key = 0;
  constructor(private base: string, private ip: string, private st: Stats, private pool: Pool, private alive: () => boolean) {}

  async req(method: string, path: string, body?: unknown, headers: Record<string, string> = {}, label = path): Promise<{ status: number; body: Obj }> {
    const h: Record<string, string> = { 'x-real-ip': this.ip, ...headers };
    if (this.token) h.authorization = `Bearer ${this.token}`;
    if (body !== undefined) h['content-type'] = 'application/json';
    const t0 = performance.now();
    let status = 0, out: Obj = {};
    try {
      const r = await fetch(this.base + path, { method, headers: h, body: body === undefined ? undefined : JSON.stringify(body), signal: AbortSignal.timeout(30_000) });
      status = r.status;
      out = (await r.json().catch(() => ({}))) as Obj;
    } catch { status = 0; }
    this.st.add({ t: Date.now(), ms: performance.now() - t0, status, path: label });
    return { status, body: out };
  }

  /** a command the way the client sends it: same key on retry after 503 / a lost answer */
  async cmd(cmd: string, args: Obj = {}): Promise<Obj | undefined> {
    const key = `ld${Date.now().toString(36)}x${(++this.key).toString(36)}${randomBytes(3).toString('hex')}`;
    for (let attempt = 0; attempt < 3; attempt++) {
      const r = await this.req('POST', '/cmd', { cmd, args, baseRev: this.rev }, { 'idempotency-key': key }, `/cmd ${cmd}`);
      if (r.status === 200) {
        this.rev = r.body.rev;
        for (const k of r.body.delta?.del ?? []) delete this.view[k];
        for (const [k, v] of Object.entries(r.body.delta?.set ?? {})) this.view[k] = v;
        if (DEBUG && !r.body.ok) console.error(JSON.stringify({ refused: cmd, args, msg: r.body.msg }));
        return r.body;
      }
      if (DEBUG) console.error(JSON.stringify({ status: r.status, cmd, body: r.body }));
      if (r.status === 503 || r.status === 0) { await sleep(attempt ? 2500 : 800); continue; }
      if (r.status === 409 || r.status === 400) { await this.state(); return undefined; }
      if (r.status === 429) { await sleep(5000); return undefined; }
      return undefined;
    }
    return undefined;
  }

  async state() {
    const r = await this.req('GET', '/state');
    if (r.status === 200) { this.rev = r.body.rev; this.view = r.body.profile; }
  }

  /** watch a fight like a person at SPEED x, then report it honestly */
  async watchAndFinish(state: BattleState, finish: string) {
    const end = await this.pool.run<BattleState>(state);
    await sleep(Math.min(120, end.time / SPEED) * 1000);
    return this.cmd(finish, { claim: claimOf(end) });
  }

  async run() {
    const g = await this.req('POST', '/auth/guest');
    if (g.status !== 201) return;
    this.token = g.body.token;
    await think();
    // most players who come back daily have progress: they moved a played save up (POST /state/import, the
    // server checks and caps it); the rest start a fresh online profile
    let n = { status: 0, body: {} as Obj };
    if (Math.random() < IMPORT_SHARE) {
      const save = veteran(`load-${this.ip}-${randomBytes(4).toString('hex')}`, 5 + Math.floor(Math.random() * 26));
      n = await this.req('POST', '/state/import', { schema: (save as unknown as { v?: number }).v ?? 1, data: save });
    }
    if (n.status !== 201) n = await this.req('POST', '/state/new', {});
    if (n.status !== 201) return;
    this.rev = n.body.rev; this.view = n.body.profile;
    await think();
    // summoning hall: a 10-pull if affordable, else singles; then fill the formation
    if (!(await this.cmd('summon', { n: 10 }))?.ok) for (let i = 0; i < 3; i++) { await this.cmd('summon', { n: 1 }); await think(); }
    const inForm = new Set(this.view.formation ?? []);
    let slot = 0;
    for (const k of this.view.roster ?? []) {
      while (slot < 5 && this.view.formation?.[slot]) slot++;
      if (slot >= 5) break;
      if (inForm.has(k.uuid)) continue;
      await this.cmd('setFormation', { slot, uuid: k.uuid });
      inForm.add(k.uuid);
      await think();
    }
    while (this.alive()) {
      await this.climb();
      if (!this.alive()) break;
      await this.quest();
      if (!this.alive()) break;
      await think();
      await this.state(); // the player reopens the game
      if (Math.random() < 0.5) { await this.cmd('summon', { n: 1 }); await think(); }
    }
  }

  async climb() {
    // start at the highest checkpoint reached (like the client's default), else from the bottom
    const hi = Number(this.view.stats?.highestFloor ?? 0);
    const base = Math.max(0, Math.floor((hi - 1) / T.SEGMENT) * T.SEGMENT);
    if (!this.view.run && !(await this.cmd('startRun', { base }))?.ok && base > 0) await this.cmd('startRun', { base: 0 });
    if (!this.view.run) return;
    for (let step = 0; step < 30 && this.alive(); step++) {
      await think();
      const run = this.view.run;
      if (!run) return;
      if (run.done) { await this.cmd('closeRun'); return; }
      if (run.battle?.state) { await this.watchAndFinish(run.battle.state, 'battleFinish'); continue; }
      if (run.event) { if (!(await this.cmd('eventChoose', { idx: 0 }))?.ok) await this.cmd('closeEvent'); continue; }
      if (run.shop && run.shop.floor === run.floor && !run.shop.closed) { await this.cmd('leaveShop'); continue; }
      if (!(await this.cmd('chooseNode', { idx: 0 }))?.ok) { await this.cmd('retreat', { useSeal: false }); }
    }
    // the step budget ran out mid-climb: walk away like a player closing the tab after retreating
    if (this.view.run && !this.view.run.battle && !this.view.run.done) await this.cmd('retreat', { useSeal: false });
    if (this.view.run?.done) await this.cmd('closeRun');
  }

  async quest() {
    if (this.view.run) return; // a climb left mid-fight: the client shows only the run screen
    const writs: Obj[] = this.view.quests?.board?.writs ?? [];
    for (const w of writs.slice(0, 3)) {
      await think();
      if (!(await this.cmd('questAccept', { id: w.id }))?.ok) continue;
      await think();
      const st = await this.cmd('questStart', { writId: w.id, sheet: this.view.formation });
      const qb = this.view.quests?.battle?.state;
      if (!st?.ok || !qb) { await this.cmd('questAbandon', { id: w.id }); continue; }
      const fin = await this.watchAndFinish(qb, 'questFinish');
      if (fin?.ret?.claimable) { await think(); await this.cmd('questClaim', { id: w.id }); }
      return;
    }
  }
}

// ------------------------------------------------------------------ one step
const pct = (xs: number[], q: number) => { if (!xs.length) return 0; const s = [...xs].sort((a, b) => a - b); return s[Math.min(s.length - 1, Math.floor(q * s.length))]; };

async function step(players: number, port: number) {
  const srv = await startServer(port);
  const st = new Stats();
  const pool = new Pool(new URL('./verifyWorker.js', import.meta.url), 2, { maxQueue: 10_000, timeoutMs: 60_000 });
  let running = true;
  const base = `http://127.0.0.1:${port}/api/v1`;
  const all: Promise<void>[] = [];
  for (let i = 0; i < players; i++) {
    const ip = `10.${(i >> 16) & 255}.${(i >> 8) & 255}.${(i & 255) + 1}`;
    const p = new Player(base, ip, st, pool, () => running);
    all.push(sleep((RAMP * 1000 * i) / players).then(() => p.run()).catch(() => undefined));
  }
  await sleep(RAMP * 1000 + 5000);
  // measured window
  st.measuring = true;
  const t0 = Date.now(), c0 = cpuTicks(srv.pid);
  const rss: number[] = [];
  const sampler = setInterval(() => { try { rss.push(rssKb(srv.pid)); } catch { /* exited */ } }, 1000);
  await sleep(MEASURE * 1000);
  clearInterval(sampler);
  const wall = (Date.now() - t0) / 1000, cpu = (cpuTicks(srv.pid) - c0) / CLK_TCK;
  st.measuring = false;
  const hwm = rssKb(srv.pid, 'VmHWM');
  const health = await fetch(`${base}/health`).then(r => r.json()).catch(() => ({}));
  running = false;
  // players still watching a fight are not waited for: their next request fails once the server is gone
  await Promise.race([Promise.all(all), sleep(3000)]);
  await srv.stop();
  await pool.close();

  const recs = st.recs;
  const ok = recs.filter(r => r.status > 0 && r.status < 500);
  const cmds = recs.filter(r => r.path.startsWith('/cmd '));
  const finishes = cmds.filter(r => /Finish$/.test(r.path) && r.status === 200);
  const db = join(srv.dataDir, 'fateknight.sqlite3');
  const out = {
    players, confined: srv.confined, wallS: +wall.toFixed(1),
    requests: recs.length, reqPerS: +(recs.length / wall).toFixed(1),
    cpuPct: +((cpu / wall) * 100).toFixed(1),
    rssMbAvg: +(rss.reduce((a, b) => a + b, 0) / Math.max(1, rss.length) / 1024).toFixed(0), rssMbMax: +(Math.max(0, ...rss) / 1024).toFixed(0), rssMbPeak: +(hwm / 1024).toFixed(0),
    p50: +pct(ok.map(r => r.ms), 0.5).toFixed(1), p95: +pct(ok.map(r => r.ms), 0.95).toFixed(1), p99: +pct(ok.map(r => r.ms), 0.99).toFixed(1),
    cmdP95: +pct(cmds.filter(r => r.status === 200).map(r => r.ms), 0.95).toFixed(1),
    battleFinishes: finishes.length, finishP50: +pct(finishes.map(r => r.ms), 0.5).toFixed(1), finishP95: +pct(finishes.map(r => r.ms), 0.95).toFixed(1),
    s503: recs.filter(r => r.status === 503).length, s429: recs.filter(r => r.status === 429).length,
    s5xx: recs.filter(r => r.status >= 500 && r.status !== 503).length, netErr: recs.filter(r => r.status === 0).length,
    verified: (health as Obj).verify ?? null,
    dbBytes: existsSync(db) ? statSync(db).size + (existsSync(db + '-wal') ? statSync(db + '-wal').size : 0) : 0,
    dataDir: KEEP ? srv.dataDir : undefined,
  };
  if (!KEEP) rmSync(srv.dataDir, { recursive: true, force: true });
  return out;
}

const results = [];
console.error(JSON.stringify({ msg: 'load test', node: process.version, levels: LEVELS, rampS: RAMP, measureS: MEASURE, quotaPct: QUOTA, speed: SPEED, think: [THINK_MIN, THINK_MAX] }));
for (let i = 0; i < LEVELS.length; i++) {
  const r = await step(LEVELS[i], PORT0 + i);
  console.error(JSON.stringify(r));
  results.push(r);
}
const head = '| players | confined | req/s | battles/s | CPU % | RSS avg / max MB | p50 ms | p95 ms | battle finish p95 ms | 503 | 429 | other errors |';
console.log(head);
console.log('|' + head.split('|').slice(1, -1).map(() => '---').join('|') + '|');
for (const r of results) console.log(`| ${r.players} | ${r.confined} | ${r.reqPerS} | ${(r.battleFinishes / r.wallS).toFixed(2)} | ${r.cpuPct} | ${r.rssMbAvg} / ${r.rssMbMax} | ${r.p50} | ${r.p95} | ${r.finishP95} | ${r.s503} | ${r.s429} | ${r.s5xx + r.netErr} |`);
if (JSON_OUT) writeFileSync(JSON_OUT, JSON.stringify(results, null, 2));
process.exit(0);
