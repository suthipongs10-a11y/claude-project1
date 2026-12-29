// Ways on foot into another land: whirlpools. One stands on the southern beach of the river land and leads down into the dungeon under the sea, and on every
// floor there of one goes up and one goes down. Where they are is written in realms.js (gates) and places.js (HOME_GATES); the button appears beside them.
import * as THREE from 'three';
import { material, ADD_BLEND } from './shading.js';
import { heightAt } from './map.js';
import { gatesOf } from './places.js';
import { REALMS } from './realms.js';

const NEAR = 2.7, UP = [0.55, 1.5, 1.35], DOWN = [0.35, 0.75, 1.9];
/** water that turns slowly on the ground, and light that rises out of it */
const swirl = { ...ADD_BLEND, side: THREE.DoubleSide, vert: `attribute float aK; attribute vec3 aC; varying vec2 vQ; varying vec3 vW, vC; varying float vK, vDepth; void main() { vQ = uv; vK = aK; vC = aC; vW = position; vec4 mv = viewMatrix * vec4(position, 1.); vDepth = -mv.z; gl_Position = projectionMatrix * mv; }`,
  frag: `varying vec2 vQ; varying vec3 vW, vC; varying float vK; void main() { float a, k; if (vK < .5) { vec2 p = vQ * 2. - 1.; float r = length(p); if (r > 1.) discard; float t = atan(p.y, p.x) * 3. + r * 9. + uTime * .9; k = (.42 + .58 * smoothstep(-.2, .9, sin(t))) * smoothstep(1., .72, r) * (.35 + .65 * smoothstep(0., .5, r)) + .8 * smoothstep(.32, 0., r); a = sat((1. - r) * 5.) * .86; k = k * .75 + .07; } else { float u = vQ.x * 6.2832; k = (1. - vQ.y) * (1. - vQ.y) * (.30 + .22 * sin(u * 2. + vQ.y * 5. - uTime * .7)); a = k * .35; } gl_FragColor = vec4(vC * k, sat(a)); }` };

export class Gates {
  constructor(h) { this.h = h; this.list = []; this.land = ''; this.mesh = null; this.mat = material(swirl); }
  enter() { const id = this.h.land.id; if (id === this.land && this.mesh) return; this.clear(); this.land = id; this.list = gatesOf(id).map(g => ({ ...g, y: heightAt(g.x, g.z) })); this.h.hud.gates = this.list; if (this.list.length) this.build(); }
  leave(all) { if (all) return; this.clear(); this.land = ''; }
  clear() { if (this.mesh) { this.h.scene.remove(this.mesh); this.mesh.geometry.dispose(); this.mesh = null; } }
  build() {
    const P = [], V = [], K = [], C = [], put = (g, c, k, L) => { for (const [x, y, z, u, v] of L) { P.push(g.x + x, g.y + y, g.z + z); V.push(u, v); K.push(k); C.push(...c); } };
    for (const g of this.list) { const c = g.down ? DOWN : UP, r = 1.5; put(g, c, 0, [[-r, 0.16, -r, 0, 0], [-r, 0.16, r, 0, 1], [r, 0.16, -r, 1, 0], [r, 0.16, -r, 1, 0], [-r, 0.16, r, 0, 1], [r, 0.16, r, 1, 1]]);
      const n = 20, q = 1.05, at = (i, v) => { const a = i / n * Math.PI * 2; return [Math.cos(a) * q * (1 + v * 0.25), 0.1 + v * 2.6, Math.sin(a) * q * (1 + v * 0.25), i / n, v]; }; for (let i = 0; i < n; i++) put(g, c, 1, [at(i, 0), at(i, 1), at(i + 1, 0), at(i + 1, 0), at(i, 1), at(i + 1, 1)]); }
    const G = new THREE.BufferGeometry(), set = (k, a, n) => G.setAttribute(k, new THREE.Float32BufferAttribute(a, n)); set('position', P, 3); set('uv', V, 2); set('aK', K, 1); set('aC', C, 3); this.mesh = new THREE.Mesh(G, this.mat); this.mesh.frustumCulled = false; this.mesh.renderOrder = 4; this.h.scene.add(this.mesh); }
  update() { if (this.h.land.id !== this.land) this.enter(); }
  use() { const h = this.h, P = h.P; if (!h.playing || h.busy) return null; for (const g of this.list) { const d = Math.hypot(g.x - P.x, g.z - P.z); if (d < NEAR && Math.abs(P.y - g.y) < 2.2) return { d, label: g.name, sub: REALMS[g.land] ? `เลเวล ${REALMS[g.land].lv.join('-')}` : '', css: g.down ? '#9fc4ff' : '#9ff0e0', go: () => this.go(g) }; } return null; }
  /** through it: one comes out beside the one that leads back */
  go(g) { const back = gatesOf(g.land).find(q => q.land === this.h.land.id); this.h.travel(g.land, back?.to); }
}
