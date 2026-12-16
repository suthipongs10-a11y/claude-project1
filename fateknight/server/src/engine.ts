/**
 * Applying one command to an authoritative profile.
 *
 *   1. args validated against the command's schema; unknown commands rejected
 *   2. Idempotency-Key: a key already used returns the stored answer (same command + args), or 409
 *   3. battle-finish commands: the pending battle is re-simulated from the server's stored initial state
 *      (worker pool; outside the transaction because it can take ~0.1 s)
 *   4. one SQLite transaction: load row -> baseRev must equal rev -> normalise -> fresh CSPRNG state ->
 *      checks (pending battle, run screen, the command's guard) -> the game function -> save rev+1 ->
 *      ledger row -> idempotency row. A rejected command changes nothing but is still written to the ledger.
 *
 * The answer carries the game function's own return value (redacted) and the changed top-level keys of
 * the client view (delta), so the client can patch its copy without downloading the whole profile.
 */
import { createHash } from 'node:crypto';
import { deflateRawSync, inflateRawSync } from 'node:zlib';
import type { DB } from './db.js';
import { noteProgress } from './social.js';
import { noteTowerFights } from './farmWatch.js';
import { notePass } from './pass.js';
import { mirrorCampPass } from './shop.js';
import { anyBattle, COMMANDS, DURING_BATTLE, DURING_RUN, pendingBattle, type CmdCtx, type Outcome } from './commands.js';

/** a refused command's outcome, thrown to roll its savepoint back */
class Refused { constructor(readonly out: Outcome) {} }
import { signal, snap, writeLedger } from './ledger.js';
import { freshRng, loadRow, normalise, saveProfile } from './store.js';
import type { BattleState, Profile } from './shared.js';
import { compare, summarize, type BattleKind, type Claim } from './verify.js';
import { redact, unalias, viewJson } from './view.js';

/** client battle speed options go up to x2; anything over 4x faster than real time is not a person watching */
export const MAX_SPEED = 4;

export interface Engine {
  db: DB;
  /** runs a pending battle to its end (worker pool in production, inline in tests) */
  verify: (s: BattleState) => Promise<BattleState>;
  now?: () => number;
  /** the shop takes orders from every player (Config.shopOpen); admins may always place test orders */
  shopOpen?: boolean;
}
export interface CmdInput { account: string; ipHash?: string; cmd: string; args: unknown; baseRev: number; key: string }
export interface CmdAnswer { status: number; body: Record<string, unknown>; replay?: boolean }

/**
 * Stored answers for replay are deflated: an answer carries the profile delta (a tower step sends the whole
 * run with its battle state), ~8.5 KB of JSON on average, ~1 KB deflated. Rows written as plain JSON text
 * (before this) are still read.
 */
export const packAnswer = (body: unknown): Buffer => deflateRawSync(JSON.stringify(body), { level: 1 });
export const unpackAnswer = (v: string | Buffer): Record<string, unknown> => JSON.parse(typeof v === 'string' ? v : inflateRawSync(v).toString('utf8'));

const argsHash = (cmd: string, args: unknown, baseRev: number) => createHash('sha256').update(`${cmd}\n${baseRev}\n${JSON.stringify(args)}`).digest('hex');

export function viewDelta(before: string, after: string): { set: Record<string, unknown>; del: string[] } {
  const a = JSON.parse(before) as Record<string, unknown>, b = JSON.parse(after) as Record<string, unknown>;
  const set: Record<string, unknown> = {};
  for (const k of Object.keys(b)) if (JSON.stringify(a[k]) !== JSON.stringify(b[k])) set[k] = b[k];
  return { set, del: Object.keys(a).filter(k => !(k in b)) };
}

/** a short Thai message out of whatever a game function returned (for logs and the client's toast) */
function msgOf(ret: unknown): string | undefined {
  if (typeof ret === 'string') return ret;
  if (ret && typeof ret === 'object') {
    const r = ret as { msg?: unknown; res?: { msg?: unknown } };
    if (typeof r.msg === 'string') return r.msg;
    if (r.res && typeof r.res.msg === 'string') return r.res.msg;
  }
  return undefined;
}

export async function runCommand(e: Engine, inp: CmdInput): Promise<CmdAnswer> {
  const { db } = e;
  const now = (e.now ?? Date.now)();
  const def = Object.prototype.hasOwnProperty.call(COMMANDS, inp.cmd) ? COMMANDS[inp.cmd] : undefined;
  if (!def) return { status: 400, body: { error: 'unknown_command', message: `no command ${inp.cmd}` } };
  const bad = def.args(inp.args, 'args');
  if (bad) {
    signal(db, 'bad_args', { account: inp.account, ipHash: inp.ipHash, detail: { cmd: inp.cmd, bad } });
    return { status: 400, body: { error: 'bad_args', message: bad } };
  }
  const hash = argsHash(inp.cmd, inp.args, inp.baseRev);
  const qIdem = db.prepare('SELECT cmd, args_hash, status, response FROM idempotency WHERE account_id = ? AND key = ?');
  const replay = (): CmdAnswer | undefined => {
    const r = qIdem.get(inp.account, inp.key) as { cmd: string; args_hash: string; status: number; response: string | Buffer } | undefined;
    if (!r) return undefined;
    if (r.args_hash !== hash) {
      signal(db, 'idempotency_conflict', { account: inp.account, ipHash: inp.ipHash, detail: { cmd: inp.cmd, prev: r.cmd } });
      return { status: 409, body: { error: 'idempotency_conflict', message: 'this Idempotency-Key was used for another request' } };
    }
    return { status: r.status, body: unpackAnswer(r.response), replay: true };
  };
  const early = replay();
  if (early) return early;

  // a stale view is turned away before the slow steps (the re-simulation, a command's `pre`): requests fired in a
  // burst on one revision must not each cost a battle's worth of CPU. The transaction below checks again.
  {
    const cur = loadRow(db, inp.account);
    if (cur && inp.baseRev !== cur.rev) {
      signal(db, 'out_of_sync', { account: inp.account, ipHash: inp.ipHash, detail: { cmd: inp.cmd, baseRev: inp.baseRev, rev: cur.rev } });
      return { status: 409, body: { error: 'out_of_sync', message: 'the profile changed since this view: resync', rev: cur.rev } };
    }
  }
  // ---- battle verification (outside the transaction)
  let final: BattleState | undefined;
  let initialJson: string | undefined;
  if (def.finish) {
    const row = loadRow(db, inp.account);
    if (row) {
      const s = pendingBattle(JSON.parse(row.data) as Profile, def.finish);
      if (s && s.phase !== 'done') {
        initialJson = JSON.stringify(s);
        final = await e.verify(s);
      }
    }
  }
  // ---- a command's own slow step (the arena re-runs its fight here; `run` re-checks what this read)
  const pre = def.pre ? await def.pre({ db, account: inp.account, now, verify: e.verify }, inp.args as never) : undefined;

  // ---- apply
  return db.transaction((): CmdAnswer => {
    const again = replay();
    if (again) return again;
    const row = loadRow(db, inp.account);
    if (!row) return { status: 409, body: { error: 'no_profile', message: 'this account has no online profile yet (create or import one first)' } };
    if (inp.baseRev !== row.rev) {
      signal(db, 'out_of_sync', { account: inp.account, ipHash: inp.ipHash, detail: { cmd: inp.cmd, baseRev: inp.baseRev, rev: row.rev } });
      return { status: 409, body: { error: 'out_of_sync', message: 'the profile changed since this view: resync', rev: row.rev } };
    }
    const p = JSON.parse(row.data) as Profile;
    normalise(p, now);
    mirrorCampPass(p, db, inp.account, now);
    const beforeView = viewJson(p, inp.account);
    const before = snap(p);
    const plain = def.mayNoop ? JSON.stringify({ ...p, rng: 0 }) : undefined;
    p.rng = freshRng();
    const args = unalias(inp.args, p, inp.account) as never;

    const finishOutcome = (ok: boolean, ret: unknown, extra: Record<string, unknown> = {}, note?: string): CmdAnswer => {
      let rev = row.rev;
      let delta: ReturnType<typeof viewDelta> | undefined;
      if (ok && plain !== undefined && JSON.stringify({ ...p, rng: 0 }) === plain) {
        // nothing in the profile changed: no new revision (the client's baseRev stays valid)
      } else if (ok) {
        rev = saveProfile(db, inp.account, row.rev, p, now);
        delta = viewDelta(beforeView, viewJson(p, inp.account));
      }
      writeLedger(db, { account: inp.account, cmd: inp.cmd, args: inp.args, ok, revBefore: row.rev, revAfter: rev, before, after: ok ? snap(p) : undefined,
        ipHash: inp.ipHash, idemKey: inp.key, note: note ?? (ok ? def.note?.(ret) : msgOf(ret)), ts: now });
      const body = { ok, rev, ret: redact(ret, p, inp.account), msg: msgOf(ret), ...(delta ? { delta } : {}), ...extra };
      db.prepare('INSERT INTO idempotency (account_id, key, cmd, args_hash, status, response, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)')
        .run(inp.account, inp.key, inp.cmd, hash, 200, packAnswer(body), now);
      return { status: 200, body };
    };
    const impossible = (why: string) => {
      signal(db, 'impossible_sequence', { account: inp.account, ipHash: inp.ipHash, detail: { cmd: inp.cmd, why } });
      // `refused`: the screen asked for something its state no longer allows. The client shows `msg` and does not hand
      // `ret` to the screen's callback, which expects the command's own answer (a string, a report), not this shape.
      return finishOutcome(false, { ok: false, msg: why }, { refused: true }, `guard: ${why}`);
    };

    // ---- the offline UI's own preconditions
    const busy = anyBattle(p);
    if (busy && !DURING_BATTLE[busy].includes(inp.cmd)) return impossible('มีการต่อสู้ค้างอยู่ — รอผลก่อน');
    if (p.run && !DURING_RUN.has(inp.cmd) && !(busy && DURING_BATTLE[busy].includes(inp.cmd))) return impossible('กำลังปีนหอคอยอยู่');
    const why = def.guard?.(p, args);
    if (why) return impossible(why);

    // ---- battle results come from the server's own run of the battle
    let extra: Record<string, unknown> = {};
    let note: string | undefined;
    let tooFast = false;
    if (def.finish) {
      const s = pendingBattle(p, def.finish);
      if (!s || !final || JSON.stringify(s) !== initialJson) return finishOutcome(false, { ok: false, msg: 'ไม่มีการต่อสู้ที่รอผลอยู่' });
      const server = summarize(final);
      const claim = (args as { claim?: Claim }).claim;
      const diffs = claim ? compare(claim, server) : [];
      const started = db.prepare('SELECT started_at FROM battles WHERE account_id = ? AND kind = ?').get(inp.account, def.finish) as { started_at: number } | undefined;
      tooFast = !!claim && !!started && now - started.started_at < (server.time * 1000) / MAX_SPEED;
      if (diffs.length) signal(db, 'battle_mismatch', { account: inp.account, ipHash: inp.ipHash, detail: { cmd: inp.cmd, diffs, server: { result: server.result, time: server.time } } });
      if (tooFast) signal(db, 'battle_too_fast', { account: inp.account, ipHash: inp.ipHash, detail: { cmd: inp.cmd, ms: now - started!.started_at, gameSeconds: server.time } });
      db.prepare('DELETE FROM battles WHERE account_id = ? AND kind = ?').run(inp.account, def.finish);
      extra = { verify: { match: !diffs.length, result: server.result, time: server.time, ...(diffs.length ? { diffs } : {}) } };
      note = diffs.length ? `battle mismatch: ${diffs.join('; ')}` : `verified ${server.result} ${server.time}s`;
      if (tooFast && def.finish === 'tower') note += ' — too fast: no reward';
    }

    // the command runs in a savepoint: a refusal also undoes what it wrote outside the profile (arena tables)
    const ctx: CmdCtx = { now, final, tooFast, db, account: inp.account, pre, ipHash: inp.ipHash, shopOpen: e.shopOpen, signal: (kind, detail) => signal(db, kind, { account: inp.account, ipHash: inp.ipHash, detail }) };
    let out: Outcome;
    try {
      const floorBefore = p.run?.battle?.floor;
      out = db.transaction(() => {
        const o = def.run(p, args, ctx);
        if (!o.ok) throw new Refused(o);
        noteProgress(db, inp.account, inp.cmd, floorBefore, o.ret, p, now); // tower board (src/social.ts)
        notePass(db, inp.account, inp.cmd, o.ret, p, now); // บัตรศึก: points of verified play (src/pass.ts)
        return o;
      })();
    } catch (x) {
      if (!(x instanceof Refused)) throw x;
      out = x.out;
    }
    if (!out.ok) return finishOutcome(false, out.ret, extra, note);
    if (out.note) note = out.note;
    // tower bot-farming flags (src/farmWatch.ts): every settled tower fight, manual or swept
    if (def.finish === 'tower') noteTowerFights(db, inp.account, inp.ipHash, 1, now);
    else if (inp.cmd === 'sweepRun') noteTowerFights(db, inp.account, inp.ipHash, (out.ret as { fights?: unknown[] } | undefined)?.fights?.length ?? 0, now);
    // a battle the command opened: remember when, for the too-fast signal
    const opened = anyBattle(p);
    if (opened && pendingBattle(p, opened) && !(busy === opened)) {
      db.prepare('INSERT OR REPLACE INTO battles (account_id, kind, started_at) VALUES (?, ?, ?)').run(inp.account, opened, now);
    }
    return finishOutcome(true, out.ret, extra, note);
  })();
}

/** the client view of an account's profile right now (normalised, not saved) */
export function currentView(db: DB, account: string, now = Date.now()): { rev: number; view: string } | undefined {
  const row = loadRow(db, account);
  if (!row) return undefined;
  const p = JSON.parse(row.data) as Profile;
  normalise(p, now);
  mirrorCampPass(p, db, account, now);
  return { rev: row.rev, view: viewJson(p, account) };
}

export type { BattleKind };
