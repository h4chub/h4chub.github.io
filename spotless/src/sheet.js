// The whole interface is one object: a clipboard with a job sheet, held in the free hand.
// Black is printed on the form, blue is written on it with the pen. Nothing else is ever on screen.
import * as THREE from '../vendor/three.module.js';
import { sfx } from './audio.js';
import { group } from './assets.js';
import { rng } from './grime.js';
export const C = { paper: '#f7d94c', ink: '#1b1a15', soft: '#6b5d1c', pen: '#1d3fbf', red: '#c42a1c', mark: '#ff8a1f' };
export const print = (px, w = 500) => `${w} ${px}px Archivo, sans-serif`, penFont = px => `${px}px Pen, cursive`;
export const texOf = c => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 8; return t; };
const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const seedOf = s => [...String(s)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
export function wrap(g, text, x, y, w, lh) { let line = ''; for (const word of text.split(' ')) { const t = line ? line + ' ' + word : word; if (g.measureText(t).width > w && line) { g.fillText(line, x, y); y += lh; line = word; } else line = t; } g.fillText(line, x, y); return y + lh; }

// ---------- pen strokes ----------
// draws the first `k` of a line through pts, a bit uneven like a real ballpoint
export function stroke(g, pts, k = 1, w = 6, color = C.pen, seed = 1) {
  if (k <= 0) return; const r = rng(seed), P = []; for (let i = 0; i < pts.length - 1; i++) { const a = pts[Math.max(0, i - 1)], b = pts[i], c = pts[i + 1], d = pts[Math.min(pts.length - 1, i + 2)]; for (let j = 0; j < 9; j++) { const t = j / 9, t2 = t * t, t3 = t2 * t, f = n => .5 * (2 * b[n] + (c[n] - a[n]) * t + (2 * a[n] - 5 * b[n] + 4 * c[n] - d[n]) * t2 + (3 * b[n] - a[n] - 3 * c[n] + d[n]) * t3); P.push([f(0), f(1)]); } } P.push(pts[pts.length - 1]);
  g.strokeStyle = color; g.lineCap = g.lineJoin = 'round'; const n = Math.max(1, Math.round((P.length - 1) * Math.min(1, k))); let lw = w; for (let i = 0; i < n; i++) { lw += (w * (.8 + r() * .45) - lw) * .3; g.lineWidth = lw; g.beginPath(); g.moveTo(...P[i]); g.lineTo(...P[i + 1]); g.stroke(); }
}
export const tick = (g, x, y, s, k = 1, seed = 1, color) => { const r = rng(seed), j = () => (r() - .5) * s * .16; stroke(g, [[x + j(), y + s * .5 + j()], [x + s * .2, y + s * .72], [x + s * .36 + j(), y + s * .98], [x + s * .62, y + s * .42], [x + s * 1.12 + j(), y - s * .22 + j()]], k, s * .15, color, seed); };
export const loop = (g, x, y, w, h, k = 1, seed = 1, lw = 6, color) => { const r = rng(seed), P = [], a0 = 3.6 + r() * .5, n = 15; for (let i = 0; i <= n; i++) { const t = i / n, a = a0 + t * 6.9, q = 1 + (t - .5) * .13 + (r() - .5) * .05; P.push([x + w / 2 + Math.cos(a) * w / 2 * q, y + h / 2 + Math.sin(a) * h / 2 * q]); } stroke(g, P, k, lw, color, seed); };
export const scribble = (g, x, y, w, h, k = 1, seed = 1, lw = 9, color) => { const r = rng(seed), n = Math.ceil(w / 17), P = []; for (let i = 0; i <= n; i++) P.push([x + i / n * w + (i % 2 ? 20 : 0) + (r() - .5) * 9, i % 2 ? y + r() * h * .14 : y + h - r() * h * .14]); stroke(g, P, k, lw, color, seed); };
export const tally = (g, n, x, y, h, seed = 1) => { const r = rng(seed); for (let i = 0; i < n; i++) { if (i % 5 === 4) { stroke(g, [[x - h * 1.42, y + h * .82], [x + h * .1, y + h * .2]], 1, 5, C.pen, seed + i); x += h * .42; } else { stroke(g, [[x + r() * 5, y + r() * 5], [x - 3 + r() * 6, y + h - r() * 5]], 1, 5, C.pen, seed + i); x += h * .36; } } return x; };

// one sheet of carbon-copy paper, made once
const papers = new Map();
function paper(w, h) {
  const key = w + 'x' + h; if (papers.has(key)) return papers.get(key); const c = mk(w, h), g = c.getContext('2d'), r = rng(w * 3 + h); g.fillStyle = C.paper; g.fillRect(0, 0, w, h);
  for (let i = 0; i < w * h / 420; i++) { g.strokeStyle = r() < .5 ? 'rgba(120,90,0,.07)' : 'rgba(255,255,230,.12)'; g.lineWidth = 1 + r(); const x = r() * w, y = r() * h, a = r() * 6.3, l = 3 + r() * 9; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
  if (h > 1000) { // a thumb that has been cleaning drains
    g.save(); g.translate(10, h - 300); g.rotate(-.5); g.strokeStyle = 'rgba(66,44,18,.3)'; g.lineWidth = 3.2; for (let i = 1; i < 10; i++) { g.setLineDash([18 + r() * 40, 2 + r() * 9]); g.beginPath(); g.ellipse(r() * 3, i * 1.6, i * 5, i * 7.4, 0, 0, 6.3); g.stroke(); } g.setLineDash([]); g.restore();
    const s = g.createLinearGradient(0, 0, 0, 96); s.addColorStop(0, 'rgba(60,40,0,.4)'); s.addColorStop(1, 'rgba(60,40,0,0)'); g.fillStyle = s; g.fillRect(0, 0, w, 96); }
  papers.set(key, c); return c;
}

const blank = s => { s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n if(!gl_FrontFacing) diffuseColor.rgb=mix(vec3(.86,.64,.075),diffuseColor.rgb,.1);'); };
export class Page { // a canvas on a piece of paper, with places you can press
  constructor(w, h, metres, draw, o = {}) {
    this.w = w; this.h = h; this.mw = metres; this.mh = metres * h / w; this.draw = draw; this.btns = []; this.hot = null; this.cv = mk(w, h); this.g = this.cv.getContext('2d'); this.tex = texOf(this.cv); this.hl = 1; this.mark = null; this.geo = new THREE.PlaneGeometry(this.mw, this.mh, 1, o.bend ? 16 : 1);
    this.mesh = new THREE.Mesh(this.geo, new THREE.MeshBasicMaterial({ map: this.tex, side: THREE.DoubleSide, toneMapped: false, color: '#f2f2f2' })); this.mesh.visible = false;
    // the back of the paper is blank, with the ink just showing through
    this.mesh.material.onBeforeCompile = blank;
  }
  render() { const g = this.g; this.btns = []; g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.drawImage(paper(this.w, this.h), 0, 0); g.textBaseline = 'alphabetic'; g.textAlign = 'left'; this.draw(g, this); this.tex.needsUpdate = true; }
  text(s, x, y, px, w = 500, color = C.ink, align = 'left', track = 0) { const g = this.g; g.font = print(px, w); g.fillStyle = color; g.textAlign = align; g.letterSpacing = track + 'px'; g.fillText(s, x, y); g.textAlign = 'left'; g.letterSpacing = '0px'; }
  pen(s, x, y, px, o = {}) { const g = this.g; g.save(); g.translate(x, y); g.rotate(o.rot ?? -.018); g.font = penFont(px); g.fillStyle = g.strokeStyle = o.color || C.pen; g.lineWidth = px * .012; g.textAlign = o.align || 'left'; g.fillText(s, 0, 0); g.strokeText(s, 0, 0); const w = g.measureText(s).width; g.restore(); return w; }
  rule(y, h = 2, x = 70, w = this.w - 140) { this.g.fillStyle = C.ink; this.g.fillRect(x, y, w, h); }
  // anything pressable. Looking at it runs a highlighter over it, pressing it writes on the form first.
  spot(id, x, y, w, h, on, o = {}) {
    this.btns.push({ id, x, y, w, h, on, off: o.off, now: o.now }); if (this.hot !== id || o.off || o.bare) return; const g = this.g, r = rng(seedOf(id)), k = this.hl, e = () => (r() - .5) * 12; g.save(); g.globalCompositeOperation = 'multiply'; g.fillStyle = C.mark; g.globalAlpha = .52; g.beginPath(); g.moveTo(x - 8 + e(), y + e()); g.lineTo(x + (w + 10) * k, y + 4 + e()); g.lineTo(x + (w + 2) * k + 6 + e(), y + h + e()); g.lineTo(x + e(), y + h - 3 + e()); g.fill(); g.restore();
  }
  pressed(id) { return this.mark?.id === id ? Math.min(1, this.mark.t / .16) : 0; }
  // a line of the form with a tick box
  row(id, y, h, name, sub, on, o = {}) {
    const g = this.g, x = o.x ?? 70, w = o.w ?? this.w - 140, b = o.box ?? Math.min(76, h * .5), px = o.px ?? Math.min(84, h * .5), a = o.off ? .35 : 1; this.spot(id, x, y + 5, w, h - 8, on, o); g.globalAlpha = a; g.strokeStyle = C.ink; g.lineWidth = b > 50 ? 5 : 3.5; g.strokeRect(x + 6, y + h / 2 - b / 2, b, b); const tx = x + b + (b > 50 ? 42 : 26); this.text(name, tx, y + h / 2 + px * .35 - (sub ? px * .25 + 7 : 0), px, o.weight ?? 800, C.ink, 'left', -px * .02); if (sub) this.text(sub, tx + 2, y + h / 2 + px * .3 + 29, Math.max(29, px * .4), 500, C.ink); this.rule(y + h, 2, x, w); g.globalAlpha = 1; const k = o.done ? 1 : this.pressed(id); if (k) tick(g, x + 8, y + h / 2 - b / 2, b * .95, k, seedOf(id)); return y + h;
  }
  // "circle one", like every form ever printed
  choice(id, y, name, opts, cur, on, off) { const g = this.g; g.globalAlpha = off ? .35 : 1; this.text(name, 76, y, 34, 500); let x = 1024 - 70; [...opts].reverse().forEach(([v, s]) => { g.font = print(34, 800); const w = g.measureText(s).width; x -= w + 22; this.spot(id + v, x - 20, y - 46, w + 40, 66, () => on(v), { off: off || v === cur, now: 1 }); this.text(s, x, y, 34, 800); if (v === cur) loop(g, x - 24, y - 50, w + 48, 70, this.inked?.id === id ? this.inked.k : 1, seedOf(id + v), 5.5); x -= 46; }); g.globalAlpha = 1; this.rule(y + 32); return y + 86; }
  local(o, d) { const inv = new THREE.Matrix4().copy(this.mesh.matrixWorld).invert(); return [o.clone().applyMatrix4(inv), d?.clone().transformDirection(inv)]; }
  at(x, y) { return Math.abs(x) > this.mw / 2 || Math.abs(y) > this.mh / 2 ? null : { x: (x / this.mw + .5) * this.w, y: (.5 - y / this.mh) * this.h, point: new THREE.Vector3(x, y, .001).applyMatrix4(this.mesh.matrixWorld) }; }
  hit(o, d) { const [a, b] = this.local(o, d); if (b.z >= -1e-4) return null; const t = -a.z / b.z; return t < 0 ? null : this.at(a.x + b.x * t, a.y + b.y * t); }
  // the pen's tip touching the paper counts as a press
  poke(tip) { const [a] = this.local(tip); if (a.z > .05 || a.z < -.04) { this.tipZ = a.z; return null; } const h = this.at(a.x, a.y); if (h) { h.near = true; h.press = a.z < .003 && this.tipZ >= .003; } this.tipZ = a.z; return h; }
  point(h, press) {
    if (this.mark) return {}; const b = h && this.btns.find(b => !b.off && h.x >= b.x && h.x <= b.x + b.w && h.y >= b.y && h.y <= b.y + b.h), id = b?.id ?? null, ch = id !== this.hot; if (ch) { this.hot = id; this.hl = 0; if (id) sfx.hover(); this.dirty = true; }
    const go = !!(b && press); if (go) { sfx.scratch(); if (b.now) b.on?.(); else this.mark = { id, t: 0, on: b.on }; } return { over: !!b, changed: ch && !!id, clicked: go };
  }
  tickOver(dt) { if (this.hl < 1) { this.hl = Math.min(1, this.hl + dt * 9); this.dirty = true; } if (this.inked) { this.inked.k += dt * 5; this.dirty = true; if (this.inked.k >= 1) this.inked = null; } if (this.mark) { const m = this.mark; m.t += dt; this.dirty = true; if (m.t > .24) { this.mark = null; m.on?.(); } } if (this.dirty) { this.dirty = false; this.render(); } }
}

const lift = (geo, h, a) => { // peel a page back over the clip: flat at the top, bending towards the bottom
  const p = geo.attributes.position, n = p.count / 2 - 1, s = h / n; let y = h / 2, z = 0; for (let i = 0; i <= n; i++) { const t = i / n, q = a * Math.min(1, t * 2.4) * (.75 + .25 * t); if (i) { y -= Math.cos(q) * s; z += Math.sin(q) * s; } for (const k of [0, 1]) { p.setY(i * 2 + k, y); p.setZ(i * 2 + k, z); } } p.needsUpdate = true;
};
export class Clipboard extends Page {
  constructor(draw) {
    super(1024, 1428, .228, draw, { bend: 1 }); this.root = new THREE.Group(); this.tilt = new THREE.Group(); this.root.add(this.tilt); this.tilt.add(group('board')); this.mesh.position.set(0, -.008, .0042); this.tilt.add(this.mesh);
    this.oldCv = mk(1024, 1428); this.oldTex = texOf(this.oldCv); this.old = new THREE.Mesh(this.geo.clone(), this.mesh.material.clone()); this.old.material.map = this.oldTex; this.old.material.onBeforeCompile = blank; this.old.position.copy(this.mesh.position); this.old.visible = false; this.tilt.add(this.old); this.root.visible = false; this.open = false; this.k = 0; this.flip = null; this.jolt = 0; this.root.traverse(o => { o.frustumCulled = false; });
  }
  show(v = true) { if (v === this.open) { if (v) this.render(); return; } this.open = v; this.mark = null; this.hot = null; if (v) { this.root.visible = this.mesh.visible = true; this.render(); sfx.paper(); } else { this.flip = null; sfx.back(); } }
  // swap to another page: forwards peels this one away, back drops the last one down again
  turn(back) { if (!this.open) return this.render(); this.oldCv.getContext('2d').drawImage(this.cv, 0, 0); this.oldTex.needsUpdate = true; this.old.visible = true; this.flip = { t: 0, back }; this.mark = null; this.hot = null; this.render(); sfx.paper(); }
  update(dt) {
    if (!this.root.visible) return; this.k = Math.max(0, Math.min(1, this.k + (this.open ? dt * 5.2 : -dt * 7.5))); const e = 1 - (1 - this.k) ** 3, s = this.open ? Math.sin(this.k * 3.14) * .05 : 0; this.jolt *= Math.exp(-dt * 16); this.tilt.position.set(0, -.13 * (1 - e), -.02 * (1 - e) - this.jolt * .014); this.tilt.rotation.set(-1.15 * (1 - e) - this.jolt * .09, 0, .22 * (1 - e) - s); this.tilt.scale.setScalar(.55 + .45 * e); if (!this.open && !this.k) { this.root.visible = this.mesh.visible = false; return; }
    if (this.flip) { const f = this.flip; f.t = Math.min(1, f.t + dt * 3.6); const q = f.t < .5 ? 2 * f.t * f.t : 1 - (2 - 2 * f.t) ** 2 / 2, top = f.back ? this.mesh : this.old, under = f.back ? this.old : this.mesh; lift(under.geometry, this.mh, 0); lift(top.geometry, this.mh, 3.05 * (f.back ? 1 - q : q)); top.position.z = .0052; under.position.z = .0042; if (f.t >= 1) { this.flip = null; this.old.visible = false; lift(this.mesh.geometry, this.mh, 0); this.mesh.position.z = .0042; } }
    this.tickOver(dt);
  }
}

// ---------- the tool range, printed as little engravings ----------
export function engrave(renderer, object, size = 300) {
  const box = new THREE.Box3().setFromObject(object), c = box.getCenter(new THREE.Vector3()), s = box.getSize(new THREE.Vector3()), R = s.length() / 2, cam = new THREE.OrthographicCamera(-R, R, R, -R, .01, R * 6), sc = new THREE.Scene(); cam.position.set(c.x + R * 2.4, c.y + R * .75, c.z - R * .6); cam.lookAt(c); const L = new THREE.DirectionalLight('#fff', 2.6); L.position.set(.6, 1, -.2); sc.add(new THREE.HemisphereLight('#fff', '#555', 1.3), L, object);
  const rt = new THREE.WebGLRenderTarget(size, size, { colorSpace: THREE.SRGBColorSpace }), px = new Uint8Array(size * size * 4), was = renderer.getClearAlpha(), xr = renderer.xr.enabled; renderer.xr.enabled = false; renderer.setClearAlpha(0); renderer.setRenderTarget(rt); renderer.clear(); renderer.render(sc, cam); renderer.readRenderTargetPixels(rt, 0, 0, size, size, px); renderer.setRenderTarget(null); renderer.setClearAlpha(was); renderer.xr.enabled = xr; rt.dispose();
  const cv = mk(size, size), g = cv.getContext('2d'), im = g.createImageData(size, size), A = (x, y) => px[(Math.max(0, Math.min(size - 1, size - 1 - y)) * size + Math.max(0, Math.min(size - 1, x))) * 4 + 3] / 255, B = (x, y) => { const i = (Math.max(0, Math.min(size - 1, size - 1 - y)) * size + Math.max(0, Math.min(size - 1, x))) * 4; return (px[i] * .35 + px[i + 1] * .5 + px[i + 2] * .15) / 255; };
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { const a = A(x, y), l = B(x, y); let e = Math.max(...[[2, 0], [-2, 0], [0, 2], [0, -2]].map(([i, j]) => Math.max(Math.abs(A(x + i, y + j) - a), a > .5 && A(x + i, y + j) > .5 ? (Math.abs(B(x + i, y + j) - l) > .13 ? 1 : 0) : 0))); let k = e; if (a > .5) k = Math.max(k, l < .2 ? 1 : l < .42 ? ((x + y) % 7 < 3 ? 1 : 0) : l < .6 ? ((x + y) % 7 < 1 ? .9 : 0) : 0); const i = (y * size + x) * 4; im.data[i] = 27; im.data[i + 1] = 26; im.data[i + 2] = 21; im.data[i + 3] = k * 255; }
  g.putImageData(im, 0, 0); return cv;
}
// red rubber stamp with patchy ink
let stampCv = null;
export function stamp() {
  if (stampCv) return stampCv; const c = stampCv = mk(820, 330), g = c.getContext('2d'), r = rng(12); g.strokeStyle = g.fillStyle = C.red; g.lineWidth = 14; g.strokeRect(14, 14, 792, 302); g.lineWidth = 5; g.strokeRect(34, 34, 752, 262); g.font = print(126, 900); g.textAlign = 'center'; g.letterSpacing = '-3px'; g.fillText('SPOTLESS', 410, 186); g.letterSpacing = '3px'; g.font = print(42, 800); g.fillText('INSPECTED ' + new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }).toUpperCase(), 412, 262);
  g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 2600; i++) { g.globalAlpha = r() * .8; g.beginPath(); g.arc(r() * 820, r() * 330, r() * r() * 5.5, 0, 7); g.fill(); } return c;
}
// a player's name: the game's own lettering, white with a heavy outline, nothing behind it
export function nametag(text, h = .155) {
  const cv = mk(8, 8), g = cv.getContext('2d'), F = print(150, 900); text = text.toUpperCase(); g.font = F; g.letterSpacing = '-4px'; const w = Math.ceil(g.measureText(text).width) + 60, H = 190; cv.width = w; cv.height = H; g.font = F; g.letterSpacing = '-4px'; g.textAlign = 'center'; g.lineJoin = 'round'; g.strokeStyle = C.ink; g.lineWidth = 34; g.strokeText(text, w / 2, 148); g.fillStyle = '#fff'; g.fillText(text, w / 2, 148);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: texOf(cv), transparent: true, toneMapped: false })); s.scale.set(h * w / H, h, 1); s.renderOrder = 15; return s;
}
// masking tape with a name on it
export function tape(text, o = {}) {
  const cv = mk(8, 8), g = cv.getContext('2d'); g.font = penFont(84); const w = Math.ceil(g.measureText(text).width) + 76, h = 104; cv.width = w; cv.height = h; const r = rng(seedOf(text)); g.fillStyle = '#ece3c8'; g.beginPath(); g.moveTo(8, 4); g.lineTo(w - 8, 6); for (let y = 6; y < h - 4; y += 9) g.lineTo(w - 3 - r() * 11, y); g.lineTo(w - 8, h - 5); g.lineTo(8, h - 4); for (let y = h - 6; y > 4; y -= 9) g.lineTo(3 + r() * 11, y); g.fill(); g.font = penFont(84); g.fillStyle = g.strokeStyle = o.ink || C.ink; g.lineWidth = 1.5; g.textAlign = 'center'; g.fillText(text, w / 2, 78); g.strokeText(text, w / 2, 78);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: texOf(cv), transparent: true, depthTest: !o.top, toneMapped: false })), m = o.h || .05; s.scale.set(m * w / h, m, 1); s.renderOrder = 23; return s;
}
