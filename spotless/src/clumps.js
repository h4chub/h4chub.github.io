// The sculpted dirt: slime mounds, mud, dust tufts, mushrooms and cobwebs. Each piece reads the dirt mask underneath it
// and shrinks as that gets cleaned, so it never needs syncing between players.
import * as THREE from '../vendor/three.module.js';
import { rng } from './grime.js';
import { props } from './assets.js';
const CAP = { slime_1: 60, slime_2: 40, drip_1: 40, shroom: 12, mud_1: 40, mud_2: 34, dust_1: 22, dust_2: 24, web: 8 }, COL = { s: '#7fc424', m: '#4a3526', d: '#c4b89f', w: '#e9e6de' };
const M = new THREE.Matrix4(), A = new THREE.Matrix4(), P = new THREE.Vector3(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), Z = new THREE.Vector3(0, 0, 1), N = new THREE.Vector3();
export class Clumps {
  constructor(group, surfaces, seed) {
    this.items = []; this.live = new Set(); this.pops = []; const r = rng(seed ^ 0x51ab), by = {}, area = surfaces.reduce((a, s) => a + (s.total ? s.w * s.h : 0), 0) || 1, count = {};
    const add = (type, s, x, y, rot, k, ch, mir = 1) => { if ((count[type] = count[type] || 0) >= CAP[type]) return; count[type]++; const it = { type, s, x, y, rot, k, ch, mir, v: 1, to: 1, idx: this.around(s, x, y, type === 'web' ? 0.16 : 0.05) }; it.v0 = this.read(it); if (it.v0 < 90) { count[type]--; return; } (by[type] ??= []).push(it); this.items.push(it); };
    for (const s of surfaces) {
      if (!s.total) continue; const n = Math.ceil(s.w * s.h / area * 620); const pt = s.part, W = pt?.W ?? s.w, H = pt?.H ?? s.h;
      for (let i = 0; i < n; i++) {
        const x = r() * s.w, y = r() * s.h, a = r(), b = r(), c = r(), t = (Math.min(s.th - 1, y / s.h * s.th | 0) * s.tw + Math.min(s.tw - 1, x / s.w * s.tw | 0)) * 4, d = s.data; if (x < .06 || y < .06 || x > s.w - .06 || y > s.h - .06) continue;
        if (d[t + 2] > 200) { if (a < 0.62) add(s.wall ? (b < 0.62 ? 'drip_1' : 'slime_2') : b < 0.1 ? 'shroom' : b < 0.62 ? 'slime_1' : 'slime_2', s, x, y, s.wall ? (c - .5) * .3 : c * 6.28, .65 + c * .75, 2); }
        else if (d[t + 1] > 200) { if (a < 0.42) add(b < .5 ? 'mud_1' : 'mud_2', s, x, y, c * 6.28, .55 + b * .7, 1); }
        else if (d[t] > 170 && a < 0.16) add(b < .5 ? 'dust_1' : 'dust_2', s, x, y, c * 6.28, .6 + c * .8, 0);
      }
      if (s.wall && W > 2.4 && H > 1.8 && (pt?.y || 0) + s.h > H - .01) { if (!(pt?.x) && r() < .8) add('web', s, .012, s.h - .012, -Math.PI / 2, .8 + r() * .7, 0); if ((pt?.x || 0) + s.w > W - .01 && r() < .8) add('web', s, s.w - .012, s.h - .012, Math.PI, .8 + r() * .7, 0); }
    }
    this.meshes = {}; for (const t in by) { const m = new THREE.InstancedMesh(props[t].geometry, props[t].material, by[t].length); m.frustumCulled = false; this.meshes[t] = m; group.add(m); by[t].forEach((it, i) => { it.i = i; this.place(it); }); }
    this.bySurf = new Map(); for (const it of this.items) { if (!this.bySurf.has(it.s)) this.bySurf.set(it.s, []); this.bySurf.get(it.s).push(it); }
  }
  around(s, x, y, r) { const o = []; for (const [a, b] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) { const px = Math.max(0, Math.min(s.tw - 1, (x + a * r) / s.w * s.tw | 0)), py = Math.max(0, Math.min(s.th - 1, (y + b * r) / s.h * s.th | 0)); o.push((py * s.tw + px) * 4); } return o; }
  read(it) { if (it.s.done) return 0; let v = 0; for (const i of it.idx) v += it.s.data[i + it.ch]; return v / it.idx.length; }
  place(it) {
    const e = it.v, k = it.k * e; P.set(it.x - it.s.w / 2, it.y - it.s.h / 2, 0); Q.setFromAxisAngle(Z, it.rot); S.set(k, k, k * (.6 + .4 * e)); if (it.wob) { S.x *= 1 + it.wob * Math.sin(it.wt) * .25; S.y *= 1 - it.wob * Math.sin(it.wt) * .2; }
    M.copy(it.s.mesh.matrix).multiply(A.compose(P, Q, S)); const m = this.meshes[it.type]; m.setMatrixAt(it.i, M); m.instanceMatrix.needsUpdate = true;
  }
  update(dt, onPop) {
    for (const [s, list] of this.bySurf) if (s.touched) { s.touched = false; for (const it of list) { if (it.v <= 0) continue; const v = this.read(it) / it.v0, t = v < .22 ? 0 : Math.min(1, (v - .1) / .75); if (t < it.to - .001) { it.to = t; it.wob = Math.min(1, (it.wob || 0) + .5); it.wt ??= 0; this.live.add(it); } } }
    for (const it of this.live) {
      it.wt += dt * 30; it.wob *= Math.exp(-dt * 7); const d = it.to - it.v; it.v += d * Math.min(1, dt * 11); if (it.to === 0 && it.v < .12) { it.v = 0; this.live.delete(it); P.set(it.x - it.s.w / 2, it.y - it.s.h / 2, .03).applyMatrix4(it.s.mesh.matrix); { const kind = it.type === 'web' ? 'w' : it.type[0] === 'm' ? 'm' : it.type[0] === 'd' && it.type[1] === 'u' ? 'd' : 's'; onPop?.(P, N.copy(it.s.normal), COL[kind], it.k, kind); } } else if (Math.abs(d) < .004 && it.wob < .02) { it.wob = 0; this.live.delete(it); }
      this.place(it);
    }
  }
  snap() { for (const it of this.items) { const v = this.read(it) / it.v0; it.v = it.to = v < .22 ? 0 : Math.min(1, (v - .1) / .75); this.place(it); } for (const s of this.bySurf.keys()) s.touched = false; }
  dispose() { for (const k in this.meshes) this.meshes[k].dispose(); }
}
