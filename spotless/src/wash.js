// Washing the monkeys. Every monkey carries a per-vertex layer: R mud, G foam, B wet (0-255).
// Splats are stored in rest-pose space, so the same numbers land on the same patch of fur on every headset.
import * as THREE from '../vendor/three.module.js';
import { GRIMP } from './assets.js';
import { rng } from './noise.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), M = new THREE.Matrix4(), a = V(), b = V(), c = V(), d = V(), q = new THREE.Quaternion();
export const MUD = 5, SLING = 6; // SLING: the mud gun in a fight
// per tick at the centre of the brush, indexed like TOOLS. `soft` is what mud loses when it is soaped.
const FX = [
  { r: .13, mud: -8, soft: -52, foam: -62, wet: 60 }, // washer
  { r: .1, mud: -15, soft: -46, foam: 9, wet: 12 }, // sponge
  { r: .1, mud: 0, soft: 0, foam: 46, wet: 8 }, // foam gun
  { r: .09, mud: -4, soft: -20, foam: -190, wet: -70 }, // squeegee
  { r: .15, mud: 0, soft: 0, foam: -34, wet: -20 }, // vacuum, also a hair dryer
  { r: .062, mud: 210, soft: 210, foam: 0, wet: 0 }, // mud
  { r: .1, mud: 62, soft: 62, foam: 0, wet: 0 }, // slung mud
];
// hit shapes in the rest pose: bone, ends, radius
const caps = () => { const f = (v, s) => V(v[0] * s, v[1], v[2]), G = GRIMP, l = [[1, V(0, .035, .02), V(0, .035, .02), .172], [0, V(0, -.2, .05), V(0, -.39, .05), .115]]; for (const s of [1, -1]) { const o = s > 0 ? 2 : 16; l.push([o, f(G.S, s), f(G.E, s), .062], [o + 1, f(G.E, s), f(G.W, s), .055], [o + 3, f([.6, -.65, .06], s), f([.6, -.65, .06], s), .09]); } return l; };
let CAPS = null;

export class Wash {
  constructor(ape) {
    this.ape = ape; this.parts = ['body', 'head'].map(k => {
      const src = GRIMP.parts[k].geometry, P = src.attributes.position.array, n = P.length / 3, w = new Uint8ClampedArray(n * 4), at = new THREE.BufferAttribute(w, 4, true); at.setUsage(THREE.DynamicDrawUsage);
      const mesh = k === 'body' ? ape.body : ape.face; if (mesh) { const g = new THREE.InstancedBufferGeometry(); for (const x in src.attributes) g.setAttribute(x, src.attributes[x]); g.setIndex(src.index); g.instanceCount = src.instanceCount; g.setAttribute('aW', at); mesh.geometry = g; }
      return { P, n, w, at, mesh, J: src.attributes.skinIndex.array, W: src.attributes.skinWeight.array };
    });
    this.n = this.parts[0].n + this.parts[1].n; this.clock = 0; this.mud = this.foam = this.wet = 0; this.start = 1; this.clean = false; this.spin = 0; this.hq = null; this.quiet = 0;
  }
  reset(seed, id) {
    for (const p of this.parts) p.w.fill(0); const r = rng(seed * 7 + id * 7919 + 13); for (let i = 0; i < 46; i++) { const p = this.parts[r() < .55 ? 0 : 1], v = Math.floor(r() * p.n) * 3; this.splat(MUD, a.set(p.P[v], p.P[v + 1], p.P[v + 2]), .55 + r() * .75); }
    this.clean = false; this.count(); this.start = Math.max(.01, this.mud);
  }
  // head and body count half each, so plastering someone's face is not enough
  get cover() { return this.parts.reduce((a, p) => { let m = 0; for (let i = 0; i < p.w.length; i += 4) m += p.w[i]; return a + Math.min(1, m / (255 * p.n) / .42) / 2; }, 0); }
  count() { let m = 0, f = 0, w = 0; for (const p of this.parts) for (let i = 0; i < p.w.length; i += 4) { m += p.w[i]; f += p.w[i + 1]; w += p.w[i + 2]; } const k = 255 * this.n; this.mud = m / k; this.foam = f / k; this.wet = w / k; }
  get frac() { return Math.min(1, this.mud / this.start); }
  // paint at a rest-pose point, returns how much mud and foam came off
  splat(op, at, size = 1) {
    const F = FX[op], out = { mud: 0, foam: 0 }; if (!F) return out; const R = F.r * size, R2 = R * R;
    for (const p of this.parts) {
      const P = p.P, w = p.w; let hit = false;
      for (let i = 0, j = 0; j < P.length; i += 4, j += 3) { const x = P[j] - at.x, y = P[j + 1] - at.y, z = P[j + 2] - at.z, l = x * x + y * y + z * z; if (l > R2) continue; const k = Math.min(1, (1 - l / R2) * 1.7), m = w[i], f = w[i + 1]; w[i] = m + (f > 50 || op === MUD ? F.soft : F.mud) * k; w[i + 1] = f + F.foam * k; w[i + 2] = w[i + 2] + F.wet * k; out.mud += m - w[i]; if (f > w[i + 1]) out.foam += f - w[i + 1]; hit = true; }
      if (hit) p.at.needsUpdate = true;
    }
    this.quiet = 0; this.live = true; return out;
  }
  polish() { for (const p of this.parts) { for (let i = 0; i < p.w.length; i += 4) p.w[i] = p.w[i + 1] = 0; p.at.needsUpdate = true; } this.mud = this.foam = 0; this.clean = true; }
  pack() { const o = new Uint8Array(this.n * 4); o.set(this.parts[0].w); o.set(this.parts[1].w, this.parts[0].w.length); return o; }
  unpack(u) { const k = this.parts[0].w.length; if (u.length !== this.n * 4) return; this.parts[0].w.set(u.subarray(0, k)); this.parts[1].w.set(u.subarray(k)); for (const p of this.parts) p.at.needsUpdate = true; this.live = true; this.count(); this.clean = this.mud === 0; }
  // a world position on the fur for vertex v of part p
  where(p, v, out) { const J = p.J, W = p.W; let k = 0; for (let i = 1; i < 4; i++) if (W[v * 4 + i] > W[v * 4 + k]) k = i; const j = J[v * 4 + k], bones = p === this.parts[0] ? this.ape.body.bones : this.ape.face?.bones; if (!bones) return null; return out.set(p.P[v * 3], p.P[v * 3 + 1], p.P[v * 3 + 2]).applyMatrix4(bones[j].matrix); }
  // drying, dripping and the wet-dog shake. drip(pos, kind, burst velocity or null)
  update(dt, hq, drip) {
    this.quiet += dt; if (this.hq) { const w = this.hq.angleTo(hq) / Math.max(dt, .004); this.spin += (Math.min(w, 30) - this.spin) * Math.min(1, dt * 7); } else this.hq = new THREE.Quaternion(); this.hq.copy(hq); if (!this.live) return;
    const shake = this.spin > 6.5 && this.wet + this.foam > .04; this.shaking = shake; this.clock += dt;
    if (this.clock > .1) {
      this.clock = 0; const dw = shake ? 26 : this.quiet > .6 ? 2 : 0, df = shake ? 16 : this.quiet > 6 ? 1 : 0;
      if (dw || df) for (const p of this.parts) { for (let i = 1; i < p.w.length; i += 4) { if (df && p.w[i]) p.w[i] -= df; if (dw && p.w[i + 1]) p.w[i + 1] -= dw; } p.at.needsUpdate = true; }
      this.count(); if (this.frac > .4) this.clean = false; if (!this.wet && !this.foam) this.live = false;
    }
    let n = (shake ? 240 : 34 * Math.min(1, (this.wet + this.foam) * 3)) * dt; for (n = Math.floor(n) + (Math.random() < n % 1); n > 0; n--) {
      const p = this.parts[Math.random() < .5 ? 0 : 1], v = Math.floor(Math.random() * p.n), f = p.w[v * 4 + 1] > 110; if (!f && p.w[v * 4 + 2] < 70) continue; if (this.where(p, v, a)) drip(a, f, shake ? b.copy(a).sub(this.ape.lastP).setY(.05).normalize().multiplyScalar(2.6) : null);
    }
  }
  // nearest hit along a ray. `only` limits it to one side's forearm and hand, for washing yourself.
  ray(o, dir, reach, fat, only = 0) {
    CAPS ??= caps(); let best = null; const B = this.ape.body.bones;
    for (const [i, A, E, r0] of CAPS) {
      if (only && (only > 0 ? i < 3 || i > 15 : i < 17)) continue; const r = r0 + fat, m = B[i].matrix; a.copy(A).applyMatrix4(m); b.copy(E).applyMatrix4(m);
      // closest approach between the ray and the bone's segment
      const u = c.copy(b).sub(a), len = u.length(); let s = 0; if (len > 1e-4) { u.divideScalar(len); const k = u.dot(dir); d.copy(o).sub(a); const den = 1 - k * k, e = d.dot(u), g = d.dot(dir); s = den < 1e-4 ? e : (e - k * g) / den; s = Math.max(0, Math.min(len, s)); }
      const x = a.addScaledVector(u, s), t = d.copy(x).sub(o).dot(dir); if (t < 0) continue; const y = c.copy(o).addScaledVector(dir, t), off = y.distanceTo(x); if (off > r) continue; const th = Math.max(.02, t - Math.sqrt(Math.max(0, r0 * r0 - off * off))); if (th > reach || (best && th > best.t)) continue;
      const n = V().copy(o).addScaledVector(dir, th).sub(x).normalize(), p = V().copy(x).addScaledVector(n, r0); best = { t: th, p, n, rest: p.clone().applyMatrix4(M.copy(m).invert()) };
    }
    return best;
  }
}
