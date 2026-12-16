/**
 * Online mode (server stage 2, docs/SERVER_STAGE2_TH.md): the server owns the profile.
 *
 * Every change to an online profile is a command (POST /api/v1/cmd) that the server runs with the same
 * game functions on its own copy, its own RNG and its own battle re-simulation. The answer carries the new
 * revision and the changed top-level parts of the profile; they are patched into the game's profile object
 * IN PLACE (objects and id-keyed arrays keep their identity), so the UI's closures and references stay valid.
 *
 * Nothing the client holds is ever uploaded. Local changes that did not come from the server (a screen that
 * is not routed through commands yet, a tester link, a tampered save) are noticed on the next save and
 * reverted to the server's copy (guard()).
 *
 * Off unless the account has an online profile (net/index.ts decides at boot).
 */
import type { BattleState } from '../core/battle';
import type { Profile } from '../game/profile';
import { isOutdated } from './update';

export type AuthStatus = 'online' | 'busy' | 'offline' | 'error';
export interface CmdReply {
  ok: boolean; rev: number; ret: unknown; msg?: string;
  delta?: { set: Record<string, unknown>; del: string[] };
  verify?: { match: boolean };
  /** the server's precondition said no (wrong moment for this command): `ret` is not the command's own answer */
  refused?: boolean;
}
export interface StateReply { rev: number; serverTime: number; profile: Profile }

export interface AuthDeps {
  fetch: typeof fetch;
  token: () => string | undefined;
  /** the game's live profile object (App.p) */
  profile: () => Profile | undefined;
  /** user-facing message (Thai) */
  notify: (msg: string, bad?: boolean) => void;
  /** the profile changed under the UI (resync / revert): re-render */
  changed: () => void;
  timeoutMs?: number;
  /** waits between automatic retries of a command whose answer was lost (same Idempotency-Key) */
  retryMs?: number[];
  newKey?: () => string;
  /** this page's build id (<meta name="fk-build">), sent as X-FK-Build */
  build?: string;
  /** the server runs another release: ask the player to reload (net/update.ts) */
  outdated?: () => void;
  /** the session is no longer valid (401): nothing can be sent any more, the page must block until a reload */
  expired?: () => void;
  /** how long to wait before asking the server again while the link is down (default 4000 ms) */
  recoverMs?: number;
}

/** messages for the error states (Thai, shown as toasts) */
export const NET_TH = {
  offline: 'ออฟไลน์ — ส่งคำสั่งไปเซิร์ฟเวอร์ไม่ได้ ลองใหม่เมื่อเชื่อมต่อได้',
  rejected: 'เซิร์ฟเวอร์ไม่รับคำสั่งนี้ — ซิงก์ข้อมูลใหม่แล้ว',
  outOfSync: 'ข้อมูลในเครื่องไม่ตรงกับเซิร์ฟเวอร์ — ซิงก์ใหม่แล้ว ลองอีกครั้ง',
  busy: 'เซิร์ฟเวอร์ไม่ว่าง ลองใหม่อีกครู่',
  rate: 'ทำรายการถี่เกินไป รอสักครู่แล้วลองใหม่',
  auth: 'เซสชันออนไลน์หมดอายุ — โหลดหน้าใหม่เพื่อเชื่อมต่ออีกครั้ง',
  wait: 'รอคำสั่งก่อนหน้าให้เสร็จก่อน…',
  notOnline: 'ส่วนนี้ยังไม่เปิดในโหมดออนไลน์ — ยกเลิกการเปลี่ยนแปลงแล้ว',
} as const;

export class NetFail extends Error {
  constructor(public kind: 'offline' | 'rejected' | 'out_of_sync' | 'busy' | 'rate' | 'auth' | 'outdated', public status = 0, public body?: unknown) { super(kind); }
}

/** what the client reports at the end of a battle: the server re-runs it and compares (server/src/verify.ts summarize) */
export function battleClaim(s: BattleState) {
  return {
    result: s.result === 'win' ? 'win' : 'loss',
    time: Math.round(s.time * 100) / 100,
    units: s.units.filter(u => u.side === 'p').map(u => ({ id: u.id, hp: Math.round(u.hp), alive: u.alive })),
  };
}

type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => !!v && typeof v === 'object' && !Array.isArray(v);
const keyOf = (v: unknown) => (isObj(v) ? (typeof v.uuid === 'string' ? 'u:' + v.uuid : typeof v.id === 'string' || typeof v.id === 'number' ? 'i:' + v.id : undefined) : undefined);

/**
 * Make `dst` deep-equal to `src` while keeping the identity of every object that survives
 * (plain objects by key, array elements by uuid/id). Returns the value to store in the parent.
 */
export function patchInPlace(dst: unknown, src: unknown): unknown {
  if (dst === src) return dst;
  if (Array.isArray(dst) && Array.isArray(src)) {
    const old = new Map<string, unknown>();
    for (const d of dst) { const k = keyOf(d); if (k) old.set(k, d); }
    const out = src.map((s, i) => {
      const k = keyOf(s);
      const d = k ? old.get(k) : keyOf(dst[i]) === undefined ? dst[i] : undefined;
      return d !== undefined ? patchInPlace(d, s) : s;
    });
    dst.length = 0;
    dst.push(...out);
    return dst;
  }
  if (isObj(dst) && isObj(src)) {
    for (const k of Object.keys(dst)) if (!(k in src)) delete dst[k];
    for (const [k, v] of Object.entries(src)) dst[k] = k in dst ? patchInPlace(dst[k], v) : v;
    return dst;
  }
  return src;
}

/** the parts the guard compares: battle states advance locally while a fight plays, and the quest team sheet is a local choice */
// Keys are sorted: the same data with its keys in another order is not a change. (The server rebuilds some parts from
// its tables, e.g. the pass counters of the day, in whatever order the rows come; patchInPlace keeps the order the
// screen's copy already had, so an order-sensitive comparison called that a local change and reverted it.)
const canon = (p: unknown) => JSON.stringify(p, (k, v) => {
  if (k === 'state' && isObj(v) && 'phase' in v) return undefined;
  if (!isObj(v)) return v;
  const o: Obj = {};
  for (const key of Object.keys(v).sort()) o[key] = v[key];
  return o;
});
const split = (p: Profile) => {
  const { quests, ...rest } = p as Profile & Obj;
  const q = isObj(quests) ? { ...quests, team: undefined } : quests;
  return { main: canon(rest), quests: canon(q) };
};

/** where two values first differ, as a path ("pass.today.tower"): shown with the revert message so a screenshot names the spot */
function firstDiff(a: unknown, b: unknown, path: string, depth = 0): string {
  if (depth >= 4) return path;
  if (isObj(a) && isObj(b)) {
    for (const k of [...new Set([...Object.keys(a), ...Object.keys(b)])].sort()) if (canon(a[k]) !== canon(b[k])) return firstDiff(a[k], b[k], `${path}.${k}`, depth + 1);
    return path;
  }
  if (Array.isArray(a) && Array.isArray(b)) {
    if (a.length !== b.length) return `${path}[${a.length}/${b.length}]`;
    for (let i = 0; i < a.length; i++) if (canon(a[i]) !== canon(b[i])) return firstDiff(a[i], b[i], `${path}.${i}`, depth + 1);
  }
  return path;
}

export class Authority {
  status: AuthStatus = 'online';
  rev = 0;
  serverTime = 0;
  /** the last profile the server sent (client view) */
  private view?: Profile;
  private inflight = 0;
  /** commands out or waiting (signature = name + arguments), and the end of the queue */
  private pending: string[] = [];
  private tail: Promise<void> = Promise.resolve();
  private listeners = new Set<(s: AuthStatus) => void>();
  /** set when a reload is the only way forward (another release is live, or the session is gone): no more automatic retries */
  private halted = false;
  private recoverT?: ReturnType<typeof setTimeout>;

  constructor(readonly api: string, private d: AuthDeps) {}

  get busy() { return this.inflight > 0; }
  /** the server cannot be reached right now (the UI shows "ขาดการเชื่อมต่อ"; commands fail until it answers again) */
  get linkLost() { return !this.halted && (this.status === 'offline' || this.status === 'error'); }
  /** a copy of the server's view (tests / diagnostics) */
  serverView(): Profile | undefined { return this.view && structuredClone(this.view); }
  onStatus(fn: (s: AuthStatus) => void) { this.listeners.add(fn); return () => this.listeners.delete(fn); }
  private set(s: AuthStatus) {
    if (s === 'online' || s === 'busy') { clearTimeout(this.recoverT); this.recoverT = undefined; }
    if (s !== this.status) { this.status = s; for (const f of this.listeners) f(s); }
    if ((s === 'offline' || s === 'error') && !this.halted) this.scheduleRecover();
  }

  /** while the link is down, ask for the state again every few seconds: the first answer puts the server's profile back under the UI */
  private scheduleRecover() {
    if (this.recoverT || this.halted) return;
    this.recoverT = setTimeout(async () => {
      this.recoverT = undefined;
      if (this.halted || this.status === 'online') return;
      if (this.inflight) return this.scheduleRecover();
      if (!(await this.resync())) this.scheduleRecover();
    }, this.d.recoverMs ?? 4000);
  }

  /** a cheap reachability check for an idle page (GET /health): a failed fetch marks the link lost, which starts the recovery */
  async probe(): Promise<void> {
    if (this.inflight || this.halted || this.status !== 'online') return;
    try { await this.call('GET', '/health'); } catch (e) { if (e instanceof NetFail && e.kind === 'offline') this.set('offline'); }
  }

  /** stop the automatic recovery (page teardown, tests) */
  stop() { this.halted = true; clearTimeout(this.recoverT); this.recoverT = undefined; }

  /** the session is gone: tell the page, which blocks until a reload */
  private lost() { this.halted = true; this.set('error'); this.d.expired?.(); }

  async call<T>(method: string, path: string, body?: unknown, headers: Record<string, string> = {}): Promise<T> {
    const ctl = new AbortController();
    const t = setTimeout(() => ctl.abort(), this.d.timeoutMs ?? 15_000);
    let r: Response;
    try {
      const h: Record<string, string> = { ...headers };
      const tok = this.d.token();
      if (tok) h.authorization = `Bearer ${tok}`;
      if (this.d.build) h['x-fk-build'] = this.d.build;
      if (body !== undefined) h['content-type'] = 'application/json';
      r = await this.d.fetch(this.api + path, { method, headers: h, body: body === undefined ? undefined : JSON.stringify(body), signal: ctl.signal, cache: 'no-store', credentials: 'same-origin' });
    } catch { throw new NetFail('offline'); } finally { clearTimeout(t); }
    const data = await r.json().catch(() => undefined) as Obj | undefined;
    if (r.ok) return data as T;
    const code = typeof data?.error === 'string' ? data.error : '';
    if (isOutdated(r.status, data)) throw new NetFail('outdated', 409, data);
    if (r.status === 401) throw new NetFail('auth', 401, data);
    if (r.status === 429) throw new NetFail('rate', 429, data);
    if (r.status === 503) throw new NetFail('busy', 503, data);
    if (r.status === 409 && (code === 'out_of_sync' || code === 'no_profile')) throw new NetFail('out_of_sync', 409, data);
    if (r.status >= 500) throw new NetFail('busy', r.status, data);
    throw new NetFail('rejected', r.status, data);
  }

  /** adopt a full state (boot / resync): the live profile is patched in place */
  adopt(s: StateReply) {
    this.rev = s.rev;
    this.serverTime = s.serverTime;
    this.view = s.profile;
    const p = this.d.profile();
    if (p) patchInPlace(p, structuredClone(s.profile));
  }

  /** fetch the server's profile again and put it under the UI */
  async resync(): Promise<boolean> {
    try {
      const s = await this.call<StateReply>('GET', '/state');
      this.adopt(s);
      this.set('online');
      this.d.changed();
      return true;
    } catch (e) {
      if (e instanceof NetFail && e.kind === 'outdated') { this.halted = true; this.set('error'); this.d.outdated?.(); return false; }
      if (e instanceof NetFail && e.kind === 'auth') { this.lost(); return false; }
      this.set(e instanceof NetFail && e.kind === 'offline' ? 'offline' : 'error');
      return false;
    }
  }

  /**
   * Run one command on the server. Resolves with the server's answer (ok or a game-rule refusal), or
   * undefined after a failure the user has already been told about (offline, rejected, out of sync -> resynced).
   */
  async run(cmd: string, args: Obj = {}): Promise<CmdReply | undefined> {
    // One command on the wire at a time. A second, DIFFERENT command waits its turn (screens load side by side: the
    // arena tab asks for several views at once, and a dropped one used to leave its screen on "loading" for good).
    // The SAME command with the same arguments while one is out or queued is a double press: refused as before.
    const sig = `${cmd}|${JSON.stringify(args)}`;
    if (this.pending.includes(sig)) { this.d.notify(NET_TH.wait); return undefined; }
    this.pending.push(sig);
    const turn = this.tail;
    let done!: () => void;
    this.tail = new Promise<void>(r => { done = r; });
    try {
      await turn;
      return await this.send(cmd, args);
    } finally {
      this.pending.splice(this.pending.indexOf(sig), 1);
      done();
    }
  }

  private async send(cmd: string, args: Obj): Promise<CmdReply | undefined> {
    if (this.halted) return undefined;
    this.inflight++;
    this.set('busy');
    const key = this.d.newKey?.() ?? crypto.randomUUID();
    const waits = this.d.retryMs ?? [800, 2500];
    const body = { cmd, args, baseRev: this.rev };
    let f: NetFail | undefined;
    try {
      for (let attempt = 0; ; attempt++) {
        try {
          const r = await this.call<CmdReply>('POST', '/cmd', body, { 'idempotency-key': key });
          this.apply(r);
          this.set('online');
          // refused before the game function ran: tell the player why; the caller's callback never sees this answer
          if (r.refused) { this.d.notify(r.msg ?? NET_TH.rejected, true); return undefined; }
          return r;
        } catch (e) {
          f = e instanceof NetFail ? e : new NetFail('offline');
          // the answer may be lost after the server applied it: the same key replays the same answer
          if ((f.kind === 'offline' || f.kind === 'busy') && attempt < waits.length) { await new Promise(r => setTimeout(r, waits[attempt])); continue; }
          break;
        }
      }
    } finally {
      this.inflight--;
      // a change made behind the server's back while the command was out is only noticed at the next save otherwise
      if (!this.inflight) queueMicrotask(() => { this.guard(); });
    }
    // another release is live: nothing was applied; the reload picks up the new client and the server's state
    if (f.kind === 'outdated') { this.halted = true; this.set('error'); this.d.outdated?.(); return undefined; }
    if (f.kind === 'offline') { this.set('offline'); this.d.notify(NET_TH.offline, true); return undefined; }
    if (f.kind === 'auth') { this.d.notify(NET_TH.auth, true); this.lost(); return undefined; }
    if (f.kind === 'rate') { this.set('online'); this.d.notify(NET_TH.rate, true); return undefined; }
    if (f.kind === 'busy') { this.set('online'); this.d.notify(NET_TH.busy, true); return undefined; }
    this.d.notify(f.kind === 'out_of_sync' ? NET_TH.outOfSync : NET_TH.rejected, true);
    await this.resync();
    return undefined;
  }

  private apply(r: CmdReply) {
    this.rev = r.rev;
    if (!r.delta || !this.view) return;
    const p = this.d.profile() as unknown as Obj | undefined;
    const v = this.view as unknown as Obj;
    for (const k of r.delta.del) { delete v[k]; if (p) delete p[k]; }
    for (const [k, val] of Object.entries(r.delta.set)) {
      v[k] = val;
      if (p) p[k] = k in p ? patchInPlace(p[k], structuredClone(val)) : structuredClone(val);
    }
  }

  /**
   * Called after every local save. A difference from the server's copy that no command explains is
   * reverted: outside the quest file with a message (that screen is not online yet), inside it silently
   * (the quest board regenerates on the client clock: the server's board is fetched instead).
   * Returns what it did (tests).
   */
  guard(): 'ok' | 'skipped' | 'reverted' | 'resync' {
    const p = this.d.profile();
    if (!p || !this.view || this.inflight) return 'skipped';
    const a = split(p), b = split(this.view);
    if (a.main === b.main && a.quests === b.quests) return 'ok';
    // a fight on screen keeps its live state, the quest team sheet stays; everything else goes back to the server's copy
    let parts = '';
    if (a.main !== b.main) {
      // which top-level parts differ: the first thing to read when a screen turns out not to be routed online
      const pv = p as unknown as Obj, vv = this.view as unknown as Obj;
      const keys = [...new Set([...Object.keys(pv), ...Object.keys(vv)])].filter(k => k !== 'quests' && canon(pv[k]) !== canon(vv[k]));
      parts = keys.map(k => firstDiff(pv[k], vv[k], k)).join(', ');
      console.warn('[fk] local change reverted:', parts);
    }
    const v = structuredClone(this.view);
    if (v.run?.battle && p.run?.battle) v.run.battle.state = p.run.battle.state;
    if (v.quests?.battle && p.quests?.battle) v.quests.battle.state = p.quests.battle.state;
    if (v.train?.battle && p.train?.battle) v.train.battle.state = p.train.battle.state;
    if (v.quests && p.quests?.team) v.quests.team = p.quests.team;
    patchInPlace(p, v);
    if (a.main !== b.main) { this.d.notify(parts ? `${NET_TH.notOnline} (${parts})` : NET_TH.notOnline, true); this.d.changed(); return 'reverted'; }
    void this.resync();
    return 'resync';
  }
}
