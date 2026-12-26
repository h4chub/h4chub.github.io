// Swapping tools: hold grip and the five tools hang in the air around your hand. No panel behind them.
import * as THREE from '../vendor/three.module.js';
import { TOOLS, toolModel } from './tools.js';
import { tape } from './sheet.js';
export class Wheel {
  constructor(scene) {
    this.group = new THREE.Group(); this.group.visible = false; scene.add(this.group); this.sel = -1; this.R = 0.17; this.k = 0; this.slots = []; this.names = TOOLS.map(t => { const s = tape(t.name, { h: .04, top: true }); s.position.set(0, 0, .02); s.visible = false; this.group.add(s); return s; });
    TOOLS.forEach((t, i) => {
      const m = toolModel(t.id), h = new THREE.Group(), box = new THREE.Box3().setFromObject(m), c = box.getCenter(new THREE.Vector3()), s = box.getSize(new THREE.Vector3()); m.position.sub(c); h.add(m);
      h.scale.setScalar(0.15 / Math.max(s.x, s.y, s.z)); h.rotation.set(0.35, -1.0, 0.25); h.position.set(Math.sin(i / 5 * 6.283) * this.R, Math.cos(i / 5 * 6.283) * this.R, 0.03); h.userData.s = h.scale.x; this.group.add(h); this.slots.push(h);
    });
  }
  pick(i) { this.sel = i; this.names.forEach((n, j) => { n.visible = j === i; }); }
  open(pos, look, cur) { this.group.visible = true; this.group.position.copy(pos); this.group.lookAt(look); this.group.updateMatrixWorld(); this.k = 0; this.pick(cur); }
  // returns true when the chosen tool changed
  aim(o, d) {
    const inv = new THREE.Matrix4().copy(this.group.matrixWorld).invert(), a = o.clone().applyMatrix4(inv), b = d.clone().transformDirection(inv); if (b.z > -0.01) return false;
    const t = -a.z / b.z, x = a.x + b.x * t, y = a.y + b.y * t; if (Math.hypot(x, y) < 0.055) return false; const n = ((Math.round(Math.atan2(x, y) / 6.283 * 5) % 5) + 5) % 5; if (n === this.sel) return false; this.pick(n); return true;
  }
  update(dt) { if (!this.group.visible) return; this.k = Math.min(1, this.k + dt * 7); const e = 1 - (1 - this.k) ** 3; this.slots.forEach((h, i) => { const s = h.userData.s * (i === this.sel ? 1.45 : .85), a = i / 5 * 6.283; h.scale.setScalar(h.scale.x + (s - h.scale.x) * Math.min(1, dt * 14)); h.position.set(Math.sin(a) * this.R * e, Math.cos(a) * this.R * e, .03 + (i === this.sel ? .03 : 0)); }); }
  close() { this.group.visible = false; return this.sel; }
}
