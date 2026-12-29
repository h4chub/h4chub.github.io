// How you get about: hands only, no legs. The hand part is a port of GorillaLocomotion by Another Axiom (MIT, see vendor/gorilla-LICENSE.txt),
// so it moves the way your arms already expect, but calmer than Gorilla Tag: hands stay put until you lift them, and only a proper shove jumps. Around it sits a small rigid body: a head, a belly, gravity and friction.
import * as THREE from '../vendor/three.module.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const HAND = .05, G = 9.8, DROP = .48; // DROP: eyes to belly. Let go of everything and the belly is on the floor
const PREC = .995, MAXARM = 1.5, UNSTICK = 1, LIMIT = .45, HOP = 1.8, UP = 3.2, FAST = 4.8, GO = 1.15, WINDOW = .05, MEMORY = .14, HEAD = .115, BELLY = .15;

// ---------- sweeping a ball through the world ----------
const box = new THREE.Box3(), p = V(), e1 = V(), e2 = V(), n = V(), c = V(), q = V(), ap = V(), dir = V(), best = { t: 1, n: V(), pt: V() }, cp = V();
function edge(a, b, o, d, L, r) { // ball against one edge of a triangle, ends included
  e1.subVectors(b, a); ap.subVectors(o, a); const ee = e1.dot(e1), ed = e1.dot(d), ea = e1.dot(ap); if (ee < 1e-12) return; const A = ee - ed * ed, B = ee * ap.dot(d) - ea * ed, C = ee * (ap.dot(ap) - r * r) - ea * ea; let t = -1;
  if (A > 1e-9) { const D = B * B - A * C; if (D < 0) return; t = (-B - Math.sqrt(D)) / A; const s = (ea + t * ed) / ee; if (s >= 0 && s <= 1) { if (t >= 0 && t < best.t) { best.t = t; best.pt.copy(a).addScaledVector(e1, s); best.n.copy(o).addScaledVector(d, t).sub(best.pt).normalize(); } return; } }
  for (const v of [a, b]) { ap.subVectors(o, v); const h = ap.dot(d), k = ap.dot(ap) - r * r, D = h * h - k; if (D < 0) continue; const s = -h - Math.sqrt(D); if (s >= 0 && s < best.t) { best.t = s; best.pt.copy(v); best.n.copy(o).addScaledVector(d, s).sub(v).normalize(); } }
}
export class Space { // the bits of a World that can be bumped into
  constructor(bvh) { this.bvh = bvh; }
  sweep(o, d, r, L) { // d is a unit vector. Like Unity's SphereCast: things already touching at the start don't count
    best.t = L; let hit = false; box.min.set(Math.min(o.x, o.x + d.x * L) - r, Math.min(o.y, o.y + d.y * L) - r, Math.min(o.z, o.z + d.z * L) - r); box.max.set(Math.max(o.x, o.x + d.x * L) + r, Math.max(o.y, o.y + d.y * L) + r, Math.max(o.z, o.z + d.z * L) + r); const was = L;
    this.bvh.shapecast({ intersectsBounds: b => b.intersectsBox(box), intersectsTriangle: tri => {
      const { a, b, c: C } = tri; e1.subVectors(b, a); e2.subVectors(C, a); n.crossVectors(e1, e2); const l = n.length(); if (l < 1e-12) return false; n.divideScalar(l); let D = ap.subVectors(o, a).dot(n); if (D < 0) { D = -D; n.negate(); } const v = d.dot(n);
      if (v < -1e-7) { const t = (r - D) / v; if (t >= 0 && t < best.t) { q.copy(o).addScaledVector(d, t).addScaledVector(n, -r); if (inside(q, a, b, C)) { best.t = t; best.n.copy(n); best.pt.copy(q); return false; } } }
      if (D - r > L) return false; edge(a, b, o, d, L, r); edge(b, C, o, d, L, r); edge(C, a, o, d, L, r); return false; } });
    hit = best.t < was; return hit ? best : null;
  }
  ray(o, d, L) { const R = this.R ||= new THREE.Ray(); R.origin.copy(o); R.direction.copy(d); return this.bvh.raycastFirst(R, THREE.DoubleSide, 0, L); }
  // push a ball out of whatever it is in. Adds the push to out, returns true if it had to
  free(o, r, out, nrm) { let hit = false; for (let i = 0; i < 4; i++) { const h = this.bvh.closestPointToPoint(cp.copy(o).add(out), this.T ||= {}, 0, r); if (!h || h.distance >= r - 1e-4) break; p.copy(o).add(out).sub(h.point); const l = p.length(); if (l < 1e-5) break; p.divideScalar(l); out.addScaledVector(p, r - l); nrm?.push(p.clone()); hit = true; } return hit; }
}
const v0 = V(), v1 = V(), v2 = V();
function inside(P, a, b, C) { v0.subVectors(C, a); v1.subVectors(b, a); v2.subVectors(P, a); const d00 = v0.dot(v0), d01 = v0.dot(v1), d02 = v0.dot(v2), d11 = v1.dot(v1), d12 = v1.dot(v2), k = 1 / (d00 * d11 - d01 * d01), u = (d11 * d02 - d01 * d12) * k, v = (d00 * d12 - d01 * d02) * k; return u >= -1e-5 && v >= -1e-5 && u + v <= 1.00001; }

const F = V(), M = V(), W = V(), end = V(), h0 = { n: V(), t: 0 }, len = v => { const l = v.length(); return l; };
export class Body {
  constructor() { this.vel = V(); this.hands = [0, 1].map(() => ({ last: V(), touch: false, on: false, soft: V(), n: V(0, 1, 0), hit: 0 })); this.hist = []; this.avg = V(); this.throw = V(); this.top = []; this.lastHead = V(); this.lastPos = V(); this.moved = 0; this.grounded = false; this.drop = DROP; this.S = null; }
  // call after teleporting the rig
  reset(space, rig, head, hands) { this.S = space; this.vel.set(0, 0, 0); this.avg.set(0, 0, 0); this.hist.length = this.top.length = 0; this.lastHead.copy(head); this.lastPos.copy(rig.position); this.hands.forEach((h, i) => { h.touch = false; h.on = false; if (hands?.[i]) h.last.copy(hands[i]); }); }
  cast(o, r, mv, prec, out) { // CollisionsSphereCast
    const L = len(mv); if (L < 1e-9) { dir.set(0, -1, 0); } else dir.copy(mv).divideScalar(L); const D = dir.clone(); let h = this.S.sweep(o, D, r * prec, L + r * (1 - prec));
    if (h) { h0.n.copy(h.n); h0.t = h.t; end.copy(h.pt).addScaledVector(h.n, r); F.subVectors(end, o); const fl = len(F); if (fl > 1e-7) { const fd = F.clone().divideScalar(fl), i = this.S.sweep(o, fd, r * prec * prec, fl + r * (1 - prec * prec)); if (i) { end.copy(o).addScaledVector(fd, Math.max(0, h0.t - r * (1 - prec * prec))); h0.n.copy(i.n); } else { const k = this.S.ray(o, fd, fl + r * prec * prec * .999); if (k) { end.copy(o); h0.n.copy(k.face.normal); } } } out.copy(end); return true; }
    if (L > 1e-9) { const k = this.S.ray(o, D, L + r * prec * .999); if (k) { h0.n.copy(k.face.normal); if (h0.n.dot(D) > 0) h0.n.negate(); out.copy(o); return true; } } return false;
  }
  slide(o, r, mv, single, out) { // IterativeCollisionSphereCast
    const to = V().addVectors(o, mv), a = V(), b = V(); if (this.cast(o, r * PREC, mv, PREC, a)) { this.hn = h0.n.clone(); const s = V().subVectors(to, a).projectOnPlane(h0.n).multiplyScalar(single ? .001 : .03); if (this.cast(a, r, s, PREC * PREC, b)) { out.copy(b); return true; } const c1 = V().addVectors(a, s); if (this.cast(c1, r, V().subVectors(to, c1), PREC ** 3, b)) { out.copy(b); return true; } out.copy(a); return true; }
    const l = len(mv); if (l > 1e-9 && this.cast(o, r * PREC * .66, V().copy(mv).multiplyScalar((l + r * PREC * .34) / l), PREC * .66, a)) { this.hn = h0.n.clone(); out.copy(o); return true; } return false;
  }
  turn(deg, rig, head) { const r = deg * Math.PI / 180, Y = V(0, 1, 0); rig.position.sub(head).applyAxisAngle(Y, r).add(head); rig.rotation.y += r; this.avg.applyAxisAngle(Y, r); this.vel.applyAxisAngle(Y, r); for (const h of this.hist) h.d.applyAxisAngle(Y, r); for (const h of this.top) h.v.applyAxisAngle(Y, r); for (const h of this.hands) h.on = h.touch = false; this.lastPos.sub(head).applyAxisAngle(Y, r).add(head); }
  pause(head, rig) { this.vel.set(0, 0, 0); this.hist.length = this.top.length = 0; this.lastHead.copy(head); this.lastPos.copy(rig.position); for (const h of this.hands) h.on = h.touch = false; }
  // blown off your feet: hands hold nothing for a moment
  fling(v, t = .32) { this.vel.multiplyScalar(.25).add(v); this.stun = t; this.grounded = false; this.hist.length = this.top.length = 0; for (const h of this.hands) h.on = h.touch = false; }
  // o: {rig, head, hands:[Vector3|null x2] (where the controllers really are), dt, walk, jump}. Moves rig and head.
  update(o, onTouch) {
    if (this.stun > 0) { this.stun -= o.dt; o = { ...o, hands: [null, null] }; } const { rig, head } = o, dt = Math.min(o.dt, .033), S = this.S, H = this.hands, cur = [0, 1].map(i => { const c = o.hands?.[i]; if (!c) { H[i].on = H[i].touch = false; return null; } const v = c.clone(); const d = v.clone().sub(head), l = d.length(); if (l > MAXARM) v.copy(head).addScaledVector(d, MAXARM / l);
      // a hand that comes back into play may be on the wrong side of the floor or a wall. Reach for it from the head, stop at what's in the way, and ease the difference out
      if (!H[i].on) { H[i].on = true; H[i].soft.set(0, 0, 0); H[i].last.copy(this.slide(head, HAND, V().subVectors(v, head), true, M) ? M : v); H[i].soft.subVectors(H[i].last, v); } const k = H[i].soft.length(); if (k > 1e-4) { H[i].soft.multiplyScalar(Math.max(0, k - .9 * dt) / k); v.add(H[i].soft); } return v; }), at = i => cur[i], col = [false, false], first = [V(), V()], was = H.map(h => h.touch), sp = H.map((h, i) => cur[i] ? h.last.distanceTo(cur[i]) / dt : 0);
    if (dt <= 0) return;
    const go = d => { rig.position.add(d); head.add(d); for (const c of cur) c?.add(d); }, safe = d => { const l = d.length(); if (l < 1e-7) return; const D = F.copy(d).divideScalar(l), h = S.ray(head, D, l + .04); if (h) d.setLength(Math.max(0, h.distance - .04)); go(d); };
    // ---- first the body: falls, lands on its belly, slides to a stop. While a hand is holding on it only sags, and the hand takes that straight back out ----
    if (o.walk && o.walk.lengthSq() > 0) { this.vel.x += (o.walk.x - this.vel.x) * Math.min(1, dt * 12); this.vel.z += (o.walk.z - this.vel.z) * Math.min(1, dt * 12); } if (o.jump && this.grounded) this.vel.y = 3.2;
    const held = was[0] || was[1]; if (held) { this.throw.copy(this.vel); this.vel.set(0, 0, 0); } this.vel.y -= G * dt; const total = this.vel.length() * dt, steps = Math.max(1, Math.min(8, Math.ceil(total / .06))), k = dt / steps; let ground = false; const x0 = head.x, z0 = head.z;
    for (let i = 0; i < steps; i++) { const d = V().copy(this.vel).multiplyScalar(k), nr = [], out = V(); const l = len(d); if (l > 1e-7) { const D = d.clone().divideScalar(l), h = S.sweep(head, D, HEAD, l); if (h) { const N = h.n.clone(); d.copy(D).multiplyScalar(Math.max(0, h.t - .001)); const s = this.vel.dot(N); if (s < 0) this.vel.addScaledVector(N, -s); } } safe(d);
      for (const [y, r] of this.balls()) { nr.length = 0; c.set(head.x, head.y - y, head.z); out.set(0, 0, 0); if (S.free(c, r, out, nr)) { if (out.length() > .08) out.setLength(.08); safe(out); for (const N of nr) { const s = this.vel.dot(N); if (s < 0) this.vel.addScaledVector(N, -s); if (N.y > .5) ground = true; } } } }
    this.grounded = ground; if (ground && !(o.walk && o.walk.lengthSq() > 0)) { const h = Math.hypot(this.vel.x, this.vel.z), f = h > 1e-6 ? Math.max(0, h - 3.2 * dt) / h : 0; this.vel.x *= f; this.vel.z *= f; }
    if (held) this.vel.copy(this.throw);
    for (const i of [0, 1]) if (cur[i]) { W.subVectors(at(i), H[i].last); W.y -= 2 * G * dt * dt; if (this.slide(H[i].last, HAND, W, true, M)) { first[i].copy(was[i] ? H[i].last : M).sub(at(i)); this.vel.set(0, 0, 0); col[i] = true; H[i].n.copy(this.hn); } }
    const both = (col[0] || was[0]) && (col[1] || was[1]), mv = V().addVectors(first[0], first[1]); if (both) mv.multiplyScalar(.5);
    // the head can't go through things, whether it is your arms or your neck that moved it
    W.copy(head).add(mv).sub(this.lastHead); if (this.slide(this.lastHead, HEAD, W, false, M)) { mv.copy(M).sub(this.lastHead); F.copy(head).sub(this.lastHead).add(mv); const l = len(F); mv.copy(M).sub(head); if (l > 1e-6 && S.ray(this.lastHead, F.copy(M).sub(this.lastHead).normalize(), M.distanceTo(this.lastHead) + HEAD * PREC * .9)) mv.copy(this.lastHead).sub(head); }
    { const l = F.copy(head).add(mv).sub(this.lastHead).length(); if (l > 1e-6 && S.ray(this.lastHead, F.divideScalar(l), l + .02)) mv.copy(this.lastHead).sub(head); } go(mv); this.lastHead.copy(head); // whatever happened, never through a surface
    for (const i of [0, 1]) if (cur[i]) { W.subVectors(at(i), H[i].last); if (this.slide(H[i].last, HAND, W, !both, M)) { H[i].last.copy(M); col[i] = true; H[i].n.copy(this.hn); } else H[i].last.copy(at(i)); }
    // Your throw is the fastest you were going in the last moment of holding on, so you don't have to let go at exactly the right time.
    // Hold still for longer than that and there is nothing to throw: pushing yourself up to stand just stands you up.
    this.hist.push({ d: V().subVectors(rig.position, this.lastPos), t: dt }); this.lastPos.copy(rig.position); let T = 0, n = this.hist.length; this.avg.set(0, 0, 0); while (n > 0 && T < WINDOW) { const h = this.hist[--n]; this.avg.add(h.d); T += h.t; } this.hist.splice(0, n); this.avg.divideScalar(T);
    const touching = col[0] || col[1]; if (touching) {
      for (const h of this.top) h.t += dt; this.top.push({ v: this.avg.clone(), t: 0 }); while (this.top[0].t > MEMORY) this.top.shift(); let b = this.avg; for (const h of this.top) if (h.v.lengthSq() > b.lengthSq()) b = h.v; const l = b.length(); this.vel.set(0, 0, 0);
      if (l > LIMIT) { const q = this.boost || 1; this.vel.set(b.x * GO * q, Math.min(UP * q, b.y * q), b.z * GO * q).clampLength(0, FAST * q);
        // a real shove off the ground lifts you even with your hands still down, once your arms slow and your body doesn't
        if (b.y > HOP && this.avg.y < b.y * .8 && [0, 1].every(i => !col[i] || H[i].n.y > .5)) col[0] = col[1] = false; } } else this.top.length = 0;
    for (const i of [0, 1]) if (col[i]) { const g = at(i).distanceTo(H[i].last); if (g > UNSTICK) { F.subVectors(at(i), head); const l = len(F); if (!S.sweep(head, F.divideScalar(l), HAND * PREC, l - HAND)) { H[i].last.copy(at(i)); col[i] = false; } } }
    for (const i of [0, 1]) { if (col[i] && !H[i].touch) onTouch?.(i, sp[i]); H[i].touch = col[i]; H[i].speed = sp[i]; }
    this.lastHead.copy(head); this.moved += Math.hypot(head.x - x0, head.z - z0) + Math.hypot(mv.x, mv.z);
  }
  balls() { const d = this.drop; return d > .7 ? [[0, HEAD], [d * .4, BELLY], [d - BELLY, BELLY]] : [[0, HEAD], [d - BELLY - .11, BELLY * .95], [d - BELLY, BELLY]]; }
}
