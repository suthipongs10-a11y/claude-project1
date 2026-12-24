import * as THREE from 'three';
import { buildMap, world, heightAt, waterAt, sample, HALF } from './map.js';
import { U, loadTexture, buildDataTextures, SUN } from './shading.js';
import { buildTerrain, cliffRuns, buildCliffs, buildWater } from './terrain.js';
import { buildProps, features, SOLID, colliders } from './props.js';
import { buildFlora, buildGrass, treeSpots } from './flora.js';
import { Pipeline } from './pipeline.js';
import { Sprite } from './sprite.js';
import { Player, indexColliders, groundAt } from './player.js';
import { OrbitCam } from './camera.js';
import { Input } from './input.js';
import { Particles, buildMotes, Gems, buildSky } from './fx.js';
import { Sound } from './audio.js';
import { Hud } from './hud.js';
import { clamp, damp, lerp, smooth, rng, angDiff, TAU } from './util.js';

const $ = id => document.getElementById(id), opt = new URLSearchParams(location.search), mobile = matchMedia('(pointer: coarse)').matches;
const Q = { high: { dpr: 2, msaa: 4, shadow: 4096, grass: 1, reach: 46, taps: 22, motes: 150 }, mid: { dpr: 1.5, msaa: 4, shadow: 3072, grass: 0.7, reach: 38, taps: 14, motes: 90 }, low: { dpr: 1.1, msaa: 0, shadow: 2048, grass: 0.42, reach: 32, taps: 9, motes: 50 } }[opt.get('q') || (mobile ? 'mid' : 'high')];
const tick = () => new Promise(r => setTimeout(r)); const bar = v => $('go').querySelector('i').style.width = Math.round(v * 100) + '%';
const SPAWN = [-1.6, 6.2];

async function boot() {
  const canvas = $('view'), renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false, preserveDrawingBuffer: opt.has('test') });
  renderer.autoClear = false; renderer.setClearColor(0, 1); renderer.outputColorSpace = THREE.LinearSRGBColorSpace; Q.shadow = Math.min(Q.shadow, renderer.capabilities.maxTextureSize);
  const A = './assets/'; let done = 0; const names = ['grass', 'dirt', 'rock', 'wood'], jobs = names.flatMap(n => { const c = 't' + n[0].toUpperCase() + n.slice(1); return [loadTexture(`${A}${n}.webp`).then(t => U[c].value = t), loadTexture(`${A}${n}_n.webp`, { srgb: false, nearest: false }).then(t => U[c + 'N'].value = t)]; });
  let heroTex, slimeTex, meta; const sheet = { nearest: false, mips: false, repeat: false }; jobs.push(loadTexture(A + 'foliage.png', { repeat: false }).then(t => { U.tLeaf.value = t; t.anisotropy = 1; }), loadTexture(A + 'hero.png', sheet).then(t => heroTex = t), loadTexture(A + 'slime.png', sheet).then(t => slimeTex = t), fetch(A + 'hero.json').then(r => r.json()).then(j => meta = j)); jobs.forEach(j => j.then(() => bar(++done / jobs.length * 0.35)));
  await Promise.all(jobs); await buildMap(async v => { bar(0.35 + v * 0.35); await tick(); }); buildDataTextures(); await tick();
  const scene = new THREE.Scene(); scene.matrixWorldAutoUpdate = true; buildTerrain(scene); buildSky(scene); bar(0.74); await tick(); const runs = features.runs = cliffRuns(); buildWater(scene); buildCliffs(scene, runs, SOLID); bar(0.79); await tick(); buildProps(scene, runs); bar(0.84); await tick(); const flora = buildFlora(scene); bar(0.90); await tick(); const grass = buildGrass(scene, 1); bar(0.95); await tick();
  indexColliders(); const pipe = new Pipeline(renderer, Q), cam = new OrbitCam(), input = new Input(canvas, cam), sound = new Sound(), fx = new Particles(scene), P = new Player(SPAWN); buildMotes(scene, Q.motes);
  const gems = new Gems(scene, pipe.dynScene, features.gems), hud = new Hud(gems); pipe.bakeShadows(scene);
  const hero = new Sprite(heroTex, { fw: 80, fh: 80, base: 68, cols: meta.cols }, scene, pipe.dynScene), AN = meta.anims;
  const slimes = features.slimes.map(([x, z], i) => ({ s: new Sprite(slimeTex, { fw: 48, fh: 48, base: 38, cols: 16 }, scene, pipe.dynScene), x, z, hx: x, hz: z, y: heightAt(x, z), vx: 0, vy: 0, vz: 0, h: i * 1.7, wait: 0.5 + i * 0.37 % 1.5, air: false, t: 0, sq: 0, r: rng(i + 5) }));

  // ---- resolution
  let scale = 1, W, H; const resize = () => { W = innerWidth; H = innerHeight; const d = Math.min(devicePixelRatio || 1, Q.dpr) * scale; renderer.setPixelRatio(d); renderer.setSize(W, H, false); pipe.resize(Math.round(W * d), Math.round(H * d)); cam.resize(W, H); U.uAspect.value = W / H; U.uPView.value.w = H * d; }; addEventListener('resize', resize); resize();

  // ---- interface
  let playing = false, fade = 1, fadeTo = 1, time = 0, hurt = 0, squash = 1; const start = () => { if (playing) return; playing = true; document.body.classList.add('play'); input.enabled = true; sound.start(); canvas.focus(); cam.ty = 0; cam.tp = 0.76; cam.td = 23; hud.hint(input.touch ? 'ลากฝั่งขวาเพื่อหมุนมุมมองรอบตัว' : 'ลากเมาส์หรือกด Q E เพื่อหมุนมุมมองรอบตัว', 6); };
  $('go').onclick = start; $('tCam').onclick = () => cam.reset(); $('tSnd').onclick = () => $('tSnd').classList.toggle('mute', !sound.toggle()); $('tFull').hidden = !document.fullscreenEnabled; $('tFull').onclick = () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.())?.catch?.(() => { }); input.on.map = () => hud.toggleMap(); document.addEventListener('visibilitychange', () => { if (sound.c) document.hidden ? sound.c.suspend() : sound.c.resume(); });
  const hot = window.claude?.hot, saved = hot?.ready ? await Promise.race([new Promise(r => hot.ready(r)), new Promise(r => setTimeout(r, 1200))]) : hot?.data; if (saved?.p) { [P.x, P.y, P.z] = saved.p; for (const i of saved.g || []) { gems.items[i].on = false; gems.items[i].k = 0; } hud.count(); } hot?.snapshot?.(() => ({ p: [P.x, P.y, P.z], g: gems.items.filter(q => !q.on).map(q => q.i) }));

  const feet = () => sample(world.path, P.x, P.z) > 0.5 || P.y < 0.6 ? 'dirt' : 'grass', kind = () => P.surface === 'land' ? feet() : P.surface;
  const events = { step: d => { sound.step(kind(), d.run, d.wet); if (d.wet) fx.splash(P.x, P.y + P.wade, P.z, 4, 0.5); else if (d.run) fx.dust(P.x, P.y, P.z, 3, 0.75, kind() === 'grass' ? [0.62, 0.80, 0.36] : undefined); }, jump: () => { sound.jump(); squash = 1.16; if (P.surface) fx.dust(P.x, P.y, P.z, 5, 0.9); }, land: d => { const k = clamp(d.fell / 9); sound.land(k); squash = lerp(0.90, 0.70, k); fx.dust(P.x, P.y, P.z, 5 + k * 12 | 0, 1 + k); cam.shake = Math.max(cam.shake, k * k * 1.6); }, hurt: () => { hurt = 1; sound.hurt(); hud.life(P.hearts); }, heal: () => hud.life(P.hearts), grab: () => { sound.grab(); hud.hint(input.touch ? 'ดันเข้าหาผาเพื่อปีน กดปล่อยเพื่อทิ้งตัว' : 'ดันเข้าหาผาเพื่อปีน กด Space ถีบตัว กด F ปล่อยมือ', 5.5, 'climb'); }, climbstep: d => { sound.climb(d.ladder); if (!d.ladder) fx.add({ x: P.x, y: P.y + 0.6, z: P.z, vy: -0.3, g: 5, life: 0.5, s0: 0.05, s1: 0.03, c: [0.6, 0.52, 0.44] }); }, hop: () => sound.jump(), mantle: () => sound.grab(), splash: d => { const k = clamp(-d.v / 16); sound.splash(k); fx.splash(P.x, P.level, P.z, 10 + k * 26 | 0, 0.8 + k); hud.hint('ว่ายเข้าฝั่ง หรือเกาะหน้าผาแล้วปีนขึ้นได้เลย', 4.5, 'swim'); }, stroke: () => { sound.stroke(); fx.splash(P.x + Math.sin(P.heading) * 0.4, P.level, P.z + Math.cos(P.heading) * 0.4, 3, 0.4); }, leave: () => { sound.splash(0.2); fx.splash(P.x, P.level, P.z, 10, 0.8); }, over: () => { }, faint: () => { fadeTo = 0; setTimeout(() => { P.reset(); P.hearts = 5; hud.life(5); cam.snap(P); fadeTo = 1; }, 900); } };
  const gotGem = q => { sound.gem(gems.found); fx.spark(q.x, q.y, q.z, 14, [0.55, 1.3, 2.4]); hud.count(); const n = gems.items.length; if (gems.found === n) { hud.hint('ครบแล้ว! เกาะนี้ไม่มีความลับเหลือให้คุณ', 9); sound.chest(); } };

  function heroFrame() { // state -> sprite frame
    const f = (n, t) => AN[n].start + clamp(Math.floor(t * AN[n].frames), 0, AN[n].frames - 1), loop = n => AN[n].start + Math.floor(P.t * AN[n].fps) % AN[n].frames;
    switch (P.state) { case 'climb': return f('climb', P.phase); case 'mantle': return f('mantle', P.t / 0.5); case 'swim': return f('swim', P.phase);
      case 'air': return P.vy > -3.5 && P.jumped ? f('jump', clamp((8.8 - P.vy) / 12.3) * 0.999) : loop('fall'); }
    if (P.landT > 0 && !(P.moving && P.running)) return f('land', 1 - P.landT / (P.stun > -0.3 && P.landT > 0.3 ? 0.6 : 0.26)); if (P.moving) return f(P.running ? 'run' : 'walk', P.phase); const i = Math.floor(P.idleT * AN.idle.fps), c = i % 12, blink = Math.floor(i / 12) % 3 === 1 && (c === 4 || c === 5); return AN[blink ? 'blink' : 'idle'].start + c; }

  function updateSlimes(dt) { for (const s of slimes) { s.t += dt; const dx = P.x - s.x, dz = P.z - s.z, d = Math.hypot(dx, dz); if (d > 40) { s.s.visible = false; continue; } s.s.visible = true; let fr = Math.floor(s.t * 4) % 3;
      if (!s.air) { s.wait -= dt; if (s.wait < 0.12) fr = 3; if (s.wait < 0) { const home = Math.hypot(s.hx - s.x, s.hz - s.z) > 5, a = d < 5 && d > 1.6 ? Math.atan2(dx, dz) : home ? Math.atan2(s.hx - s.x, s.hz - s.z) : s.r() * TAU; s.h = a; const v = 1.3 + s.r() * 0.7; s.vx = Math.sin(a) * v; s.vz = Math.cos(a) * v; s.vy = 4.4; s.air = true; s.a = 0; } }
      else { s.a += dt; const nx = s.x + s.vx * dt, nz = s.z + s.vz * dt, g = heightAt(nx, nz); if (g < s.y + 0.5 && g > s.y - 1.2 && waterAt(nx, nz) < -9) { s.x = nx; s.z = nz; } s.vy -= 17 * dt; s.y += s.vy * dt; const gh = heightAt(s.x, s.z); fr = 4 + clamp(Math.floor(s.a / 0.52 * 6), 0, 5); if (s.y <= gh && s.vy < 0) { s.y = gh; s.air = false; s.wait = 0.5 + s.r() * 1.8; s.sq = 0.16; } } if (s.sq > 0) { s.sq -= dt; fr = s.sq > 0.08 ? 10 : 11; } s.k = damp(s.k ?? 1, 1, 9, dt);
      if (d < 0.75 && Math.abs(P.y - s.y) < 1.0) { if (P.vy < -1 && P.y > s.y + 0.12) { P.vy = 10.5; P.jumped = true; P.peak = P.y; P.setState('air'); s.k = 0.35; sound.boing(); fx.spark(s.x, s.y + 0.4, s.z, 9, [0.6, 1.5, 0.5]); hud.hint('เด้ง! เหยียบเจ้าเมือกเพื่อกระโดดสูงขึ้น', 3.5, 'slime'); } else if (P.state === 'ground' && d > 0.01) { s.x -= dx / d * (0.75 - d); s.z -= dz / d * (0.75 - d); s.y = heightAt(s.x, s.z); } }
      s.s.u.uSquash.value.set(1 / Math.sqrt(s.k), s.k); s.s.pos.set(s.x, s.y, s.z); s.s.show(fr, s.h, cam.yaw); } }
  function updateChest(dt) { const c = features.chest; if (!c.open && Math.hypot(P.x - c.x, P.z - c.z) < 1.35 && P.state === 'ground') { c.open = true; sound.chest(); fx.spark(c.x, c.y + 0.7, c.z, 30, [2.2, 1.6, 0.5]); P.hearts = 5; hud.life(5); let n = 0; for (const q of gems.items) if (q.on && n < 3 && Math.hypot(q.x - c.x, q.z - c.z) > 12) { q.on = false; n++; } hud.count(); hud.hint(`เปิดหีบสมบัติ ได้คริสตัล ${n} ชิ้น`, 5); } c.lid.rotation.x = damp(c.lid.rotation.x, c.open ? -1.9 : 0, 6, dt); }

  const fr = new THREE.Frustum(), vp = new THREE.Matrix4(), v3 = new THREE.Vector3(); let grassD = Q.grass, frames = 0, acc = 0, slowT = 0, cuts = 0, fps0 = 0, settled = false;
  function step(dt) {
    time += dt; U.uTime.value = time; input.poll(dt); if (!playing) { cam.ty = Math.sin(time * 0.10) * 0.5 + 0.25; cam.tp = 0.60; cam.td = 27; }
    P.update(dt, input, cam.yaw); input.clear(); for (const [k, d] of P.ev.splice(0)) events[k]?.(d); document.body.classList.toggle('climbing', P.state === 'climb');
    updateSlimes(dt); updateChest(dt); gems.update(time, dt, P, gotGem); fx.update(dt); cam.update(dt, P); squash = damp(squash, 1, 12, dt); hurt = damp(hurt, 0, 3, dt); fade = damp(fade, fadeTo, 7, dt);
    hero.pos.set(P.x, P.y, P.z); hero.u.uSquash.value.set(1 / Math.sqrt(squash), squash); hero.u.uFlash.value.w = hurt > 0.5 ? 0.7 : 0; hero.show(heroFrame(), P.heading, cam.yaw); U.uPlayer.value.copy(hero.pos);
    const f = world.falls[0], fd = Math.min(...world.falls.map(q => Math.hypot(q.x - P.x, (q.y - P.y) * 0.7, q.z - P.z))); sound.ambient(dt, smooth(30, 3, fd), waterAt(P.x, P.z) > -9 ? 1 : smooth(9, 2, Math.abs(P.x - 17)) * 0.5, clamp((P.y - 4) / 10)); if (playing) hud.update(dt, P, cam.yaw); }
  function draw() {
    const C = cam.cam; vp.multiplyMatrices(C.projectionMatrix, C.matrixWorldInverse); fr.setFromProjectionMatrix(vp); flora.update(fr, P, Q.reach + 30 * cam.dist / 28); grass.update(cam.t, grassD, Q.reach * Math.max(1, cam.dist / 26));
    v3.set(P.x, P.y + 0.85, P.z).applyMatrix4(C.matrixWorldInverse); const dep = -v3.z; v3.applyMatrix4(C.projectionMatrix); const asp = U.uAspect.value; U.uPView.value.x = (v3.x * 0.5 + 0.5) * asp; U.uPView.value.y = v3.y * 0.5 + 0.5; U.uPView.value.z = dep; U.uSee.value = cam.see * Math.min(1.5, 28 / dep); U.uCamDist.value = cam.D;
    v3.copy(SUN).applyQuaternion(C.quaternion.clone().invert()); pipe.mFinal.uniforms.uSunUv.value.set(0.5 + v3.x * 0.75, 0.62 + v3.y * 0.45); pipe.mFinal.uniforms.uFade.value = fade; pipe.mFinal.uniforms.uHurt.value = hurt; pipe.render(scene, C, dep, cam.D); }
  // Drop resolution and grass while frames are late. If three cuts bring nothing, the display itself is capped (battery saver runs at 30 Hz): go back to full quality.
  function adapt(fps) { if (settled || fps > 44 || scale <= 0.55) { slowT = 0; return; } if (++slowT < 2) return; slowT = 0; if (!cuts) fps0 = fps; if (++cuts > 3 && fps < fps0 * 1.12) { scale = 1; grassD = Q.grass; settled = true; } else { scale = Math.max(0.55, scale * 0.85); grassD = Math.max(0.3, grassD * 0.85); } resize(); }
  function loop(now) { const raw = Math.max(0.001, (now - last) / 1000), dt = Math.min(0.05, raw); /* the first frame can be stamped before boot finished */ last = now; step(dt); draw(); if (raw < 1) { frames++; acc += raw; } if (acc > 1.5) { adapt(frames / acc); frames = acc = 0; } requestAnimationFrame(loop); }
  cam.snap(P); bar(1); $('go').disabled = false; $('go').querySelector('span').textContent = 'เริ่มเล่น'; let last = performance.now();
  window.__game = { P, cam, input, step, draw, start, gems, U, renderer, features, treeSpots, colliders, grass, heightAt, waterAt, groundAt, Q, pipe, hud, world, scene, setFade: v => fade = fadeTo = v };
  if (!opt.has('test')) requestAnimationFrame(loop); else document.title = 'ready';
}
boot().catch(e => { console.error(e); const f = $('fatal'); f.style.display = 'grid'; f.textContent = 'เปิดเกมไม่ได้: เบราว์เซอร์นี้อาจไม่รองรับ WebGL 2 (' + (e?.message || e) + ')'; });
