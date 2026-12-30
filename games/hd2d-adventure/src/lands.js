// One land at a time. Travelling builds the next one, swaps everything that belongs to the ground, and keeps the last few in memory.
import * as THREE from 'three';
import { buildMap, useLand, world, REALMS } from './map.js';
import { S } from './realms.js';
import { THEMES } from './themes.js';
import { U, buildDataTextures, setTheme } from './shading.js';
import { buildTerrain, cliffRuns, buildCliffs, buildWater } from './terrain.js';
import { buildProps, features, SOLID, resetProps, keepProps } from './props.js';
import { buildScenery } from './scenery.js';
import { buildFlora, buildGrass, treeSpots } from './flora.js';
import { buildWilds } from './wilds.js';
import { indexColliders } from './player.js';
import { Gems } from './fx.js';
import { Nav } from './auto.js';
import { Folk } from './folk.js';
import { paintMap } from './hud.js';
import { nap } from './clock.js';

/** every land, in the order you grow into them */
export const LANDS = [{ id: 'home', name: 'แดนผาสายน้ำ', lv: [1, 10], css: '#9fe6ff', note: 'ทุ่งหน้าเมือง หน้าผา และเกาะน้ำตก' }, ...Object.values(REALMS)];
const VIEW = { home: { x0: -170, z0: -68, w: 238, h: 136 } }; for (const id in REALMS) VIEW[id] = { x0: S - 105, z0: -60, w: 210, h: 120 };
const SUNS = { home: [[0, -2], [-116, -6]] };
const tick = () => nap();

export class Lands {
  /** o: { scene, pipe, motes, sound, tex, meta, need, keep } keep = how many lands stay in memory */
  constructor(o) { Object.assign(this, o); this.all = new Map(); this.now = null; }
  async enter(id, progress = () => { }) {
    let L = this.all.get(id); const old = this.now; if (L === old && L) return L;
    if (old) { this.scene.remove(old.g); this.pipe.dynScene.remove(old.d); old.folk.sleep(); }
    if (L) { this.all.delete(id); useLand(id, L.world); [U.uMap.value, U.uFlow.value, U.uHeight.value] = L.tex; resetProps(L.props); treeSpots.length = 0; for (const t of L.trees) treeSpots.push(t); indexColliders(); } else L = await this.build(id, progress);
    this.all.set(id, L); this.now = L; this.scene.add(L.g); this.pipe.dynScene.add(L.d); const T = THEMES[id]; setTheme(T); this.motes.set(T.motes); this.sound.place(T, id); this.pipe.bakeShadows(this.scene, SUNS[id] || [[S - 36, -2], [S + 36, -2]]);
    for (const [k, q] of this.all) if (this.all.size > this.keep && q !== L && !(k === 'home' && this.keep > 2)) { this.all.delete(k); this.drop(q); } return L; }
  async build(id, progress) {
    const g = new THREE.Group(), d = new THREE.Group(), home = id === 'home', at = async v => { progress(v); await tick(); }; await buildMap(v => at(v * 0.5), id); resetProps(); const tex = buildDataTextures(); await at(0.55);
    buildTerrain(g); await at(0.62); const runs = features.runs = cliffRuns(); buildWater(g); buildCliffs(g, runs, SOLID); await at(0.70); if (home) buildProps(g, runs); else buildScenery(g, runs, REALMS[id]); await at(0.78); const flora = home ? buildFlora(g) : buildWilds(g, REALMS[id]); await at(0.86); const grass = buildGrass(g, THEMES[id].grass); await at(0.94);
    indexColliders(); const L = { id, ...LANDS.find(q => q.id === id), realm: REALMS[id] || null, g, d, tex, flora, grass, gems: new Gems(g, d, features.gems), nav: new Nav(), view: VIEW[id], base: paintMap(THEMES[id].map), back: THEMES[id].map.back, folk: new Folk(g, d, this.tex, this.meta, this.need, this.vfx) }; L.world = { ...world }; L.props = keepProps(); L.trees = treeSpots.slice(); await at(1); return L; }
  drop(L) { for (const r of [L.g, L.d]) r.traverse(o => { o.geometry?.dispose(); for (const m of [o.material, o.userData.depthMat]) m?.dispose(); o.dispose?.(); }); for (const t of L.tex) t.dispose(); L.base.width = 1; }
}
