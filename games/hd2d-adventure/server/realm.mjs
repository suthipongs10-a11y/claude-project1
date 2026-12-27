// What belongs to everybody and to nobody's save: the guilds and the central market. The rules are the game's own (src/clan.js), this keeps the books:
// one file, written whole beside the old one and then put in its place, and nothing is answered before it is on the disk. What somebody may do with them comes
// through his traveller alone: server/deal.mjs.
import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { Clans, Fair, TAG, mark } from '../src/clan.js';
import { idOf } from './accounts.mjs';

const DAY = 864e5, fresh = () => crypto.randomBytes(9).toString('hex').slice(0, 16);
export class Realm {
  /** o: { dir, accounts, log, touch(ids of accounts): these people should look again } */
  constructor(o) { this.o = o; this.file = path.join(o.dir, 'realm.json'); this.ids = new Map(); this.wait = []; this.at = 0; }
  async open() {
    let q = null; for (const f of [this.file, this.file + '.old']) { let s; try { s = await fs.readFile(f, 'utf8'); } catch (e) { if (e.code === 'ENOENT') continue; throw e; } try { q = JSON.parse(s); if (typeof q !== 'object' || q === null) throw new Error('empty'); if (f !== this.file) this.o.log('realm.json could not be read, the one of the day before is used'); break; } catch (e) { q = null; /* what is broken is kept, somebody may still mend it */ this.o.log(`${f}: ${e.message}`); await fs.rename(f, `${f}.bad-${Date.now()}`); } }
    this.clans = new Clans(q || {}); this.fair = new Fair(q || {}); this.fair.rev = Date.now(); /* never a number that a page may still have from before */ this.at = (await fs.stat(this.file + '.old').catch(() => null))?.mtimeMs || 0; this.timer = setInterval(() => { if (this.fair.sweep(Date.now(), fresh)) this.keep().catch(e => this.o.log('realm: ' + e.message)); }, 6e5); this.timer.unref(); return this; }
  /** resolves when everything that is true now is on the disk. Whoever comes while it is being written waits for the next time, all of them together */
  keep() { return new Promise((ok, no) => { this.wait.push([ok, no]); this.write(); }); }
  async write() {
    if (this.busy || !this.wait.length) return; this.busy = true; const W = this.wait; this.wait = []; try { if (Date.now() - this.at > DAY) { await fs.copyFile(this.file, this.file + '.old').catch(() => { }); this.at = Date.now(); } await this.o.accounts.put(this.file, JSON.stringify({ ...this.clans.dump(), ...this.fair.dump() })); W.forEach(w => w[0]()); } catch (e) { W.forEach(w => w[1](e)); }
    this.busy = false; this.write(); }
  async close() { clearInterval(this.timer); await this.keep(); }

  id(by) { if (typeof by !== 'string') return null; let i = this.ids.get(by); if (!i) { if (this.ids.size > 20000) this.ids.clear(); this.ids.set(by, i = idOf(by)); } return i; }
  /** what stands beside the name of somebody with this account */
  badge(by) { const i = by && this.id(by); return i ? this.clans.badge(i) : null; }
  later() { this.lateT ||= setTimeout(() => { this.lateT = 0; this.keep().catch(e => this.o.log('realm: ' + e.message)); }, 30000).unref(); }
  /** GET /api/crest?i=id,id: the pictures, for everybody */
  crests(url) { const L = (new URLSearchParams(url.split('?')[1] || '').get('i') || '').split(',').slice(0, 20).filter(s => TAG.test(s)), o = {}; for (const i of L) { const g = this.clans.all.get(i); if (g) o[i] = { em: g.em, h: mark(g.em), n: g.n }; } return { crests: o }; }
}
