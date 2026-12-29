// The music: one piece for every place (tracks.js says which are there, tools/bake_music.py puts them there), one that takes over while a boss
// fights, and a soft change from one to the next. A place whose piece is missing borrows one that fits; where there is none at all, slow plucked
// harmonies are made up here.
import { HAVE } from './tracks.js';

/** place: [what the place is called, whose piece it takes when its own is not there] */
export const TRACKS = {
  title: ['หน้าแรก', 'town'], town: ['ในเมืองแดนผาสายน้ำ', 'field'], field: ['ทุ่งนอกกำแพงเมือง', 'forest'], forest: ['ป่าเห็ดพันปี', 'field'], desert: ['ทะเลทรายสุริยัน', 'field'], snow: ['ยอดเขาหิมะนิรันดร์', 'field'], volcano: ['หุบเขาไฟอเวจี', 'desert'], graveyard: ['สุสานจันทร์ดับ', 'volcano'],
  bamboo: ['ป่าไผ่พยัคฆ์', 'forest'], webs: ['หุบเหวใยราตรี', 'graveyard'], ossuary: ['นครอัฐิ', 'graveyard'], crimson: ['ทะเลทรายโลหิต', 'desert'], pantheon: ['สรวงสวรรค์ล่มสลาย', 'crimson'],
  reef: ['ใต้ทะเลชั้น 1 แนวปะการัง', 'snow'], wreck: ['ใต้ทะเลชั้น 2 สุสานเรือจม', 'reef'], sunken: ['ใต้ทะเลชั้น 3 นครบาดาล', 'reef'], trench: ['ใต้ทะเลชั้น 4 เหวไร้แสง', 'abyss'], abyss: ['ใต้ทะเลชั้น 5 บัลลังก์สมุทร', 'graveyard'], boss: ['ศึกบอส', null] };
const FADE = 2.2, TAIL = 3.2 /* seconds before the end the piece begins again over itself */;
/** the piece for a place, or '' */
export const pieceFor = (id, have = HAVE) => { const seen = new Set(); while (id && !seen.has(id)) { if (have.includes(id)) return id; seen.add(id); id = TRACKS[id]?.[1]; } return ''; };

export class Music {
  constructor(s) { this.s = s; this.want = 'title'; this.id = ''; this.decks = []; this.files = new Map(); this.bossT = 0; this.next = 0; this.bar = 0; this.wait = 0; }
  /** where we are, and whether a boss is at it. It stays with the boss for a while: he may only have stepped behind a rock */
  scene(id, boss, dt) { this.bossT = boss ? 7 : Math.max(0, this.bossT - dt); this.want = this.bossT > 0 && pieceFor('boss') ? 'boss' : id; }
  /** the whole file is fetched and kept: a player that jumps about in a file wants a server that can do that, and not every one can */
  load(id) { let p = this.files.get(id); if (!p) { p = fetch(`./assets/music/${id}.mp3`).then(r => { if (!r.ok) throw new Error(r.status); return r.blob(); }).then(b => URL.createObjectURL(b.type ? b : new Blob([b], { type: 'audio/mpeg' }))); p.catch(() => setTimeout(() => this.files.delete(id), 20000)); this.files.set(id, p); for (const [k, q] of this.files) if (this.files.size > 4 && k !== id && !this.decks.some(d => d.id === k)) { this.files.delete(k); q.then(u => URL.revokeObjectURL(u), () => { }); } } return p; }
  async begin(id) { const s = this.s, d = { id, el: new Audio(), g: null, out: false }; this.decks.push(d); try { d.el.src = await this.load(id); if (d.out) return; d.g = s.c.createGain(); d.g.gain.value = 0; s.c.createMediaElementSource(d.el).connect(d.g).connect(s.tune); await d.el.play(); d.g.gain.setTargetAtTime(d.out ? 0 : 1, s.c.currentTime, FADE / 3); } catch { this.end(d, 0); this.wait = 5; if (this.id === id) this.id = ''; } }
  end(d, t = FADE) { if (d.out && t) return; d.out = true; if (d.g) d.g.gain.setTargetAtTime(0, this.s.c.currentTime, t / 3 || 0.01); setTimeout(() => { d.el.pause(); d.el.removeAttribute('src'); d.g?.disconnect(); this.decks = this.decks.filter(q => q !== d); }, t * 1000 + 200); }
  get still() { const s = this.s; return !s.on || !s.vol.music; }
  /** a page that nobody looks at is silent */
  hush(off) { for (const d of this.decks) if (off) d.el.pause(); else if (!d.out && d.g) d.el.play().catch(() => { }); }
  update(dt) {
    const s = this.s; if (!s.c || s.c.state !== 'running') return; const id = this.still ? '' : pieceFor(this.want); this.wait -= dt; if (id !== this.id && this.wait <= 0) { this.id = id; for (const d of this.decks) this.end(d); if (id) this.begin(id); }
    const d = this.decks.find(q => !q.out && q.id === this.id); if (d && d.g && d.el.duration > 20 && d.el.duration - d.el.currentTime < TAIL) { this.end(d, TAIL); this.begin(d.id); } else if (d && d.el.ended) { d.el.currentTime = 0; d.el.play().catch(() => { }); }
    if (!id && !this.still) this.hum(); }
  /** slow plucked harmony, pentatonic over four chords */
  hum() { const s = this.s, t = s.c.currentTime; if (t < this.next) return; const roots = [0, -5, -3, -7], low = s.root < -3, root = 220 * 2 ** ((roots[(this.bar >> 1) % 4] + s.root) / 12), sc = low ? [0, 3, 7, 10, 12, 15, 17, 19] : [0, 4, 7, 9, 12, 14, 16, 19], beat = 0.46, R = Math.random; s.out = s.tune; if (this.bar % 2 === 0) s.tone(root / 2, root / 2, 3.4, 0.07, 'sine'); for (let i = 0; i < 4; i++) if (R() < 0.72) { const f = root * 2 ** (sc[Math.floor(R() * sc.length)] / 12); s.tone(f, f, 1.9, 0.036, 'triangle', i * beat); s.tone(f * 2, f * 2, 0.9, 0.011, 'sine', i * beat); } s.out = s.fx; this.bar++; this.next = t + beat * 4; }
}
