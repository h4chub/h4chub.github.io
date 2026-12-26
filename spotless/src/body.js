// How the ape moves. Arms mode: hands stick to whatever they touch and push the body around, no legs needed.
// Everything is spheres and boxes, which is plenty for these maps.
import * as THREE from '../vendor/three.module.js';
const V = () => new THREE.Vector3(), R = 0.055, BODY = 0.17, t = V(), n = V();
export const APE_EYE = 0.72;
export class Body {
  constructor() { this.vel = V(); this.hands = [0, 1].map(() => ({ touch: false, anchor: V(), shown: V(), normal: V(), last: V(), on: false })); this.grounded = true; this.moved = 0; }
  reset(L) { this.L = L; this.vel.set(0, 0, 0); for (const h of this.hands) { h.touch = h.on = false; } this.hist = V(); }
  // push a sphere out of the world; returns true if it was touching
  resolve(p, r, out) {
    const L = this.L, B = L.bounds; let hit = false; out.copy(p); n.set(0, 0, 0);
    for (let k = 0; k < 2; k++) {
      for (const [ax, lo, hi] of [['x', B[0], B[2]], ['z', B[1], B[3]], ['y', 0, L.ceil]]) { if (out[ax] < lo + r) { out[ax] = lo + r; n[ax] += 1; hit = true; } else if (out[ax] > hi - r) { out[ax] = hi - r; n[ax] -= 1; hit = true; } }
      for (const b of L.solids) {
        const cx = Math.max(b[0], Math.min(out.x, b[3])), cy = Math.max(b[1], Math.min(out.y, b[4])), cz = Math.max(b[2], Math.min(out.z, b[5])), dx = out.x - cx, dy = out.y - cy, dz = out.z - cz, d = Math.sqrt(dx * dx + dy * dy + dz * dz);
        if (d >= r) continue; hit = true;
        if (d > 1e-5) { const q = (r - d) / d; out.x += dx * q; out.y += dy * q; out.z += dz * q; n.x += dx / d; n.y += dy / d; n.z += dz / d; }
        else { const o = [out.x - b[0], b[3] - out.x, b[4] - out.y, out.z - b[2], b[5] - out.z], i = o.indexOf(Math.min(...o)); if (i === 0) { out.x = b[0] - r; n.x -= 1; } else if (i === 1) { out.x = b[3] + r; n.x += 1; } else if (i === 2) { out.y = b[4] + r; n.y += 1; } else if (i === 3) { out.z = b[2] - r; n.z -= 1; } else { out.z = b[5] + r; n.z += 1; } }
      }
    }
    if (hit) n.normalize(); return hit;
  }
  ground(x, z, max) { let g = 0; for (const b of this.L.solids) if (b[4] <= max && b[4] > g && x > b[0] - BODY * .6 && x < b[3] + BODY * .6 && z > b[2] - BODY * .6 && z < b[5] + BODY * .6) g = b[4]; return g; }
  blocked(x, z, feet, top) { const B = this.L.bounds; if (x < B[0] + BODY || x > B[2] - BODY || z < B[1] + BODY || z > B[3] - BODY) return true; for (const b of this.L.solids) if (b[4] > feet && b[1] < top && x > b[0] - BODY && x < b[3] + BODY && z > b[2] - BODY && z < b[5] + BODY) return true; return false; }
  // slide the rig, one axis at a time
  shift(rig, head, d, eye, step) {
    const feet = head.y - eye, top = head.y + 0.1; for (const ax of ['x', 'z']) { if (!d[ax]) continue; const x = head.x + (ax === 'x' ? d.x : 0), z = head.z + (ax === 'z' ? d.z : 0); if (this.blocked(x, z, feet + step, top) && !this.blocked(head.x, head.z, feet + step, top)) { this.vel[ax] *= -0.1; continue; } rig.position[ax] += d[ax]; head[ax] += d[ax]; this.moved += Math.abs(d[ax]); }
    if (d.y) { const y = Math.min(d.y, this.L.ceil - 0.12 - head.y); if (y < d.y) this.vel.y = Math.min(0, this.vel.y); rig.position.y += y; head.y += y; }
  }
  // o: {rig, head, dt, walk:Vector3 (m/s), arms:bool, eye, jump, hands:[Vector3|null, Vector3|null]}
  update(o, onTouch) {
    const { rig, head, dt, eye } = o; let held = 0; t.set(0, 0, 0);
    if (o.arms) this.hands.forEach((h, i) => {
      const c = o.hands[i]; if (!c) { h.touch = h.on = false; return; } h.on = true;
      const hit = this.resolve(c, h.touch ? R + 0.012 : R, h.shown); h.normal.copy(n);
      if (hit && !h.touch) { h.touch = true; this.resolve(c, R, h.anchor); h.normal.copy(n); onTouch?.(i, h.last.distanceTo(c) / dt); } else if (!hit) h.touch = false;
      h.last.copy(c); if (!h.touch) return; const dx = V().subVectors(h.anchor, c), dn = dx.dot(h.normal); if (dn < 0) dx.addScaledVector(h.normal, -dn); if (dx.length() > 0.35) { h.anchor.copy(h.shown); return; } t.add(dx); held++;
    });
    if (held) {
      t.divideScalar(held); this.shift(rig, head, t, eye, 0.03); this.vel.lerp(t.divideScalar(dt), Math.min(1, dt * 22)); this.vel.clampLength(0, 6.2); this.held = true;
      for (const h of this.hands) if (h.touch) h.shown.copy(h.anchor);
    } else { if (this.held) { this.held = false; this.vel.multiplyScalar(1.12); if (this.vel.length() < 0.5) this.vel.set(0, 0, 0); } this.vel.y -= 9.4 * dt; }
    // body: gravity, floor, sticks
    const step = o.arms ? 0.06 : 0.5, was = head.y; if (!held) this.shift(rig, head, V().copy(this.vel).multiplyScalar(dt).add(V().copy(o.walk).multiplyScalar(dt)), eye, step); else if (o.walk.lengthSq()) this.shift(rig, head, V().copy(o.walk).multiplyScalar(dt), eye, step);
    const g = this.ground(head.x, head.z, Math.max(was, head.y) - eye + step) + eye; this.grounded = head.y <= g + 0.004;
    if (head.y < g) { const up = g - head.y, k = up > 0.08 && !o.arms ? up * Math.min(1, dt * 12) : up; rig.position.y += k; head.y += k; if (this.vel.y < 0) this.vel.y = 0; this.grounded = true; }
    if (this.grounded) { const f = Math.exp(-dt * (o.arms ? 5 : 14)); this.vel.x *= f; this.vel.z *= f; if (o.jump) { this.vel.y = 3.4; this.grounded = false; } }
    for (const h of this.hands) if (h.on && h.touch && !held) h.shown.copy(h.anchor);
  }
}
