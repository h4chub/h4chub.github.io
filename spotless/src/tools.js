// The five tools: what they look like, how far they reach and what they do to dirt.
import * as THREE from '../vendor/three.module.js';
import { group } from './assets.js';

export const TICK = 1 / 36;
// Rates are per tick at the centre of the brush, on a 0-255 mask.
export const TOOLS = [
  { id: 'washer', name: 'Pressure washer', hint: 'Blasts dust and grime from range', reach: 7, kind: 'jet', tip: [0, 0.012, -0.675], color: '#ffd21f',
    fx: { radius: 0.055, hard: 2.2, r: 95, g: 34, b: 13, a: -85, boost: 3 } },
  { id: 'sponge', name: 'Sponge', hint: 'Scrubs off baked-on grime', reach: 1.25, kind: 'pad', tip: [0, 0, -0.12], color: '#ff8a3d',
    fx: { radius: 0.12, hard: 2.4, r: 60, g: 62, b: 9, a: -4, boost: 2.6, suds: 26 } },
  { id: 'foam', name: 'Foam gun', hint: 'Softens slime and grime 3x', reach: 4, kind: 'jet', tip: [0, 0.02, -0.41], color: '#ff5fa2',
    fx: { radius: 0.17, hard: 1.6, r: 0, g: 0, b: 0, a: 34, boost: 1 } },
  { id: 'scraper', name: 'Squeegee', hint: 'Slices slime and foam clean off', reach: 1.25, kind: 'pad', tip: [0, 0, -0.12], color: '#3cc8ff',
    fx: { radius: 0.036, hard: 6, r: 50, g: 14, b: 120, a: -255, boost: 3 } },
  { id: 'vacuum', name: 'Vacuum', hint: 'Eats dust, foam and litter', reach: 1.7, kind: 'suck', tip: [0, -0.01, -0.64], color: '#e5342e',
    fx: { radius: 0.17, hard: 1.8, r: 110, g: 0, b: 0, a: -40, boost: 1 } },
];
export const toolIndex = id => TOOLS.findIndex(t => t.id === id);

const steel = new THREE.MeshStandardMaterial({ color: '#dfe5e8', roughness: 0.25, metalness: 0.85 }), poleGeo = new THREE.CylinderGeometry(0.009, 0.009, 1, 12);
// Every model points down -Z with the hand at the origin. The sponge and squeegee get a telescopic pole and a head that rides the surface.
export function toolModel(id) {
  const g = group(id); if (id === 'sponge' || id === 'scraper') { const pole = new THREE.Mesh(poleGeo, steel), head = group(id + 'head'); g.add(pole, head); g.userData = { pole, head }; restHead(g); }
  return g;
}
const q0 = new THREE.Quaternion(), rest = new THREE.Vector3(0, 0, -0.3), base = new THREE.Vector3(0, 0, -0.06), up = new THREE.Vector3(0, 1, 0), dv = new THREE.Vector3();
export function setHead(g, pos, quat) { // tool-local pose for the head
  const { pole, head } = g.userData; head.position.copy(pos); head.quaternion.copy(quat);
  dv.set(0, 0, 0.05).applyQuaternion(quat).add(pos).sub(base); const l = dv.length(); pole.scale.y = l; pole.position.copy(base).addScaledVector(dv, 0.5); pole.quaternion.setFromUnitVectors(up, dv.divideScalar(l || 1));
}
export function restHead(g) { setHead(g, rest, q0); }

// Paint jobs from the shop. Only the coloured plastic changes: rubber, steel and stickers in black and white stay as they are.
const COATS = [null, '#e01b1b', '#1746e8', '#e9edf0', '#ffb81f', 'rainbow'], coats = new Map(), hue = new THREE.Color();
function coat(geo, mat, n) {
  const k = geo.uuid + n; if (coats.has(k)) return coats.get(k); const c = geo.attributes.color, P = geo.attributes.position, out = new Float32Array(P.count * 3), g = new THREE.BufferGeometry(); let any = false;
  for (const a in geo.attributes) g.setAttribute(a, geo.attributes[a]); g.setIndex(geo.index); g.boundingSphere = geo.boundingSphere;
  for (let i = 0; i < P.count; i++) { let r = c.getX(i), G = c.getY(i), b = c.getZ(i); const hi = Math.max(r, G, b), lo = Math.min(r, G, b); if (hi > .12 && (hi - lo) / hi > .55) { any = true; if (n === 5) hue.setHSL(((P.getZ(i) * 2.2 + P.getY(i)) % 1 + 1) % 1, .95, .52); else hue.set(COATS[n]); const v = .55 + .45 * Math.min(1, hi); r = hue.r * v; G = hue.g * v; b = hue.b * v; } out.set([r, G, b], i * 3); }
  let m = mat; if (any) { g.setAttribute('color', new THREE.BufferAttribute(out, 3)); if (n === 3 || n === 4) { m = mat.clone(); m.metalness = .92; m.roughness = .2; m.envMapIntensity = 1.5; } } const res = [any ? g : geo, m]; coats.set(k, res); return res;
}
export function paintTool(model, n = 0) { if (model.userData.coat === n) return; model.userData.coat = n; model.traverse(o => { if (!o.isMesh || !o.geometry.attributes.color) return; const [g, m] = o.userData.plain ??= [o.geometry, o.material]; [o.geometry, o.material] = n && COATS[n] ? coat(g, m, n) : [g, m]; }); }

// ---------- jets ----------
export class Jet {
  constructor(scene) {
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(18), 3)); geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array([.5, 0, .5, 0, 0, 1, 1, 1, .5, 1, .5, 0]), 2)); geo.setIndex([0, 2, 4, 0, 4, 3]);
    this.u = { t: { value: 0 }, c: { value: new THREE.Color('#dff4ff') }, k: { value: 1 } };
    this.mesh = new THREE.Mesh(geo, new THREE.ShaderMaterial({
      side: 2, transparent: true, depthWrite: false, uniforms: this.u, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec2 v;uniform float t,k;uniform vec3 c;float h(float n){return fract(sin(n*91.7)*4375.5);}
      void main(){float w=(v.x-.5)/max(v.y,.02)+.5;float s=0.;for(float i=1.;i<4.;i++){float q=w*(9.*i),j=floor(q);s+=smoothstep(.5,.0,abs(fract(q)-.5))*step(.35,h(j+i*31.))*smoothstep(.1,.9,fract(v.y*(1.5+h(j))-t*(5.+3.*h(j+7.))));}
      float e=smoothstep(0.,.12,w)*smoothstep(1.,.88,w);gl_FragColor=vec4(c,clamp((.16+.3*s)*e*k,0.,.85)*(1.1-.35*v.y));
      #include <colorspace_fragment>
      }`,
    }));
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 6; this.mesh.visible = false; scene.add(this.mesh);
  }
  set(tip, a, b, time, strength, color) {
    const p = this.mesh.geometry.attributes.position, m = [(a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2];
    [[tip.x, tip.y, tip.z], [tip.x, tip.y, tip.z], [a.x, a.y, a.z], [b.x, b.y, b.z], m, m].forEach((v, i) => p.setXYZ(i, ...v)); p.needsUpdate = true;
    this.u.t.value = time; this.u.k.value = strength; this.u.c.value.set(color); this.mesh.visible = true;
  }
  hide() { this.mesh.visible = false; }
}

// ---------- particles ----------
export class Particles {
  constructor(scene, n = 420) {
    this.n = n; this.i = 0; this.pos = new Float32Array(n * 3); this.vel = new Float32Array(n * 3); this.col = new Float32Array(n * 4); this.size = new Float32Array(n); this.life = new Float32Array(n); this.max = new Float32Array(n).fill(1); this.g = new Float32Array(n); this.a = new Float32Array(n); this.grow = new Float32Array(n);
    const geo = this.geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(this.pos, 3)); geo.setAttribute('col', new THREE.BufferAttribute(this.col, 4)); geo.setAttribute('size', new THREE.BufferAttribute(this.size, 1));
    this.u = { h: { value: 900 } };
    this.mesh = new THREE.Points(geo, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: this.u,
      vertexShader: 'attribute vec4 col;attribute float size;uniform float h;varying vec4 c;void main(){c=col;vec4 m=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*m;gl_PointSize=min(160.,size*projectionMatrix[1][1]*h*.5/max(.05,-m.z));}',
      fragmentShader: 'varying vec4 c;void main(){vec2 p=gl_PointCoord-.5;float d=length(p)*2.;if(d>1.||c.a<.01)discard;gl_FragColor=vec4(c.rgb*(1.05-.25*d),c.a*smoothstep(1.,.55,d));\n#include <colorspace_fragment>\n}',
    }));
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 7; scene.add(this.mesh); this.tmp = new THREE.Color();
  }
  emit(p, v, spread, color, size, life, gravity = -4, alpha = 0.9, grow = 0) {
    const i = this.i = (this.i + 1) % this.n, r = () => (Math.random() - 0.5) * 2; this.tmp.set(color);
    this.pos.set([p.x, p.y, p.z], i * 3); this.vel.set([v.x + r() * spread, v.y + r() * spread, v.z + r() * spread], i * 3); this.col.set([this.tmp.r, this.tmp.g, this.tmp.b, alpha], i * 4);
    this.size[i] = size * (0.6 + Math.random() * 0.8); this.life[i] = this.max[i] = life * (0.6 + Math.random() * 0.7); this.g[i] = gravity; this.a[i] = alpha; this.grow[i] = grow;
  }
  update(dt) {
    for (let i = 0; i < this.n; i++) {
      if (this.life[i] <= 0) { this.col[i * 4 + 3] = 0; continue; }
      this.life[i] -= dt; const k = i * 3; this.vel[k + 1] += this.g[i] * dt;
      for (let j = 0; j < 3; j++) this.pos[k + j] += this.vel[k + j] * dt;
      this.size[i] += this.grow[i] * dt; this.col[i * 4 + 3] = this.a[i] * Math.max(0, Math.min(1, this.life[i] / this.max[i] * 2));
    }
    for (const n of ['position', 'col', 'size']) this.geo.attributes[n].needsUpdate = true;
  }
}
