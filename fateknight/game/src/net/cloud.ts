/**
 * Cloud save sync (stage 1 of the online plan, docs/ONLINE_ROADMAP_TH.md).
 *
 * OFF unless an API is configured: a build-time VITE_API_BASE, or <meta name="fk-api"> which the
 * FATEKNIGHT server injects into index.html. The Cloudflare-hosted build has neither, so nothing
 * here runs there and no request is ever made.
 *
 * When on: a guest account is created silently, the local profile is uploaded, and every later
 * local save is pushed (debounced, and immediately when the tab is hidden). The local save stays
 * the source the game reads; the server copy only replaces it when it has more progress, and the
 * replaced copy is always kept as a local backup (BACKUP_KEY).
 */
import { addBackup, BACKUP_KEY, pickWinner, type Backup, type SaveLike } from './merge';
import { isOutdated } from './update';

export type NetStatus = 'connecting' | 'synced' | 'pending' | 'saving' | 'offline' | 'error';

export const STATE_KEY = 'fateknight_net_v1';
/** a server copy chosen mid-session, applied on the next page load (before the game reads its save) */
export const PENDING_KEY = 'fateknight_net_pending';

interface State {
  token?: string; accountId?: string; rev: number; dirty: boolean;
  /** just redeemed a transfer code: the account's cloud save wins over this device's on the next sync */
  takeover?: boolean;
}
interface ServerSave { rev: number; schema: number | null; updatedAt: number | null; data: SaveLike | null }

export interface Deps {
  fetch: typeof fetch;
  storage: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;
  profileKey: string;
  /** called when the server copy won mid-session: the page must reload to pick it up */
  reload: () => void;
  debounceMs?: number;
  timeoutMs?: number;
  /** this page's build id (<meta name="fk-build">), sent as X-FK-Build */
  build?: string;
  /** the server runs another release: ask the player to reload (net/update.ts) */
  outdated?: () => void;
}

export class ApiError extends Error {
  constructor(public status: number, public body: unknown) { super(`HTTP ${status}`); }
}

export class Cloud {
  status: NetStatus = 'connecting';
  /** set once the game has read its save: from then on a server copy is applied via reload */
  gameRunning = false;
  /** a reload is under way to apply a server copy: ignore the old in-memory game's saves until then */
  private frozen = false;
  private st: State;
  private timer?: ReturnType<typeof setTimeout>;
  private retry?: ReturnType<typeof setTimeout>;
  private inflight?: Promise<void>;
  /** bumped on every local save, so a save during an upload keeps the dirty flag */
  private seq = 0;
  private listeners = new Set<(s: NetStatus) => void>();

  constructor(readonly api: string, private d: Deps) {
    let st: State = { rev: 0, dirty: true };
    try { st = { ...st, ...JSON.parse(d.storage.getItem(STATE_KEY) || '{}') }; } catch { /* fresh */ }
    this.st = st;
  }

  get accountId() { return this.st.accountId; }
  get rev() { return this.st.rev; }
  get dirty() { return this.st.dirty; }

  onStatus(fn: (s: NetStatus) => void) { this.listeners.add(fn); return () => this.listeners.delete(fn); }
  private set(s: NetStatus) { this.status = s; for (const f of this.listeners) f(s); }
  private persist() { try { this.d.storage.setItem(STATE_KEY, JSON.stringify(this.st)); } catch { /* storage full */ } }

  // ------------------------------------------------------------------ http
  async call<T>(method: string, path: string, body?: unknown, auth = true): Promise<T> {
    const ctl = new AbortController();
    const t = setTimeout(() => ctl.abort(), this.d.timeoutMs ?? 10_000);
    try {
      const headers: Record<string, string> = {};
      if (body !== undefined) headers['content-type'] = 'application/json';
      if (auth && this.st.token) headers.authorization = `Bearer ${this.st.token}`;
      if (this.d.build) headers['x-fk-build'] = this.d.build;
      const json = body === undefined ? undefined : JSON.stringify(body);
      const r = await this.d.fetch(this.api + path, {
        method, headers, body: json, signal: ctl.signal, credentials: 'same-origin', cache: 'no-store',
        // lets the last save of a closing tab finish; browsers cap keepalive bodies at 64 KB
        keepalive: !!json && json.length < 60_000,
      });
      const data = r.status === 204 ? undefined : await r.json().catch(() => undefined);
      if (!r.ok) throw new ApiError(r.status, data);
      return data as T;
    } finally { clearTimeout(t); }
  }

  private async ensureAccount() {
    if (this.st.token) return;
    const g = await this.call<{ accountId: string; token: string }>('POST', '/auth/guest', undefined, false);
    this.st = { token: g.token, accountId: g.accountId, rev: 0, dirty: true };
    this.persist();
  }

  // ------------------------------------------------------------------ local copies
  private readLocal(): { raw: string; data: SaveLike } | undefined {
    const raw = this.d.storage.getItem(this.d.profileKey);
    if (!raw) return undefined;
    try { return { raw, data: JSON.parse(raw) }; } catch { return undefined; }
  }
  backups(): Backup[] {
    try { return JSON.parse(this.d.storage.getItem(BACKUP_KEY) || '[]'); } catch { return []; }
  }
  backup(raw: string, reason: string) {
    let floor = 0;
    try { floor = Number(JSON.parse(raw)?.stats?.highestFloor) || 0; } catch { /* keep anyway */ }
    let list = addBackup(this.backups(), { at: Date.now(), reason, floor, data: raw });
    // a full localStorage must not make us drop the copy we are trying to protect: shed the oldest first
    while (list.length) {
      try { this.d.storage.setItem(BACKUP_KEY, JSON.stringify(list)); return; } catch { list = list.slice(0, -1); }
    }
  }
  /** adopt a server copy now (boot, before the game has read its save) */
  private adopt(s: ServerSave) {
    const local = this.readLocal();
    if (local) this.backup(local.raw, 'replaced-by-server');
    this.d.storage.setItem(this.d.profileKey, JSON.stringify(s.data));
    this.st.rev = s.rev;
    this.st.dirty = false;
    this.persist();
  }

  // ------------------------------------------------------------------ boot: runs before the game loads its save
  async boot(): Promise<void> {
    // a server copy chosen mid-session last time: apply it before anything reads the save
    const pending = this.d.storage.getItem(PENDING_KEY);
    if (pending) {
      try {
        const p = JSON.parse(pending) as ServerSave & { dirty?: boolean };
        if (p.data) { this.adopt(p); if (p.dirty) { this.st.dirty = true; this.persist(); } }
      } catch { /* corrupt: ignore */ }
      this.d.storage.removeItem(PENDING_KEY);
    }
    this.set('connecting');
    try {
      await this.ensureAccount();
      let server: ServerSave;
      try { server = await this.call<ServerSave>('GET', '/save'); }
      catch (e) {
        if (!(e instanceof ApiError && e.status === 401)) throw e;
        // session gone (server reset, account removed): start a fresh guest and upload what we have
        this.st = { rev: 0, dirty: true }; this.persist();
        await this.ensureAccount();
        server = await this.call<ServerSave>('GET', '/save');
      }
      await this.reconcile(server, 'boot');
      if (this.st.dirty) await this.flush();
      else this.set('synced');
    } catch (e) {
      if (this.outdated(e)) return;
      this.set(e instanceof ApiError ? 'error' : 'offline');
      this.scheduleRetry();
    }
  }

  /** the server runs another release: stop syncing (the local save stays) and ask for a reload */
  private outdated(e: unknown): boolean {
    if (!(e instanceof ApiError) || !isOutdated(e.status, e.body)) return false;
    clearTimeout(this.timer); clearTimeout(this.retry);
    this.frozen = true; // no more uploads from this page: the save stays in this browser until the reload
    this.set('error');
    this.d.outdated?.();
    return true;
  }

  /**
   * Decide between the local save and the server's, given what we last synced (st.rev).
   * Never overwrites a newer server save blindly; never loses the local one.
   */
  private async reconcile(server: ServerSave, when: 'boot' | 'conflict') {
    const local = this.readLocal();
    if (!server.data || server.rev === 0) { delete this.st.takeover; this.st.rev = 0; this.st.dirty = !!local; this.persist(); return; }
    if (server.rev === this.st.rev && when === 'boot') return; // nobody else wrote; our dirty flag says whether to upload
    // the server moved on and we changed nothing since our last sync: simply take it
    // (a server that went *back* in time, e.g. restored from a backup, is treated as a conflict)
    const takeServer = !local || !!this.st.takeover || (when === 'boot' && !this.st.dirty && this.st.rev > 0 && server.rev > this.st.rev)
      // both sides changed (or we cannot tell): keep the one with more progress, back up the other
      || pickWinner(local.data, server.data) === 'server';
    delete this.st.takeover;
    if (!takeServer) {
      this.backup(JSON.stringify(server.data), 'server-copy-replaced');
      this.st.rev = server.rev; this.st.dirty = true; this.persist(); // upload ours on top of it
    } else if (!this.gameRunning) this.adopt(server);
    else {
      // the game already holds the local copy in memory: apply the server copy on a reload
      if (local) this.backup(local.raw, 'replaced-by-server');
      this.d.storage.setItem(PENDING_KEY, JSON.stringify(server));
      this.st.rev = server.rev; this.st.dirty = false; this.persist();
      this.freezeAndReload();
    }
  }

  // ------------------------------------------------------------------ after boot
  freezeAndReload() {
    this.frozen = true;
    clearTimeout(this.timer); clearTimeout(this.retry);
    this.d.reload();
  }

  /** the game saved locally */
  markDirty() {
    if (this.frozen) return;
    this.seq++;
    if (!this.st.dirty) { this.st.dirty = true; this.persist(); }
    if (this.status === 'synced') this.set('pending');
    clearTimeout(this.timer);
    this.timer = setTimeout(() => void this.flush(), this.d.debounceMs ?? 4000);
  }

  /** push the local save now (no-op when nothing changed) */
  flush(): Promise<void> {
    clearTimeout(this.timer);
    if (this.frozen) return Promise.resolve();
    if (this.inflight) return this.inflight.then(() => (this.st.dirty ? this.flush() : undefined));
    if (!this.st.dirty) { if (this.status !== 'offline') this.set('synced'); return Promise.resolve(); }
    this.inflight = this.upload().finally(() => { this.inflight = undefined; });
    return this.inflight;
  }

  private async upload(attempt = 0): Promise<void> {
    const local = this.readLocal();
    if (!local) return;
    const seq = this.seq;
    this.set('saving');
    try {
      await this.ensureAccount();
      const r = await this.call<{ rev: number }>('PUT', '/save', { baseRev: this.st.rev, schema: (local.data as { v?: number }).v ?? 1, data: local.data });
      this.st.rev = r.rev;
      if (seq === this.seq) this.st.dirty = false;
      this.persist();
      this.set(this.st.dirty ? 'pending' : 'synced');
      if (this.st.dirty) this.markDirty();
    } catch (e) {
      if (e instanceof ApiError && e.status === 409 && attempt < 3) {
        const server = (e.body as { server: ServerSave | null })?.server ?? { rev: 0, schema: null, updatedAt: null, data: null };
        await this.reconcile(server, 'conflict');
        if (this.st.dirty) return this.upload(attempt + 1);
        this.set('synced');
        return;
      }
      if (this.outdated(e)) return;
      if (e instanceof ApiError && e.status === 401 && attempt < 1) {
        this.st = { rev: 0, dirty: true }; this.persist();
        return this.upload(attempt + 1);
      }
      this.set(e instanceof ApiError ? 'error' : 'offline');
      this.scheduleRetry();
    }
  }

  private scheduleRetry() {
    clearTimeout(this.retry);
    this.retry = setTimeout(() => { if (this.st.dirty) void this.flush(); else if (this.status === 'offline' || this.status === 'error') void this.boot(); }, 30_000);
  }

  // ------------------------------------------------------------------ transfer codes ("ย้ายเครื่อง")
  async makeTransferCode(): Promise<{ code: string; expiresAt: number }> {
    await this.flush(); // the other device must get the latest progress
    if (this.st.dirty) throw new Error('save not uploaded');
    return this.call('POST', '/auth/transfer');
  }

  /** take over the account behind a code; this device's save is kept as a backup, then the page reloads */
  redeemTransferCode(code: string): Promise<void> {
    return this.takeSession(() => this.call<{ accountId: string; token: string }>('POST', '/auth/transfer/redeem', { code }, false));
  }

  /** this device moves to another account (a redeemed code, a Google sign-in): same steps as above */
  async takeSession(get: () => Promise<{ accountId: string; token: string }>): Promise<void> {
    const prev = { ...this.st };
    this.frozen = true; // no uploads of this device's save into the account we are moving to
    try {
      const s = await get();
      this.st = { token: s.token, accountId: s.accountId, rev: 0, dirty: false };
      this.persist();
      const server = await this.call<ServerSave>('GET', '/save');
      const local = this.readLocal();
      if (local) this.backup(local.raw, 'before-transfer');
      if (server.data) this.d.storage.setItem(PENDING_KEY, JSON.stringify(server));
      else this.st.dirty = !!local; // the account has no cloud save yet: keep this device's and upload it
      this.st.rev = server.rev; this.persist();
      this.freezeAndReload();
    } catch (e) {
      if (this.st.token === prev.token) { this.frozen = false; throw e; } // code refused / offline: carry on as before
      // the code was accepted but fetching the save failed: finish the move on the next load
      this.st = { token: this.st.token, accountId: this.st.accountId, rev: 0, dirty: false, takeover: true };
      this.persist();
      this.freezeAndReload();
    }
  }

  /** put a backup back: it becomes the local save and is uploaded on top of the server copy */
  restoreBackup(b: Backup) {
    const local = this.readLocal();
    if (local) this.backup(local.raw, 'before-restore');
    this.d.storage.setItem(PENDING_KEY, JSON.stringify({ rev: this.st.rev, schema: 1, updatedAt: Date.now(), data: JSON.parse(b.data), dirty: true }));
    this.freezeAndReload();
  }
}
