// Grime: every cleanable surface is a flat rectangle with its own dirt mask.
// Mask channels: R dust, G baked-on grime, B slime, A foam. Tools paint into the mask.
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
const N = 512, B = 256;
const smooth = t => t * t * (3 - 2 * t);
const clamp01 = v => v < 0 ? 0 : v > 1 ? 1 : v;
const sstep = (a, b, v) => smooth(clamp01((v - a) / (b - a)));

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
const blob = equalise(tileFbm(B, 5, 3, 23));
const bub = bubbles(N, 26, 37);
export const noiseTex = (() => {
  const d = new Uint8Array(N * N * 4), r = rng(5);
  for (let i = 0; i < N * N; i++) { d[i * 4] = fine[i] * 255; d[i * 4 + 1] = bub[i] * 255; d[i * 4 + 2] = r() * 255; d[i * 4 + 3] = 255; }
  const t = new THREE.DataTexture(d, N, N);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true;
  return t;
})();
const sample = (arr, s, u, v) => {
  u -= Math.floor(u); v -= Math.floor(v);
  const x = u * s, y = v * s, x0 = x | 0, y0 = y | 0, tx = x - x0, ty = y - y0, x1 = (x0 + 1) % s, y1 = (y0 + 1) % s;
  const a = arr[y0 * s + x0], b = arr[y0 * s + x1], c = arr[y1 * s + x0], d = arr[y1 * s + x1];
  return a + (b - a) * tx + (c - a + (a - b - c + d) * tx) * ty;
};

// ---------- shader ----------
export const env = {
  uTime: { value: 0 }, uVision: { value: 0 },
  uFogC: { value: new THREE.Color(0, 0, 0) }, uFogD: { value: 0 },
  uSun: { value: new THREE.Vector3(0.4, 0.8, 0.45).normalize() }, uSunC: { value: new THREE.Color(1, 1, 1) },
  uSky: { value: new THREE.Color(0.7, 0.75, 0.8) }, uGround: { value: new THREE.Color(0.35, 0.33, 0.3) },
  uLamp: { value: new THREE.Vector3(0, 2.4, 0) }, uLampC: { value: new THREE.Color(0, 0, 0) },
  uDust: { value: new THREE.Color('#8d8069') }, uGrime: { value: new THREE.Color('#2b2018') }, uSlime: { value: new THREE.Color('#5d9a1c') },
};
const VERT = `
varying vec2 vUv; varying vec3 vW; varying vec3 vN;
#ifdef BASE
attribute vec4 color; varying vec4 vC;
#endif
void main(){ vUv=uv; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vN=normalize(mat3(modelMatrix)*normal);
#ifdef BASE
vC=color;
#endif
gl_Position=projectionMatrix*viewMatrix*w; }`;
const FRAG = `
uniform sampler2D uMask,uNoise; uniform vec2 uSize; uniform vec2 uOff; uniform float uTime,uVision,uFade,uGlint,uFogD;
uniform vec3 uSun,uSunC,uSky,uGround,uLamp,uLampC,uDust,uGrime,uSlime,uFogC;
varying vec2 vUv; varying vec3 vW; varying vec3 vN;
#ifdef BASE
uniform float uGloss; varying vec4 vC;
#endif
vec3 light(vec3 n){ vec3 l=mix(uGround,uSky,n.y*.5+.5)+uSunC*max(dot(n,uSun),0.); vec3 d=uLamp-vW; float q=dot(d,d); return l+uLampC*(max(dot(n,d*inversesqrt(q)),0.)*.8+.2)/(1.+q*.35); }
float spec(vec3 n,vec3 v,float p){ return pow(max(dot(n,normalize(uSun+v)),0.),p)+.6*pow(max(dot(n,normalize(normalize(uLamp-vW)+v)),0.),p); }
void main(){
  vec4 m=texture2D(uMask,vUv)*uFade; vec2 p=vUv*uSize; vec2 q=p+uOff;
  vec3 n1=texture2D(uNoise,q*.55).rgb; vec3 n2=texture2D(uNoise,q*1.9+.37).rgb;
  float nz=n1.r*.65+n2.r*.35;
  vec3 N=normalize(vN), V=normalize(cameraPosition-vW);
  float dust=smoothstep(nz*.7,nz*.7+.28,m.r)*(.62+.3*n2.r);
  float grime=smoothstep(nz*.72+.02,nz*.72+.2,m.g)*(.82+.18*n2.r);
  float se=nz*.55+.08; float slime=smoothstep(se,se+.09,m.b);
  float fe=n1.g*.35+n2.r*.25; float foam=smoothstep(fe,fe+.16,m.a);
  // height field gives wet, lumpy lighting
  float h=slime*(.012+.010*n1.r+.0016*n2.g)+foam*(.012+.022*texture2D(uNoise,q*1.1).g)+grime*n2.r*.003;
  vec3 dx=dFdx(vW), dy=dFdy(vW); vec3 r1=cross(dy,N), r2=cross(N,dx); float det=dot(dx,r1);
  vec3 g=sign(det)*(dFdx(h)*r1+dFdy(h)*r2); vec3 Nb=normalize(max(abs(det),1e-9)*N-g*min(1.,1.6*abs(det)/max(length(g),1e-9)));
  #ifdef BASE
    // light level was baked in Blender and rides in the vertex alpha
    float lv=vC.a*2.; vec3 L=vec3(lv)*1.15+.02; vec3 Lb=L*clamp(1.+(dot(Nb,uSun)-dot(N,uSun))*1.3,.35,1.8); float sk=min(1.,lv*1.3);
  #else
    vec3 L=light(N), Lb=light(Nb); float sk=1.;
  #endif
  vec3 c=uDust*(.75+.5*n2.b*.4+.3*n1.r)*L; float a=dust;
  vec3 gc=uGrime*(.6+.9*n2.r)*L+.05*sk*spec(Nb,V,18.); c=mix(c,gc,grime); a=max(a,grime);
  float fr=pow(1.-max(dot(Nb,V),0.),3.);
  vec3 sc=uSlime*(.45+.75*n1.r)*Lb+sk*(spec(Nb,V,70.)*.8*smoothstep(.55,1.,slime)+fr*.22*uSky); c=mix(c,sc,slime); a=max(a,slime*.96);
  vec3 fc=vec3(.93,.96,1.)*(.35+.75*Lb)*(.82+.25*n1.g)*mix(.45,1.,sk); c=mix(c,min(fc,1.15),foam); a=max(a,foam*.97);
  #ifdef BASE
    vec3 b=vC.rgb*(.82+.2*n1.r+.16*n2.r); vec3 R=reflect(-V,N); float f=(.05+.95*pow(1.-max(dot(N,V),0.),4.))*uGloss;
    b+=sk*(f*uSky*.9*smoothstep(-.1,.6,R.y+.25*n1.r)+uGloss*spec(N,V,120.)*.55);
    c=mix(b,c,a); a=1.;
  #endif
  if(uVision>0.){ float w=.6+.4*sin(uTime*7.-(vW.x+vW.y+vW.z)*5.); vec3 vc=vec3(1.,.32,.02)*(.7+.6*w); float k=uVision*smoothstep(.02,.16,max(m.r,max(m.g,m.b)))*.68; c=mix(c,vc,k); a=max(a,k); }
  if(uFogD>0.) c=mix(c,uFogC,1.-exp(-uFogD*length(cameraPosition-vW)));
  if(uGlint>0.){ float s=(vUv.x+vUv.y*.6)/1.6; float bnd=exp(-pow((s-uGlint*1.5+.25)*8.,2.))*.85; c=mix(c,vec3(1.),bnd); a=max(a,bnd); }
  gl_FragColor=vec4(c,a);
  #include <colorspace_fragment>
}`;

const DENS = 48, MAXT = 224;
const inv = new THREE.Matrix4(), A = new THREE.Vector3(), Bv = new THREE.Vector3();

export class Surface {
  // o: {w,h,matrix,seed,mix:{r,g,b},wall,poly,name,base:{geometry,gloss}}
  constructor(o) {
    Object.assign(this, { name: 'Surface', wall: true, mix: { r: 0.9, g: 0.45, b: 0.25 } }, o);
    this.tw = Math.max(8, Math.min(MAXT, Math.round(this.w * DENS)));
    this.th = Math.max(8, Math.min(MAXT, Math.round(this.h * DENS)));
    this.data = new Uint8Array(this.tw * this.th * 4);
    this.fillMask();
    const tex = this.tex = new THREE.DataTexture(this.data, this.tw, this.th);
    tex.magFilter = tex.minFilter = THREE.LinearFilter; tex.needsUpdate = true;
    const b = this.base, pt = this.part, r = rng(pt?.seed ?? this.seed);
    this.u = {
      ...env, uVision: { value: 0 }, uMask: { value: tex }, uNoise: { value: noiseTex }, uSize: { value: new THREE.Vector2(this.w, this.h) },
      uOff: { value: new THREE.Vector2(r() * 9 + (pt?.x || 0), r() * 9 + (pt?.y || 0)) }, uFade: { value: 1 }, uGlint: { value: 0 },
    };
    if (b) this.u.uGloss = { value: b.gloss ?? 0.25 };
    this.mesh = new THREE.Mesh(b ? b.geometry : new THREE.PlaneGeometry(this.w, this.h), new THREE.ShaderMaterial({
      vertexShader: VERT, fragmentShader: FRAG, uniforms: this.u, defines: b ? { BASE: 1 } : {},
      transparent: !b, depthWrite: !!b, polygonOffset: !b, polygonOffsetFactor: -1, polygonOffsetUnits: -2,
    }));
    this.mesh.matrixAutoUpdate = false;
    this.setMatrix(this.matrix);
    this.done = this.total < 1; this.finishT = -1; this.dirty = false;
  }
  setMatrix(m) {
    this.mesh.matrix.copy(m); this.mesh.matrixWorldNeedsUpdate = true;
    this.matrix = this.mesh.matrix; this.inv = (this.inv || new THREE.Matrix4()).copy(m).invert();
    this.normal = (this.normal || new THREE.Vector3()).setFromMatrixColumn(m, 2).normalize();
    this.center = (this.center || new THREE.Vector3()).setFromMatrixPosition(m);
  }
  fillMask() {
    const { tw, th, w, h, data, mix, wall, poly, part } = this, X = part?.x || 0, Y = part?.y || 0, H = part?.H || h, r = rng((part?.seed ?? this.seed) ^ 0x9e37), o = [r() * 7, r() * 7, r() * 7, r() * 7, r() * 7, r() * 7];
    let sum = 0;
    for (let y = 0, i = 0; y < th; y++) for (let x = 0; x < tw; x++, i += 4) {
      const lx = (x + 0.5) / tw * w, ly = (y + 0.5) / th * h, px = lx + X, py = ly + Y;
      if (poly && !inside(poly, lx - w / 2, ly - h / 2)) continue;
      const f = sample(fine, N, px * 0.4 + o[0], py * 0.4 + o[1]);
      const g = sample(blob, B, px * 0.28 + o[2], py * 0.28 + o[3]) * 0.8 + f * 0.2;
      const s = sample(blob, B, px * (wall ? 0.5 : 0.3) + o[4], py * (wall ? 0.16 : 0.3) + o[5]) * 0.9 + f * 0.1 + (wall ? 0.12 - 0.24 * py / H : 0);
      const R = mix.r * (0.7 + 0.5 * f), G = sstep(1 - mix.g, 1.18 - mix.g, g) * (mix.g > 0), S = sstep(1 - mix.b, 1.12 - mix.b, s) * (mix.b > 0);
      data[i] = clamp01(R) * 255; data[i + 1] = G * 255; data[i + 2] = S * 255;
      sum += data[i] + data[i + 1] + data[i + 2];
    }
    this.total = this.left = sum;
  }
  get frac() { return this.done || !this.total ? 0 : this.left / this.total; }
  // Capsule splat (world a->b, radius r). Returns the amount of dirt removed.
  splat(a, b, fx) {
    if (this.done) return 0;
    const r = fx.radius;
    A.copy(a).applyMatrix4(this.inv); Bv.copy(b).applyMatrix4(this.inv);
    const z = Math.min(Math.abs(A.z), Math.abs(Bv.z)); if (z >= r || (A.z < -0.04 && Bv.z < -0.04)) return 0;
    const rr = Math.sqrt(r * r - z * z), { w, h, tw, th, data } = this;
    const ax = A.x + w / 2, ay = A.y + h / 2, bx = Bv.x + w / 2, by = Bv.y + h / 2;
    const x0 = Math.max(0, Math.floor((Math.min(ax, bx) - rr) / w * tw)), x1 = Math.min(tw - 1, Math.ceil((Math.max(ax, bx) + rr) / w * tw));
    const y0 = Math.max(0, Math.floor((Math.min(ay, by) - rr) / h * th)), y1 = Math.min(th - 1, Math.ceil((Math.max(ay, by) + rr) / h * th));
    if (x0 > x1 || y0 > y1) return 0;
    const ex = bx - ax, ey = by - ay, el = ex * ex + ey * ey || 1e-9; let removed = 0, touched = false;
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const px = (x + 0.5) / tw * w - ax, py = (y + 0.5) / th * h - ay, t = clamp01((px * ex + py * ey) / el);
      const dx = px - ex * t, dy = py - ey * t, d = (dx * dx + dy * dy) / (rr * rr); if (d >= 1) continue;
      const f = Math.min(1, (1 - d) * fx.hard), i = (y * tw + x) * 4, foam = data[i + 3], k = foam > 50 ? fx.boost : 1;
      const o0 = data[i], o1 = data[i + 1], o2 = data[i + 2];
      const v0 = Math.max(0, o0 - Math.ceil(fx.r * f)), v1 = Math.max(0, o1 - Math.ceil(fx.g * f * k)), v2 = Math.max(0, o2 - Math.ceil(fx.b * f * k));
      const suds = fx.suds && o1 + o2 > 40 ? fx.suds * f : 0;
      data[i] = v0; data[i + 1] = v1; data[i + 2] = v2;
      data[i + 3] = Math.max(0, Math.min(255, foam + (fx.a + suds) * f));
      removed += o0 + o1 + o2 - v0 - v1 - v2; touched = true;
    }
    if (touched) this.dirty = this.touched = true;
    this.left -= removed;
    return removed;
  }
  // World ray vs this rectangle. Returns distance or Infinity.
  ray(o, d) {
    const dn = d.dot(this.normal); if (dn > -0.02) return Infinity;
    const t = (this.center.dot(this.normal) - o.dot(this.normal)) / dn; if (t < 0) return Infinity;
    A.copy(d).multiplyScalar(t).add(o).applyMatrix4(this.inv);
    if (Math.abs(A.x) > this.w / 2 || Math.abs(A.y) > this.h / 2) return Infinity;
    if (this.poly && !inside(this.poly, A.x, A.y)) return Infinity;
    return t;
  }
  finish() { if (this.done) return false; this.done = this.touched = true; this.left = 0; this.finishT = 0; return true; }
  update(dt) {
    if (this.dirty) { this.tex.needsUpdate = true; this.dirty = false; }
    if (this.finishT >= 0) {
      this.finishT += dt; const t = this.finishT;
      this.u.uFade.value = Math.max(0, 1 - t / 0.35); this.u.uGlint.value = Math.min(1, t / 0.8) || 0.001;
      if (t > 0.8) { this.finishT = -1; this.u.uGlint.value = 0; this.data.fill(0); this.dirty = true; if (!this.base) this.mesh.visible = false; }
    }
  }
  // 4 bits per channel, for sending the current state to someone who joins late
  pack() { const d = this.data, o = new Uint8Array(d.length / 2); for (let i = 0; i < o.length; i++) o[i] = (d[i * 2] & 240) | (d[i * 2 + 1] >> 4); return o; }
  unpack(o) {
    const d = this.data; let s = 0;
    for (let i = 0; i < o.length; i++) { d[i * 2] = (o[i] & 240) * 1.0625; d[i * 2 + 1] = (o[i] & 15) * 17; }
    for (let i = 0; i < d.length; i += 4) s += d[i] + d[i + 1] + d[i + 2];
    this.left = Math.min(s, this.total); this.dirty = this.touched = true;
  }
  dispose() { if (!this.base) this.mesh.geometry.dispose(); this.mesh.material.dispose(); this.tex.dispose(); }
}
function inside(poly, x, y) {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c;
  }
  return c;
}
