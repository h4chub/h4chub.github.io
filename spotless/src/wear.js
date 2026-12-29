// What you can put on, the rooms you get it from, and the mirrors to look at it in. All of it is free.
import * as THREE from '../vendor/three.module.js';
import { GLTFLoader } from '../vendor/jsm/loaders/GLTFLoader.js';
import { env } from './noise.js';
import { PATTERN, OILY, tone } from './ape.js';
import { sfx } from './audio.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), M4 = () => new THREE.Matrix4();
// in the order they stand on the shelves. A number in someone's look is the place in the list plus one, so only ever add to the end
export const GOODS = {
  hat: [['hard', 'Hard hat'], ['shower', 'Shower cap'], ['bucket', 'Bucket'], ['cone', 'Cone'], ['beanie', 'Beanie'], ['cap', 'Cap'], ['crown', 'Crown'], ['chef', 'Chef'], ['duck', 'Duck'], ['prop', 'Propeller'], ['cans', 'Headphones'], ['plunger', 'Plunger'], ['cowboy', 'Cowboy'], ['topper', 'Top hat'], ['viking', 'Viking'], ['wizard', 'Wizard'], ['bunny', 'Bunny ears'], ['cat', 'Cat ears'], ['dog', 'Dog ears'], ['brim', 'Bucket hat'], ['santa', 'Santa']],
  face: [['goggles', 'Goggles'], ['shades', 'Shades'], ['specs', 'Specs'], ['stars', 'Star specs'], ['mask', 'Dust mask'], ['nose', 'Clown nose'], ['tash', 'Moustache'], ['snorkel', 'Snorkel'], ['buck', 'Buck teeth'], ['patch', 'Eye patch'], ['wraps', 'Bandages'], ['mono', 'Monocle']],
  body: [['hivis', 'Hi-vis'], ['apron', 'Apron'], ['bow', 'Bow tie'], ['scarf', 'Scarf'], ['chain', 'Chain'], ['cape', 'Cape'], ['tanks', 'Soap tanks'], ['belt', 'Tool belt'], ['suit', 'The boss'], ['pack', 'Backpack'], ['floaty', 'Swim ring'], ['nanas', 'Banana belt']],
  hand: [['glove', 'Rubber gloves', '#ffc81f'], ['glove', 'Cartoon gloves', '#fbf8f0'], ['glove', 'Pink gloves', '#ff6fae'], ['watch', 'Watch'], ['sweat', 'Sweatbands'], ['beads', 'Beads'], ['boxer', 'Boxing gloves'], ['spikes', 'Spiked cuffs']],
  skin: [['1', 'Tiger'], ['2', 'Cow'], ['3', 'Camo'], ['4', 'Checkers'], ['5', 'Half and half'], ['6', 'Gold'], ['7', 'Oil slick'], ['8', 'Dipped'], ['9', 'Lava'], ['10', 'Skeleton']] };
export const SLOTS = Object.keys(GOODS), BARE = { hat: 0, face: 0, body: 0, hand: 0, skin: 0 };
let kit = {};
export async function loadWear() { const g = await new GLTFLoader().loadAsync(FILE('assets/wear.glb')); for (const o of [...g.scene.children]) { kit[o.name] = o; const m = o.material; m.vertexColors = true; m.side = THREE.DoubleSide; m.envMapIntensity = m.name === 'metal' ? 1 : .55; if (/_g$/.test(o.name)) { o.material = m.clone(); o.material.transparent = true; o.material.opacity = { stars_g: .85, specs_g: .14 }[o.name] || .36; o.material.depthWrite = false; } } }
const parts = id => Object.keys(kit).filter(k => k.startsWith(id + '_')).map(k => { const m = new THREE.Mesh(kit[k].geometry, kit[k].material); m.name = k; return m; });
export const model = id => { const g = new THREE.Group(); for (const m of parts(id)) { if (m.name === 'prop_s') { m.position.set(0, .243, .056); g.spin = m; } g.add(m); } return g; };
// your look as eight characters, so it can go with every pose: three colour digits and one per slot
export const pack = (rgb, on) => rgb.join('') + SLOTS.map(s => (on[s] || 0).toString(36)).join('');
export const unpack = s => /^\d{3}[0-9a-z]{5}$/.test(s) ? { rgb: [...s.slice(0, 3)].map(Number), on: Object.fromEntries(SLOTS.map((k, i) => { const n = parseInt(s[3 + i], 36); return [k, n <= GOODS[k].length ? n : 0]; })) } : null;
export const STOCK = [[9, 4, 1], [2, 4, 9], [9, 1, 5], [3, 6, 2], [9, 7, 1], [5, 3, 8]]; // what you get until you pick: one per place in the room
export const colorOf = rgb => '#' + rgb.map(v => Math.round(v / 9 * 255).toString(16).padStart(2, '0')).join('');

// put a look on a monkey. Things on your own head and chest would only be in your eyes, so those are left off when it's you
export function dress(ape, look) {
  const key = look && pack(look.rgb, look.on); if (!look || ape.look === key) return; ape.look = key; ape.tint(colorOf(look.rgb)); const w = ape.wearing ||= {}; for (const k in w) { w[k].removeFromParent(); delete w[k]; } ape.spin = null; ape.follow = [];
  const on = look.on, id = s => GOODS[s][on[s] - 1]; ape.skin(on.skin ? +id('skin')[0] : 0); ape.hatted(!!on.hat && !ape.self && id('hat')[0] !== 'cans'); const gl = on.hand && id('hand')[0] === 'glove' ? id('hand')[2] : null; ape.gloves(gl);
  if (!ape.self) { for (const s of ['hat', 'face']) if (on[s]) { w[s] = model(id(s)[0]); ape.head.add(w[s]); if (w[s].spin) ape.spin = w[s].spin; } if (on.body) { const g = w.body = model(id('body')[0]); g.matrixAutoUpdate = false; ape.root.add(g); ape.follow.push([g, 0, 0]); } }
  if (on.hand && !gl) for (const a of ape.side) { const g = w['hand' + a.s] = model(id('hand')[0]); g.matrixAutoUpdate = false; ape.root.add(g); ape.follow.push([g, a.b + (id('hand')[0] === 'boxer' ? 3 : 2), a.s < 0]); } ape.fists = !!on.hand && id('hand')[0] === 'boxer';
}

// ---------- the dressing rooms ----------
const TW = 512, TH = 64, INK = '#23252b';
export class Wardrobe {
  // api: {look(), wear(slot, n), color()}
  constructor(world, api) {
    this.api = api; this.group = new THREE.Group(); world.group.add(this.group); this.list = []; this.t = 0; const all = SLOTS.flatMap(s => GOODS[s].map((g, i) => ({ s, i, g, at: world.info.wear[s][i] }))).filter(x => x.at), rows = Math.ceil(all.length / 2) * 2, cv = document.createElement('canvas'); cv.width = TW * 2; cv.height = rows * TH; this.cv = cv; this.tex = new THREE.CanvasTexture(cv); this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.anisotropy = 8; const lm = new THREE.MeshBasicMaterial({ map: this.tex, toneMapped: false });
    this.rooms = Object.fromEntries(['hats', 'gear', 'skins'].map(k => { const g = new THREE.Group(); g.visible = false; this.group.add(g); return [k, g]; })); this.paint = { uFur: { value: new THREE.Color() } };
    all.forEach((x, k) => {
      const [X, Y, Z, ry] = x.at, room = this.rooms[x.s === 'skin' ? 'skins' : x.s === 'hat' || x.s === 'face' ? 'hats' : 'gear'], g = new THREE.Group(), it = x.s === 'skin' ? this.ball(+x.g[0]) : model(x.g[0]); g.position.set(X, Y, Z); g.rotation.y = ry; const lift = new THREE.Group(); g.add(lift); lift.add(it); x.c = V();
      if (x.s === 'body') it.position.set(0, .3, -.05); if (x.s === 'hand') { it.position.set(0, .02, 0); if (x.g[0] === 'glove') { it.rotation.set(Math.PI / 2, 0, 0); it.position.y = -.02; it.scale.setScalar(1.25); for (const m of it.children) { m.material = m.material.clone(); m.material.color.set(x.g[2]); } } else { const b = new THREE.Box3().setFromObject(it); it.position.sub(b.getCenter(V())); const h = new THREE.Group(); h.add(it); h.scale.setScalar(1.5); h.rotation.set(-.5, 0, 0); lift.add(h); h.position.y = .1; } }
      // the name is on the front edge of the shelf, facing you
      const lb = new THREE.Mesh(new THREE.PlaneGeometry(.4, .05), lm), u = k % 2 / 2, v = 1 - ((k >> 1) + 1) * TH / cv.height, uv = lb.geometry.attributes.uv; for (let i = 0; i < 4; i++) uv.setXY(i, u + uv.getX(i) / 2, v + uv.getY(i) * TH / cv.height); const f = x.s === 'skin' ? [0, -.33, -.262] : x.s === 'hand' ? [0, -.245, -.206] : [0, x.s === 'body' ? -.63 : -.35, -.218]; lb.position.set(...f); lb.rotation.y = Math.PI; g.add(lb);
      room.add(g); g.updateWorldMatrix(true, true); x.c.set(0, x.s === 'body' ? .02 : x.s === 'hand' ? .06 : x.s === 'hat' ? .12 : 0, x.s === 'face' ? -.08 : 0).applyMatrix4(g.matrixWorld); Object.assign(x, { k, lift, it, near: [0, 0], pop: 0 }); this.list.push(x); });
    this.label();
  }
  ball(n) { const u = { uFur: this.paint.uFur, uPat: { value: n } }; for (const k of ['uSun', 'uSunC', 'uSky', 'uGround', 'uTime']) u[k] = env[k]; const m = new THREE.Mesh(new THREE.SphereGeometry(.19, 40, 28), new THREE.ShaderMaterial({ uniforms: u, vertexShader: 'varying vec3 vR,vW,vN;void main(){vR=position*1.25;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vN=mat3(modelMatrix)*normal;gl_Position=projectionMatrix*viewMatrix*w;}', fragmentShader: PATTERN + `varying vec3 vR,vW,vN;uniform vec3 uFur,uSun,uSunC,uSky,uGround;uniform float uPat;void main(){vec3 N=normalize(vN),V=normalize(cameraPosition-vW),H=normalize(V+uSun);float f=1.-max(dot(N,V),0.);vec4 p=pattern(vR,uFur,uPat);vec3 l=mix(uGround,uSky,N.y*.5+.5)+uSunC*max(dot(N,uSun)*.66+.34,0.);vec3 c=p.rgb*l*1.12;${OILY}c+=mix(p.rgb,vec3(1.),.35)*pow(f,3.)*.3+pow(max(dot(N,H),0.),40.)*(.25+p.a);gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}` })); return m; }
  label() { const g = this.cv.getContext('2d'), on = this.api.look().on; this.on = JSON.stringify(on); g.textBaseline = 'middle'; g.textAlign = 'center'; for (const x of this.list) { const X = x.k % 2 * TW, Y = (x.k >> 1) * TH, w = on[x.s] === x.i + 1; g.fillStyle = w ? '#58b52a' : '#ffc81f'; g.fillRect(X, Y, TW, TH); g.fillStyle = w ? '#fff' : INK; g.font = '900 40px Archivo, sans-serif'; g.letterSpacing = '-1px'; g.fillText(w ? x.g[1] + ' on' : x.g[1], X + TW / 2, Y + TH / 2 + 3); } this.tex.needsUpdate = true; }
  take(x) { const on = this.api.look().on; this.api.wear(x.s, on[x.s] === x.i + 1 ? 0 : x.i + 1); x.pop = 1; sfx.pop(); this.label(); }
  // hands: [{palm, tip} | null, ...]
  update(dt, hands, head, buzz) {
    this.t += dt; const z = head.z, x = head.x, hall = x > 3.2; this.rooms.hats.visible = hall && x < 11.5 && z < 2.4; this.rooms.gear.visible = hall && x < 13.4 && z > -.6; this.rooms.skins.visible = x > 8; if (!hall) return; this.paint.uFur.value.set(this.api.color()); if (this.on !== JSON.stringify(this.api.look().on)) this.label();
    for (const q of this.list) {
      if (!q.lift.parent.parent.visible) continue; q.pop = Math.max(0, q.pop - dt * 2.6); let d = 9; hands.forEach((h, i) => { if (!h) { q.near[i] = 1; return; } const r = Math.min(h.palm.distanceTo(q.c), h.tip.distanceTo(q.c)); d = Math.min(d, r); if (r < .15 && !q.near[i]) { q.near[i] = 1; q.near[1 - i] = 1; this.take(q); buzz(i, .9, 60); } else if (r > .24) q.near[i] = 0; });
      const up = Math.max(0, 1 - d / .5); q.h = (q.h || 0) + (up - (q.h || 0)) * Math.min(1, dt * 10); q.lift.position.y = q.h * .025 + Math.sin(q.pop * 3.14) * .07; q.lift.rotation.y = (q.s === 'skin' ? this.t * .4 : 0) + (1 - q.pop) * q.pop * 5; q.lift.scale.setScalar(1 + q.h * .05); if (q.it.spin) q.it.spin.rotation.y += dt * (2 + q.h * 26); }
  }
  click(o, d) { const r = new THREE.Ray(o, d); let b = null, bt = 4; for (const q of this.list) { if (!q.lift.parent.parent.visible) continue; const t = q.c.clone().sub(o).dot(d); if (t > 0 && t < bt && r.distanceToPoint(q.c) < .17) { b = q; bt = t; } } if (b) this.take(b); return !!b; }
  dispose() { this.group.removeFromParent(); this.tex.dispose(); }
}

// ---------- mirrors: the room again, flipped, seen through a hole in the wall ----------
export class Mirrors {
  constructor(world) {
    this.scene = new THREE.Scene(); this.at = -1; const src = world.geo, P = src.attributes.position.array, I = src.index.array; this.list = (world.info.mirrors || []).map(m => {
      const n = V(...m.n), at = V(...m.at), k = 2 * at.dot(n), R = M4().set(1 - 2 * n.x * n.x, -2 * n.x * n.y, -2 * n.x * n.z, k * n.x, -2 * n.x * n.y, 1 - 2 * n.y * n.y, -2 * n.y * n.z, k * n.y, -2 * n.x * n.z, -2 * n.y * n.z, 1 - 2 * n.z * n.z, k * n.z, 0, 0, 0, 1), [x0, z0, x1, z1] = m.room, idx = [];
      for (let i = 0; i < I.length; i += 3) { const a = I[i] * 3, b = I[i + 1] * 3, c = I[i + 2] * 3, x = (P[a] + P[b] + P[c]) / 3, z = (P[a + 2] + P[b + 2] + P[c + 2]) / 3; if (x > x0 && x < x1 && z > z0 && z < z1) idx.push(I[i], I[i + 1], I[i + 2]); }
      const g = new THREE.BufferGeometry(); for (const k in src.attributes) g.setAttribute(k, src.attributes[k]); g.setIndex(new THREE.BufferAttribute(new Uint32Array(idx), 1)); const mesh = new THREE.Mesh(g, world.mesh.material); mesh.frustumCulled = false; mesh.renderOrder = -10; const G = new THREE.Group(); G.matrixAutoUpdate = false; G.matrix.copy(R); G.add(mesh); G.visible = false; this.scene.add(G);
      const pane = (mat, off) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(m.w, m.h), mat); p.position.copy(at).addScaledVector(n, off); p.lookAt(p.position.clone().add(n)); return p; }, glass = pane(SHEEN(), .006), dull = pane(DULL(), .004); this.scene.add(glass); world.group.add(dull); glass.renderOrder = 5; return { m, n, at, G, g, glass, dull }; }); }
  // the one worth drawing: you can see it and you're near enough to care
  pick(head, fwd, far = 9) { this.at = -1; let best = far; this.list.forEach((q, i) => { const d = V().subVectors(head, q.at), l = d.length(), f = d.dot(q.n), [x0, z0, x1, z1] = q.m.room, inn = head.x > x0 && head.x < x1 && head.z > z0 && head.z < z1; if (f > 0 && inn && l < best && -d.dot(fwd) / l > -.2) { best = l; this.at = i; } }); this.list.forEach((q, i) => { q.G.visible = i === this.at; q.glass.visible = i === this.at; q.dull.visible = i !== this.at; }); return this.at >= 0; }
  // things: whatever moves and should be in the reflection. They are borrowed for one draw and put straight back
  render(R, camera, things, env3) { if (this.at < 0) return; const G = this.list[this.at].G, own = things.map(o => o.parent), n = G.children.length; this.scene.environment = env3.environment; if (!this.lit) { this.lit = env3.children.filter(o => o.isLight).map(l => { const c = l.clone(); this.scene.add(c); return [c, l]; }); } for (const [c, l] of this.lit) { c.color.copy(l.color); c.intensity = l.intensity; c.position.copy(l.position); if (l.groundColor) c.groundColor.copy(l.groundColor); } G.updateMatrixWorld(true); const auto = R.autoClear; for (const o of things) { o.parent = G; G.children.push(o); } R.autoClear = false; R.render(this.scene, camera); R.autoClear = auto; G.children.length = n; things.forEach((o, i) => { o.parent = own[i]; }); }
  dispose() { for (const q of this.list) { q.g.dispose(); q.glass.removeFromParent(); q.dull.removeFromParent(); } }
}
const pic = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d')); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
let sheen, dull; const SHEEN = () => sheen ||= new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, map: pic(256, 256, g => { g.fillStyle = '#05080a'; g.fillRect(0, 0, 256, 256); for (const [x, w, a] of [[70, 34, .1], [122, 12, .07]]) { g.fillStyle = `rgba(255,255,255,${a})`; g.beginPath(); g.moveTo(x, 256); g.lineTo(x + w, 256); g.lineTo(x + w + 110, 0); g.lineTo(x + 110, 0); g.fill(); } }) });
const DULL = () => dull ||= new THREE.MeshBasicMaterial({ toneMapped: false, map: pic(128, 128, g => { const l = g.createLinearGradient(0, 0, 128, 128); l.addColorStop(0, '#d7dcda'); l.addColorStop(.5, '#aeb8b8'); l.addColorStop(1, '#8a979b'); g.fillStyle = l; g.fillRect(0, 0, 128, 128); }) });
