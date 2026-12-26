// Levels. Maps are modelled and lit in Blender (art/maps.py); every node named "C:" is a surface you can clean.
// Dirt and litter come from the level seed, so all co-op players build the same mess.
import * as THREE from '../vendor/three.module.js';
import { Surface, env, rng, noiseTex } from './grime.js';
import { loadMap, props } from './assets.js';
import { Clumps } from './clumps.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0), NZ = V(0, 0, -1);

// scenery: colour and light are already in the vertices, this adds a little surface grain, reflection and fog
const deco = {};
const decoMat = kind => deco[kind] ??= new THREE.ShaderMaterial({
  uniforms: { uNoise: { value: noiseTex }, uFogC: env.uFogC, uFogD: env.uFogD, uSky: env.uSky, uSun: env.uSun, g: { value: { matte: .06, gloss: .4, metal: 1.1, glow: 0 }[kind] ?? .1 }, k: { value: kind === 'glow' ? 0 : 1 } },
  vertexShader: 'attribute vec4 color;varying vec4 c;varying vec3 w,n;void main(){c=color;vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;n=mat3(modelMatrix)*normal;gl_Position=projectionMatrix*viewMatrix*p;}',
  fragmentShader: `uniform sampler2D uNoise;uniform vec3 uFogC,uSky,uSun;uniform float uFogD,g,k;varying vec4 c;varying vec3 w,n;
  void main(){vec3 N=normalize(n),V=normalize(cameraPosition-w),a=abs(N);vec2 q=a.y>a.x&&a.y>a.z?w.xz:a.x>a.z?w.zy:w.xy;float t=texture2D(uNoise,q*.45).r*.6+texture2D(uNoise,q*1.7).r*.4;
  vec3 b=c.rgb*mix(1.,.76+.42*t,k);float l=min(1.,c.a*2.6)*k;vec3 R=reflect(-V,N);b+=l*g*uSky*((.05+.95*pow(1.-max(dot(N,V),0.),4.))*.6*smoothstep(-.2,.7,R.y+.3*t)+.4*pow(max(dot(N,normalize(uSun+V)),0.),60.));
  b=mix(b,uFogC,(1.-exp(-uFogD*length(cameraPosition-w)))*mix(.35,1.,k));gl_FragColor=vec4(b,1.);
  #include <colorspace_fragment>
  }`,
});

export class Level {
  constructor(id, seed) { this.id = id; this.seed = seed; this.rand = rng(seed); this.specs = []; this.surfaces = []; this.debris = []; this.solids = []; this.bounds = null; this.group = new THREE.Group(); this.spawn = V(0, 0, 0); this.spawnYaw = 0; this.floors = []; }
  // Turn the specs into real surfaces a few at a time so the headset never hitches for long.
  async build(progress) {
    let t = performance.now(); const n = this.specs.length;
    for (let i = 0; i < n; i++) { const s = new Surface(this.specs[i]); s.index = i; this.surfaces.push(s); this.group.add(s.mesh); if (performance.now() - t > 12) { progress?.(0.4 + 0.6 * i / n); await new Promise(r => setTimeout(r)); t = performance.now(); } }
    this.weight = this.surfaces.reduce((a, s) => a + s.total, 0); this.clumps = new Clumps(this.group, this.surfaces, this.seed); this.litter();
  }
  litter() {
    const r = this.rand, area = this.floors.reduce((a, f) => a + f.w * f.h, 0); if (!area) return; const kinds = ['l_can', 'l_banana', 'l_paper', 'l_bunny', 'l_leaf', 'l_sock'], n = Math.round(Math.min(26, 6 + area * 0.8)), p = V(0, 0, 0);
    for (let i = 0, tries = 0; i < n && tries < 600; tries++) {
      let k = r() * area, f; for (f of this.floors) if ((k -= f.w * f.h) < 0) break; p.set((r() - .5) * (f.w - .25), (r() - .5) * (f.h - .25), 0).applyMatrix4(f.matrix);
      if (this.solids.some(c => p.x > c[0] - .1 && p.x < c[3] + .1 && p.z > c[2] - .1 && p.z < c[5] + .1 && c[1] < p.y + .3 && c[4] > p.y + .01)) continue;
      const o = props[kinds[(r() * kinds.length) | 0]], m = new THREE.Mesh(o.geometry, o.material); m.position.copy(p); m.rotation.y = r() * 7; m.scale.setScalar(.95 + r() * .25); m.userData.k = m.scale.x; this.group.add(m); this.debris.push({ id: i, mesh: m, state: 0, t: 0, from: null }); i++;
    }
  }
  progress() {
    let left = 0; for (const s of this.surfaces) if (!s.done) left += Math.max(0, s.left - s.total * .04) / .96;
    const d = this.debris.length, dl = this.debris.filter(x => x.state === 0).length, w = d ? .06 : 0;
    return 1 - ((this.weight ? left / this.weight : 0) * (1 - w) + (d ? dl / d * w : 0));
  }
  remaining() { return this.surfaces.filter(s => !s.done).length; }
  dispose() { this.surfaces.forEach(s => s.dispose()); this.clumps?.dispose(); this.group.removeFromParent(); }
}

// Light for things that move (apes, tools, sculpted dirt). The maps themselves are baked.
function mood(o) {
  env.uSun.value.set(...o.sun).normalize(); env.uSunC.value.set(o.sunC); env.uSky.value.set(o.sky); env.uGround.value.set(o.ground); env.uLamp.value.set(...o.lamp); env.uLampC.value.set(o.lampC[0]).multiplyScalar(o.lampC[1]);
  env.uDust.value.set(o.dirt[0]); env.uGrime.value.set(o.dirt[1]); env.uSlime.value.set(o.dirt[2]); env.uFogC.value.set(o.fog?.[0] || '#000'); env.uFogD.value = o.fog?.[1] || 0;
}
const MOOD = {
  pool: { sun: [.15, 1, .2], sunC: '#8fa9b0', sky: '#8fb3c0', ground: '#3f5a60', lamp: [0, 3.6, 0], lampC: ['#cfeaff', 1.4], dirt: ['#a2957a', '#2b231a', '#66a81c'] },
  garage: { sun: [-.2, 1, .1], sunC: '#75777f', sky: '#8c93a3', ground: '#3b3a3c', lamp: [0, 2.6, 0], lampC: ['#e6eeff', 1.3], dirt: ['#8f836d', '#16110d', '#78a81c'] },
  diner: { sun: [.1, 1, .1], sunC: '#7d6448', sky: '#a08a72', ground: '#4a352c', lamp: [.8, 1.95, -1.3], lampC: ['#ffca82', 1.8], dirt: ['#8b7c66', '#1e130c', '#6f9f1c'] },
  room: { sun: [.4, .85, .5], sunC: '#5c574e', sky: '#a9b1b8', ground: '#77706a', lamp: [0, 9, 0], lampC: ['#000', 0], dirt: ['#8f8064', '#2a1f16', '#62a01a'] },
};
async function map(L, progress) {
  const { nodes, info } = await loadMap(L.id); progress?.(0.4); mood({ ...MOOD[L.id], fog: info.fog });
  for (const o of nodes) {
    const u = o.userData;
    if (o.name.startsWith('C:') || u.label) {
      o.updateMatrix(); const wall = Math.abs(new THREE.Vector3().setFromMatrixColumn(o.matrix, 2).y) < .5, [r, g, b] = u.mix; L.specs.push({ w: u.w, h: u.h, matrix: o.matrix.clone(), seed: L.seed * 31 + (L.specs.length + 1) * 7919, base: { geometry: o.geometry, gloss: u.gloss }, mix: { r, g, b }, wall, name: u.label, part: { seed: L.seed * 17 + u.key * 104729, W: u.W, H: u.H, x: u.px, y: u.py } });
      if (u.floor) L.floors.push({ w: u.w, h: u.h, matrix: o.matrix.clone() });
    } else if (o.isMesh) { const m = new THREE.Mesh(o.geometry, decoMat(o.name.replace(/^D:?/, ''))); m.matrixAutoUpdate = false; L.group.add(m); }
  }
  L.solids = info.solids; L.bounds = info.bounds; L.ceil = info.ceil; L.spawn.fromArray(info.spawn);
}
function room(L, planes) {
  mood(MOOD.room); const mix = { wall: { r: .5, g: .42, b: .24 }, ceiling: { r: .35, g: .3, b: 0 }, floor: { r: .7, g: .45, b: .32 } };
  planes.forEach((p, i) => { L.specs.push({ w: p.w, h: p.h, matrix: p.matrix.clone(), seed: L.seed * 31 + (i + 1) * 7919, base: null, mix: mix[p.kind] || { r: .8, g: .5, b: .35 }, wall: p.kind === 'wall', name: p.name, poly: p.poly, plane: p }); if (p.kind === 'floor') L.floors.push(p); });
}
// Used when the headset has no room scan: a plain 3 x 3 m box around the player.
export function fakeRoom() {
  const out = [], mk = (name, kind, w, h, pos, n, up) => { const x = V(0, 0, 0).crossVectors(up, n); out.push({ name, kind, w, h, poly: null, matrix: new THREE.Matrix4().makeBasis(x, up, n).setPosition(pos) }); };
  mk('Floor', 'floor', 3, 3, V(0, 0.005, 0), UP, NZ); for (const [a, b] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) mk('Wall', 'wall', 3, 2.3, V(-a * 1.5, 1.15, -b * 1.5), V(a, 0, b), UP);
  return out;
}
export const MAPS = { pool: { name: 'Drained pool', sub: 'Slimy. It echoes.' }, garage: { name: 'Old garage', sub: 'One very sad van.' }, diner: { name: 'Night diner', sub: 'Grease everywhere.' } };
export async function makeLevel(id, seed, planes, progress) { const L = new Level(id, seed); if (id === 'room') room(L, planes); else await map(L, progress); await L.build(progress); return L; }
