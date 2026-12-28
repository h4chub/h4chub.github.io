// The sculpted dirt: slime mounds, mud, dust tufts, mushrooms. Each piece reads the dirt right underneath it and shrinks as
// that gets cleaned, so it never needs syncing between players. Only grows where there is room for it and a tool can reach.
import * as THREE from '../vendor/three.module.js';
import { rng } from './noise.js';
import { props } from './assets.js';
const CAP = { slime_1: 46, slime_2: 30, drip_1: 34, shroom: 12, mud_1: 30, mud_2: 26, dust_1: 18, dust_2: 18 }, COL = { s: '#7fc424', m: '#4a3526', d: '#c4b89f' };
const M = new THREE.Matrix4(), P = new THREE.Vector3(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), X = new THREE.Vector3(), Y = new THREE.Vector3(), N = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
export class Clumps {
  constructor(world, seed, share = 1) {
    this.w = world; this.items = []; this.live = new Set(); const T = world.T, D = world.dirt, r = rng(seed ^ 0x51ab), by = {}, count = {}; this.meshes = {}; if (!T) return; const taken = [];
    const add = (type, q, rot, k, ch) => { if ((count[type] ||= 0) >= CAP[type] * share) return; const x = T.px[q] / 1000, y = T.py[q] / 1000, z = T.pz[q] / 1000; if (taken.some(t => (t[0] - x) ** 2 + (t[1] - y) ** 2 + (t[2] - z) ** 2 < .012)) return; const it = { type, j: T.job[q], p: new THREE.Vector3(x, y, z), n: new THREE.Vector3(T.nx[q], T.ny[q], T.nz[q]).normalize(), rot, k, ch, v: 1, to: 1, idx: world.around(q, .055) }; it.v0 = this.read(it); if (it.v0 < 90 || it.idx.length < 5) return; taken.push([x, y, z]); count[type]++; (by[type] ||= []).push(it); this.items.push(it); };
    for (let i = 0; i < 5200; i++) {
      const q = Math.floor(r() * T.n), i4 = T.ti[q] * 4, a = r(), b = r(), c = r(), wall = Math.abs(T.ny[q]) < 60; if (T.edge[q] || world.done[T.job[q]] || (world.open && world.open[T.ti[q]] < 215) || (!wall && T.ny[q] < 0)) continue;
      if (D[i4 + 2] > 200) add(wall ? (b < .62 ? 'drip_1' : 'slime_2') : b < .1 ? 'shroom' : b < .62 ? 'slime_1' : 'slime_2', q, wall ? (c - .5) * .3 : c * 6.28, .6 + c * .7, 2); else if (D[i4 + 1] > 200 && a < .6) add(b < .5 ? 'mud_1' : 'mud_2', q, c * 6.28, .5 + b * .6, 1); else if (D[i4] > 150 && a < .12 && !wall) add(b < .5 ? 'dust_1' : 'dust_2', q, c * 6.28, .55 + c * .7, 0);
    }
    for (const t in by) { const m = new THREE.InstancedMesh(props[t].geometry, props[t].material, by[t].length); m.frustumCulled = false; this.meshes[t] = m; world.group.add(m); by[t].forEach((it, i) => { it.i = i; this.place(it); }); }
  }
  read(it) { if (this.w.done[it.j]) return 0; let v = 0; for (const i of it.idx) v += this.w.dirt[i + it.ch]; return v / it.idx.length; }
  place(it) {
    const e = it.v, k = it.k * e; Y.copy(UP).addScaledVector(it.n, -it.n.y); if (Y.lengthSq() < .05) Y.set(0, 0, -1).addScaledVector(it.n, it.n.z); Y.normalize(); X.crossVectors(Y, it.n); Q.setFromRotationMatrix(M.makeBasis(X, Y, it.n)); N.set(0, 0, 1); Q.multiply(new THREE.Quaternion().setFromAxisAngle(N, it.rot)); S.set(k, k, k * (.6 + .4 * e)); if (it.wob) { S.x *= 1 + it.wob * Math.sin(it.wt) * .25; S.y *= 1 - it.wob * Math.sin(it.wt) * .2; }
    const m = this.meshes[it.type]; m.setMatrixAt(it.i, M.compose(it.p, Q, S)); m.instanceMatrix.needsUpdate = true;
  }
  update(dt, onPop) {
    if (this.w.touched) { this.w.touched = false; for (const it of this.items) { if (it.v <= 0) continue; const v = this.read(it) / it.v0, t = v < .22 ? 0 : Math.min(1, (v - .1) / .75); if (t < it.to - .001) { it.to = t; it.wob = Math.min(1, (it.wob || 0) + .5); it.wt ??= 0; this.live.add(it); } } }
    for (const it of this.live) { it.wt = (it.wt || 0) + dt * 30; it.wob = (it.wob || 0) * Math.exp(-dt * 7); const d = it.to - it.v; it.v += d * Math.min(1, dt * 11); if (it.to === 0 && it.v < .12) { it.v = 0; this.live.delete(it); const kind = it.type[0] === 'm' ? 'm' : it.type[1] === 'u' ? 'd' : 's'; P.copy(it.p).addScaledVector(it.n, .03); N.copy(it.n); if (this.w.moved) { P.applyMatrix4(this.w.group.matrix); N.transformDirection(this.w.group.matrix); } onPop?.(P, N.clone(), COL[kind], it.k, kind); } else if (Math.abs(d) < .004 && it.wob < .02) { it.wob = 0; this.live.delete(it); } this.place(it); }
  }
  snap() { for (const it of this.items) { const v = this.read(it) / it.v0; it.v = it.to = v < .22 ? 0 : Math.min(1, (v - .1) / .75); this.place(it); } this.w.touched = false; }
  dispose() { for (const k in this.meshes) this.meshes[k].dispose(); }
}
