// Noise everything else is made of.
import * as THREE from '../vendor/three.module.js';
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------- shared tiling noise ----------
const N = 512;
const smooth = t => t * t * (3 - 2 * t);

function tileFbm(size, cells, octaves, seed) {
  const out = new Float32Array(size * size), r = rng(seed);
  let amp = 1, total = 0;
  for (let o = 0; o < octaves; o++, cells *= 2, amp *= 0.5) {
    const g = new Float32Array(cells * cells).map(r);
    total += amp;
    for (let y = 0; y < size; y++) {
      const fy = y / size * cells, y0 = fy | 0, ty = smooth(fy - y0), y1 = (y0 + 1) % cells;
      for (let x = 0; x < size; x++) {
        const fx = x / size * cells, x0 = fx | 0, tx = smooth(fx - x0), x1 = (x0 + 1) % cells;
        const a = g[y0 * cells + x0], b = g[y0 * cells + x1], c = g[y1 * cells + x0], d = g[y1 * cells + x1];
        out[y * size + x] += amp * (a + (b - a) * tx + (c - a + (a - b - c + d) * tx) * ty);
      }
    }
  }
  return out.map(v => v / total);
}
// Rank-equalise so that "threshold t" really means "covers 1-t of the area".
function equalise(arr) {
  const s = Float32Array.from(arr).sort(), n = s.length;
  const lut = new Float32Array(1025);
  let j = 0;
  for (let i = 0; i <= 1024; i++) { while (j < n && s[j] < i / 1024) j++; lut[i] = j / n; }
  return arr.map(v => lut[Math.min(1024, (v * 1024) | 0)]);
}
function bubbles(size, cells, seed) {
  const r = rng(seed), px = new Float32Array(cells * cells), py = px.slice(), pr = px.slice(), out = new Float32Array(size * size);
  for (let i = 0; i < px.length; i++) { px[i] = r(); py[i] = r(); pr[i] = 0.45 + r() * 0.5; }
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const fx = x / size * cells, fy = y / size * cells, cx = fx | 0, cy = fy | 0;
    let h = 0;
    for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) {
      const k = ((cy + j + cells) % cells) * cells + (cx + i + cells) % cells;
      const dx = cx + i + px[k] - fx, dy = cy + j + py[k] - fy, d = (dx * dx + dy * dy) / (pr[k] * pr[k]);
      if (d < 1) h = Math.max(h, Math.sqrt(1 - d) * pr[k]);
    }
    out[y * size + x] = h;
  }
  return out;
}
const fine = equalise(tileFbm(N, 8, 6, 11));
const bub = bubbles(N, 26, 37);
export const noiseTex = (() => {
  const d = new Uint8Array(N * N * 4), r = rng(5);
  for (let i = 0; i < N * N; i++) { d[i * 4] = fine[i] * 255; d[i * 4 + 1] = bub[i] * 255; d[i * 4 + 2] = r() * 255; d[i * 4 + 3] = 255; }
  const t = new THREE.DataTexture(d, N, N);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true;
  return t;
})();
// Solid noise, so dirt runs straight through corners. 0..1, evenly spread.
const S3 = 32, lattice = (() => { const r = rng(77), a = new Float32Array(S3 ** 3).map(r); return a; })();
const v3 = (x, y, z) => { const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), u = smooth(x - X), v = smooth(y - Y), w = smooth(z - Z), i = (a, b, c) => lattice[((X + a) & 31) + 32 * (((Y + b) & 31) + 32 * ((Z + c) & 31))], l = (a, b, t) => a + (b - a) * t; return l(l(l(i(0, 0, 0), i(1, 0, 0), u), l(i(0, 1, 0), i(1, 1, 0), u), v), l(l(i(0, 0, 1), i(1, 0, 1), u), l(i(0, 1, 1), i(1, 1, 1), u), v), w); };
let lut3 = null;
export function fbm3(seed) {
  const r = rng(seed), o = [r() * 31, r() * 31, r() * 31], raw = (x, y, z) => v3(x, y, z) * .53 + v3(x * 2.03 + 5, y * 2.03, z * 2.03) * .29 + v3(x * 4.1, y * 4.1 + 9, z * 4.1) * .18;
  if (!lut3) { const q = rng(3), s = new Float32Array(20000).map(() => raw(q() * 31, q() * 31, q() * 31)).sort(); lut3 = new Float32Array(257); let j = 0; for (let i = 0; i <= 256; i++) { while (j < s.length && s[j] < i / 256) j++; lut3[i] = j / s.length; } }
  return (x, y, z) => { const v = raw(x + o[0], y + o[1], z + o[2]) * 256, i = v | 0; return lut3[i] + (lut3[Math.min(256, i + 1)] - lut3[i]) * (v - i); };
}
export const env = {
  uTime: { value: 0 }, uVision: { value: 0 }, uFogC: { value: new THREE.Color(0, 0, 0) }, uFogD: { value: 0 },
  // light for things that move: monkeys, tools, sculpted dirt
  uSun: { value: new THREE.Vector3(.4, .8, .45).normalize() }, uSunC: { value: new THREE.Color(1, 1, 1) }, uSky: { value: new THREE.Color(.7, .75, .8) }, uGround: { value: new THREE.Color(.35, .33, .3) }, uLamp: { value: new THREE.Vector3(0, 2.4, 0) }, uLampC: { value: new THREE.Color(0, 0, 0) }, uOnly: { value: 0 }, uLow: { value: 0 },
  uDust: { value: new THREE.Color('#a3957a') }, uGrime: { value: new THREE.Color('#2b2018') }, uSlime: { value: new THREE.Color('#5d9a1c') },
};
