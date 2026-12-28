// The shield of a God (god.js): the button, its clock, and what everybody near sees of it. The others hear of it like of any other blow ("do" in online.js), and
// each page puts the blessing on its own hero: the page counts what a foe does to him, so there is nothing for the server to say.
import { AEGIS, SHIELD, FEED, aegis } from './god.js';
import { isJob } from './jobs.js';
import { AURA } from './kinds.js';

const $ = id => document.getElementById(id), R = Math.random, pose = job => job === 'archer' ? 'skyward' : 'raise';
export class Aegis {
  constructor(h) { this.h = h; this.cool = 0; this.last = new Map(); this.memo = ''; this.poll = 0; }
  get can() { const { T, who } = this.h; return who === 'me' && !!T?.god && isJob(T.job); }
  enter() { this.last.clear(); }
  leave() { }
  /** the button. quiet = the auto mode asks */
  press(quiet = false) {
    const h = this.h, { P, F, T } = h, no = s => { if (!quiet) h.hud.hint(s, 2.6); return false; }; if (!this.can || !P.hearts) return false; const Q = SHIELD[T.job];
    if (this.cool > 0) return no(`${Q.name} พร้อมใน ${Math.ceil(this.cool)} วินาที`); if ((P.state !== 'ground' && P.state !== 'air') || P.stun > 0 || F.busy) return no('ใช้ได้ตอนยืนอยู่บนพื้น');
    if (F.steed?.on) F.steed.off(); if (P.sit) P.rest(false); this.cool = AEGIS.cd; F.start('god', pose(T.job), 0.6, 0.35, [], { hold: 0.2 }); h.arena.acted?.(F, 'god');
    for (const f of h.arena.mates(P.x, P.z, AEGIS.r)) this.give(f, T.job, f === F); if (Q.sp) F.refund(F.spMax * Q.sp); this.show(P); h.overlay.text(P.x, P.y + 2.5, P.z, Q.name, '#ffe9a8', 1.1); return true; }
  give(f, job, mine) { const h = this.h, q = SHIELD[job], b = aegis(job, mine), was = f.has?.('aegis'); if (!b) return; if (was?.mine && !mine ? was.left = Math.max(was.left, b.t) /* his own is the better one: that of another only makes it last */ : f.boon(b)) { this.dome(f.P); if (q.heal && f.P.hearts) h.arena.mend(f, f.P.max * q.heal); } }
  /** a thin skin of light on whoever is in it, and one glow on the ground: nobody is hidden by it */
  dome(P) { const V = this.h.vfx; V.ring(P.x, P.y, P.z, 1.4, AURA.gold, 0.4, 0.8); V.motes(P.x, P.y, P.z, 0.5, AURA.gold, 8, 2.4); }
  show(P) { const h = this.h, V = h.vfx, au = AURA.gold; V.ring(P.x, P.y, P.z, AEGIS.r, au, 0.7, 0.8); V.circle(P.x, P.y, P.z, 2.4, au, 2.2, 0.8); V.beam(P.x, P.y, P.z, 0.7, 5, au, 0.7); V.light(P.x, P.y + 1.4, P.z, 7, au.c, 1.6, 1.1); h.sound.ward(); }
  /** another God near by has called his. Whoever stands in it has it too, friend or stranger, also if this page does not draw that God (crowd.js draws only the nearest) */
  heard(peer) {
    const h = this.h, o = h.crowd?.men.get(peer), who = h.crowd?.folk.get(peer), t = performance.now() / 1000 /* the clock on the wall: that of the game stands still at every blow */; if (!o?.steps.length || !who?.look?.god || !isJob(who.job) || t < (this.last.get(peer) ?? -1)) return; if (this.last.size > 200) this.last.clear(); this.last.set(peer, t + AEGIS.cd / 2);
    const { P, F } = h, [, x, y, z] = o.steps.at(-1); if (o.shown) { o.f?.start?.('god', pose(who.job), 0.6, 0.35, []); this.show(o.P); h.overlay.text(o.P.x, o.P.y + 2.5, o.P.z, SHIELD[who.job].name, '#ffe9a8', 0.9); }
    if (h.playing && P.hearts && Math.hypot(P.x - x, P.z - z) <= AEGIS.r + 1 && Math.abs(P.y - y) < 4) this.give(F, who.job, false); }
  /** the hero has fallen: who feeds on that. With a server it is the server that knows (wild.mjs) */
  fell() { const h = this.h, { P } = h, t = h.arena.time; for (const m of h.arena.mobs) { if (!m.alive || !m.K?.god || Math.hypot(m.x - P.x, m.z - P.z) > FEED.r) continue; const V = h.vfx; for (let i = 0; i < 10; i++) V.after(i * 0.06, () => { const u = i / 9; V.motes(P.x + (m.x - P.x) * u, P.y + 0.6 + u, P.z + (m.z - P.z) * u, 0.25, AURA.shadow, 3, 1.4); }); h.overlay.text(m.x, m.y + m.tall * 2.3, m.z, 'กลืนวิญญาณ', '#ee84e4', 1); if (!h.led && !m.puppet && t > (this.fedT ?? -1)) { this.fedT = t + FEED.wait; m.hp = Math.min(m.max, m.hp + m.max * FEED.part); } } }
  /** the auto mode: when a great foe is about to strike, or the life runs low beside one */
  need() { const h = this.h, { P, arena: A } = h; if (!A.mobs.some(m => m.great && m.alive && Math.hypot(m.x - P.x, m.z - P.z) < 16)) return false; if (A.bane > A.time) return A.bane - A.time < 0.8; /* what nobody can step out of */ return P.hearts < P.max * 0.5 || A.warns.some(w => w.t > 0 && w.t < 0.9 && !w.lane && Math.hypot(w.x - P.x, w.z - P.z) < w.r + 0.3); }
  update(g) {
    this.cool = Math.max(0, this.cool - g); const h = this.h, can = this.can, up = h.P.hearts > 0; if (h.T && this.up && !up) this.fell(); this.up = up; if (can && h.auto && !h.hand && this.cool <= 0 && (this.poll -= g) < 0) { this.poll = 0.15; if (h.duty.may('god') && this.need()) this.press(true); }
    for (const f of h.arena.fighters) if (f.has?.('aegis') && f.P.hearts && R() < g * 7) h.vfx.motes(f.P.x, f.P.y, f.P.z, 0.55, AURA.gold, 1, 1.8);
    const v = can ? Math.ceil(this.cool / AEGIS.cd * 40) / 40 : -1, sig = `${v}${can && h.T.job}`; if (sig === this.memo) return; this.memo = sig; const b = $('bGod'); b.hidden = !can; document.body.classList.toggle('god', can); if (!can) return; b.style.setProperty('--cd', v); b.classList.toggle('cool', v > 0); const s = `สกิล God ${SHIELD[h.T.job].name}`; b.setAttribute('aria-label', s); b.title = s; }
}
/** what is written about it, in the window of the skills and in the book */
export const about = job => { const q = SHIELD[job]; return `กันดาเมจ ${Math.round((q.off || AEGIS.off) * 100)}% นาน ${AEGIS.t} วินาที คนที่อยู่ในระยะ ${AEGIS.r} เมตรกันได้ ${Math.round(AEGIS.off * 100)}% ด้วย ${q.say} ใช้ได้ทุก ${AEGIS.cd} วินาที`; };
export const SIGN = '<ellipse cx="12" cy="3.700" rx="4.600" ry="1.600"/><path d="M12 7.500l6.500 2.200v4.600c0 3.600-2.800 6-6.500 7.200-3.700-1.200-6.500-3.600-6.500-7.200V9.700zM12 10.500v7.500M9 13.500h6"/>';
