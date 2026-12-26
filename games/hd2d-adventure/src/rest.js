// Sitting down to rest, and lying where one fell. Whoever sits gets HP and SP back faster; every class has a way of its own to do it (the
// pictures come from tools/wear/rest.h). Whoever loses the last HP stays on the ground, for as long as it takes, until the button says:
// back to the save point, which is the nearest crystal.
//
// How it stands is always read from the player (P.sit, P.hearts), never kept in here: nobody can get stuck between the two.
import { $, el, css, button, num } from './ui.js';
import { features } from './props.js';

const LANDED = 0.46 /* seconds until the body is on the ground */, ASK = 1 /* and until the button is there: no key that was meant for a blow carries anybody away */, FADE = 0.45;
const CAUSE = { fall: 'ตกจากที่สูง', lava: 'ลาวาร้อนเกินทน' };
/** the save point for whoever falls at x, z */
export const haven = (x, z) => features.warps.reduce((a, b) => Math.hypot(b.to[0] - x, b.to[1] - z) < Math.hypot(a.to[0] - x, a.to[1] - z) ? b : a);

const LOOK = `#fallen{left:50%;bottom:26px;transform:translateX(-50%);box-sizing:border-box;width:min(430px,calc(100vw - 20px));display:none;justify-items:center;gap:3px;padding:11px 18px 13px;border:1px solid var(--line);border-radius:12px;background:rgba(10,17,14,.9);text-align:center;font-size:15.5px;line-height:1.5;text-shadow:none;z-index:4}.play.fallen #fallen{display:grid;pointer-events:auto;animation:fallIn .4s ease-out}
#fallen h2{margin:0;font-size:21px;line-height:1.35;font-weight:600;color:#ffc9b8}#fallen p{margin:0}#fallen small{font-size:14px;color:rgba(251,243,223,.78)}#fallen button{display:flex;align-items:center;justify-content:center;gap:10px;min-width:232px;height:50px;margin:7px 0 4px;padding:0 20px;border:0;border-radius:25px;background:var(--gold);color:#1c1a10;font-size:19px;font-weight:600;touch-action:manipulation}#fallen button:hover{filter:brightness(1.1)}#fallen button:disabled{opacity:.6}#fallen kbd{min-width:24px;border-radius:12px;background:#1c1a10;color:#fbf3df;font:600 14px/24px var(--ft);text-align:center}.touch #fallen kbd{display:none}
#fallen.no button{animation:fallNo .42s}@keyframes fallIn{from{opacity:0;transform:translate(-50%,12px)}}@keyframes fallNo{25%{transform:scale(1.06)}50%{transform:none}75%{transform:scale(1.06)}}
.play.lying :is(#act,#uses,#stick,#bL,#bR){visibility:hidden}.play.fallen #hint{bottom:calc(var(--fh,150px) + 38px)}.touch.play.fallen #tasks{visibility:hidden}@media (max-width:1000px) and (min-width:646px){body:not(.touch) #fallen{width:min(430px,calc(48vw - 40px))}}
@media (max-height:460px) and (min-width:520px){#fallen{bottom:8px;grid-template-columns:1fr auto;align-content:center;justify-items:start;gap:0 16px;width:max-content;max-width:calc(100vw - 20px);padding:7px 10px 7px 18px;text-align:left}#fallen :is(h2,p){grid-column:1}#fallen h2{font-size:18px}#fallen small{display:none}#fallen button{grid-area:1/2/span 3;min-width:0;height:50px;margin:0;align-self:center}.play.fallen #hint{bottom:calc(var(--fh,80px) + 14px)}}`;

export class Rest {
  constructor(h) {
    this.h = h; this.on = this.shown = this.hit = false; this.t = this.ask = this.gone = 0; this.pressed = null; css('rest-css', LOOK);
    this.e = el('section', 'hud'); this.e.id = 'fallen'; this.e.setAttribute('aria-label', 'หมดสติ'); this.why = el('p'); this.where = el('p'); this.b = button('', () => this.back()); this.b.append(el('span', '', 'กลับจุดเซฟ'), el('kbd', '', 'F')); this.e.append(el('h2', '', 'คุณหมดสติ'), this.why, this.where, this.b, el('small', '', 'ถ้ายังไม่กด ก็นอนอยู่ตรงนี้ได้เรื่อยๆ')); $('act').after(this.e);
    /* the hints stand above it, whichever way the phone is held */ new ResizeObserver(() => { if (this.shown) document.body.style.setProperty('--fh', this.e.offsetHeight + 'px'); }).observe(this.e); }
  /** while somebody lies there every key comes here */
  get grab() { return this.h.playing && !this.h.P.hearts; }
  /** the auto mode waits for whoever sits, or is about to */
  get still() { return this.h.P.sit || this.ask > 0; }
  press(a) { if (a === 'sit') this.back(); else if (a === 'night' || a === 'auto' || (a === 'party' && !this.h.T)) this.h.actions[a](); else if (['bag', 'skill', 'attr', 'log', 'pet', 'cls', 'ride', 'duty', 'party'].includes(a)) this.nudge(); }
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
    const h = this.h, { P, F } = h; this.on = true; this.shown = false; this.t = this.ask = this.gone = 0; this.hit = P.downT > 2; /* it lay there already when the game was loaded */ h.alone(); h.barter.net.unask(); h.hud.hintT = 0; /* what was said to a fighter is over */ h.mount.off(); F.act = F.want = null; F.awake = F.heat = F.hide = 0; F.spin = F.lift = 0; if (F.shield) F.guard(0); h.brain.reset(); document.body.classList.add('lying'); h.note(); }
  open() {
    const { P, F } = this.h, w = haven(P.x, P.z), m = P.by, d = Math.hypot(w.to[0] - P.x, w.to[1] - P.z); this.shown = true; this.why.textContent = m ? CAUSE[m] || (m.name ? `พ่ายให้${m.name}${F.cls.own ? ` เลเวล ${m.lv}` : ''}` : '') : ''; this.why.hidden = !this.why.textContent; this.where.textContent = `จุดเซฟใกล้ที่สุดคือ${w.name} ห่าง ${num(d)}\u00a0เมตร`; this.b.disabled = false; document.body.classList.add('fallen'); }
  /** back to the save point */
  back() { const { P, sound, playing, fade } = this.h; if (!playing || P.hearts || !this.shown || this.gone > 0) return; this.gone = FADE; this.b.disabled = true; sound.aura(2); fade(0); }
  wake() {
    const { P, F, brain, cam, vfx, fade, note } = this.h, w = haven(P.x, P.z); P.spawn = w.to; P.reset(); P.hearts = P.max; P.safe = 3; F.act = null; brain.reset(); cam.snap(P); fade(1); this.clear(); vfx.beam(P.x, P.y, P.z, 0.8, 4, F.aura, 0.7); vfx.ring(P.x, P.y, P.z, 2.4, F.aura, 0.5); note(); }
  clear() { this.on = this.shown = false; this.gone = 0; document.body.classList.remove('lying', 'fallen'); this.e.classList.remove('no'); if (this.e.contains(document.activeElement)) $('view').focus(); }
  leave() { this.clear(); this.ask = 0; this.h.P.sit = false; }

  update(g, dt) {
    const { P, F, fx, sound, hud, key } = this.h;
    if (!P.hearts) {
      if (!this.on) this.fall(); this.t += dt; if (!this.hit && P.downT >= LANDED) { this.hit = true; if (P.state === 'swim') { sound.splash(0.25); fx.splash(P.x, P.level, P.z, 10, 0.8); } else { sound.land(0.45); fx.dust(P.x, P.y, P.z, 9, 1.2); } }
      if (!this.shown && this.t > ASK && (P.downT > LANDED + 0.2 || this.t > 5)) this.open(); if (this.gone > 0 && (this.gone -= dt) <= 0) this.wake(); return; }
    if (this.on) this.clear(); if (this.ask > 0) this.down(dt); if (this.pressed !== P.sit) { this.pressed = P.sit; $('bSit').setAttribute('aria-pressed', P.sit); }
    if (!P.sit && P.hearts < P.max * 0.55 && P.restful && P.idleT > 1.4 && F.calm > 4 && P.regen >= 0 && hud.hintT <= 0) hud.hint(`${key('F', 'แตะปุ่มนั่ง')} นั่งพัก ฟื้น HP กับ SP เร็วขึ้น`, 5, 'rest'); }
}
