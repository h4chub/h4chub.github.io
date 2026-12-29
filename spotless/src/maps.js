// Levels: a World, its dirt, its litter and the light for things that move. Everything random comes from the level's seed,
// so all players in a room get the same mess.
import * as THREE from '../vendor/three.module.js';
import { World, loadMap } from './world.js';
import { env, rng } from './noise.js';
import { props } from './assets.js';
import { Clumps } from './clumps.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0);
export const MAPS = { pool: { name: 'Drained pool', sub: 'Slimy. It echoes.' }, garage: { name: 'Gary’s garage', sub: 'One very sad van.' }, diner: { name: 'Night diner', sub: 'Grease everywhere.' } };

export class Level {
  constructor(id, seed, world) {
    this.id = id; this.seed = seed; this.world = world; this.info = world.info; this.group = world.group; this.debris = []; this.spawn = V(...(world.info.spawn || [0, 0, 0])); this.ceil = world.info.ceil || 2.6;
  }
  async dirty() { const { world: w, seed } = this; if (w.names.length) { await w.soil(seed, w.info.mix, w.open); this.clumps = new Clumps(w, seed); this.litter(); } this.weight = w.total.reduce((a, v) => a + v, 0); return this; }
  litter() { // on top of anything flat you can get at, so the odd can on a table too
    const T = this.world.T, r = rng(this.seed ^ 0x3c1), kinds = ['l_can', 'l_banana', 'l_paper', 'l_bunny', 'l_leaf', 'l_sock'], at = [], open = this.world.open; if (!T) return; for (let i = 0, t = 0; i < 20 && t < 9000; t++) {
      const q = Math.floor(r() * T.n); if (T.ny[q] < 125 || T.edge[q] || (open && open[T.ti[q]] < 235)) continue; const p = V(T.px[q] / 1000, T.py[q] / 1000, T.pz[q] / 1000); if (at.some(a => a.distanceTo(p) < .4) || this.world.around(q, .09).length < 6) continue; at.push(p);
      const o = props[kinds[(r() * kinds.length) | 0]], m = new THREE.Mesh(o.geometry, o.material); m.position.copy(p); m.rotation.y = r() * 7; m.scale.setScalar(.95 + r() * .25); m.userData.k = m.scale.x; this.group.add(m); this.debris.push({ id: i, mesh: m, state: 0, t: 0, from: null }); i++; } }
  progress() { const w = this.world; let left = 0; for (let j = 1; j <= w.names.length; j++) if (!w.done[j]) left += Math.max(0, w.left[j] - w.total[j] * DONE) / (1 - DONE); const d = this.debris.length, dl = this.debris.filter(x => x.state === 0).length, k = d ? .05 : 0; return 1 - ((this.weight ? left / this.weight : 0) * (1 - k) + (d ? dl / d * k : 0)); }
  remaining() { let n = 0; for (let j = 1; j <= this.world.names.length; j++) if (!this.world.done[j]) n++; return n; }
  dispose() { this.clumps?.dispose(); this.world.dispose(); this.group.removeFromParent(); }
}
export const DONE = .07; // a job counts as finished with this much of its dirt left, the rest wipes itself

// Light for things that move. The maps themselves are baked.
const MOOD = {
  crew: { sun: [.1, 1, .4], sunC: '#c9b59a', sky: '#dcdcd6', ground: '#8f8a80', lamp: [0, 2.4, 0], lampC: ['#ffeccf', 1.1] },
  ring: { sun: [.1, 1, .4], sunC: '#d9a27c', sky: '#cbb8ac', ground: '#6e5a54', lamp: [0, 2.4, 0], lampC: ['#ffd9a8', 1.3] },
  roof: { sun: [.75, .55, .42], sunC: '#ffa468', sky: '#a59acb', ground: '#6a5a72', lamp: [0, 3, -1], lampC: ['#ffc878', .6] },
  bath: { sun: [.45, .8, -.6], sunC: '#fff3dc', sky: '#e2f0ee', ground: '#a9c2bf', lamp: [0, 9, 0], lampC: ['#ffffff', .5] },
  lobby: { sun: [.1, 1, .5], sunC: '#c9ae86', sky: '#d9d3c4', ground: '#8f8a80', lamp: [0, 2.4, -1], lampC: ['#ffe2b8', 1.2] },
  pool: { sun: [.28, .7, -.7], sunC: '#fff0cf', sky: '#cfe9ee', ground: '#8fb9bd', lamp: [0, 4, 0], lampC: ['#ffffff', .6] },
  garage: { sun: [-.2, .8, .6], sunC: '#d9a77c', sky: '#c3c2c4', ground: '#807a74', lamp: [0, 2.6, 0], lampC: ['#eef3ff', 1.3] },
  diner: { sun: [.1, 1, .1], sunC: '#b8916a', sky: '#c4b0a0', ground: '#76645c', lamp: [.8, 1.95, -1.3], lampC: ['#ffca82', 1.6] },
  room: { sun: [.4, .85, .5], sunC: '#8c867c', sky: '#b9bfc4', ground: '#87807a', lamp: [0, 9, 0], lampC: ['#000', 0], dirt: { dust: '#a3957a', grime: '#2a1f16', slime: '#5c9a1b' } } };
export function mood(id, info = {}) {
  const o = MOOD[id] || MOOD.room, d = info.dirt || o.dirt || MOOD.room.dirt; env.uSun.value.set(...o.sun).normalize(); env.uSunC.value.set(o.sunC); env.uSky.value.set(o.sky); env.uGround.value.set(o.ground); env.uLamp.value.set(...o.lamp); env.uLampC.value.set(o.lampC[0]).multiplyScalar(o.lampC[1]); env.uDust.value.set(d.dust); env.uGrime.value.set(d.grime); env.uSlime.value.set(d.slime); env.uFogD.value = 0; }

// ---------- your own room: flat pieces from the headset's scan (or drawn by hand), packed into one sheet of dirt ----------
const ROOM_MIX = { any: [.5, .34, .3], Wall: [.4, .3, .2], Ceiling: [.35, .22, 0], Floor: [.55, .34, .3] };
export function roomWorld(R, specs) { // specs: [{w, h, poly|null, matrix, name}]
  const M = 1024, pad = 4, area = specs.reduce((a, s) => a + s.w * s.h, 0); let dens = Math.min(70, Math.sqrt(M * M * .72 / area)), put;
  for (; ; dens *= .93) { put = []; let x = pad, y = pad, row = 0, ok = true; for (const s of [...specs].sort((a, b) => b.h - a.h)) { const w = Math.ceil(s.w * dens), h = Math.ceil(s.h * dens); if (w > M - pad * 2) { ok = false; break; } if (x + w + pad > M) { x = pad; y += row + pad; row = 0; } if (y + h + pad > M) { ok = false; break; } put.push([s, x, y, w, h]); x += w + pad; row = Math.max(row, h); } if (ok || dens < 5) break; }
  const pos = [], nor = [], tile = [], uv = [], a = [], idx = [], jobs = [], v = V(0, 0, 0), n = V(0, 0, 0);
  for (const [s, x, y, w, h] of put) { let j = jobs.indexOf(s.name); if (j < 0) { if (jobs.length < 15) jobs.push(s.name); j = Math.min(jobs.length - 1, jobs.indexOf(s.name) < 0 ? 14 : jobs.indexOf(s.name)); } const pts = (s.poly || [[-s.w / 2, -s.h / 2], [s.w / 2, -s.h / 2], [s.w / 2, s.h / 2], [-s.w / 2, s.h / 2]]).map(q => new THREE.Vector2(...q)); if (THREE.ShapeUtils.area(pts) < 0) pts.reverse(); const base = pos.length / 3; n.setFromMatrixColumn(s.matrix, 2).normalize();
    for (const q of pts) { v.set(q.x, q.y, 0).applyMatrix4(s.matrix); pos.push(v.x, v.y, v.z); nor.push(n.x * 127, n.y * 127, n.z * 127, 0); tile.push(q.x, q.y); uv.push((x + (q.x / s.w + .5) * w) / M, (y + (q.y / s.h + .5) * h) / M); a.push(0, j + 1, 0, 0, 255, 255, 255, 255); } for (const f of THREE.ShapeUtils.triangulateShape(pts, [])) idx.push(...f.map(k => k + base)); }
  const g = { pos: new Float32Array(pos), nor: new Int8Array(nor), tile: new Float32Array(tile), uv: new Float32Array(uv), lm: Uint16Array.from(uv, q => q * 65535), a: new Uint8Array(a), idx: new Uint32Array(idx) }; g.job = new Uint8Array(g.a.length / 8).map((_, i) => g.a[i * 8 + 1]);
  const W = new World(R, g, { verts: pos.length / 3, jobs, mix: ROOM_MIX, spawn: [0, 0, 0] }, { overlay: true }); W.two = true; return W; }
export async function makeLevel(R, id, seed, specs, tick) { const w = id === 'room' ? roomWorld(R, specs) : await loadMap(R, id, tick); mood(id, w.info); return new Level(id, seed, w).dirty(); }
// four walls and a floor from corners someone pointed at
export function drawnRoom(corners, height = 2.4) {
  const P = corners.map(c => V(c.x, 0, c.z)), out = []; let A = 0; P.forEach((p, i) => { const q = P[(i + 1) % P.length]; A += p.x * q.z - q.x * p.z; }); if (A > 0) P.reverse(); const cx = P.reduce((a, p) => a + p.x, 0) / P.length, cz = P.reduce((a, p) => a + p.z, 0) / P.length, xs = P.map(p => p.x - cx), zs = P.map(p => p.z - cz), w = 2 * Math.max(...xs.map(Math.abs)), h = 2 * Math.max(...zs.map(Math.abs));
  out.push({ name: 'Floor', w, h, poly: P.map(p => [p.x - cx, -(p.z - cz)]), matrix: new THREE.Matrix4().makeBasis(V(1, 0, 0), V(0, 0, -1), UP).setPosition(cx, .006, cz) });
  P.forEach((p, i) => { const q = P[(i + 1) % P.length], L = p.distanceTo(q); if (L < .15) return; const x = V(q.x - p.x, 0, q.z - p.z).normalize(), n = V(0, 0, 0).crossVectors(x, UP), m = V((p.x + q.x) / 2, height / 2, (p.z + q.z) / 2); if (n.dot(V(cx - m.x, 0, cz - m.z)) < 0) { n.negate(); x.negate(); } out.push({ name: 'Wall', w: L, h: height, poly: null, matrix: new THREE.Matrix4().makeBasis(x, UP, n).setPosition(m) }); }); return out; }
export const fakeRoom = () => drawnRoom([V(-1.5, 0, -1.5), V(1.5, 0, -1.5), V(1.5, 0, 1.5), V(-1.5, 0, 1.5)], 2.3);
