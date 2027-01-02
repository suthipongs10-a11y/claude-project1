// The great fights: who did how much, across all pages that take part in them, and the moment afterwards: MVP in big letters over the head of
// the best, the list of what everybody did, and his share of the spoils for each. The rules are in deeds.js.
//
// Every page fights with its own copy of a boss. So that several people really fight one and the same, those who stand by tell each other twice a
// second what they have done so far (word 'bf', page to page, sums and never steps: one that got lost does no harm), and each takes from its own
// copy what the others took. When it falls on one page it falls on all. Each page then works out the same list and hands its own player his share.
import { BLESS, blessing } from './ways.js';
import { lift } from './tonic.js';
import { tutor } from './welcome.js';
import { Deeds, LEAST, LEARN, MORE, fair, present } from './deeds.js';
import { SHARE } from './social.js';
import { KINDS, lifeOf } from './beasts.js';
import { AURA } from './vfx.js';
import { item, label } from './items.js';
import { clamp, TAU, FONT } from './util.js';
import { el } from './ui.js';

const FW = 172, FH = 104, LETTER = [36, 40], AT = [33, 68, 103], TOP = 36, MID = 84 /* the ribbon with the name */, LIFE = 5.2, HEAR = 48 /* metres: who stands farther away does not belong to it */, WAIT = 1.1 /* seconds for the last sums of the others */, R = Math.random;
const DEEDS = ['dmg', 'heal', 'guard'], PAPER = ['#ff4f8b', '#ffb02e', '#3fb6ff', '#8dff7a', '#fff3b0', '#c58bff'], own = (o, k) => Object.prototype.hasOwnProperty.call(o, k), num = (v, a, b) => typeof v === 'number' && Number.isFinite(v) ? clamp(v, a, b) : 0, word = () => R().toString(36).slice(2, 8).padEnd(6, '0'), sec = () => performance.now() / 1000 /* the clock on the wall: the time of the game stands still while nobody looks at the page */, dec = v => Math.round(v * 1e4);
const pic = Object.assign(new Image(), { src: './assets/mvp.png' });
/** falls, and springs up twice */
const bounce = u => u >= 1 ? 0 : u < 0.5 ? 1 - (u / 0.5) ** 2 : u < 0.8 ? 0.16 * (1 - ((u - 0.65) / 0.15) ** 2) : 0.05 * (1 - ((u - 0.9) / 0.1) ** 2);

export class Mvp {
  constructor(h) {
    Object.assign(this, { h, shows: [], ended: [], past: new Map(), by: new Map() /* since when somebody is close */, byT: 0, rowsT: 0, seenAt: new Map(), well: 6, wellT: 0, sendT: 0 }); const A = h.arena, css = document.createElement('style'); css.textContent = CSS; document.head.append(css); this.box = el('div'); this.box.id = 'deeds'; this.box.setAttribute('role', 'status'); this.box.className = 'hud'; document.getElementById('top').after(this.box); this.skills = document.getElementById('skill'); this.bar = document.getElementById('boss'); this.holdT = this.lateT = 0;
    A.deed = (m, f, v, k = 'dmg') => { if (h.led) { if (m.row && k !== 'dmg') h.wild.deed(m, f, k, v); return; } /* the server keeps the book */ if (v > 0) this.mine(m, f)[k] += k === 'dmg' ? v / lifeOf(m.K, m.lv) : v; };
    A.cared = (by, v) => { if (h.led) return h.wild?.cared(by, v); for (const m of this.fights()) if (Math.hypot(m.x - by.P.x, m.z - by.P.z) < 34) this.mine(m, by).heal += v; };
    A.worthy = (m, mine) => {
      if (mine && m.deeds && !m.deeds.peers.size && !m.deeds.rows.has('me')) this.mine(m, A.hero).dmg = 1e-6; /* alone with made-up friends: what they win is mine, as ever */
      const r = m.deeds?.rows.get('me'); if (!r && mine && m.deeds) return Math.min(1, this.pals(m.deeds.list) * 2); if (!r || (!mine && !m.deeds.peers.size)) return 0; const L = m.deeds.list, q = L.find(q => q.me), low = m.deeds.peers.size && h.people?.soc.beside.length ? SHARE : 0; /* a friend of the party who tried is not paid less than one who only stood by */ return !q ? 0 : L.filter(q => !q.bot).length < 2 ? (q.part ? 1 : low) : Math.max(low, Math.min(1, q.pts / L.reduce((s, q) => s + (q.bot ? 0 : q.pts), 0) / LEAST)); };
    A.fallen = (m, f, mine, exp) => this.fallen(m, mine, exp); A.reach = (...q) => this.reach(...q); A.hail = (...q) => this.hail(...q); A.risen = share => h.rest.raise(share);
    const net = h.crowd?.net; net?.on('to', q => { if (q.k === 'bf') this.hear(q.peer, q.d); else if (q.k === 'bh') this.healed(q.peer, q.d); }); }

  // ---- who does what
  /** the book of a fight: opened with the first blow */
  book(m) { if (!m.deeds) m.deeds = Object.assign(new Deeds(), { id: word(), own: word(), lv: m.lv, ids: new Set(), peers: new Map(), t0: sec() }); m.deeds.ids.add(m.deeds.id); return m.deeds; }
  /** the line of somebody who fights on this page: me (with my companion animal), or one of the made-up friends */
  mine(m, f) { const D = this.book(m), q = f.master || f, A = this.h.arena; if (q === A.hero) return D.rows.get('me') || D.row('me', { me: true, name: this.h.T?.name || 'คุณ', lv: q.lv, peer: this.h.crowd?.net?.peer || null }); const id = 'b' + A.fighters.indexOf(q); return D.rows.get(id) || D.row(id, { bot: true, name: q.name || 'เพื่อน', lv: q.lv }); }
  /** the great ones somebody is fighting */
  fights() { return this.h.arena.mobs.filter(m => m.great && m.alive && m.deeds); }
  /** the others close by who could belong to it: those who fight first, then the nearest */
  near(D) { const C = this.h.crowd; return !C?.net || C.net.state === 'none' ? [] : [...C.men.values()].filter(o => o.steps.length && o.near < HEAR).sort((a, b) => D.peers.has(b.peer) - D.peers.has(a.peer) || a.near - b.near).map(o => o.peer); }

  // ---- from page to page
  /** g = somebody here is at it right now, h = what is left of its life, f = it fell */
  tell(m, over = 0) {
    const h = this.h, D = m.deeds, r = D.rows.get('me'), L = this.near(D), t = sec(); let c = 0; for (const [id, q] of D.rows) if (id[0] === 'b') c += q.dmg; if (r) { const s = { own: D.own, t, who: h.T?.name, s: DEEDS.map(k => r[k]) }; for (const i of D.ids) this.past.set(i, s); }
    const s = DEEDS.map((k, i) => dec((r?.[k] || 0) - (D.base?.[i] || 0))), sig = s.join() + dec(c), d = { b: m.kind, i: D.id, n: D.own, w: s /* not 's': that is what a server takes for spoken words */, c: dec(c), ...(D.base ? { a: D.base.map(dec) /* what I did before I was away: counted by whoever knows it, and by nobody if I know it no more */ } : {}), ...(D.ids.size > 1 ? { j: [...D.ids].filter(i => i !== D.id).slice(-4) /* its other names */ } : {}), p: h.arena.fighters.length, t: Math.round((t - D.t0) * 10) / 10, x: Math.round(m.x * 10) / 10, z: Math.round(m.z * 10) / 10, h: Math.round(m.hp / m.max * 1000), ...(m.target ? { g: 1 } : {}), ...(over ? { f: 1 } : {}) };
    if (!L.length || !(r || c) || (!over && sig === D.sig && (t - D.toldT < 2 || !(m.target || m.held > h.arena.time)))) return d; D.sig = sig; D.toldT = t; if (!over) this.turn(D, L); for (let i = 0; i < (over ? L.length : 1); i += 8) h.crowd.net.to(L.slice(i, i + 8), 'bf', d); return d; }
  /** one word goes to eight at the most: with more of them about, to all in turn */
  turn(D, L) { if (L.length > 8) { const at = D.turn = ((D.turn ?? -8) + 8) % L.length; L.push(...L.splice(0, at)); } return L; }
  hear(peer, d) {
    const h = this.h, A = h.arena, t = sec(); if (h.led || !d || typeof d !== 'object' || !h.playing || h.moving /* who lies on the ground still hears it: he had his part in it */ || h.who !== 'me' || !h.T) return; const b = d.b, K = typeof b === 'string' && own(KINDS, b) ? KINDS[b] : null, id = typeof d.i === 'string' && /^[a-z0-9]{6}$/.test(d.i) ? d.i : null; if (!K || !(K.boss || K.mini) || !id || !Array.isArray(d.w)) return; const names = Array.isArray(d.j) ? d.j.slice(0, 4).filter(i => typeof i === 'string' && /^[a-z0-9]{6}$/.test(i)) : [];
    const man = h.crowd.men.get(peer), x = num(d.x, -2000, 2000), z = num(d.z, -2000, 2000); let m = A.mobs.find(m => m.kind === b && m.great && m.alive); const Q = this.ended.find(q => q.D.ids.has(id)) || (m ? null : this.ended.find(q => q.kind === b && t - q.at < 8 && Math.hypot(q.x - x, q.z - z) < 40)); /* somebody whose first blow came when it had just fallen */
    if (Q) { /* that one is over. Whoever has not heard so is told again */ Q.D.ids.add(id); if (Q.open) this.count(Q.D, peer, d, null); else if (!d.f && Q.last && t - (Q.saidT || 0) > 2) { Q.saidT = t; h.crowd.net.to([peer], 'bf', Q.last); } return; }
    if (!man?.steps.length || man.near > HEAR + 12 || Math.hypot(man.P.x - x, man.P.z - z) > 60 || (!m?.deeds && !d.g && !d.f)) return;
    m ||= d.f ? null : h.director.adopt(b, x, z); if (!m) return; if (!m.deeds && !m.target && Math.hypot(m.x - x, m.z - z) > 9 && Math.hypot(h.P.x - x, h.P.z - z) < 60 && h.director.far(b, x, z) < 42 && m.stands(x, z, m.floor(x, z))) { /* mine still stands at another place */ m.x = m.hx = m.wx = x; m.z = m.hz = m.wz = z; m.y = m.floor(x, z); h.director.house(b, x, z); A.vfx.beam(x, m.y, z, 0.8, 3, AURA.foe, 0.5); }
    const D = this.book(m), late = !D.rows.has('me') && !D.peers.has(peer); D.ids.add(id); if (D.ids.size < 12) for (const i of names) D.ids.add(i); if (id < D.id) D.id = id; this.again(D, m); this.count(D, peer, d, m); if (late) { /* I come in the middle: what it has got back counts, and so does what somebody did who has gone again */ const hp = Math.max(1, m.max * num(d.h, 0, 1000) / 1000), p = D.peers.get(peer); if (hp > m.hp || (p && t - p.t0 > 4)) m.hp = hp; } m.seen = 4; if (d.g || d.f) m.held = A.time + 4; if (peer < (h.crowd.net.peer || '~')) m.tug = { x, z, t: A.time + 1.6, peer }; if (d.f && m.hp < m.max * 0.4) this.fall(m); }
  /** I was in this fight before (lay on the ground, went away, came back): what I did then still counts. The others have it already, so only the new part is told */
  again(D, m) { if (D.base) return; for (const id of D.ids) { const q = this.past.get(id); if (!q || q.own === D.own || q.who !== this.h.T?.name) continue; if (sec() - q.t > 600) { this.past.delete(id); continue; } const r = D.rows.get('me') || D.row('me', { me: true, name: this.h.T?.name || 'คุณ', lv: this.h.F.lv, peer: this.h.crowd.net.peer || null }); D.base = q.s; DEEDS.forEach((k, i) => r[k] += q.s[i]); m.hp = Math.max(1, m.hp - q.s[0] * lifeOf(m.K, m.lv)); return; } }
  /** what another page says about its own fighters. New is only what goes beyond the last time, never more than somebody can really do, and never more than what is left of it here */
  count(D, peer, d, m) {
    const h = this.h, now = sec(), no = typeof d.n === 'string' ? d.n.slice(0, 8) : '', n = Math.round(num(d.p, 1, 4)) || 1, one = m ? lifeOf(m.K, m.lv) : 1; let p = D.peers.get(peer); if (!p) { if (D.peers.size > 20) return; D.peers.set(peer, p = { no, t0: now - Math.min(num(d.t, 0, 150), (D.rows.has('me') && now - D.t0 > 3) || (m && this.by.get(peer) < now - 6 && m.by && m.by < now - 6) ? 3 /* had he been at it for long, I would have heard of him: I fight here, or he and it have both been close to me all the time */ : 150), n: 0, old: [0, 0, 0, 0], was: [0, 0, 0, 0], s: [0, 0, 0, 0], late: 0.3 }); } p.at = now;
    if (p.no !== no) { /* he begins to count anew */ p.no = no; p.old = p.was.map((v, i) => v + p.s[i]); p.s = [0, 0, 0, 0]; } const a0 = i => i > 2 ? p.old[i] : num(d.a?.[i], 0, 1e6) / 1e4; p.was = p.old.map((v, i) => Math.min(v, a0(i))); /* the same as he counts himself. What I never heard of comes on top, below */ p.n = n; if (m) this.grow(m);
    const w = h.crowd.folk.get(peer), t = now - p.t0, up = 1 + Math.max(0, (w?.lv || 1) - (D.lv || 1)) / 4 /* far above it: a few blows are enough */, most = [fair(t, up), Math.min(20, t / 5 + 1), Math.min(20, t / 3 + 1), fair(t, (n - 1) * up)]; let v = 0, left = m ? m.hp / one : p.late * up; [...d.w.slice(0, 3), n > 1 ? d.c : 0].forEach((q, i) => { const blow = i % 3 === 0, a = Math.min(num(q, 0, 1e6) / 1e4 + a0(i) - p.was[i], most[i] - p.was[i], blow ? p.s[i] + left : 1e9); if (a > p.s[i]) { if (blow) { v += a - p.s[i]; left -= a - p.s[i]; } p.s[i] = a; } }); if (!m) p.late = left / up;
    const name = w?.name || 'นักเดินทาง', S = p.was.map((q, i) => q + p.s[i]); Object.assign(D.row('p' + peer, { name, peer, lv: w?.lv || 1 }), { dmg: S[0], heal: S[1], guard: S[2] }); if (S[3] > 0) D.row('c' + peer, { name: `ผู้ช่วยของ ${name}`, bot: true }).dmg = S[3];
    if (m && v > 0) { m.hp = Math.max(1, m.hp - v * one); if (m.hp <= 1) m.lowT ??= h.arena.time; } }
  /** a foe has as much more life as there are fighters, on all pages the same: those here if one of them struck, and of the others who did so within the last seconds */
  grow(m) {
    if (!this.h.T) return; /* on trial a foe keeps the life it came with */ const D = m.deeds, t = sec(); let n = [...D.rows.keys()].some(k => k === 'me' || k[0] === 'b') ? this.h.arena.fighters.length : 0; for (const p of D.peers.values()) if (t - p.at <= 10) n += p.n; const max = lifeOf(m.K, m.lv) * (1 + (n - 1) * (m.K.more || (m.mini ? 0.3 : MORE))), d = max - m.max; if (!n || Math.abs(d) < 1) return;
    if (d > 0) { m.hp += D.off && Math.abs(D.off[0] + d) < 1 ? D.off[1] : d; D.off = null; } else { const hp = m.hp * max / m.max; D.off = [d, m.hp - hp]; /* should they come back */ m.hp = hp; } m.max = max; }
  /** it fell on another page: here, too */
  fall(m) { if (m.alive) { m.hp = 0; m.lowT = undefined; this.h.arena.kill(m, this.h.F, {}); } }

  // ---- the end of a fight
  /** alone everything is handed over at once, as ever. With others about, the last sums are awaited for a moment */
  fallen(m, mine, exp) {
    const D = this.book(m), q = { D, T: this.h.T, land: this.h.land, kind: m.kind, name: m.name, boss: m.boss, mini: m.mini, great: true, lv: m.lv, x: m.x, y: m.y, z: m.z, size: m.size, tall: m.tall, exp, mine, minion: m.minion, K: m.K, m, open: D.peers.size > 0, t: WAIT, sayT: 0.3, at: sec() }; m.lowT = undefined; q.last = this.tell(m, 1); m.deeds = null; this.ended = this.ended.filter(e => q.at - e.at < 400).slice(-20); this.ended.push(q); if (!q.open) this.finish(q); }
  finish(q) {
    q.open = false; const h = this.h, A = h.arena, t = sec(); for (const r of q.D.rows.values()) if (r.id[0] === 'p' && q.at - (q.D.peers.get(r.peer)?.at ?? -99) > 8) r.bot = true; /* gone before it fell (not: before I looked at the page again): his part stays in the list, but the places are for those who are here */ const L = q.D.list, me = L.find(r => r.me), pals = !me && q.mine ? this.pals(L) : 0, top = L.find(r => r.mvp), men = L.filter(r => !r.bot), many = men.length > 1; let more = 0; if (h.T !== q.T || h.land !== q.land) return;
    if (me && (q.mine || many)) { const best = me.mvp && q.boss; if (me.part > 0) A.loot?.(q, me.part, best); A.felled?.(q); /* for an errand every helping hand counts */ if (best) more = q.exp * LEARN * (1 + lift(h.T, 'exp') + tutor(h.T, h.F.level)); } else if (pals) { A.loot?.(q, pals, false); A.felled?.(q); } if (!h.T) return; /* somebody on trial wins nothing, and nobody is there to draw it */
    if (top && q.boss) { if (top.me) { if (q.mine || many) { this.show(h.P, top.name, true); h.crowd?.net?.act('mvp'); h.crowd?.herald?.cry('mvp', q.kind); } } else { const o = h.crowd.men.get(top.peer); if (o) this.crown(top.peer, o, top.name); } }
    else if (top && many) { const P = top.me ? h.P : h.crowd.men.get(top.peer)?.P; if (P) { h.overlay.text(P.x, P.y + 2.4, P.z, 'ผลงานอันดับ 1', '#ffd76a', 1.15); h.vfx.motes(P.x, P.y, P.z, 0.6, AURA.gold, 14, 2.4); } }
    if (more) { h.exp(more); if (q.kind) h.power?.earned({ v: more, kind: q.kind, x: q.x, z: q.z, n: 0 }); } /* after the letters: a new level waits behind them, and does not wipe out the word of the victory */ if (L.length > 1 && (me || L.some(r => r.id[0] === 'b'))) this.list(q, L, me); }
  /** the same moment when the server kept the book: L = his list, the best first, q = the foe that fell */
  over(q, L) {
    const h = this.h, me = L.find(r => r.me), top = L.find(r => r.mvp), many = L.filter(r => !r.bot).length > 1; this.ended = this.ended.filter(e => sec() - e.at < 400).slice(-20); this.ended.push({ ...q, D: { ids: new Set(), rows: new Map() }, open: false, at: sec() });
    if (top && q.boss) { if (top.me) this.show(h.P, top.name, true); else { const o = h.crowd.men.get(top.peer); if (o) this.crown(top.peer, o, top.name); } }
    else if (top && many) { const P = top.me ? h.P : h.crowd.men.get(top.peer)?.P; if (P) { h.overlay.text(P.x, P.y + 2.4, P.z, 'ผลงานอันดับ 1', '#ffd76a', 1.15); h.vfx.motes(P.x, P.y, P.z, 0.6, AURA.gold, 14, 2.4); } }
    if (L.length > 1 && me) this.list(q, L, me); }
  /** somebody else struck once, too, but my made-up friends did the work and I none of it: what they win stays mine, as if they were one fighter. 0 = nothing */
  pals(L) { const sum = Q => Q.reduce((s, r) => s + r.pts, 0), v = sum(L.filter(r => r.id[0] === 'b')), men = L.filter(r => !r.bot), all = v + sum(men); return !v || v / all < LEAST ? 0 : men.every(r => r.pts <= v) ? 1 : 0.6 * clamp(v / all * (men.length + 1) * 2, 0.2, 1); }
  /** before anybody leaves: what is still open is handed out now */
  settle() { for (const q of this.ended) if (q.open) this.finish(q); }
  /** the list: the best four, and me if I am further down */
  list(q, L, me) {
    const b = this.box, all = L.filter(r => !r.bot).length > 1; b.replaceChildren(el('b', '', `ผลงานล้ม${q.name}`)); const S = L.slice(0, 4); if (me && !S.includes(me)) S.push(me);
    for (const r of S) { const e = el('div', r.me ? 'me' : ''), i = el('i'); i.style.width = Math.max(2, Math.round(r.share * 100)) + '%'; e.append(i, el('u', r.mvp ? 'top' : '', r.bot ? '' : r.mvp && q.boss ? 'MVP' : `${r.rank}`), el('span', '', r.name), el('em', '', `${Math.round(r.share * 100)}%`)); b.append(e); }
    if (all && me) b.append(el('p', '', me.mvp ? 'คุณได้ของดรอปเต็มส่วน' : me.part > 0 ? `คุณได้ของดรอป ${Math.round(me.part * 100)}% ของอันดับ 1` : 'ช่วยน้อยเกินไป รอบนี้ยังไม่ได้ของดรอป')); const tight = this.tight; this.rowsT = tight ? 5.5 : 7.5; this.holdT = tight && !this.shows.length ? 1.5 : 0; this.lateT = 0; this.table(); }
  /** no room for the list and for what is called out at the same time */
  get tight() { return this.h.input.touch || !!this.skills?.classList.contains('on'); }
  /** a phone has no room for both, nor has a screen on which the window of the skills has just sprung open: there the list waits until the letters are gone, or until the victory is told, and on a phone also until no other great one is fought. What is called out waits for letters and list */
  table() { const tight = this.tight; this.late = this.holdT > 0 || (tight && this.shows.length > 0) || (this.h.input.touch && !!this.bar?.classList.contains('on')); const list = this.rowsT > 0 && !this.late; this.box.classList.toggle('on', list); this.h.overlay.lauded = this.shows.map(q => q.P); const on = (list && tight) || this.shows.some(q => q.me || q.o?.shown), L = document.body.classList; if (on !== L.contains('crowned')) { L.toggle('crowned', on); on ? this.h.hud.hush() : this.h.hud.freed(); } }

  // ---- healing across the pages
  /** a priest's circle reaches the friends of the party who play on other pages. n = hearts, ward = blows held off, more = { b: [blessing, rank], one: only whoever is hurt most } */
  reach(f, x, z, r, n, ward = 0, more = null) {
    const h = this.h, S = h.people?.soc; if (f !== h.F || !S?.party || h.who !== 'me') return; const L = [], { one, ...rest } = more || {}; let v = 0, men = S.men; if (one) { const hp = m => { const o = m.peer && h.crowd.men.get(m.peer); return o?.steps.length && o.hp > 0 && Math.hypot(o.P.x - x, o.P.z - z) <= r ? o.hp : 9; }; men = [...men].sort((a, b) => hp(a) - hp(b)).slice(0, 1); } for (const m of men) { const o = m.peer && h.crowd.men.get(m.peer); if (!o?.steps.length || !(o.hp > 0) || Math.hypot(o.P.x - x, o.P.z - z) > r || Math.abs(o.P.y - h.P.y) > 3) continue; L.push(m.peer); const g = Math.min(1 - o.hp, n / 5); if (g > 0.01) v += g; const V = h.vfx; V.motes(o.P.x, o.P.y, o.P.z, 0.5, n ? AURA.heal : more ? AURA.gold : AURA.holy, 8, 2); }
    if (!L.length) return; h.crowd.net.to(L, 'bh', { v: n, w: ward, ...rest }); if (v) h.arena.cared(f, v); }
  /** friends of the party who lie on the ground near by are called back: the nearest one, or all. Returns how many heard it */
  hail(f, share, r, all) {
    const h = this.h, S = h.people?.soc; if (f !== h.F || !S?.party || h.who !== 'me') return 0; const L = []; for (const m of S.men) { const o = m.peer && h.crowd.men.get(m.peer); if (o?.steps.length && !(o.hp > 0)) { const d = Math.hypot(o.P.x - f.P.x, o.P.z - f.P.z); if (d < r) L.push([d, m.peer, o]); } }
    L.sort((a, b) => a[0] - b[0]); if (!all) L.length = Math.min(L.length, 1); if (!L.length) return 0; h.crowd.net.to(L.map(q => q[1]), 'bh', { v: 0, w: 0, u: Math.round(share * 100) / 100 }); for (const [, , o] of L) h.arena.dawn(o.P); h.arena.cared(f, share * L.length); return L.length; }
  /** is one of the party down near by: for the auto mode */
  get downed() { const h = this.h, S = h.people?.soc; return !!S?.party && h.who === 'me' && S.men.some(m => { const o = m.peer && h.crowd.men.get(m.peer); return o?.steps.length && !(o.hp > 0) && Math.hypot(o.P.x - h.P.x, o.P.z - h.P.z) < 12; }); }
  /** the friend of the party near by who is hurt most, if he has less than that share of his life left: { P, d, hp } or null. For the auto mode, too */
  ailing(r, k) { const h = this.h, S = h.people?.soc; let w = null; if (S?.party && h.who === 'me') for (const m of S.men) { const o = m.peer && h.crowd.men.get(m.peer); if (!o?.steps.length || !(o.hp > 0 && o.hp < k) || Math.abs(o.P.y - h.P.y) > 3) continue; const d = Math.hypot(o.P.x - h.P.x, o.P.z - h.P.z); if (d <= r && (!w || o.hp < w.hp)) w = { P: o.P, d, hp: o.hp }; } return w; }
  healed(peer, d) { const h = this.h, S = h.people?.soc, w = S?.party && S.men.find(m => m.peer === peer), t = h.arena.time; if (!w || !h.playing || !d || typeof d !== 'object') return; const o = h.crowd.men.get(peer); if (!o?.steps.length || o.near > 26) return; const who = h.crowd.folk.get(peer), last = this.boonT ||= new Map(), soon = (k, s) => { const q = peer + k; if (t < (last.get(q) ?? -1)) return true; if (last.size > 200) last.clear(); last.set(q, t + s); return false; };
    if (d.u !== undefined && who?.job === 'priest' && who.adv && !h.P.hearts && !soon('u', 5)) h.rest.raise(num(d.u, 0.2, 1), who.name); if (!h.P.hearts) return;
    if (Array.isArray(d.b) && typeof d.b[0] === 'string' && Object.hasOwn(BLESS, d.b[0]) && who?.adv && who.job === BLESS[d.b[0]][0] && !soon(d.b[0], d.b[0] === 'vow' || d.b[0] === 'miracle' ? 50 : 5)) { const b = blessing(d.b[0], num(d.b[1], 1, 10)); if (b) { if (d.b[0] === 'miracle') { h.P.safe = Math.max(h.P.safe, b.t); h.arena.mend(h.F, 5); } else h.F.favour(b); h.vfx.motes(h.P.x, h.P.y, h.P.z, 0.5, AURA.gold, 12, 2.4); h.vfx.ring(h.P.x, h.P.y, h.P.z, 1.5, AURA.gold, 0.4); h.overlay.text(h.P.x, h.P.y + 2.4, h.P.z, b.name, b.css, 1); } }
    this.well = Math.min(6, this.well + (t - this.wellT) * 0.8); this.wellT = t; const n = Math.min(num(d.v, 0, 5), this.well), g = Math.round(num(d.w, 0, 3)); if (n > 0) { this.well -= n; h.arena.mend(h.F, n); h.arena.plight?.wash(); } if (g && t > (this.wardT || 0)) { this.wardT = t + 6; h.F.guard(g, 8); } }

  // ---- the moment
  /** somebody else is the best: his own page says so, or my own list */
  crown(peer, o = this.h.crowd.men.get(peer), name = o?.who?.name) {
    const h = this.h, t = sec(); if (!o?.shown || !h.playing || t - (this.seenAt.get(peer) ?? -99) < 25 || t - (this.crownT ?? -99) < 6 || !(h.arena.mobs.some(m => m.boss && m.alive && m.deeds) || this.ended.some(q => q.boss && t - q.at < 10)) /* no victory without a fight */) return;
    const p = h.overlay.at(h.cam.cam, o.P.x, o.P.y + 1.9, o.P.z); if (!p || p[0] < 0 || p[0] > h.overlay.w || p[1] < 0 || p[1] > h.overlay.h) return; if (this.seenAt.size > 200) this.seenAt.clear(); this.seenAt.set(peer, t); this.crownT = t; this.show(o.P, name || 'นักเดินทาง', false, o); }
  show(P, name, me, o = null) { const { vfx: V, sound: S } = this.h; this.shows = this.shows.filter(q => q.P !== P).slice(-2); this.shows.push({ P, o, name, me, t: 0, bits: Array.from({ length: 34 }, (_, i) => { const a = -Math.PI / 2 + (R() - 0.5) * 2.6, v = 90 + R() * 130; return { x: 0, y: 0, vx: Math.cos(a) * v * 1.1, vy: Math.sin(a) * v, w: 2 + (R() < 0.4), h: 1 + (R() < 0.6), c: PAPER[i % 6], p: R() * TAU }; }), hit: 0 }); this.table(); if (me) S.mvp?.(); else S.win(); V.ring(P.x, P.y, P.z, 3.4, AURA.gold, 0.6); V.beam(P.x, P.y, P.z, 0.9, 5, AURA.gold, 0.8); V.motes(P.x, P.y, P.z, 0.8, AURA.gold, 22, 3); V.light(P.x, P.y + 1.6, P.z, 7, AURA.gold.c, 1.5, 1.6); }

  leave() { this.settle(); for (const [id, q] of this.past) if (sec() - q.t > 600) this.past.delete(id); /* what I did stays known for a while: the others fight on, and I may come back */ this.shows.length = 0; this.rowsT = this.holdT = 0; this.say = null; this.h.hud.calm(); this.table(); }
  update(g, dt) {
    const h = this.h, A = h.arena; for (const q of this.ended) if (q.open) { if ((q.t -= dt) <= 0) this.finish(q); else if ((q.sayT -= dt) < 0) { q.sayT = 0.3; /* once more, in case it got lost: the last sums decide who was the best */ const L = this.turn(q.D, this.near(q.D)); if (L.length) h.crowd.net.to(L.slice(0, 8), 'bf', q.last); } } if (this.rowsT > 0) { this.holdT -= dt; if (!this.late) this.rowsT -= dt; else if ((this.lateT += dt) > 14) { /* too late for the whole list */ this.rowsT = 0; const p = this.box.querySelector('p'); if (p) h.hud.hint(p.textContent, 4); } this.table(); } else if (this.shows.length) this.table(); for (const q of this.shows) { q.t += dt; if (q.me && q.t > 1 && q.t < 3.8 && R() < g * 9) h.vfx.motes(q.P.x, q.P.y, q.P.z, 0.9, AURA.gold, 1, 2.6); } if (this.shows.length && this.shows[0].t > LIFE) { const q = this.shows.shift(); this.table(); if (q.me && this.say) { h.hud.hint(this.say, 6); this.say = null; } }
    if ((this.byT -= dt) < 0 && h.crowd) { this.byT = 0.5; const t = sec(); for (const o of h.crowd.men.values()) if (!o.steps.length || o.near > HEAR - 4) this.by.delete(o.peer); else if (!this.by.has(o.peer)) this.by.set(o.peer, t); if (this.by.size > 300) this.by.clear(); for (const m of A.mobs) if (m.great) m.by = !m.alive || Math.hypot(m.x - h.P.x, m.z - h.P.z) > HEAR - 4 ? 0 : m.by || t; }
    const L = this.fights(); if (!L.length) return; for (const m of L) { this.grow(m); if (m.hp > 1) m.lowT = undefined; else if (m.lowT !== undefined && A.time - m.lowT > 2.5) { this.fall(m); continue; } /* the page that struck the last blow is silent */ const q = m.tug; if (q && q.t > A.time && !m.under && m.birth <= 0) { const dx = q.x - m.x, dz = q.z - m.z, d = Math.hypot(dx, dz), calm = !m.sk && !m.air && m.stun <= 0; if (d > (calm ? 1 : 2.4)) m.walk(dx / d, dz / d, calm ? Math.min(2.8, d) : Math.min(7, d * 1.2), g); } }
    if (h.who === 'me' && (this.sendT -= dt) < 0) { this.sendT = 0.45; for (const m of L) if (m.alive) this.tell(m); } }

  /** pixel by pixel: everything is put together at the size of the picture and laid on the screen in whole multiples */
  draw(o, cam) {
    if (!this.shows.length || !pic.naturalWidth) return; const c = this.cv ||= Object.assign(document.createElement('canvas'), { width: FW, height: FH }), b = c.getContext('2d'), g = o.g;
    for (const q of this.shows) {
      const p = o.at(cam, q.P.x, q.P.y + (q.P.ride || q.o?.ridden ? 2.9 : 1.9), q.P.z); if (!p || (q.o && (!q.o.shown || p[0] < 0 || p[0] > o.w || p[1] < 0 || p[1] > o.h))) continue; const D = o.d, k = Math.max(D > 1.4 ? 2 : 1, Math.round(o.u * (q.me ? 1.7 : 1.15) * D)), t = q.t, out = clamp((LIFE - t) / 0.35), W = FW * k, H = FH * k, X = Math.round(clamp(p[0] * D, W / 2 + 4, Math.max(W / 2 + 4, o.w * D - W / 2 - 4)) - W / 2), Y = Math.round(clamp(p[1] * D - H, 6 * D, Math.max(6 * D, o.h * D - H))); b.imageSmoothingEnabled = false; b.clearRect(0, 0, FW, FH);
      const open = Math.round(FW / 2 * (1 - (1 - clamp(t / 0.3)) ** 3)); b.save(); b.beginPath(); b.rect(FW / 2 - open, 0, open * 2, FH); b.clip(); b.drawImage(pic, 0, 0, FW, FH, 0, 0, FW, FH); b.restore();
      for (let i = 0; i < 3; i++) { const u = (t - 0.26 - i * 0.17) / 0.46; if (u <= 0) continue; if (u >= 0.5 && q.hit <= i) { q.hit = i + 1; if (q.me) this.h.sound.hit(1); } const y = TOP - Math.round(bounce(u) * 62) - (u > 1.4 ? Math.max(0, Math.round(Math.sin(t * 5 - i * 0.8) * 2.4 - 1)) : 0); b.drawImage(pic, i * 38, FH, ...LETTER, AT[i], y, ...LETTER); }
      const s = ((t - 1.15) % 1.7) / 0.5; if (t > 1.15 && s < 1) { b.globalCompositeOperation = 'source-atop'; b.fillStyle = 'rgba(255,255,255,.55)'; const x = Math.round(s * (FW + 60)) - 40; for (let y = 0; y < FH; y += 2) b.fillRect(x + Math.round((FH - y) * 0.3), y, y % 4 ? 9 : 7, 2); b.globalCompositeOperation = 'source-over'; }
      if (t < 0.36) { b.globalCompositeOperation = 'source-atop'; b.fillStyle = `rgba(255,255,255,${(0.9 * (1 - t / 0.36)).toFixed(2)})`; b.fillRect(0, 0, FW, FH); b.globalCompositeOperation = 'source-over'; }
      g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.imageSmoothingEnabled = false; g.globalAlpha = out; g.drawImage(c, X, Y, W, H);
      const tb = t - 0.3; if (tb > 0 && tb < 2.6) for (const e of q.bits) { const w = 40 * tb * tb, x = X + W / 2 + Math.round((e.vx * tb * 0.8 + Math.sin(t * 6 + e.p) * 4)) * k, y = Y + 40 * k + Math.round(e.vy * tb * 0.8 + w * 1.4) * k; g.globalAlpha = out * clamp((2.6 - tb) * 2); g.fillStyle = e.c; g.fillRect(x, y, e.w * k, Math.max(1, Math.round(e.h * Math.abs(Math.cos(t * 9 + e.p)) + 0.3)) * k); }
      const n = clamp((t - 0.75) / 0.25); if (n) { g.globalAlpha = out * n; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; let f = Math.round(11 * k); const most = 78 * k; g.font = `600 ${f}px ${FONT}`; const w = g.measureText(q.name).width; if (w > most) { f = Math.max(Math.round(10 * D), Math.floor(f * most / w)); g.font = `600 ${f}px ${FONT}`; } g.lineWidth = Math.max(2, k * 1.6); g.strokeStyle = 'rgba(70,6,22,.95)'; g.strokeText(q.name, X + W / 2, Y + MID * k, most); g.fillStyle = '#fff6d8'; g.fillText(q.name, X + W / 2, Y + MID * k, most); }
      g.restore(); o.dirty = true; } }
}
/** what the MVP of a boss finds besides: [[key, n], ...], and how that is said */
export const gift = (lv, L = present(lv)) => { return { L, say: `ของขวัญ MVP: ${L.map(([id, n]) => (item(id) ? label(id) : id) + (n > 1 ? ` x${n}` : '')).join(' ')}` }; };

const CSS = `
#deeds{display:none;right:16px;top:76px;width:264px;padding:6px 10px 8px;border-radius:9px;background:rgba(12,14,18,.82);box-shadow:inset 0 0 0 1px rgba(255,215,106,.4);font-size:14px;line-height:1.35;text-align:left;pointer-events:none}
#deeds.on{display:block}#deeds>b{display:block;text-align:center;font-weight:600;color:#ffe2a0;margin-bottom:3px}
#deeds div{position:relative;display:flex;align-items:center;gap:7px;height:23px;padding:0 6px;margin-top:2px;background:rgba(255,255,255,.05);border-radius:4px;overflow:hidden}
#deeds div i{position:absolute;left:0;top:0;bottom:0;background:rgba(255,176,46,.28)}#deeds div.me i{background:rgba(255,200,70,.5)}#deeds div>:not(i){position:relative}
#deeds u{min-width:15px;text-align:center;text-decoration:none;font-weight:600;color:#cfd6d0}#deeds u.top{color:#ffd76a}#deeds span{flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#deeds em{font-style:normal;color:#fbf3df}#deeds div.me span{font-weight:600;color:#fff6d8}
#deeds p{margin:4px 0 0;text-align:center;font-size:13px;color:#ffe2a0}
.touch #deeds{right:auto;left:50%;top:12px;transform:translateX(-50%);width:204px}.touch:has(#boss.on) #deeds{top:66px}.touch:has(#deeds.on) #combo,.touch.crowned #combo{visibility:hidden}
.touch #deeds div:nth-of-type(n+4):not(.me){display:none}.touch:has(#deeds.on) #chat:not(.on) ol{visibility:hidden}
body:not(.touch):has(#skill.on) #deeds{right:calc(448px*var(--zw,1)/var(--zh,1))}
@media (orientation:landscape){.touch:has(#deeds.on) :is(#tasks,#gems){visibility:hidden}.touch #deeds{width:clamp(150px,calc(var(--vw) - 640px),264px)}.touch #deeds p{font-size:12px;white-space:nowrap}}
@media (orientation:portrait){.touch #deeds{left:auto;right:14px;transform:none;top:calc(var(--tb,168px) + 6px);width:min(264px,calc(var(--vw) - 144px))}.touch:has(#boss.on) #deeds{top:calc(max(var(--bp),var(--tb,168px)) + 52px)}}
@media (orientation:portrait) and (max-width:380px){.touch #deeds div:nth-of-type(n+3):not(.me){display:none}.touch #deeds p{font-size:12px;white-space:nowrap}}`;
