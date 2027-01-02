// Sitting down to rest, and lying where one fell. Whoever sits gets HP and SP back faster; every class has a way of its own to do it (the
// pictures come from tools/wear/rest.h). Whoever loses the last HP stays on the ground, for as long as it takes, until the button says:
// back to the save point. There is only one, by the fountain of the town, from whichever land it is.
//
// How it stands is always read from the player (P.sit, P.hearts), never kept in here: nobody can get stuck between the two.
import { $, el, css, button, num } from './ui.js';
import { sign } from './keys.js';
import { SQUARE } from './places.js';
import { vals } from './ways.js';
import { SELF } from './acts_grow.js';
import { lapse, LAPSE } from './acts.js';

const LANDED = 0.46 /* seconds until the body is on the ground */, ASK = 1 /* and until the button is there: no key that was meant for a blow carries anybody away */, FADE = 0.45;
const CAUSE = { fall: 'ตกจากที่สูง', lava: 'ลาวาร้อนเกินทน', cloud: 'ตกจากสรวงสวรรค์' };
/** the land of the save point (its place there: SQUARE), and what it is called */
const HOME = 'home', NAME = 'ลานน้ำพุ เมืองธารศิลา';

const LOOK = `#fallen{left:50%;bottom:26px;transform:translateX(-50%);box-sizing:border-box;width:min(430px,calc(var(--vw) - 20px));display:none;justify-items:center;gap:3px;padding:11px 18px 13px;border:1px solid var(--line);border-radius:12px;background:rgba(10,17,14,.9);text-align:center;font-size:15.5px;line-height:1.5;text-shadow:none;z-index:4}.play.fallen #fallen{display:grid;pointer-events:auto;animation:fallIn .4s ease-out}
#fallen h2{margin:0;font-size:21px;line-height:1.35;font-weight:600;color:#ffc9b8}#fallen p{margin:0}#fallen .cost{color:#ffb0a2;font-weight:500}#fallen small{font-size:14px;color:rgba(251,243,223,.78)}#fallen button{display:flex;align-items:center;justify-content:center;gap:10px;min-width:232px;height:50px;margin:7px 0 4px;padding:0 20px;border:0;border-radius:25px;background:var(--gold);color:#1c1a10;font-size:19px;font-weight:600;touch-action:manipulation}#fallen .own{background:#fff3cf}#fallen button[hidden],#fallen kbd[hidden]{display:none}#fallen button:hover{filter:brightness(1.1)}#fallen button:disabled{opacity:.6}#fallen kbd{min-width:24px;border-radius:12px;background:#1c1a10;color:#fbf3df;font:600 14px/24px var(--ft);text-align:center}.touch #fallen kbd{display:none}
#fallen.no button{animation:fallNo .42s}@keyframes fallIn{from{opacity:0;transform:translate(-50%,12px)}}@keyframes fallNo{25%{transform:scale(1.06)}50%{transform:none}75%{transform:scale(1.06)}}
.play.lying :is(#act,#uses,#stick,#bL,#bR){visibility:hidden}.play.fallen #hint{bottom:calc(var(--fh,150px) + 38px)}.touch.play.fallen #tasks{visibility:hidden}@media (max-width:1000px) and (min-width:646px){body:not(.touch) #fallen{width:min(430px,calc(48vw/var(--unh,1) - 40px))}}
@media (max-height:460px) and (min-width:520px){#fallen{bottom:8px;grid-template-columns:1fr auto auto;align-content:center;justify-items:start;gap:0 16px;width:max-content;max-width:calc(var(--vw) - 20px);padding:7px 10px 7px 18px;text-align:left}#fallen :is(h2,p){grid-column:1}#fallen h2{font-size:18px}#fallen small{display:none}#fallen .own{grid-column:2}#fallen button{grid-area:1/3/span 3;min-width:0;height:50px;margin:0;align-self:center}.play.fallen #hint{bottom:calc(var(--fh,80px) + 14px)}}`;

export class Rest {
  constructor(h) {
    this.h = h; this.on = this.shown = this.hit = false; this.t = this.ask = this.gone = 0; this.pressed = null; css('rest-css', LOOK);
    this.e = el('section', 'hud'); this.e.id = 'fallen'; this.e.setAttribute('aria-label', 'หมดสติ'); this.why = el('p'); this.where = el('p'); this.cost = el('p', 'cost'); this.b = button('', () => this.back()); this.b.append(el('span', '', 'กลับจุดเซฟ'), el('kbd', '', 'F')); this.own = button('', () => this.self()); this.own.className = 'own'; this.own.append(el('span'), el('kbd')); this.own.hidden = true; this.e.append(el('h2', '', 'คุณหมดสติ'), this.why, this.cost, this.where, this.own, this.b, el('small', '', 'ถ้ายังไม่กด ก็นอนอยู่ตรงนี้ได้เรื่อยๆ')); $('act').after(this.e);
    /* the hints stand above it, whichever way the phone is held */ new ResizeObserver(() => { if (this.shown) document.body.style.setProperty('--fh', this.e.offsetHeight + 'px'); }).observe(this.e); }
  /** while somebody lies there every key comes here */
  get grab() { return this.h.playing && !this.h.P.hearts; }
  /** the auto mode waits for whoever sits, or is about to */
  get still() { return this.h.P.sit || this.ask > 0; }
  press(a) { if (a === 'sit') this.back(); else if (this.h.keyed(a) === 'x12' && this.gift !== null) this.self(); else if (a === 'night' || a === 'auto' || a === 'page' /* the skill that brings him back may lie on another one */) this.h.actions[a](); else if (['bag', 'skill', 'attr', 'log', 'pet', 'cls', 'ride', 'duty', 'party'].includes(a)) this.nudge(); }
  /** no window opens for whoever lies on the ground: that button is what counts now */
  nudge() { if (this.h.P.hearts) return false; const c = this.e.classList; c.remove('no'); void this.e.offsetWidth; c.add('no'); return true; }

  // ---- sitting
  toggle() {
    const { P, hud, mount, input, brain, errands } = this.h; if (!P.hearts || ['climb', 'mantle', 'plunge'].includes(P.state)) return; if (P.sit) { P.rest(false); return; } if (Math.hypot(input.x, input.y) > 0.2) return;
    if (P.state === 'swim' || (mount.on && (P.surface === 'water' || P.wade > 0.25))) return hud.hint('ขึ้นจากน้ำก่อนจึงจะนั่งได้', 3); if (mount.on && P.state !== 'ground') return hud.hint('ลงถึงพื้นก่อนจึงจะนั่งได้', 3);
    if (mount.on) mount.toggle(); brain.lure = errands.going = null; /* a walk to somebody ends here */ this.ask = 2; this.down(0); }
  /** as soon as the feet stand still and the last blow is over */
  down(dt) { const { P, input, hud } = this.h; if (Math.hypot(input.x, input.y) > 0.2) { this.ask = 0; return; } if (P.rest(true)) { this.ask = 0; return; } if ((this.ask -= dt) <= 0) { this.ask = 0; if (P.state === 'ground') hud.hint(P.wade > 0.25 ? 'น้ำลึกเกินกว่าจะนั่ง' : 'ตอนนี้ยังนั่งไม่ได้', 2.5); } }

  // ---- lying
  fall() {
    const h = this.h, { P, F } = h; this.on = true; this.shown = false; this.t = this.ask = this.gone = 0; this.hit = P.downT > 2; /* it lay there already when the game was loaded */ this.lost = h.who === 'me' /* the others only try things out */ && h.T && F.cls.own && !this.hit ? lapse(F.level, F.exp) : 0; if (this.lost && !h.led) F.exp -= this.lost; /* where there is a server it takes it away itself (wild.mjs) */ h.alone(); h.barter.net.unask(); h.hud.hintT = 0; /* what was said to a fighter is over */ h.mount.off(); F.act = F.want = null; F.awake = F.heat = F.hide = 0; F.spin = F.lift = 0; if (F.shield) F.guard(0); h.brain.reset(); document.body.classList.add('lying'); h.note(); }
  open() {
    const { P, F } = this.h, m = P.by; this.shown = true; this.why.textContent = m ? CAUSE[m] || (m.name ? `พ่ายให้${m.name}${F.cls.own ? ` เลเวล ${m.lv}` : ''}` : '') : ''; this.why.hidden = !this.why.textContent; this.cost.textContent = this.lost ? `เสีย EXP ${num(this.lost)}${this.lost === lapse(F.level, Infinity) ? ` (${LAPSE * 100}% ของเลเวลนี้)` : ''}` : ''; this.cost.hidden = !this.lost; this.where.textContent = `จุดเซฟอยู่ที่${NAME}`; this.b.disabled = false; this.label(); document.body.classList.add('fallen'); }
  /** back to the save point */
  back() { const { P, sound, playing, fade } = this.h; if (!playing || P.hearts || !this.shown || this.gone > 0) return; this.gone = FADE; this.b.disabled = true; sound.aura(2); fade(0); }
  /** a priest of the way of blessings calls himself back, once in a while. gift = seconds until he can, null = he cannot at all */
  get gift() { const { T, F } = this.h; return T?.job === 'priest' && F.rank('x12') > 0 && !F.bare ? Math.max(0, Math.ceil(((T.woke || 0) + SELF * 1000 - this.h.world.now()) / 1000)) : null; }
  self() { const { F } = this.h; if (this.h.P.hearts || !this.shown || this.gone > 0 || this.gift !== 0 || !this.h.act('self')) return; this.raise(vals(F.skills.x12, F.rank('x12')).share); }
  label() { const g = this.gift, k = this.h.F.keys?.indexOf('x12') ?? -1; this.own.hidden = g === null; if (g === null) return; this.own.disabled = g > 0; const s = g ? `ชุบตัวเองได้อีกใน ${g > 90 ? Math.ceil(g / 60) + ' นาที' : g + ' วินาที'}` : 'ชุบชีวิตตัวเอง'; if (this.own.firstChild.textContent !== s) this.own.firstChild.textContent = s; this.own.lastChild.textContent = k >= 0 ? sign(String(k + 1)) : ''; this.own.lastChild.hidden = k < 0 || g > 0; }
  /** somebody calls him back to life where he lies. share = of his HP */
  raise(share, by = '') { const { P, F, arena, brain, hud, sound, fade, note } = this.h; if (P.hearts || !this.h.playing) return; if (this.gone > 0) { this.gone = 0; fade(1); } P.hearts = Math.max(0.5, P.max * share); P.safe = 3; P.downT = 0; P.by = null; F.act = null; brain.reset(); this.clear(); arena.dawn(P); sound.level(); hud.hint(by ? `${by} ชุบชีวิตคุณแล้ว` : 'ลุกขึ้นได้อีกครั้ง', 4); note(); }
  wake() {
    const { P, F, brain, cam, vfx, fade, note, land, auto, actions, travel } = this.h; if (auto) actions.auto(); /* in the town there is nothing for it to do */ if (land.id !== HOME) { this.gone = 0; travel(HOME, SQUARE, true); return; }
    const s = P.spawn; P.spawn = SQUARE; P.reset(); P.spawn = s; P.hearts = P.max; P.safe = 3; F.act = null; brain.reset(); cam.snap(P); fade(1); this.clear(); vfx.beam(P.x, P.y, P.z, 0.8, 4, F.aura, 0.7); vfx.ring(P.x, P.y, P.z, 2.4, F.aura, 0.5); note(); }
  clear() { this.on = this.shown = false; this.gone = 0; document.body.classList.remove('lying', 'fallen'); this.e.classList.remove('no'); if (this.e.contains(document.activeElement)) $('view').focus(); }
  leave() { this.clear(); this.ask = 0; this.h.P.sit = false; }

  update(g, dt) {
    const { P, F, fx, sound, hud, key } = this.h;
    if (!P.hearts) {
      if (!this.on) this.fall(); this.t += dt; if (!this.hit && P.downT >= LANDED) { this.hit = true; if (P.state === 'swim') { sound.splash(0.25); fx.splash(P.x, P.level, P.z, 10, 0.8); } else { sound.land(0.45); fx.dust(P.x, P.y, P.z, 9, 1.2); } }
      if (this.shown) this.label(); if (!this.shown && this.t > ASK && (P.downT > LANDED + 0.2 || this.t > 5)) this.open(); if (this.gone > 0 && (this.gone -= dt) <= 0) this.wake(); return; }
    if (this.on) this.clear(); if (this.ask > 0) this.down(dt); if (this.pressed !== P.sit) { this.pressed = P.sit; $('bSit').setAttribute('aria-pressed', P.sit); }
    if (!P.sit && P.hearts < P.max * 0.55 && P.restful && P.idleT > 1.4 && F.calm > 4 && P.regen >= 0 && hud.hintT <= 0) hud.hint(`${key('F', 'แตะปุ่มนั่ง')} นั่งพัก ฟื้น HP กับ SP เร็วขึ้น`, 5, 'rest'); }
}
