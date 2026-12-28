// The player character: one continuous skinned body with noodle arms, a head with a real jaw, no legs.
// Sculpted and painted by art/grimp.py. Bones are placed directly in world space every frame.
import * as THREE from '../vendor/three.module.js';
import { props, piece, GRIMP } from './assets.js';
import { env } from './noise.js';
import { Wash } from './wash.js';
export const FUR = ['#f07a12', '#2f6bff', '#e63a94', '#58b52a', '#ffc81f', '#8a4fe0'];
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion(), M4 = () => new THREE.Matrix4();
const uni = {}; for (const k of ['uSun', 'uSunC', 'uSky', 'uGround', 'uLamp', 'uLampC', 'uFogC', 'uFogD', 'uGrime', 'uSlime', 'uTime']) uni[k] = env[k];
const SHELLS = 5, VERT = `
#include <common>
#include <skinning_pars_vertex>
attribute vec4 aW; varying vec3 vK;
float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);vec2 e=vec2(0.,1.);return mix(mix(mix(h3(i),h3(i+e.yxx),f.x),mix(h3(i+e.xyx),h3(i+e.yyx),f.x),f.y),mix(mix(h3(i+e.xxy),h3(i+e.yxy),f.x),mix(h3(i+e.xyy),h3(i+e.yyy),f.x),f.y),f.z);}
uniform float uShell; varying vec2 vUv; varying vec3 vW,vN,vR; varying float vS;
void main(){
  #include <beginnormal_vertex>
  #include <skinbase_vertex>
  #include <skinnormal_vertex>
  vR=position; vUv=uv; vS=float(gl_InstanceID)/${(SHELLS - 1).toFixed(1)}; vec3 transformed=position;
  #include <skinning_vertex>
  vec3 n=normalize(objectNormal); vK=aW.xyz; float fo=smoothstep(.1,.8,aW.y),lump=aW.y>.1?n3(position*24.):0.; // foam puffs up off the fur
  transformed+=n*(uShell*vS*(1.-fo)*(1.-aW.z*.85)+fo*(.008+.05*lump*lump)*(abs(position.x)>.48?.5:1.)); transformed.y-=uShell*.3*vS*vS; vec4 w=modelMatrix*vec4(transformed,1.); vW=w.xyz; vN=mat3(modelMatrix)*n; gl_Position=projectionMatrix*viewMatrix*w;
}`, FRAG = `
uniform sampler2D uTex; uniform vec3 uFur,uSkin,uDark,uSun,uSunC,uSky,uGround,uLamp,uLampC,uFogC; uniform vec3 uGrime,uSlime; uniform float uFogD,uSelf,uTime,uShine; varying vec3 vK; varying vec2 vUv; varying vec3 vW,vN,vR; varying float vS;
float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);vec2 e=vec2(0.,1.);return mix(mix(mix(h3(i),h3(i+e.yxx),f.x),mix(h3(i+e.xyx),h3(i+e.yyx),f.x),f.y),mix(mix(h3(i+e.xxy),h3(i+e.yxy),f.x),mix(h3(i+e.xyy),h3(i+e.yyy),f.x),f.y),f.z);}
vec3 bump(vec3 N,float h){vec3 x=dFdx(vW),y=dFdy(vW),a=cross(y,N),b=cross(N,x);float d=dot(x,a);return normalize(abs(d)*N-sign(d)*(dFdx(h)*a+dFdy(h)*b));}
void main(){
  if(uSelf>.5&&abs(vR.x)<.135) discard; // in first person only the arms are drawn
  vec3 t=texture2D(uTex,vUv).rgb,N=normalize(vN),V=normalize(cameraPosition-vW); float f=1.-abs(dot(N,V));
  float soap=0.,mud=0.,wet=vK.z,hf=0.,hm=0.,near=0.; if(vS>0.&&(vK.y>.25||vK.x>.4)) discard;
  if(vK.x+vK.y+vK.z>.02&&vS==0.){
    near=smoothstep(1.7,.5,length(cameraPosition-vW)); float n1=n3(vR*26.),n2=mix(.5,n3(vR*75.),near*.7+.3); mud=smoothstep(.3,.42,vK.x+(n1-.5)*.5+(n2-.5)*.22); soap=smoothstep(.2,.34,vK.y+(n2-.5)*.22+(n1-.5)*.16); hf=n3(vR*24.)*.8+n2*.34*near+.17*(1.-near); hm=n1*.7+n2*.5;
    float st=n3(vR*vec3(120.,26.,120.)); N=bump(N,mix(mix(st*.004*wet*near,hm*.012*mud,mud),hf*.03,soap)); }
  if(vS>0.){ // extra layers only exist near the outline, where they read as soft fuzz
    vec3 q=vR*420.; float h=h3(floor(q)); vec3 c=fract(q)-.5; if(t.g<.6||h<vS*.85+.1||dot(c,c)>mix(.6,.16,vS)||f<.42+.2*h) discard; }
  float k=t.r*t.r*1.34; vec3 fur=uFur*mix(vec3(.62,.6,.7),vec3(1.12,1.1,1.02),smoothstep(.2,.95,k))*(k*.8+.2); vec3 col=mix(uSkin*k*1.08,fur,t.g); col=mix(col,uDark*(k*.7+.3),t.b);
  vec3 l=mix(uGround,uSky,N.y*.5+.5)+uSunC*max(dot(N,uSun)*.66+.34,0.); vec3 d=uLamp-vW; float qq=dot(d,d); l+=uLampC*max(dot(N,d*inversesqrt(qq))*.66+.34,0.)/(1.+qq*.35); float lum=dot(l,vec3(.33));
  col=mix(col,col*(.34+.22*n3(vR*vec3(150.,30.,150.))),wet*.9*(1.-mud)); vec3 mc=mix(uGrime*2.1,uSlime*.8,smoothstep(.52,.66,n3(vR*13.+4.)))*(.45+.75*hm); col=mix(col,mc,mud);
  col*=l*1.12; col+=mix(uFur,vec3(1.),.35)*pow(f,3.)*(.1+.3*lum)*mix(.35,1.,t.g); vec3 H=normalize(V+uSun); col+=(1.-t.g)*(1.-t.b)*pow(max(dot(N,H),0.),22.)*.1*lum;
  if(wet>.02||mud>0.){ // soaked fur goes dark and shiny, with beads running down it
    float cl=n3(vR*vec3(190.,34.,190.)),run=smoothstep(.8,.86,n3(vR*vec3(150.,42.,150.)+vec3(0.,uTime*2.2,0.)))*wet; float g=pow(max(dot(N,H),0.),46.); col+=(g*(wet*.62*smoothstep(.35,.8,cl)+mud*.1)+run*(.1+.8*g)+pow(f,4.)*.22*wet)*lum*vec3(.92,.97,1.); }
  if(soap>0.){ float ao=smoothstep(.15,.85,hf); vec3 q=vR*170.,c=fract(q)-.5; float b=h3(floor(q)),r=length(c); vec3 s=mix(vec3(.55,.7,.86),vec3(1.),ao)*(.35+l*.72); s+=.05*cos(6.283*(hf*1.7+f+vec3(0.,.33,.67)))*(1.-ao*.5); s-=.1*near*near*smoothstep(.1,.0,abs(r-.12-.22*b))*step(.45,b); s+=pow(max(dot(N,H),0.),30.)*.3*lum; col=mix(col,s,soap); }
  if(uShine>0.) col+=uShine*(.25*pow(f,2.)+smoothstep(.93,1.,sin((vR.y*1.3+vR.x)*14.-uTime*9.))*.8)*vec3(1.,.97,.85);
  gl_FragColor=vec4(mix(col,uFogC,1.-exp(-uFogD*length(cameraPosition-vW))),1.);
  #include <colorspace_fragment>
}`;
const tone = (hex, s, l) => { const c = new THREE.Color(hex), h = {}; c.getHSL(h, THREE.SRGBColorSpace); return new THREE.Color().setHSL(h.h, h.s * s, l, THREE.SRGBColorSpace); };
function skinned(part, bones, color, self, SHINE) {
  const m = new THREE.SkinnedMesh(part.geometry, new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: { ...uni, uTex: { value: part.map }, uFur: { value: new THREE.Color(color) }, uSkin: { value: tone(color, .62, .83) }, uDark: { value: tone(color, .55, .13) }, uShell: { value: .0062 }, uSelf: { value: self ? 1 : 0 }, uShine: SHINE } }));
  const bs = bones.map(() => { const b = new THREE.Bone(); b.matrixAutoUpdate = false; return b; }); m.bind(new THREE.Skeleton(bs, bs.map(() => M4())), M4()); m.bindMode = THREE.DetachedBindMode; m.frustumCulled = false; m.bones = bs; return m;
}
const F = V(0, 0, -1), S = V(), W = V(), D = V(), E = V(), P = V(), T = V(), X = V(), A = M4(), B = M4(), q1 = Q(), q2 = Q(), q3 = Q(), Yq = Q(), eul = new THREE.Euler(0, 0, 0, 'YXZ'), SE = new THREE.Euler(), SW = Q(), AX = V(1, 0, 0), UP = V(0, 1, 0), ONE = V(1, 1, 1);
// matrix that carries a rest-pose point about pivot `a` to a new pivot position with rotation q
const carry = (m, a, p, q, s = ONE) => m.compose(p, q, s).multiply(B.makeTranslation(-a.x, -a.y, -a.z));
const basis = (x, y) => { X.crossVectors(x, y).normalize(); return A.makeBasis(x, y, X); };

// how far each finger is bent, index to pinky and then the thumb. 0 is straight, 1 is a fist
const FIST = [1, 1, 1, 1, 1], OPEN = [.1, .13, .17, .22, .12], LOOSE = [.26, .32, .38, .44, .3];

export class Ape {
  constructor(id, self) {
    this.self = self; this.id = id; this.shine = { value: 0 }; this.gasp = 0; this.root = new THREE.Group(); const G = GRIMP, color = FUR[id % FUR.length]; this.body = skinned(G.parts.body, G.bones, color, self, this.shine); this.root.add(this.body); this.head = new THREE.Group(); this.jaw = new THREE.Group(); this.root.add(this.head);
    if (!self) {
      this.face = skinned(G.parts.head, ['head', 'jaw'], color, false, this.shine); this.root.add(this.face); const [x, y, z] = G.eye, er = G.er; this.eyes = [-1, 1].map(s => { const g = new THREE.Group(), w = piece('eye_white'), p = piece('eye_pupil'), l = new THREE.Mesh(props.eye_lid.geometry, this.lidMat ??= new THREE.MeshStandardMaterial({ color: tone(color, .6, .7), roughness: .8 })); g.position.set(s * x, y, z); g.scale.setScalar(er / .0285); g.add(w, p, l); this.head.add(g); return { g, p, l, s }; });
      this.jaw.position.fromArray(G.jaw); this.head.add(this.jaw, piece('teeth_up')); const lo = new THREE.Group(); lo.position.fromArray(G.jaw).negate(); lo.add(piece('teeth_lo'), piece('tongue')); this.jaw.add(lo);
    }
    this.k = { S: V(...G.S), E: V(...G.E), W: V(...G.W), d: V(...G.d) }; const R = G.RH, rot = M4().set(R[0][0], R[0][1], R[0][2], 0, R[1][0], R[1][1], R[1][2], 0, R[2][0], R[2][1], R[2][2], 0, 0, 0, 0, 1);
    this.side = [-1, 1].map(s => { const f = v => V(v.x * s, v.y, v.z), d = f(this.k.d), pole = V(0, 0, 1), r = rot.clone(); if (s < 0) { const e = r.elements; e[4] *= -1; e[8] *= -1; e[1] *= -1; e[2] *= -1; } // mirror the rest hand
      const o = { s, S: f(this.k.S), E: f(this.k.E), W: f(this.k.W), d, inv: basis(d, pole).clone().invert(), hr: Q().setFromRotationMatrix(r).invert() }; const L = (x, y, z) => V(x * s, y, z - .042).multiplyScalar(G.HS).applyMatrix4(r).add(o.W); o.kn = L(0, 0, G.kn); o.md = L(0, 0, G.mid); o.th = L(...G.th); o.t2 = L(...G.th2); o.tip = L(-.0435, -.004, G.kn - .068); o.tl = V(0, -.012, -.118); o.ax = V(1, 0, 0).applyMatrix4(r); o.b = s > 0 ? 2 : 16; o.curl = [...LOOSE]; return o; });
    this.yaw = null; this.open = 0; this.mood = 0; this.t = Math.random() * 9; this.blinkAt = 1; this.gaze = V(); this.gazeTo = V(); this.sw = V(); this.sv = V(); this.lastP = null; this.hp = V();
  }
  // turned on for players only; the monkeys in the menu backdrop stay clean
  dirty(seed) { (this.wash ??= new Wash(this)).reset(seed, this.id); return this; }
  // hit by something: knocked about a bit, and a face full of it makes them squint and yell
  soaked(dir, rest) { this.sv.x -= dir.x * .28; this.sv.z -= dir.z * .28; if (rest.z < .02 && Math.abs(rest.x) < .15 && rest.y > -.13 && rest.y < .16) { this.gasp = .35; if (this.t > (this.yellAt || 0)) { this.yellAt = this.t + 1.6 + Math.random() * 2;  } return true; } return false; }
  // blinking, wandering eyes, a jaw that drops with speed and effort, and a legless body that swings behind
  live(hp, dt, busy) {
    this.t += dt; this.gasp = Math.max(0, this.gasp - dt); this.shine.value = Math.max(0, this.shine.value - dt * .55); const v = T.set(0, 0, 0); if (this.lastP) v.subVectors(hp, this.lastP).divideScalar(Math.max(dt, 1e-3)); (this.lastP ??= V()).copy(hp); if (v.length() > 12) v.set(0, 0, 0);
    this.spd = (this.spd || 0) + (v.length() - (this.spd || 0)) * Math.min(1, dt * 8); this.fall = (this.fall || 0) + (v.y - (this.fall || 0)) * Math.min(1, dt * 10);
    const ax = -v.x * .055 - this.sw.x, az = -v.z * .055 - this.sw.z; this.sv.x += ax * 90 * dt; this.sv.z += az * 90 * dt; this.sv.multiplyScalar(Math.exp(-dt * 5.5)); this.sw.addScaledVector(this.sv, dt); this.sw.clampLength(0, .5);
    if (!this.eyes) return; const scream = 0, want = Math.max(scream, this.gasp > 0 ? .75 + .2 * Math.sin(this.t * 24) : 0, this.shine.value > 0 ? .5 : 0, busy ? .28 + .16 * Math.sin(this.t * 9) : 0, this.mood, this.talk || 0); this.open += (want - this.open) * Math.min(1, dt * (this.talk ? 30 : 12)); this.jaw.rotation.x = -this.open * .62;
    if (this.t > this.blinkAt) { this.blink = .16; this.blinkAt = this.t + 1.4 + Math.random() * 3.2; } this.blink = Math.max(0, (this.blink || 0) - dt); if (Math.random() < dt * .9) this.gazeTo.set((Math.random() - .5) * .7, (Math.random() - .5) * .4, 0); this.gaze.lerp(this.gazeTo, Math.min(1, dt * 16));
    const shut = Math.max(this.gasp > 0 ? .95 : 0, Math.sin(Math.min(1, this.blink / .16) * Math.PI)); for (const e of this.eyes) { e.p.rotation.set(this.gaze.y, this.gaze.x + e.s * .09, 0); e.p.scale.setScalar(1 - .22 * scream); e.g.scale.setScalar(GRIMP.er / .0285 * (1 + .1 * scream)); e.l.rotation.set(1.02 - scream * .5 - shut * 1.35 - (busy && !scream ? .3 : 0), 0, e.s * -.12); }
  }
  // hands: [left, right] each {p, q, fist or curl: [index, middle, ring, pinky, thumb]} or null to hang loose
  pose(hp, hq, hands, dt, busy) {
    this.live(hp, dt, busy); eul.setFromQuaternion(hq); const y = eul.y; if (this.yaw === null) this.yaw = y; let d = Math.atan2(Math.sin(y - this.yaw), Math.cos(y - this.yaw)); if (Math.abs(d) > .45) this.yaw += d - Math.sign(d) * .45; this.yaw += d * Math.min(1, dt * 5); Yq.setFromAxisAngle(UP, this.yaw);
    const H = this.body.bones, set = (i, m) => { H[i].matrix.copy(m); H[i].matrixWorldNeedsUpdate = true; }, m = this.m ??= M4(), neck = this.neck ??= V(0, -.09, .066);
    this.head.position.copy(hp); this.head.quaternion.copy(hq); if (this.face) { const b = this.face.bones; b[0].matrix.compose(hp, hq, ONE); b[1].matrix.copy(b[0].matrix).multiply(A.makeRotationX(this.jaw.rotation.x).premultiply(B.makeTranslation(...GRIMP.jaw)).multiply(M4().makeTranslation(-GRIMP.jaw[0], -GRIMP.jaw[1], -GRIMP.jaw[2]))); }
    set(1, m.compose(hp, hq, ONE)); T.copy(neck).applyQuaternion(hq).add(hp); const sq = Math.max(-.12, Math.min(.16, (this.fall || 0) * -.025)), br = 1 + Math.sin(this.t * 2.1) * .006; SW.setFromEuler(SE.set(-this.sw.z, 0, this.sw.x)).multiply(Yq); set(0, carry(m, neck, T, SW, X.set((1 - sq * .5) * br, 1 + sq, (1 - sq * .5) * br).clone())); const torso = this.tm ??= M4(); torso.copy(m);
    for (const a of this.side) {
      const h = hands[a.s > 0 ? 1 : 0]; let hpq, hqq; if (h) { hpq = h.p; hqq = h.q; } else { hpq = (a.lp ??= V()).set(a.s * .3, -.6, -.1).applyQuaternion(Yq).add(hp); hqq = (a.lq ??= Q()).setFromEuler(SE.set(-.7, 0, 0)).premultiply(Yq); }
      W.set(0, 0, .055).applyQuaternion(hqq).add(hpq); S.copy(a.S).applyMatrix4(torso); D.subVectors(W, S); if (D.length() > .3) S.addScaledVector(D, Math.min(.05, (D.length() - .3) * .2)); D.subVectors(W, S); const len = Math.max(.06, D.length()), k = Math.max(1, len / .532), l1 = .27 * k; D.divideScalar(len);
      const mm = Math.min(l1, len / 2), rise = Math.sqrt(Math.max(0, l1 * l1 - mm * mm)); P.set(a.s * .7, -.75, .6).applyQuaternion(Yq); P.addScaledVector(D, -P.dot(D)).normalize(); E.copy(S).addScaledVector(D, mm).addScaledVector(P, rise);
      const bone = (from, to, rest, out) => { const u = X.subVectors(to, from).normalize().clone(), po = P.clone().addScaledVector(u, -P.dot(u)).normalize(); out.setFromRotationMatrix(basis(u, po).multiply(a.inv)); return out; };
      bone(S, E, a.S, q1); set(a.b, carry(m, a.S, S, q1)); bone(E, W, a.E, q2); set(a.b + 1, carry(m, a.E, E, q2)); q3.copy(hqq).multiply(a.hr);
      const rel = q2.clone().invert().multiply(q3), dot = rel.x * a.d.x + rel.y * a.d.y + rel.z * a.d.z, tw = Q().set(a.d.x * dot, a.d.y * dot, a.d.z * dot, rel.w); if (tw.lengthSq() < 1e-6) tw.identity(); else tw.normalize(); if (tw.w < 0) tw.set(-tw.x, -tw.y, -tw.z, -tw.w); set(a.b + 2, carry(m, a.W, W, q2.clone().multiply(Q().slerp(tw, .6))));
      const hm = carry(m, a.W, W, q3).clone(); set(a.b + 3, hm); const want = h?.curl || (h ? h.fist ? FIST : OPEN : LOOSE), c = a.curl, kk = Math.min(1, dt * 24); for (let i = 0; i < 5; i++) c[i] += (want[i] - c[i]) * kk;
      const about = (p, ang, axis = a.ax) => M4().makeTranslation(p.x, p.y, p.z).multiply(M4().makeRotationAxis(axis, ang)).multiply(M4().makeTranslation(-p.x, -p.y, -p.z));
      for (let i = 0; i < 4; i++) { const f1 = hm.clone().multiply(about(a.kn, -1.35 * c[i])); set(a.b + 4 + i * 2, f1); set(a.b + 5 + i * 2, f1.multiply(about(a.md, -1.75 * c[i]))); }
      const t1 = hm.clone().multiply(about(a.th, -.95 * c[4] * a.s, a.d)).multiply(about(a.th, -.12 * c[4])); set(a.b + 12, t1); set(a.b + 13, t1.multiply(about(a.t2, -.42 * c[4])));
      a.tl.copy(a.tip).applyMatrix4(H[a.b + 5].matrix).sub(hpq).applyQuaternion(q1.copy(hqq).invert()); // where the index fingertip is, seen from the controller
    }
    if (this.self) this.hands = true; for (const o of [this.body, this.face]) if (o) for (const b of o.bones) b.matrixWorld.copy(b.matrix);
  }
}
