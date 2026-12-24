import * as THREE from 'three';
import { buildMap, world, heightAt, waterAt, sample, HALF } from './map.js';
import { U, loadTexture, buildDataTextures, SUN, setMood } from './shading.js';
import { buildTerrain, cliffRuns, buildCliffs, buildWater } from './terrain.js';
import { buildProps, features, SOLID, colliders } from './props.js';
import { buildFlora, buildGrass, treeSpots } from './flora.js';
import { Pipeline } from './pipeline.js';
import { Sprite, Ghosts } from './sprite.js';
import { Vfx, AURA } from './vfx.js';
import { Fighter, Arena } from './combat.js';
import { CLASSES } from './classes.js';
import { Mob, Director } from './mobs.js';
import { Nav, Brain } from './auto.js';
import { Overlay } from './overlay.js';
import { Player, indexColliders, groundAt } from './player.js';
import { OrbitCam } from './camera.js';
import { Input } from './input.js';
import { Particles, buildMotes, Gems, buildSky } from './fx.js';
import { Sound } from './audio.js';
import { Hud } from './hud.js';
import { clamp, damp, lerp, smooth } from './util.js';

const $ = id => document.getElementById(id), opt = new URLSearchParams(location.search), mobile = matchMedia('(pointer: coarse)').matches;
const Q = { high: { dpr: 2, msaa: 4, shadow: 4096, grass: 1, reach: 46, taps: 22, motes: 150, sparks: 1300, lights: 8 }, mid: { dpr: 1.5, msaa: 4, shadow: 3072, grass: 0.7, reach: 38, taps: 14, motes: 90, sparks: 800, lights: 6 }, low: { dpr: 1.1, msaa: 0, shadow: 2048, grass: 0.42, reach: 32, taps: 9, motes: 50, sparks: 450, lights: 4 } }[opt.get('q') || (mobile ? 'mid' : 'high')];
const tick = () => new Promise(r => setTimeout(r)); const bar = v => $('go').querySelector('i').style.width = Math.round(v * 100) + '%';
const SPAWN = [-1.6, 6.2];
const CAMPS = [['slime', 3, 0, 3], ['slime', -8, -9, 2], ['shade', 3, -10, 3], ['shade', -29, -3, 3], ['slime', 0, 24, 3], ['shade', -14, 32, 3], ['shade', 30, -4, 2], ['slime', -26, -29, 3], ['shade', -4, -32, 3], ['shade', -34, -48, 3]], BOSS = [1, -4];
// two stand-ins for other players; they take a class you are not playing
const PARTY = [{ name: 'มาลี (จำลอง)', cls: c => c === 'priest' ? 'mage' : 'priest' }, { name: 'ภูผา (จำลอง)', cls: c => c === 'archer' ? 'knight' : 'archer', aura: 'storm', tunic: [0.62, 0.36, 1.35], scarf: [0.25, 0.85, 0.75], hair: [0.32, 0.30, 0.42] }];

async function boot() {
  const canvas = $('view'), renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false, preserveDrawingBuffer: opt.has('test') });
  renderer.autoClear = false; renderer.setClearColor(0, 1); renderer.outputColorSpace = THREE.LinearSRGBColorSpace; Q.shadow = Math.min(Q.shadow, renderer.capabilities.maxTextureSize);
  const A = './assets/'; let done = 0; const names = ['grass', 'dirt', 'rock', 'wood'], jobs = names.flatMap(n => { const c = 't' + n[0].toUpperCase() + n.slice(1); return /* smooth, not nearest: hard texel edges on the ground and the leaves crawl when the lens moves */ [loadTexture(`${A}${n}.webp`, { nearest: false }).then(t => U[c].value = t), loadTexture(`${A}${n}_n.webp`, { srgb: false, nearest: false }).then(t => U[c + 'N'].value = t)]; });
  const tex = {}, meta = {}, sheet = { nearest: false, mips: false, repeat: false }, wait = {}; /** a sheet and its cut list, once */ const need = n => wait[n] ||= Promise.all([loadTexture(A + n + '.png', sheet), fetch(A + n + '.json').then(r => r.json())]).then(([t, m]) => { tex[n] = t; meta[n] = m; }).catch(e => { delete wait[n]; throw e; }); jobs.push(loadTexture(A + 'foliage.png', { nearest: false, repeat: false }).then(t => { U.tLeaf.value = t; t.anisotropy = 1; }), ...['hero', 'slime', 'shade', 'golem', 'priest', 'archer'].map(need), loadTexture(A + 'fx.png', { ...sheet, srgb: false }).then(t => tex.fx = t)); jobs.forEach(j => j.then(() => bar(++done / jobs.length * 0.35)));
  await Promise.all(jobs); await buildMap(async v => { bar(0.35 + v * 0.35); await tick(); }); buildDataTextures(); await tick();
  const scene = new THREE.Scene(); scene.matrixWorldAutoUpdate = true; buildTerrain(scene); buildSky(scene); bar(0.74); await tick(); const runs = features.runs = cliffRuns(); buildWater(scene); buildCliffs(scene, runs, SOLID); bar(0.79); await tick(); buildProps(scene, runs); bar(0.84); await tick(); const flora = buildFlora(scene); bar(0.90); await tick(); const grass = buildGrass(scene, 1); bar(0.95); await tick();
  indexColliders(); const pipe = new Pipeline(renderer, Q), cam = new OrbitCam(), input = new Input(canvas, cam), sound = new Sound(), fx = new Particles(scene), P = new Player(SPAWN); buildMotes(scene, Q.motes);
  const gems = new Gems(scene, pipe.dynScene, features.gems), hud = new Hud(gems); pipe.bakeShadows(scene);
  const hero = new Sprite(tex.hero, meta.hero, scene, pipe.dynScene);
  const vfx = new Vfx(scene, tex.fx, Q), ghosts = new Ghosts(scene), overlay = new Overlay($('over')), nav = new Nav(); vfx.maxL = Q.lights;
  const arena = new Arena({ vfx, ghosts, overlay, sound, cam, hud, fx }), F = arena.hero = new Fighter(arena, P, hero, { aura: 'frost' }), brain = new Brain(F, nav, { gems }); arena.fighters.push(F);
  const director = new Director(arena, k => new Mob(k, arena, tex[k], meta[k], scene, pipe.dynScene), CAMPS, BOSS);
  const party = PARTY.map((o, i) => { const p = new Player([SPAWN[0] + (i ? 1.9 : -1.9), SPAWN[1] + 1.2]), s = new Sprite(tex.hero, meta.hero, scene, pipe.dynScene), f = new Fighter(arena, p, s, { name: o.name, bot: true, power: 0.3 }); const b = new Brain(f, nav, { lead: F }); b.slot = i ? 1.9 : -1.9; f.cd.s3 = 4 + i * 3; f.cd.s2 = 2 + i * 2; return { o, f, b, down: 0 }; });
  /** the companions change with you, so the team is always three different classes */
  const enlist = async () => { const me = F.cls.id, ids = party.map(q => q.o.cls(me)); await Promise.all(ids.map(c => need(CLASSES[c].sheet))); if (me !== F.cls.id) return; party.forEach((q, i) => { const c = CLASSES[ids[i]]; if (q.f.cls === c && q.on) return; q.on = true; q.f.setClass(c.id, c.kit ? undefined : q.o.aura); q.f.sprite.wear(tex[c.sheet], meta[c.sheet]); if (!c.kit) q.f.sprite.dress(q.o); q.f.cd.s2 = 2 + i * 2; q.f.cd.s3 = 4 + i * 3; q.b.reset(); }); };
  /** become another class */
  const become = async id => { const c = CLASSES[id]; if (!c || c === F.cls) return; await need(c.sheet); vfx.later.length = 0; /* blows still on their way belonged to the old class */ F.setClass(id); hero.wear(tex[c.sheet], meta[c.sheet]); brain.reset(); hud.kit(c); mark(); await enlist(); if (playing) { vfx.beam(P.x, P.y, P.z, 0.8, 3, F.aura, 0.6); vfx.ring(P.x, P.y, P.z, 2.4, F.aura, 0.45); sound.aura(1); } };
  await enlist();
  let auto = false, manualT = 0, night = 0, mood = 0, partyOn = true, atkT = 0;

  // ---- resolution
  let scale = 1, W, H; const resize = () => { W = innerWidth; H = innerHeight; const d = Math.min(devicePixelRatio || 1, Q.dpr) * scale; renderer.setPixelRatio(d); renderer.setSize(W, H, false); overlay.resize(W, H); pipe.resize(Math.round(W * d), Math.round(H * d)); cam.resize(W, H); U.uAspect.value = W / H; U.uPView.value.w = H * d; }; addEventListener('resize', resize); resize();

  // ---- interface
  let playing = false, fade = 1, fadeTo = 1, time = 0, hurt = 0, squash = 1; const start = () => { if (playing) return; playing = true; document.body.classList.add('play'); input.enabled = true; sound.start(); canvas.focus(); for (const c of Object.values(CLASSES)) need(c.sheet).catch(() => { }); cam.ty = 0; cam.tp = 0.76; cam.td = 23; hud.hint(input.touch ? 'กดออโต้ให้ตัวละครสู้เอง หรือกดปุ่มใหญ่เพื่อโจมตี' : 'กด G เปิดออโต้ หรือคลิกเพื่อโจมตี ลากเมาส์เพื่อหมุนมุมมอง', 7); };
  $('go').onclick = start;
  // class picker: the same cards on the title screen and in the dialog
  const cards = $('pick'), mark = () => { for (const b of cards.children) b.setAttribute('aria-pressed', b.dataset.c === F.cls.id); const c = F.cls; $('line').textContent = c.line; $('kitN').replaceChildren(...['s1', 's2', 's3', 'ult'].map(k => { const i = document.createElement('i'); i.textContent = c.skills[k].name; return i; })); };
  for (const c of Object.values(CLASSES)) { const b = document.createElement('button'), i = document.createElement('i'), s = document.createElement('span'); b.dataset.c = c.id; b.style.setProperty('--row', c.face); s.textContent = c.name; i.className = 'face'; b.append(i, s); b.onclick = async () => { cards.setAttribute('aria-busy', 'true'); try { await become(c.id); } catch { $('line').textContent = 'โหลดตัวละครไม่สำเร็จ ลองกดอีกครั้ง'; } cards.removeAttribute('aria-busy'); }; cards.append(b); }
  const dlg = $('cls'), whoBox = $('choose'), home = whoBox.parentNode, next = whoBox.nextSibling; const openCls = () => { if (dlg.open) return dlg.close(); if (!playing) return; document.body.classList.remove('menu'); dlg.prepend(whoBox); dlg.showModal(); }; $('who').onclick = $('tCls').onclick = openCls; dlg.querySelector('.close').onclick = () => dlg.close(); dlg.onclick = e => { if (e.target === dlg) dlg.close(); }; dlg.addEventListener('close', () => { home.insertBefore(whoBox, next); canvas.focus(); }); mark(); hud.kit(F.cls);
  $('tCam').onclick = () => cam.reset(); $('tSnd').onclick = () => $('tSnd').lastChild.textContent = sound.toggle() ? 'เปิด' : 'ปิด'; $('tMenu').onclick = () => $('tMenu').setAttribute('aria-expanded', document.body.classList.toggle('menu')); $('tNight').onclick = () => actions.night(); $('tParty').onclick = () => actions.party(); canvas.addEventListener('pointerdown', () => { document.body.classList.remove('menu'); $('tMenu').setAttribute('aria-expanded', false); }); $('tFull').hidden = !document.fullscreenEnabled; $('tFull').onclick = () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.())?.catch?.(() => { }); input.on.map = () => hud.toggleMap(); document.addEventListener('visibilitychange', () => { if (sound.c) document.hidden ? sound.c.suspend() : sound.c.resume(); });
  const hot = window.claude?.hot, saved = hot?.ready ? await Promise.race([new Promise(r => hot.ready(r)), new Promise(r => setTimeout(r, 1200))]) : hot?.data; if (saved?.p) { [P.x, P.y, P.z] = saved.p; for (const i of saved.g || []) { gems.items[i].on = false; gems.items[i].k = 0; } hud.count(); [F.level, F.exp] = saved.l || [1, 0]; if (saved.c) await become(saved.c).catch(() => { }); } hot?.snapshot?.(() => ({ p: [P.x, P.y, P.z], l: [F.level, F.exp], c: F.cls.id, g: gems.items.filter(q => !q.on).map(q => q.i) }));

  const feet = () => sample(world.path, P.x, P.z) > 0.5 || P.y < 0.6 ? 'dirt' : 'grass', kind = () => P.surface === 'land' ? feet() : P.surface;
  const events = { slam: d => { F.slam(d.fell); fx.dust(P.x, P.y, P.z, 16, 1.8); squash = 0.72; }, step: d => { sound.step(kind(), d.run, d.wet); if (d.wet) fx.splash(P.x, P.y + P.wade, P.z, 4, 0.5); else if (d.run) fx.dust(P.x, P.y, P.z, 3, 0.75, kind() === 'grass' ? [0.62, 0.80, 0.36] : undefined); }, jump: () => { sound.jump(); squash = 1.16; if (P.surface) fx.dust(P.x, P.y, P.z, 5, 0.9); }, land: d => { const k = clamp(d.fell / 9); sound.land(k); squash = lerp(0.90, 0.70, k); fx.dust(P.x, P.y, P.z, 5 + k * 12 | 0, 1 + k); cam.shake = Math.max(cam.shake, k * k * 1.6); }, hurt: () => { hurt = 1; sound.hurt(); hud.life(P.hearts); }, heal: () => hud.life(P.hearts), grab: () => { sound.grab(); hud.hint(input.touch ? 'ดันเข้าหาผาเพื่อปีน กดปล่อยเพื่อทิ้งตัว' : 'ดันเข้าหาผาเพื่อปีน กด Space ถีบตัว กด F ปล่อยมือ', 5.5, 'climb'); }, climbstep: d => { sound.climb(d.ladder); if (!d.ladder) fx.add({ x: P.x, y: P.y + 0.6, z: P.z, vy: -0.3, g: 5, life: 0.5, s0: 0.05, s1: 0.03, c: [0.6, 0.52, 0.44] }); }, hop: () => sound.jump(), mantle: () => sound.grab(), splash: d => { const k = clamp(-d.v / 16); sound.splash(k); fx.splash(P.x, P.level, P.z, 10 + k * 26 | 0, 0.8 + k); hud.hint('ว่ายเข้าฝั่ง หรือเกาะหน้าผาแล้วปีนขึ้นได้เลย', 4.5, 'swim'); }, stroke: () => { sound.stroke(); fx.splash(P.x + Math.sin(P.heading) * 0.4, P.level, P.z + Math.cos(P.heading) * 0.4, 3, 0.4); }, leave: () => { sound.splash(0.2); fx.splash(P.x, P.level, P.z, 10, 0.8); }, over: () => { }, faint: () => { fadeTo = 0; P.hold = 1.2; setTimeout(() => { P.reset(); P.hearts = 5; P.safe = 3; F.act = null; brain.reset(); hud.life(5); cam.snap(P); fadeTo = 1; }, 900); } };
  const gotGem = q => { sound.gem(gems.found); fx.spark(q.x, q.y, q.z, 14, [0.55, 1.3, 2.4]); hud.count(); const n = gems.items.length; if (gems.found === n) { hud.hint('ครบแล้ว! เกาะนี้ไม่มีความลับเหลือให้คุณ', 9); sound.chest(); } };

  function heroFrame(P, f0) { // state -> sprite frame
    const AN = f0.sprite.meta.anims;
    const act = f0.frame(AN); if (f0.hurtT > 0 && act < 0) return AN.hurt.start + clamp(Math.floor((0.3 - f0.hurtT) / 0.3 * 4), 0, 3); if (act >= 0 && P.state !== 'climb' && P.state !== 'swim' && P.state !== 'mantle') return act;
    const f = (n, t) => AN[n].start + clamp(Math.floor(t * AN[n].frames), 0, AN[n].frames - 1), loop = n => AN[n].start + Math.floor(P.t * AN[n].fps) % AN[n].frames;
    switch (P.state) { case 'climb': return f('climb', P.phase); case 'mantle': return f('mantle', P.t / 0.5); case 'swim': return f('swim', P.phase);
      case 'air': return P.vy > -3.5 && P.jumped ? f('jump', clamp((8.8 - P.vy) / 12.3) * 0.999) : loop('fall'); }
    if (P.landT > 0 && !(P.moving && P.running)) return f('land', 1 - P.landT / (P.stun > -0.3 && P.landT > 0.3 ? 0.6 : 0.26)); if (P.moving) return f(P.running ? 'run' : 'walk', P.phase); const i = Math.floor(P.idleT * AN.idle.fps), c = i % 12, blink = Math.floor(i / 12) % 3 === 1 && (c === 4 || c === 5); return blink ? AN.blink.start + (AN.blink.frames > 2 ? c : c - 4) : AN.idle.start + c; }

  // ---- fighting
  const face = () => { const m = Math.hypot(input.x, input.y); if (m < 0.2) return null; const sy = Math.sin(cam.yaw), cy = Math.cos(cam.yaw); return [(input.x * cy - input.y * sy) / m, (-input.x * sy - input.y * cy) / m]; };
  const actions = { cls: () => openCls(), auto: () => { auto = !auto; $('bAuto').setAttribute('aria-pressed', auto); brain.reset(); vfx.ring(P.x, P.y, P.z, 3, F.aura, 0.5); sound.aura(auto ? 2 : 0); hud.hint(auto ? 'ออโต้ทำงานอยู่ ขยับเองได้ทุกเมื่อ' : 'ปิดออโต้แล้ว', 3); }, aura: () => { F.setAura(); sound.aura(Object.keys(AURA).indexOf(F.aura.id)); hud.hint(`ออร่า${F.aura.name} ตีซ้ำบนธาตุอื่นเพื่อประสานออร่า`, 3.2); }, night: () => { night = night ? 0 : 1; $('tNight').setAttribute('aria-pressed', !!night); },
    party: () => { partyOn = !partyOn; $('tParty').lastChild.textContent = partyOn ? 'เปิด' : 'ปิด'; arena.fighters.length = 1; for (const { f, b } of party) { f.sprite.visible = partyOn; f.light.k = 0; if (partyOn) { join(f, b); arena.fighters.push(f); } } for (const m of arena.mobs) if (m.target?.bot && !partyOn) m.target = null; } };
  const join = (f, b) => { const p = f.P, [x, z] = director.spot(P.x, P.z, 2.6); p.reset(); p.x = x; p.z = z; p.y = p.peak = p.groundY = groundAt(x, z, P.y + 0.6).h; p.hearts = 5; p.safe = 2; f.act = null; b.reset(); vfx.beam(x, p.y, z, 0.8, 4, f.aura, 0.8); vfx.ring(x, p.y, z, 2, f.aura, 0.5); vfx.circle(x, p.y, z, 1.4, f.aura, 1.1); };
  for (const { f } of party) arena.fighters.push(f);
  function bounce() { for (const m of arena.mobs) { if (m.kind !== 'slime' || !m.alive) continue; const dx = P.x - m.x, dz = P.z - m.z, d = Math.hypot(dx, dz); if (P.state === 'air' && d < 0.75 && P.vy < -1 && P.y > m.y + 0.12 && P.y < m.y + 1) { P.vy = 10.5; P.jumped = true; P.peak = P.y; m.kick = 0.35; m.stun = 0.4; sound.boing(); vfx.burst(m.x, m.y + 0.4, m.z, AURA.heal, 12, 4); hud.hint(input.touch ? 'เด้ง! กดโจมตีกลางอากาศเพื่อดิ่งลงพื้น' : 'เด้ง! กดโจมตีกลางอากาศเพื่อดิ่งลงพื้น', 3.5, 'slime'); } } }
  function updateParty(g, dt) { if (!partyOn) return; for (const q of party) { const { f, b } = q, p = f.P; if (!p.hearts) { q.down += dt; f.sprite.u.uSolve.value = clamp(q.down); if (q.down > 5) { q.down = 0; f.sprite.u.uSolve.value = 0; join(f, b); } } else { if (q.down) { q.down = 0; f.sprite.u.uSolve.value = 0; b.reset(); } p.update(g, b.update(g), 0); if (Math.hypot(p.x - P.x, p.z - P.z) + Math.abs(p.y - P.y) > 30 && P.state === 'ground') join(f, b); }
      for (const [k, d] of p.ev.splice(0)) if (k === 'slam') f.slam(d.fell); const s = f.sprite; s.pos.set(p.x, p.y + f.lift, p.z); s.u.uFlash.value.w = f.hurtT > 0.15 ? 0.6 : 0; s.show(heroFrame(p, f), p.heading + f.spin, cam.yaw); } }
  function updateChest(dt) { const c = features.chest; if (!c.open && Math.hypot(P.x - c.x, P.z - c.z) < 1.35 && P.state === 'ground') { c.open = true; sound.chest(); fx.spark(c.x, c.y + 0.7, c.z, 30, [2.2, 1.6, 0.5]); P.hearts = 5; hud.life(5); let n = 0; for (const q of gems.items) if (q.on && n < 3 && Math.hypot(q.x - c.x, q.z - c.z) > 12) { q.on = false; n++; } hud.count(); hud.hint(`เปิดหีบสมบัติ ได้คริสตัล ${n} ชิ้น`, 5); } c.lid.rotation.x = damp(c.lid.rotation.x, c.open ? -1.9 : 0, 6, dt); }

  const fr = new THREE.Frustum(), vp = new THREE.Matrix4(), v3 = new THREE.Vector3(); let grassD = Q.grass, frames = 0, acc = 0, slowT = 0, cuts = 0, fps0 = 0, settled = false;
  function step(dt) {
    time += dt; U.uTime.value = time; input.poll(dt); if (!playing) { cam.ty = Math.sin(time * 0.10) * 0.5 + 0.25; cam.tp = 0.60; cam.td = 27; }
    // time bends: a strike bites for a few frames, a clean dodge slows the world
    let g = dt; if (arena.stop > 0) { arena.stop -= dt; g = dt * 0.05; } else if (arena.slow > 0) { arena.slow -= dt; g = dt * 0.35; }
    const hand = Math.hypot(input.x, input.y) > 0.2 || input.jumpPressed || input.atkHeld; if (hand || input.act.some(a => F.skills[a] || a === 'atk')) manualT = 0.7; else manualT -= dt;
    for (const a of input.act) if (actions[a]) actions[a](); else if (P.state === 'climb' && a !== 'dash') continue; else F.press(a, face()); if (input.atkHeld && (atkT -= dt) < 0) { atkT = 0.09; F.press('atk', face()); }
    const byAuto = playing && auto && manualT <= 0; if (byAuto) P.update(g, brain.update(g), 0); else P.update(g, input, cam.yaw); input.clear(); for (const [k, d] of P.ev.splice(0)) events[k]?.(d); document.body.classList.toggle('climbing', P.state === 'climb');
    if (dlg.open) P.safe = Math.max(P.safe, 0.6); if (playing) { updateParty(g, dt); bounce(); director.update(g); arena.update(g); } else for (const { f } of party) f.sprite.visible = false; ghosts.update(g);
    arena.dim = Math.max(0, arena.dim - dt); arena.focus = Math.max(0, arena.focus - dt); cam.closeTo = arena.focus > 0 ? 0.76 : 1; const m0 = mood; mood = damp(mood, Math.max(night, arena.dim > 0 ? 0.8 : 0), arena.dim > 0 ? 7 : 2.2, dt); if (Math.abs(mood - m0) > 1e-4) setMood(mood);
    updateChest(dt); gems.update(time, dt, P, gotGem); fx.update(dt); cam.update(dt, P); squash = damp(squash, 1, 12, dt); hurt = damp(hurt, 0, 3, dt); fade = damp(fade, fadeTo, 7, dt);
    hero.pos.set(P.x, P.y + F.lift, P.z); hero.u.uSquash.value.set(1 / Math.sqrt(squash), squash); hero.u.uFlash.value.w = hurt > 0.5 ? 0.7 : 0; hero.show(heroFrame(P, F), P.heading + F.spin, cam.yaw); vfx.update(g, cam.cam, P); U.uPlayer.value.copy(hero.pos);
    const f = world.falls[0], fd = Math.min(...world.falls.map(q => Math.hypot(q.x - P.x, (q.y - P.y) * 0.7, q.z - P.z))); sound.ambient(dt, smooth(30, 3, fd), waterAt(P.x, P.z) > -9 ? 1 : smooth(9, 2, Math.abs(P.x - 17)) * 0.5, clamp((P.y - 4) / 10)); if (playing) { hud.update(dt, P, cam.yaw); hud.fight(F, arena, F.skills); } }
  function draw() {
    const C = cam.cam; vp.multiplyMatrices(C.projectionMatrix, C.matrixWorldInverse); fr.setFromProjectionMatrix(vp); flora.update(fr, P, Q.reach + 30 * cam.dist / 28); grass.update(cam.t, grassD, Q.reach * Math.max(1, cam.dist / 26));
    v3.set(P.x, P.y + 0.85, P.z).applyMatrix4(C.matrixWorldInverse); const dep = -v3.z; v3.applyMatrix4(C.projectionMatrix); const asp = U.uAspect.value; U.uPView.value.x = (v3.x * 0.5 + 0.5) * asp; U.uPView.value.y = v3.y * 0.5 + 0.5; U.uPView.value.z = dep; U.uSee.value = cam.see * Math.min(1.5, 28 / dep); U.uCamDist.value = cam.D;
    v3.copy(SUN).applyQuaternion(C.quaternion.clone().invert()); pipe.mFinal.uniforms.uSunUv.value.set(0.5 + v3.x * 0.75, 0.62 + v3.y * 0.45); pipe.mFinal.uniforms.uFade.value = fade; pipe.mFinal.uniforms.uHurt.value = hurt; pipe.mFinal.uniforms.uFlash.value = vfx.flash; pipe.mFinal.uniforms.uFlashCol.value.set(...vfx.flashCol); pipe.render(scene, C, dep, cam.D); }
  // Drop resolution and grass while frames are late. If three cuts bring nothing, the display itself is capped (battery saver runs at 30 Hz): go back to full quality.
  function adapt(fps) { if (settled || fps > 44 || scale <= 0.55) { slowT = 0; return; } if (++slowT < 2) return; slowT = 0; if (!cuts) fps0 = fps; if (++cuts > 3 && fps < fps0 * 1.12) { scale = 1; grassD = Q.grass; settled = true; } else { scale = Math.max(0.55, scale * 0.85); grassD = Math.max(0.3, grassD * 0.85); } resize(); }
  function loop(now) { requestAnimationFrame(loop); /* first, so that one bad frame cannot stop the game */ const raw = Math.max(0.001, (now - last) / 1000), dt = Math.min(0.05, raw); /* the first frame can be stamped before boot finished */ last = now; step(dt); draw(); if (playing) overlay.draw(dt, cam.cam, arena, partyOn ? party : []); if (raw < 1) { frames++; acc += raw; } if (acc > 1.5) { adapt(frames / acc); frames = acc = 0; } }
  cam.snap(P); bar(1); $('go').disabled = false; $('go').querySelector('span').textContent = 'เริ่มเล่น'; let last = performance.now();
  window.__game = { P, cam, input, step, draw, start, gems, U, renderer, features, treeSpots, colliders, grass, heightAt, waterAt, groundAt, Q, pipe, hud, world, scene, F, arena, vfx, brain, nav, party, director, overlay, actions, become, CLASSES, step1: dt => { step(dt); overlay.draw(dt, cam.cam, arena, partyOn ? party : []); }, isAuto: () => auto, setFade: v => fade = fadeTo = v };
  if (!opt.has('test')) requestAnimationFrame(loop); else document.title = 'ready';
}
boot().catch(e => { console.error(e); const f = $('fatal'); f.style.display = 'grid'; f.textContent = 'เปิดเกมไม่ได้: เบราว์เซอร์นี้อาจไม่รองรับ WebGL 2 (' + (e?.message || e) + ')'; });
