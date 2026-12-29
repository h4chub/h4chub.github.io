// A place to be: one mesh with baked light, one collision tree, one coat of dirt.
// Works for the maps (opaque) and for your own room (only the dirt is drawn, over the real thing).
import * as THREE from '../vendor/three.module.js';
import { MeshBVH } from '../vendor/three-mesh-bvh.js';
import { texels, unpack, solid, CELL } from './texels.js';
import { noiseTex, env, rng, fbm3 } from './noise.js';
export { env };
export const LAYERS = 16, JOBS = 16;

// ---------- the material library: 16 colour + 16 normal/gloss layers, loaded once ----------
let lib = null;
const arr = (gl, R, n, srgb) => {
  const t = new THREE.DataArrayTexture(null, n, n, LAYERS), g = gl.createTexture(), lv = Math.log2(n) + 1; R.state.activeTexture(gl.TEXTURE0); R.state.bindTexture(gl.TEXTURE_2D_ARRAY, g); gl.texStorage3D(gl.TEXTURE_2D_ARRAY, lv, srgb ? gl.SRGB8_ALPHA8 : gl.RGBA8, n, n, LAYERS);
  gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MAG_FILTER, gl.LINEAR); const x = gl.getExtension('EXT_texture_filter_anisotropic'); if (x) gl.texParameterf(gl.TEXTURE_2D_ARRAY, x.TEXTURE_MAX_ANISOTROPY_EXT, srgb ? 4 : 1);
  const p = R.properties.get(t); p.__webglTexture = g; p.__webglInit = true; t.g = g; t.n = n; return t; };
export async function materials(R, tick = () => { }) {
  if (lib) return lib; const gl = R.getContext(), col = arr(gl, R, 1024, true), nrm = arr(gl, R, 512, false); let k = 0;
  const one = async (t, kind, i) => {
    const b = await createImageBitmap(await (await fetch(FILE(`assets/tex/${kind}_${String(i).padStart(2, '0')}.jpg`))).blob(), { imageOrientation: 'flipY', colorSpaceConversion: 'none', premultiplyAlpha: 'none' });
    R.state.activeTexture(gl.TEXTURE0); R.state.bindTexture(gl.TEXTURE_2D_ARRAY, t.g); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, i, t.n, t.n, 1, gl.RGBA, gl.UNSIGNED_BYTE, b); b.close(); tick(++k / 32); };
  const q = []; for (let i = 0; i < LAYERS; i++) q.push([col, 'col', i], [nrm, 'nrm', i]); await Promise.all([0, 1, 2, 3].map(async () => { while (q.length) await one(...q.shift()); }));
  for (const t of [col, nrm]) { R.state.activeTexture(gl.TEXTURE0); R.state.bindTexture(gl.TEXTURE_2D_ARRAY, t.g); gl.generateMipmap(gl.TEXTURE_2D_ARRAY); } return lib = { col, nrm };
}

// ---------- shaders ----------
const VERT = `
attribute vec2 lm; attribute vec4 mat; attribute vec3 tint; varying vec2 vT,vL; varying vec3 vW,vN,vC; flat varying vec3 vM; flat varying int vJ;
void main(){ vT=uv; vL=lm; vC=pow(tint,vec3(2.2)); vM=vec3(mat.x*255.,mat.z*2.55,mat.w*2.55); vJ=int(mat.y*255.+.5); vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vN=mat3(modelMatrix)*normal; gl_Position=projectionMatrix*viewMatrix*w; }`;
const DIRT = `
uniform sampler2D uMask,uNoise; uniform vec4 uJob[${JOBS + 1}]; uniform vec3 uDust,uGrime,uSlime; uniform float uTime,uVision,uOnly;
varying vec2 vT,vL; varying vec3 vW,vN,vC; flat varying vec3 vM; flat varying int vJ;
vec2 flatUv(vec3 n){ vec3 a=abs(n); return a.y>a.x&&a.y>a.z?vW.xz:a.x>a.z?vW.zy:vW.xy; }`;
const FRAG = `precision highp sampler2DArray;` + DIRT + `
#ifdef MAP
uniform sampler2DArray uCol,uNrm; uniform sampler2D uLight; uniform float uRange,uExpo; uniform vec4 uLamp[2]; uniform samplerCube uEnv; uniform float uEnvOn;
#endif
uniform vec3 uFogC; uniform float uFogD,uLow;
void main(){
  vec3 N=normalize(vN), V=normalize(cameraPosition-vW), Ng=N; vec4 job=uJob[vJ]; vec4 m=vec4(0.); if(vJ>0&&job.x>0.){ m=texture2D(uMask,vL); vec3 e=cameraPosition-vW; if(dot(e,e)<2.6&&m.a+m.g+m.b>.02&&uLow<.5){ vec2 t=.8/vec2(textureSize(uMask,0)); m=m*.36+(texture2D(uMask,vL+vec2(t.x,t.y*.4))+texture2D(uMask,vL+vec2(-t.x,-t.y*.4))+texture2D(uMask,vL+vec2(-t.x*.4,t.y))+texture2D(uMask,vL+vec2(t.x*.4,-t.y)))*.16; } m*=job.x; }
  vec3 b=vec3(0.), L=vec3(.8); float gl=0.;
  vec3 px=dFdx(vW), py=dFdy(vW);
  #ifdef MAP
    vec2 dx=dFdx(vT), dy=dFdy(vT); vec3 r1=cross(py,N), r2=cross(N,px), T=r1*dx.x+r2*dy.x, B=r1*dx.y+r2*dy.y; float iv=inversesqrt(max(max(dot(T,T),dot(B,B)),1e-12));
    float far=length(cameraPosition-vW); vec3 q=vec3(.5,.5,.55); if(far<5.&&uLow<.5){ q=texture(uNrm,vec3(vT,vM.x)).xyz; vec2 k=(q.xy*2.-1.)*smoothstep(5.,3.,far); N=normalize(N+(T*k.x+B*k.y)*iv*.42); } gl=q.z*vM.y;
    vec3 al=mix(textureLod(uCol,vec3(vT,vM.x),6.).rgb,texture(uCol,vec3(vT,vM.x)).rgb,.7)*vC; vec3 e=texture2D(uLight,vL).rgb; e=e*e*uRange; L=e*uExpo;
    vec3 l0=normalize(uLamp[0].xyz-vW+vec3(0.,.6,0.)), l1=normalize(uLamp[1].xyz-vW+vec3(0.,.6,0.)); float sh=1.+(dot(N,l0+l1)-dot(Ng,l0+l1))*.75; b=al*L*clamp(sh,.25,2.);
  #endif
  // dirt
  float a=0.; vec3 c=vec3(0.); float hid=0.;
  if(m.r+m.g+m.b+m.a>.004){
    vec2 p=flatUv(Ng); vec3 n1=texture2D(uNoise,p*.55).rgb, n2=texture2D(uNoise,p*1.9+.37).rgb; float nz=n1.r*.65+n2.r*.35;
    float dust=smoothstep(nz*.75,nz*.75+.3,m.r)*(.5+.3*n2.r);
    float grime=smoothstep(nz*.72+.02,nz*.72+.17,m.g)*(.86+.14*n2.r);
    float se=nz*.5+.1, slime=smoothstep(se,se+.07,m.b);
    float fe=n1.g*.35+n2.r*.25, foam=smoothstep(fe,fe+.14,m.a);
    float h=slime*(.012+.010*n1.r+.0016*n2.g)+foam*(.012+.022*texture2D(uNoise,p*1.1).g)+grime*n2.r*.004;
    vec3 r1=cross(py,Ng), r2=cross(Ng,px); float det=dot(px,r1); vec3 g=sign(det)*(dFdx(h)*r1+dFdy(h)*r2); vec3 Nb=normalize(max(abs(det),1e-9)*Ng-g*min(1.,1.7*abs(det)/max(length(g),1e-9)));
    #ifdef MAP
      vec3 ld=l0; float sk=min(1.,dot(L,vec3(.4)));
    #else
      vec3 ld=normalize(vec3(.4,.8,.45)); float sk=1.;
    #endif
    vec3 Lb=L*clamp(1.+(dot(Nb,ld)-dot(Ng,ld))*1.2,.3,1.8); float sp=max(dot(Nb,normalize(ld+V)),0.), fr=pow(1.-max(dot(Nb,V),0.),3.);
    c=uDust*(.8+.2*n2.b+.3*n1.r)*L; a=dust;
    vec3 gc=uGrime*(.55+.9*n2.r)*Lb+.08*sk*pow(sp,16.); c=mix(c,gc,grime); a=max(a,grime);
    float th=smoothstep(se,1.,m.b); vec3 sc=uSlime*mix(1.15,.42,th*(.6+.4*n1.r))*(.7+.4*n1.r+.2*n2.g)*min(Lb,vec3(1.5))+sk*(pow(sp,60.)*.9*smoothstep(.5,1.,slime)+fr*.2); c=mix(c,sc,slime); a=max(a,slime*.96);
    vec3 fc=vec3(.95,.97,1.)*(.3+.8*Lb)*(.84+.22*n1.g); c=mix(c,min(fc,1.2),foam); a=max(a,foam*.98); hid=a;
  }
  #ifdef MAP
    // reflections: one picture of the room, taken when it loaded, blurrier the rougher the surface
    float gg=gl*(1.-hid*.9); if(gg>.05&&uEnvOn>.5){ float f=1.-max(dot(N,V),0.); f*=f; f=.04+.96*f*f; float me=vM.x>6.5&&vM.x<7.5||vM.x>10.5&&vM.x<11.5?1.:0.; f=mix(f,.42,me); vec3 s=textureLod(uEnv,reflect(-V,N),clamp(5.2-gg*2.5,1.2,5.)).rgb; b=mix(b,b*.8,me*gg)+s*f*min(gg,1.6)*mix(vec3(1.),vC,me); }
    c=mix(b,c,a); c+=vC*vM.z*(uEnvOn>.5?1.6:7.); a=1.;
  #endif
  if(uVision>0.&&vJ>0&&(uOnly<.5||abs(float(vJ)-uOnly)<.5)){ float left=smoothstep(.03,.2,max(m.r,max(m.g,m.b))), w=.65+.35*sin(uTime*6.-(vW.x+vW.y+vW.z)*4.); float k=uVision*left*.55; c=mix(c,vec3(1.,.42,.03)*(.8+.6*w),k); a=max(a,k); }
  if(uFogD>0.) c=mix(c,uFogC,1.-exp(-uFogD*length(cameraPosition-vW)));
  if(job.y>0.){ float s=fract((vW.x+vW.z)*.35+vW.y*.25); float d=abs(dot(vW-vec3(job.z,0.,job.w),vec3(.6,.5,.6))-job.y*7.+2.); float bn=exp(-d*d*9.)*.8; c=mix(c,vec3(1.),bn); a=max(a,bn); }
  gl_FragColor=vec4(c,a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
// What is left, seen through whatever is in the way
const XRAY = DIRT + `
void main(){ if(vJ==0||(uOnly>.5&&abs(float(vJ)-uOnly)>.5)) discard; vec4 m=texture2D(uMask,vL)*uJob[vJ].x; float k=smoothstep(.03,.2,max(m.r,max(m.g,m.b)))*uVision; if(k<.02) discard; float d=length(cameraPosition-vW), w=.6+.4*sin(uTime*6.-(vW.x+vW.y+vW.z)*4.); gl_FragColor=vec4(vec3(1.,.38,.02)*k*w*(.55/(1.+d*.12)),1.);
  #include <colorspace_fragment>
}`;

const BLANK = (() => { const c = new THREE.CubeTexture(Array.from({ length: 6 }, () => { const e = document.createElement('canvas'); e.width = e.height = 1; return e; })); c.needsUpdate = true; return c; })();
// Biggest triangles last: walls and floors sit behind everything, so what's in front of them gets drawn first and hides them for free
function frontFirst(g) { const { idx, pos } = g, n = idx.length / 3, small = [], mid = [], big = []; for (let t = 0; t < n; t++) { const a = idx[t * 3] * 3, b = idx[t * 3 + 1] * 3, c = idx[t * 3 + 2] * 3, x = pos[b] - pos[a], y = pos[b + 1] - pos[a + 1], z = pos[b + 2] - pos[a + 2], u = pos[c] - pos[a], v = pos[c + 1] - pos[a + 1], w = pos[c + 2] - pos[a + 2], k = Math.hypot(y * w - z * v, z * u - x * w, x * v - y * u); (k < .02 ? small : k < .3 ? mid : big).push(t); } const o = new Uint32Array(idx.length); let i = 0; for (const l of [small, mid, big]) for (const t of l) { o[i++] = idx[t * 3]; o[i++] = idx[t * 3 + 1]; o[i++] = idx[t * 3 + 2]; } return o; }
export class World {
  constructor(R, g, info, o = {}) { // g: {pos, nor, tile, lm(u16), uv(float), a, idx, job}
    this.R = R; this.g = g; this.info = info; this.M = o.M || info.mask || 1024; this.names = info.jobs; const M = this.M, map = !o.overlay;
    const G = this.geo = new THREE.BufferGeometry(), I = new THREE.InterleavedBuffer(g.a, 8), at = (n, a) => G.setAttribute(n, a);
    at('position', new THREE.BufferAttribute(g.pos, 3)); at('normal', new THREE.BufferAttribute(g.nor, 4, true)); at('uv', new THREE.BufferAttribute(g.tile, 2)); at('lm', new THREE.BufferAttribute(g.lm, 2, true)); at('mat', new THREE.InterleavedBufferAttribute(I, 4, 0, true)); at('tint', new THREE.InterleavedBufferAttribute(I, 3, 4, true));
    G.setIndex(new THREE.BufferAttribute(map ? frontFirst(g) : g.idx, 1)); // the tree reorders its own copy
    const H = solid(g, info), C = new THREE.BufferGeometry(); C.setAttribute('position', new THREE.BufferAttribute(H.pos, 3)); C.setIndex(new THREE.BufferAttribute(H.idx, 1)); this.bvh = new MeshBVH(C, { targetLeafSize: 8 }); this.solid = C;
    this.dirt = new Uint8Array(M * M * 4); this.job = Array.from({ length: JOBS + 1 }, () => new THREE.Vector4(1, 0, 0, 0)); this.total = new Float64Array(JOBS + 1); this.left = new Float64Array(JOBS + 1); this.done = new Uint8Array(JOBS + 1).fill(1); this.finT = new Float32Array(JOBS + 1).fill(-1);
    this.mask = new THREE.DataTexture(this.dirt, M, M); this.mask.magFilter = this.mask.minFilter = THREE.LinearFilter; this.mask.needsUpdate = true; this.TS = 64; this.TN = M / 64; this.tiles = new Uint8Array(this.TN * this.TN);
    this.u = { ...env, uMask: { value: this.mask }, uNoise: { value: noiseTex }, uJob: { value: this.job } };
    if (map) { const L = info.lamps || []; Object.assign(this.u, { uCol: { value: lib.col }, uNrm: { value: lib.nrm }, uLight: { value: o.light }, uRange: { value: info.range }, uExpo: { value: info.expo || 1 }, uLamp: { value: [0, 1].map(i => L[i] ? new THREE.Vector4(L[i][0], L[i][1], L[i][2], 1) : new THREE.Vector4(0, 5, 0, 0)) }, uEnv: { value: BLANK }, uEnvOn: { value: 0 } }); }
    const mk = (f, p) => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: f, uniforms: this.u, ...p });
    this.mesh = new THREE.Mesh(G, mk(FRAG, map ? { defines: { MAP: 1 } } : { transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }));
    this.xray = new THREE.Mesh(G, mk(XRAY, { blending: THREE.AdditiveBlending, depthWrite: false, depthFunc: THREE.GreaterDepth })); this.xray.visible = false; this.xray.renderOrder = -5; this.mesh.renderOrder = map ? -10 : 0; this.mesh.frustumCulled = this.xray.frustumCulled = false;
    this.group = new THREE.Group(); this.group.add(this.mesh, this.xray); this.inv = new THREE.Matrix4(); this.moved = false;
  }
  // ---- dirt ----
  async soil(seed, mix, open) { // mix: per job {r,g,b}; open: how reachable each texel is (0..255), from the bake
    if (!this.names.length) return; const T = this.T ||= texels(this.g, this.M), { n, ti, px, py, pz, ny, job, edge } = T, D = this.dirt, F = fbm3(seed), M = this.M; D.fill(0); this.total.fill(0);
    const mx = [null, ...this.names.map(j => { const [r, g, b] = mix[j] || mix.any; return { r, g, b }; })];
    let clock = performance.now(); for (let q = 0; q < n; q++) {
      if (!(q & 8191) && performance.now() - clock > 9) { await new Promise(r => setTimeout(r)); clock = performance.now(); } // a slice at a time, so the headset keeps drawing
      const o = open ? open[ti[q]] : 255; if (o < 40) continue; const j = job[q], m = mx[j], x = px[q] * .001, y = py[q] * .001, z = pz[q] * .001, i = ti[q] * 4, up = ny[q] / 127;
      const f = F(x * 1.9, y * 1.9, z * 1.9), g = F(x * .85 + 7, y * .85 + 3, z * .85), s = F(x * .9 + 20, y * (Math.abs(up) > .5 ? .9 : .34) + 9, z * .9), fade = Math.min(1, (o - 40) / 40), crev = 1 + .25 * (1 - Math.min(1, o / 200));
      const st = (v, k, w) => k <= 0 ? 0 : Math.max(0, Math.min(1, (v - (1 - k)) / w));
      let R = m.r * (.45 + .75 * f) * (up > .5 ? 1.15 : up < -.5 ? .7 : .85) * crev, Gg = st(g * .78 + f * .22, m.g * crev, .34), S = st(s * .88 + f * .12, m.b * (up < -.5 ? .5 : 1), .24); R += Gg * .25;
      R = Math.min(1, R) * fade; Gg *= fade; S *= fade; D[i] = R * 255; D[i + 1] = Gg * 255; D[i + 2] = S * 255; if (!edge[q]) this.total[j] += D[i] + D[i + 1] + D[i + 2];
    }
    this.left.set(this.total); for (let j = 1; j <= this.names.length; j++) { this.done[j] = this.total[j] < 500 ? 1 : 0; this.job[j].set(1, 0, 0, 0); this.finT[j] = -1; } this.mask.needsUpdate = true; this.tiles.fill(0);
  }
  // Paint everything within r of the segment a-b that faces the tool. Because it works in world space it wraps round corners and jumps gaps by itself.
  splat(a, b, r, dir, fx, wrap = -.15, gain = 1) {
    const T = this.T; if (!T) return 0; let ax = a.x, ay = a.y, az = a.z, bx = b.x, by = b.y, bz = b.z, wx = dir.x, wy = dir.y, wz = dir.z;
    if (this.moved) { const v = this.v ||= new THREE.Vector3(); v.copy(a).applyMatrix4(this.inv); ax = v.x; ay = v.y; az = v.z; v.copy(b).applyMatrix4(this.inv); bx = v.x; by = v.y; bz = v.z; v.copy(dir).transformDirection(this.inv); wx = v.x; wy = v.y; wz = v.z; }
    const { lo, D: G, start, ti, px, py, pz, nx, ny, nz, job, edge } = T, D = this.dirt, M = this.M, c = v => Math.floor(v / CELL), x0 = Math.max(0, c(Math.min(ax, bx) - r) - lo[0]), x1 = Math.min(G[0] - 1, c(Math.max(ax, bx) + r) - lo[0]), y0 = Math.max(0, c(Math.min(ay, by) - r) - lo[1]), y1 = Math.min(G[1] - 1, c(Math.max(ay, by) + r) - lo[1]), z0 = Math.max(0, c(Math.min(az, bz) - r) - lo[2]), z1 = Math.min(G[2] - 1, c(Math.max(az, bz) + r) - lo[2]);
    const ex = bx - ax, ey = by - ay, ez = bz - az, el = 1 / (ex * ex + ey * ey + ez * ez || 1e-9), rr = 1 / (r * r), kw = wrap * 127, TS = this.TS, TN = this.TN; let removed = 0;
    for (let z = z0; z <= z1; z++) for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const k = x + G[0] * (y + G[1] * z);
      for (let q = start[k], e = start[k + 1]; q < e; q++) {
        const j = job[q]; if (this.done[j]) continue; const X = px[q] * .001 - ax, Y = py[q] * .001 - ay, Z = pz[q] * .001 - az, t = Math.max(0, Math.min(1, (X * ex + Y * ey + Z * ez) * el)), dx = X - ex * t, dy = Y - ey * t, dz = Z - ez * t, d = (dx * dx + dy * dy + dz * dz) * rr; if (d >= 1) continue;
        const face = -(nx[q] * wx + ny[q] * wy + nz[q] * wz); if (face < kw) continue;
        const f = Math.min(1, (1 - d) * fx.hard) * gain * Math.min(1, .35 + (face - kw) / 60), p = ti[q], i = p * 4, foam = D[i + 3], h = foam > 50 ? fx.boost : 1, o0 = D[i], o1 = D[i + 1], o2 = D[i + 2], v0 = Math.max(0, o0 - fx.r * f), v1 = Math.max(0, o1 - fx.g * f * h), v2 = Math.max(0, o2 - fx.b * f * h);
        const cut = v => v < 9 ? 0 : v; D[i] = cut(v0); D[i + 1] = cut(v1); D[i + 2] = cut(v2); D[i + 3] = Math.max(0, Math.min(255, foam + (fx.a + (fx.suds && o1 + o2 > 40 ? fx.suds : 0)) * f)); if (D[i + 3] < 9 && fx.a < 0) D[i + 3] = 0;
        if (!edge[q]) { const g = o0 + o1 + o2 - D[i] - D[i + 1] - D[i + 2]; removed += g; this.left[j] -= g; } this.tiles[((p % M) / TS | 0) + TN * ((p / M | 0) / TS | 0)] = 1;
      }
    }
    if (removed) this.touched = true; return removed;
  }
  frac(j) { return this.done[j] || !this.total[j] ? 0 : Math.max(0, this.left[j] / this.total[j]); }
  get remain() { let l = 0, t = 0; for (let j = 1; j <= this.names.length; j++) { t += this.total[j]; if (!this.done[j]) l += this.left[j]; } return t ? l / t : 0; }
  finish(j, at) { if (this.done[j]) return false; this.done[j] = 1; this.left[j] = 0; this.finT[j] = 0; this.job[j].z = at?.x || 0; this.job[j].w = at?.z || 0; this.touched = true; return true; }
  update(dt) {
    for (let j = 1; j <= this.names.length; j++) if (this.finT[j] >= 0) { const t = this.finT[j] += dt; this.job[j].x = Math.max(0, 1 - t / .5); this.job[j].y = Math.min(1, t / 1.1) || .001; if (t > 1.1) { this.finT[j] = -1; this.job[j].y = 0; const T = this.T; for (let q = 0; q < T.n; q++) if (T.job[q] === j) this.dirt.fill(0, T.ti[q] * 4, T.ti[q] * 4 + 4); } }
    this.xray.visible = env.uVision.value > .01; this.upload();
  }
  upload() { // only the 64 px tiles that changed
    const R = this.R, gl = R.getContext(), p = R.properties.get(this.mask); if (!p.__webglTexture || this.mask.version !== p.__version) return; let n = 0; const { TN, TS, M, tiles } = this;
    for (let i = 0; i < tiles.length; i++) { if (!tiles[i]) continue; tiles[i] = 0; if (!n++) { R.state.activeTexture(gl.TEXTURE0); R.state.bindTexture(gl.TEXTURE_2D, p.__webglTexture); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); gl.pixelStorei(gl.UNPACK_ROW_LENGTH, M); } const x = i % TN * TS, y = (i / TN | 0) * TS; gl.pixelStorei(gl.UNPACK_SKIP_PIXELS, x); gl.pixelStorei(gl.UNPACK_SKIP_ROWS, y); gl.texSubImage2D(gl.TEXTURE_2D, 0, x, y, TS, TS, gl.RGBA, gl.UNSIGNED_BYTE, this.dirt, 0); }
    if (n) { gl.pixelStorei(gl.UNPACK_ROW_LENGTH, 0); gl.pixelStorei(gl.UNPACK_SKIP_PIXELS, 0); gl.pixelStorei(gl.UNPACK_SKIP_ROWS, 0); } return n;
  }
  // half size, 4 bits a channel: what someone who joins late gets
  pack() { const M = this.M, h = M / 2, o = new Uint8Array(h * h * 2), D = this.dirt; for (let y = 0; y < h; y++) for (let x = 0; x < h; x++) { let a = 0, b = 0, c = 0, d = 0; for (let k = 0; k < 4; k++) { const i = ((y * 2 + (k >> 1)) * M + x * 2 + (k & 1)) * 4; a = Math.max(a, D[i]); b = Math.max(b, D[i + 1]); c = Math.max(c, D[i + 2]); d = Math.max(d, D[i + 3]); } const q = (y * h + x) * 2; o[q] = (a & 240) | (b >> 4); o[q + 1] = (c & 240) | (d >> 4); } return o; }
  unpack(o) { const { M, T, dirt: D } = this, h = M / 2; this.left.fill(0); for (let q = 0; q < T.n; q++) { const p = T.ti[q], i = p * 4, k = ((p / M >> 1) * h + (p % M >> 1)) * 2, v = [(o[k] & 240) * 1.0625, (o[k] & 15) * 17, (o[k + 1] & 240) * 1.0625]; for (let c = 0; c < 3; c++) D[i + c] = Math.min(D[i + c] + 16, v[c]); D[i + 3] = (o[k + 1] & 15) * 17; if (!T.edge[q]) this.left[T.job[q]] += D[i] + D[i + 1] + D[i + 2]; } for (let j = 1; j <= this.names.length; j++) this.left[j] = Math.min(this.left[j], this.total[j]); this.mask.needsUpdate = true; this.touched = true; }
  clear(j) { this.done[j] = 1; this.left[j] = 0; this.job[j].x = 0; this.touched = true; }
  around(q, r) { const T = this.T, x = T.px[q], y = T.py[q], z = T.pz[q], c = v => Math.floor(v * .001 / CELL), k = c(x) - T.lo[0] + T.D[0] * (c(y) - T.lo[1] + T.D[1] * (c(z) - T.lo[2])), o = [], R = r * r * 1e6; for (let i = T.start[k]; i < T.start[k + 1]; i++) if (T.job[i] === T.job[q] && (T.px[i] - x) ** 2 + (T.py[i] - y) ** 2 + (T.pz[i] - z) ** 2 < R) o.push(T.ti[i] * 4); const st = Math.max(1, Math.floor(o.length / 7)); return o.filter((_, i) => i % st === 0); }
  // ---- touch: all in world space ----
  place(m) { this.group.matrixAutoUpdate = false; this.group.matrix.copy(m); this.group.matrixWorldNeedsUpdate = true; this.inv.copy(m).invert(); this.moved = true; }
  ray(o, d, far = 20) { // returns {point, normal, distance, job} or null
    const r = this.r ||= new THREE.Ray(); r.origin.copy(o); r.direction.copy(d); if (this.moved) r.applyMatrix4(this.inv); const h = this.bvh.raycastFirst(r, this.two ? THREE.DoubleSide : THREE.FrontSide, 0, far); if (!h) return null; const v = this.solid.index.array[h.faceIndex * 3], out = { point: h.point.clone(), normal: h.face.normal.clone(), distance: h.distance, job: this.g.job[v] || 0 };
    if (this.moved) { out.point.applyMatrix4(this.group.matrix); out.normal.transformDirection(this.group.matrix); } return out; }
  near(p, max = 1) { const v = this.v2 ||= new THREE.Vector3(); v.copy(p); if (this.moved) v.applyMatrix4(this.inv); const h = this.bvh.closestPointToPoint(v, this.t ||= {}, 0, max); if (!h || h.distance > max) return null; const q = { point: h.point.clone(), distance: h.distance, faceIndex: h.faceIndex }; if (this.moved) q.point.applyMatrix4(this.group.matrix); return q; }
  // the picture the shiny things reflect
  mirror(at) { const t = this.cube = new THREE.WebGLCubeRenderTarget(128, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }), c = new THREE.CubeCamera(.05, 40, t), sc = new THREE.Scene(), p = this.group.parent; c.position.copy(at); sc.add(this.group, c); c.update(this.R, sc); this.group.removeFromParent(); p?.add(this.group); this.u.uEnv.value = t.texture; this.u.uEnvOn.value = 1; }
  dispose() { this.cube?.dispose(); this.geo.dispose(); this.solid.dispose(); this.mesh.material.dispose(); this.xray.material.dispose(); this.mask.dispose(); this.u.uLight?.value?.dispose(); }
}
const image = (url, srgb) => new Promise((y, n) => { const i = new Image(); i.onload = () => { const t = new THREE.Texture(i); t.flipY = true; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 4; t.needsUpdate = true; y(t); }; i.onerror = () => n(Error('Could not load ' + url)); i.src = FILE(url); });
export async function loadMap(R, id, tick = () => { }) {
  await materials(R); const base = `assets/maps/${id}`, [info, buf, light, open] = await Promise.all([fetch(FILE(base + '.json')).then(r => r.json()), fetch(FILE(base + '.bin')).then(r => { if (!r.ok) throw Error('Could not load ' + id); return r.arrayBuffer(); }), image(base + '_light.jpg'), 0]); tick(.7);
  light.minFilter = THREE.LinearFilter; light.generateMipmaps = false; const w = new World(R, unpack(buf, info), info, { light });
  if (info.jobs.length) { const b = await createImageBitmap(await (await fetch(FILE(base + '_open.png'))).blob(), { colorSpaceConversion: 'none' }), c = document.createElement('canvas'); c.width = c.height = b.width; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(b, 0, 0); const d = x.getImageData(0, 0, b.width, b.width).data; w.open = new Uint8Array(b.width * b.width); for (let i = 0; i < w.open.length; i++) w.open[i] = d[i * 4]; }
  const sp = info.spawn; w.mirror(new THREE.Vector3(sp[0] * .5, sp[1] + 1.1, sp[2] * .3)); tick(1); return w;
}
