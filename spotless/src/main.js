import * as THREE from '../vendor/three.module.js';
import { env } from './grime.js';
import { makeLevel, fakeRoom, MAPS } from './maps.js';
import { TOOLS, TICK, toolIndex, toolModel, setHead, restHead, Jet, Particles } from './tools.js';
import { Wheel } from './ui.js';
import { Clipboard, C, print, wrap, tick, loop, scribble, tally, engrave, stamp, nametag } from './sheet.js';
import { Mates, cleanName, isId, spaced, peerOf } from './mates.js';
import { initAudio, voice, sfx, space, turnStroke } from './audio.js';
import { Net, deflate, inflate } from './net.js';
import { Tutorial } from './tutorial.js';
import { loadProps, loadThumbs, THUMBS, group } from './assets.js';
import { Ape, FUR } from './ape.js';
import { MUD } from './wash.js';
import { Body, APE_EYE } from './body.js';

const $ = id => document.getElementById(id), V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const store = { get: (k, d) => { try { return JSON.parse(localStorage.getItem('spotless.' + k)) ?? d; } catch { return d; } }, set: (k, v) => { try { localStorage.setItem('spotless.' + k, JSON.stringify(v)); } catch {} } };
const params = new URLSearchParams(location.search), BOOT = window.BOOT, APP = BOOT.app;
const PCOL = ['#ff9a3c', '#5b8cff', '#f060ad', '#7ddc4a'], PINK = ['#b8480a', '#1d3fbf', '#b81e6e', '#2f7d1c']; // confetti, and each player's pen
await Promise.all([loadProps(), loadThumbs(), ...['500 20px Archivo', '900 20px Archivo', '20px Pen'].map(f => document.fonts.load(f).catch(() => {}))]).catch(e => { $('err').textContent = 'Could not load the models: ' + e.message; throw e; });

// ---------- scene ----------
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.xr.enabled = true; renderer.xr.setReferenceSpaceType('local-floor'); $('stage').append(renderer.domElement);
const scene = new THREE.Scene(), rig = new THREE.Group(), camera = new THREE.PerspectiveCamera(72, 1, 0.03, 90); rig.add(camera); scene.add(rig);
const hemi = new THREE.HemisphereLight('#fff', '#888', 1.5), sun = new THREE.DirectionalLight('#fff', 1.6); scene.add(hemi, sun);
{ // a soft studio for reflections on tools and slime
  const s = new THREE.Scene(), g = new THREE.SphereGeometry(5, 24, 16), c = [], p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i) / 5, k = y > 0.75 ? 2.6 : 0.16 + 0.34 * Math.max(0, y) + 0.05; c.push(k, k * 1.02, k * 1.06); }
  g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); s.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide }))); const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(s, 0.04).texture; pm.dispose(); }
const body = new Body(); let me = null;
const parts = new Particles(scene), wheel = new Wheel(scene), jet = new Jet(scene);
const dot = new THREE.Mesh(new THREE.CircleGeometry(0.0021, 20), new THREE.MeshBasicMaterial({ color: C.pen, side: 2 })); dot.visible = false; scene.add(dot);
const size = () => { const w = innerWidth, h = innerHeight; if (!renderer.xr.isPresenting) renderer.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix(); }; addEventListener('resize', size); size();

// ---------- state ----------
const S = { mode: 'landing', level: null, tool: 0, last: 1, time: 0, vision: 0, combo: 0, comboT: 0, pc: false, hand: store.get('hand', 'right'), arms: store.get('arms', 1), acc: 0, results: false, planes: null, seed: 1, mapId: null, score: 0, players: new Map(), busy: false, asked: new Map(), sent: new Set(), page: 0, note: '', only: null, xrAR: false };
const freshStats = () => ({ moved: 0, removed: Object.fromEntries(TOOLS.map(t => [t.id, 0])), foam: 0, litter: 0, visions: 0, tool: 'washer' });
let stats = freshStats();
const isPC = () => S.pc, tut = new Tutorial(scene, isPC);

// ---------- controllers ----------
const ctrls = [0, 1].map(i => { const c = renderer.xr.getController(i); rig.add(c); c.addEventListener('connected', e => { c.src = e.data; }); c.addEventListener('disconnected', () => { c.src = null; }); return c; });
const pcHand = new THREE.Group(); camera.add(pcHand); pcHand.position.set(0.23, -0.22, -0.36);
const toolRoot = new THREE.Group(), models = TOOLS.map(t => { const m = toolModel(t.id); m.visible = false; toolRoot.add(m); return m; }); pcHand.add(toolRoot);
const pen = group('pen'); pen.visible = false; pen.scale.setScalar(1.75); toolRoot.add(pen);
const PRINTS = TOOLS.map(t => engrave(renderer, toolModel(t.id)));
const byHand = h => ctrls.find(c => c.src?.handedness === h);
const toolCtrl = () => byHand(S.hand) || ctrls.find(c => c.src) || null, offCtrl = () => { const t = toolCtrl(); return ctrls.find(c => c.src && c !== t) || null; };
const buzz = (c, k, ms) => { const a = c?.src?.gamepad?.hapticActuators?.[0]; if (a?.pulse) a.pulse(Math.min(1, k), ms).catch?.(() => {}); };

// ---------- input ----------
const keys = new Set(), mouse = { x: 0, y: 0, down: false, click: false, yaw: 0, pitch: 0, locked: false }; let inp = {}, prev = {};
addEventListener('keydown', e => { if (!S.pc) return; if (e.code === 'Tab') e.preventDefault(); if (!e.repeat) keys.add(e.code); }); addEventListener('keyup', e => keys.delete(e.code)); addEventListener('blur', () => keys.clear());
renderer.domElement.addEventListener('pointermove', e => { mouse.x = e.clientX / innerWidth * 2 - 1; mouse.y = 1 - e.clientY / innerHeight * 2; if (mouse.locked && Math.abs(e.movementX) < 300) { mouse.yaw -= e.movementX * 0.0022; mouse.pitch = Math.max(-1.45, Math.min(1.45, mouse.pitch - e.movementY * 0.0022)); } });
renderer.domElement.addEventListener('pointerdown', e => { if (e.button === 0) { mouse.down = mouse.click = true; if (S.pc) { initAudio(); if (S.mode === 'play' && !mouse.locked) lock(); } } }); addEventListener('pointerup', () => { mouse.down = false; });
addEventListener('wheel', e => { if (S.pc && S.mode === 'play') equip((S.tool + (e.deltaY > 0 ? 1 : 4)) % 5); }, { passive: true });
const lock = () => { try { renderer.domElement.requestPointerLock()?.catch?.(() => {}); } catch {} }, unlock = () => document.exitPointerLock?.();
document.addEventListener('pointerlockchange', () => { mouse.locked = document.pointerLockElement === renderer.domElement; if (!mouse.locked && S.pc && S.mode === 'play' && !params.has('test')) pause(); });

function readInput() {
  prev = inp; const k = c => keys.has(c), n = { use: false, grip: false, vision: false, menu: false, skip: false, mx: 0, my: 0, turn: 0, jump: false };
  if (renderer.xr.isPresenting) {
    const t = toolCtrl(), o = offCtrl(), b = (c, i) => !!c?.src?.gamepad?.buttons[i]?.pressed, ax = (c, i) => { const v = c?.src?.gamepad?.axes[i] || 0; return Math.abs(v) < 0.15 ? 0 : v; };
    n.use = (t?.src?.gamepad?.buttons[0]?.value || 0) > 0.25; n.grip = b(t, 1); n.skip = b(t, 4); n.vision = b(t, 5) || b(o, 5); n.menu = b(o, 4);
    const l = byHand('left'), r = byHand('right'); n.mx = ax(l, 2); n.my = ax(l, 3); n.turn = ax(r, 2);
  } else if (S.pc) {
    n.use = mouse.down && (mouse.locked || params.has('test')); n.grip = k('KeyE') || k('Tab'); n.vision = k('KeyF'); n.menu = k('KeyX') || k('KeyM'); n.skip = k('KeyT');
    n.mx = +k('KeyD') - +k('KeyA'); n.my = +k('KeyS') - +k('KeyW'); n.jump = k('Space'); for (let i = 0; i < 5; i++) if (k('Digit' + (i + 1)) && S.tool !== i && S.mode === 'play') equip(i);
  }
  inp = n;
}
const pressed = k => inp[k] && !prev[k];

// ---------- aiming ----------
const aim = { o: V(), d: V(0, 0, -1), right: V(1, 0, 0) }, q = new THREE.Quaternion(), head = V(), fwd = V(), hq = new THREE.Quaternion(), rc = new THREE.Raycaster();
function updateAim() {
  const cam = renderer.xr.isPresenting ? renderer.xr.getCamera() : camera; head.setFromMatrixPosition(cam.matrixWorld); hq.setFromRotationMatrix(cam.matrixWorld); fwd.set(0, 0, -1).applyQuaternion(hq);
  const c = renderer.xr.isPresenting ? toolCtrl() : null;
  if (c) { aim.o.setFromMatrixPosition(c.matrixWorld); q.setFromRotationMatrix(c.matrixWorld); aim.d.set(0, 0, -1).applyQuaternion(q); aim.right.set(1, 0, 0).applyQuaternion(q); }
  else if (S.pc && !mouse.locked && S.mode !== 'play') { rc.setFromCamera(mouse, camera); aim.o.copy(rc.ray.origin); aim.d.copy(rc.ray.direction); }
  else { aim.o.copy(head); aim.d.copy(fwd); aim.right.set(1, 0, 0).applyQuaternion(hq); }
  const host = c || pcHand; if (toolRoot.parent !== host) host.add(toolRoot);
}
function castLevel(reach) { let best = reach, s = null; for (const f of S.level.surfaces) { const t = f.ray(aim.o, aim.d); if (t < best) { best = t; s = f; } } return s ? { s, t: best, p: aim.o.clone().addScaledVector(aim.d, best) } : null; }

// ---------- painting ----------
const Q = 500, a3 = V(), b3 = V(); let batch = [], sendT = 0, edge = null;
function applySplat(d, i, mine) {
  const t = TOOLS[d[i]]; if (!t || !S.level) return 0; a3.set(d[i + 1] / Q, d[i + 2] / Q, d[i + 3] / Q); b3.set(d[i + 4] / Q, d[i + 5] / Q, d[i + 6] / Q); let sum = 0;
  for (const s of S.level.surfaces) { if (s.done) continue; const z = a3.dot(s.normal) - s.center.dot(s.normal); if (z > 0.5 || z < -0.5) { const z2 = b3.dot(s.normal) - s.center.dot(s.normal); if (z2 * z > 0) continue; } sum += s.splat(a3, b3, t.fx); if (s.left <= s.total * 0.04) complete(s, mine); }
  return sum;
}
function complete(s, mine) {
  if (!s.finish()) return; if (mine) { net.send({ t: 'd', i: s.index }); S.combo = performance.now() - S.comboT < 20000 ? S.combo + 1 : 0; S.comboT = performance.now(); buzz(toolCtrl(), 0.9, 140); }
  sfx.shine(S.combo); const n = Math.min(26, 6 + s.w * s.h * 5), p = V();
  for (let i = 0; i < n; i++) { p.set((Math.random() - 0.5) * s.w, (Math.random() - 0.5) * s.h, 0.03).applyMatrix4(s.mesh.matrix); parts.emit(p, s.normal.clone().multiplyScalar(0.5), 0.25, i % 3 ? '#fff' : '#ffe36b', 0.022, 1.1, -0.35, 1); }
}
// news goes on the job sheet. A nudge in the free hand says there is something to read.
function say(text) { S.note = text; buzz(offCtrl(), .6, 90); if (menu.open) menu.dirty = true; }

const tipW = V(), tmp = V(), tmp2 = V(), nm = new THREE.Matrix4(), pq = new THREE.Quaternion(), iq = new THREE.Quaternion(), hx = V(), hy = V(); let useInfo = null, hitS = null, lastA = null, turnT = 0; const dirA = V(), now2 = () => performance.now();
// ---------- washing each other ----------
const apeOf = id => id === net.id ? me : S.players.get(id)?.ape, wet = new Map(), RQ = 2000, rest = V();
const nameOf = id => id === net.id ? 'You' : S.players.get(id)?.name || 'Player ' + (id + 1);
// whichever is closer, the wall or a monkey. You can also hose your own free hand.
function castApe(hit, T) {
  let best = hit; const go = (ape, id, only) => { if (!ape?.wash || !ape.root.visible) return; const h = ape.wash.ray(aim.o, aim.d, Math.min(T.reach, best ? best.t : T.reach), T.kind === 'jet' ? .035 : .015, only); if (h) best = { s: { normal: h.n, name: nameOf(id), done: ape.wash.clean, frac: ape.wash.frac }, t: h.t, p: h.p, rest: h.rest, id, ape }; };
  for (const p of S.players.values()) if (p.g.visible) go(p.ape, p.id, 0); if (!S.pc && offCtrl()) go(me, net.id, S.hand === 'left' ? 1 : -1); return best;
}
let squishT = 0, wdT = 0;
function lather(h, op, dt) { // one tick of the current tool on a monkey
  rest.copy(h.rest).add(tmp2.set(Math.random() - .5, Math.random() - .5, Math.random() - .5).multiplyScalar(op === 2 ? .07 : .03)); const d = [op, rest.x * RQ, rest.y * RQ, rest.z * RQ].map(Math.round); rest.set(d[1] / RQ, d[2] / RQ, d[3] / RQ); const o = h.ape.wash.splat(op, rest); if (net.active) { if (!wet.has(h.id)) wet.set(h.id, []); wet.get(h.id).push(...d); }
  if (op === 0 || op === 2) h.ape.soaked(tmp2.copy(aim.d).multiplyScalar(op ? .4 : 1), rest); const now = performance.now(), n = h.s.normal;
  if (o.foam > 60) for (let i = 0; i < 2; i++) parts.emit(h.p, vel.copy(n).multiplyScalar(.9).setY(.5), .8, '#ffffff', .024, .7, -4, .95); if (o.mud > 60) parts.emit(h.p, vel.copy(n).multiplyScalar(.9), .7, Math.random() < .5 ? env.uSlime.value : '#5b4330', .018, .5, -6, 1);
  if ((op === 2 || op === 1 || o.foam > 200) && now - squishT > 170) { squishT = now; sfx.plop(.35 + Math.random() * .4, 's'); }
  const w = h.ape.wash; if (now > wdT && !w.clean) { wdT = now + 250; w.count(); if (w.frac < .28 && w.foam < .06) { net.send({ t: 'wd', p: h.id }); spotlessApe(h.id, true); } }
  return o.mud / 40;
}
function spotlessApe(id, mine) {
  const ape = apeOf(id); if (!ape?.wash || ape.wash.clean) return; ape.wash.polish(); ape.shine.value = 1; ape.gasp = 0; if (mine) { S.score += 400; buzz(toolCtrl(), 1, 220); } sfx.shine(3); const at = ape.lastP || head;
  for (let i = 0; i < 34; i++) parts.emit(tmp.copy(at).add(tmp2.set((Math.random() - .5) * .7, (Math.random() - .75) * .8, (Math.random() - .5) * .7)), vel.set(0, .35, 0), .3, i % 3 ? '#fff' : '#ffe36b', .022, 1.2, -.3, 1); say(id === net.id ? 'You got a wash. Finally' : nameOf(id) + ' got a wash');
}
// someone else's splats, landing on me or on another player
function lathered(m) {
  const ape = apeOf(m.p); if (!ape?.wash) return; const d = new Int16Array(bytes(m.d).slice().buffer), by = S.players.get(m.id), dir = by ? V().copy(ape.lastP || head).sub(by.hp).normalize() : V(); let face = false, jetted = false;
  for (let i = 0; i + 3 < d.length; i += 4) { rest.set(d[i + 1] / RQ, d[i + 2] / RQ, d[i + 3] / RQ); ape.wash.splat(d[i], rest, d[i] === MUD ? 1.1 : 1); if (d[i] === 0 || d[i] === 2) { jetted = d[i]; if (ape.soaked(dir, rest)) face = true; if (d[i] === 0) jetted = 0; } }
  if (ape !== me || jetted === false) return; for (const c of ctrls) buzz(c, face ? .5 : .25, 70); if (performance.now() - squishT > 160) { squishT = performance.now(); sfx.plop(.6, 's'); }
  if (face) for (let i = 0; i < 6; i++) parts.emit(tmp.copy(head).addScaledVector(fwd, .42).add(tmp2.set(Math.random() - .5, Math.random() * .5 - .1, Math.random() - .5).multiplyScalar(.5)), vel.set(0, -.12, 0), .12, jetted ? '#ffffff' : '#dff2ff', jetted ? .03 : .013, .7, -.8, .9);
}
const drip = (p, foam, burst) => parts.emit(p, burst || vel.set(0, -.1, 0), burst ? .7 : .04, foam ? '#ffffff' : '#d9efff', foam ? .02 : .009, foam ? .9 : .6, foam ? -1.6 : -6, .9);
// popping gunk up close gets it on you
let muckT = 0; function mucky(p) { if (!me?.wash || p.distanceTo(head) > 1.15 || performance.now() - muckT < 700) return; muckT = performance.now(); const b = me.wash.parts[Math.random() < .75 ? 0 : 1], v = Math.floor(Math.random() * b.n) * 3; rest.set(b.P[v], b.P[v + 1], b.P[v + 2]); me.wash.splat(MUD, rest, 1.1); me.wash.count(); if (net.active) net.send({ t: 'w', p: net.id, d: new Uint8Array(new Int16Array([MUD, rest.x * RQ, rest.y * RQ, rest.z * RQ]).buffer) }); }

function tool(dt) {
  const T = TOOLS[S.tool], m = models[S.tool], hit = castApe(castLevel(T.reach), T), on = inp.use; hitS = hit?.s || null; let speed = 0, got = 0; useInfo = null;
  if (S.pc) { toolRoot.position.set(0, 0, 0); toolRoot.parent.updateWorldMatrix(true, false); tmp.copy(aim.o).addScaledVector(aim.d, hit ? Math.max(0.9, hit.t) : 4); toolRoot.parent.getWorldPosition(tmp2); toolRoot.parent.getWorldQuaternion(q); nm.lookAt(tmp2, tmp, hy.set(0, 1, 0)); toolRoot.quaternion.setFromRotationMatrix(nm).premultiply(q.invert()); }
  else { toolRoot.position.set(0, 0, 0); toolRoot.quaternion.identity(); if (on && T.kind === 'jet') toolRoot.position.set((Math.random() - 0.5) * 0.0016, (Math.random() - 0.5) * 0.0016, 0.004); }
  toolRoot.updateWorldMatrix(true, true); tipW.set(...T.tip).applyMatrix4(toolRoot.matrixWorld);
  // brush edge on the surface
  let A = null, B = null;
  if (hit) {
    hx.copy(aim.right).addScaledVector(hit.s.normal, -aim.right.dot(hit.s.normal)).normalize(); const half = T.id === 'washer' ? Math.min(0.34, 0.05 + hit.t * 0.07) : T.id === 'scraper' ? 0.165 : 0; A = hit.p.clone().addScaledVector(hx, -half); B = hit.p.clone().addScaledVector(hx, half);
    if (T.id === 'foam') { tmp.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(0.1); A.add(tmp); B.add(tmp); }
  }
  if (T.kind === 'pad') {
    if (hit) { hy.crossVectors(hit.s.normal, hx); nm.makeBasis(hx, hy, hit.s.normal); pq.setFromRotationMatrix(nm); toolRoot.getWorldQuaternion(iq).invert(); const lift = on ? 0.002 : 0.05; tmp.copy(hit.p).addScaledVector(hit.s.normal, lift); toolRoot.worldToLocal(tmp); setHead(m, tmp, pq.premultiply(iq)); } else restHead(m);
  }
  if (on) {
    if (A && edge && edge.tool === S.tool) speed = Math.max(A.distanceTo(edge.a), B.distanceTo(edge.b)) / dt;
    S.acc = Math.min(S.acc + dt, TICK * 4);
    while (S.acc >= TICK) {
      S.acc -= TICK; if (!A) { edge = null; continue; } if (hit.ape) { got += lather(hit, S.tool, dt); edge = { a: A.clone(), b: B.clone(), tool: S.tool }; continue; }
      const jump = edge && edge.tool === S.tool ? Math.max(A.distanceTo(edge.a), B.distanceTo(edge.b)) : 0, n = jump > 0.004 && jump < 1.3 ? Math.min(12, Math.ceil(jump / (T.fx.radius * 0.9))) : 1;
      for (let i = 1; i <= n; i++) { const k = i / n, a = n > 1 ? edge.a.clone().lerp(A, k) : A, b = n > 1 ? edge.b.clone().lerp(B, k) : B, d = [S.tool, a.x * Q, a.y * Q, a.z * Q, b.x * Q, b.y * Q, b.z * Q].map(Math.round); got += applySplat(d, 0, true); if (net.active) batch.push(...d); }
      edge = { a: A.clone(), b: B.clone(), tool: S.tool }; if (T.id === 'foam') stats.foam++;
    }
    if (T.kind === 'pad') { if (A && lastA && speed > .3) { tmp2.copy(A).sub(lastA); if (tmp2.dot(dirA) < -1e-5 && now2() - turnT > 90) { turnT = now2(); turnStroke(T.id, speed / 2); } if (tmp2.lengthSq() > 4e-6) dirA.copy(tmp2); } lastA = A ? (lastA || V()).copy(A) : null; }
    stats.removed[T.id] += got; S.score += got; if (T.kind === 'suck') suck(dt); effects(T, hit, A, B, got, speed, dt);
    const contact = !!hit, k = T.kind === 'pad' ? (contact ? Math.min(1, speed / 1.2) : 0) : 1; voice(T.id, k, T.kind === 'pad' ? speed / 2.2 : contact ? (got ? 1 : 0.5) : 0);
    buzz(toolCtrl(), T.kind === 'pad' ? (contact ? 0.12 + Math.min(0.5, speed * 0.22) + (got ? 0.12 : 0) : 0) : 0.2 + (got ? 0.22 : 0), 26);
    if (A || T.kind === 'jet') useInfo = { a: A || aim.o.clone().addScaledVector(aim.d, 3), b: B || aim.o.clone().addScaledVector(aim.d, 3) };
  } else { edge = null; S.acc = TICK; voice(null, 0); }
  if (on && T.kind === 'jet') { const e = A ? { a: A, b: B } : { a: aim.o.clone().addScaledVector(aim.d, 4).addScaledVector(aim.right, -0.3), b: aim.o.clone().addScaledVector(aim.d, 4).addScaledVector(aim.right, 0.3) }; drawJet(jet, T, tipW, e.a, e.b); } else jet.hide();
}
function drawJet(j, T, tip, a, b) { if (T.id === 'foam') { hx.set(0.06, 0, 0).applyQuaternion(hq); j.set(tip, a.clone().sub(hx), b.clone().add(hx), env.uTime.value * 0.6, 1.5, '#ffffff'); } else j.set(tip, a, b, env.uTime.value, 1, '#dff4ff'); }
const vel = V(), pp = V();
function effects(T, hit, A, B, got, speed, dt) {
  const n = hit?.s.normal, P = c => Math.random() < c * dt;
  if (T.id === 'washer') {
    if (!hit) return; for (let i = 0; i < 3; i++) if (P(75)) { pp.copy(A).lerp(B, Math.random()); vel.copy(aim.d).reflect(n).multiplyScalar(1.1).addScaledVector(n, 0.6); parts.emit(pp, vel, 0.7, got ? (Math.random() < 0.5 ? env.uDust.value : env.uSlime.value) : '#e8f6ff', 0.014, 0.4, -5, 0.8); }
    if (P(26)) { pp.copy(A).lerp(B, Math.random()); vel.copy(n).multiplyScalar(0.25); parts.emit(pp, vel, 0.15, '#eef8ff', 0.12, 0.6, 0.1, 0.16, 0.25); }
  } else if (T.id === 'foam') { for (let i = 0; i < 2; i++) if (P(60)) { const d = hit ? hit.p.distanceTo(tipW) : 3; vel.copy(aim.d).multiplyScalar(7); parts.emit(tipW, vel, 0.35, '#ffffff', 0.05, d / 7, 0, 0.9, 0.1); } if (hit && P(20)) parts.emit(hit.p, vel.copy(n).multiplyScalar(0.4), 0.3, '#fff', 0.03, 0.8, -1, 0.9); }
  else if (T.id === 'sponge') { if (hit && speed > 0.15 && P(26)) { pp.copy(hit.p).addScaledVector(n, 0.02); parts.emit(pp, vel.copy(n).multiplyScalar(0.25), 0.2, '#ffffff', 0.02, 1.0, got ? -1.4 : 0.25, 0.75); } }
  else if (T.id === 'scraper') { if (hit && got && P(60)) { pp.copy(A).lerp(B, Math.random()); parts.emit(pp, vel.copy(n).multiplyScalar(0.3), 0.25, Math.random() < 0.6 ? env.uSlime.value : '#fff', 0.02, 0.6, -5, 1); } }
  else if (hit) for (let i = 0; i < 2; i++) if (P(got ? 60 : 16)) { pp.copy(hit.p).add(tmp2.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(0.3)); vel.copy(tipW).sub(pp).multiplyScalar(3.2); parts.emit(pp, vel, 0.05, env.uDust.value, 0.02, 0.3, 0, 0.8); }
}

let popT = 0; function popped(p, n, color, k, kind) { for (let i = 0; i < 5; i++) parts.emit(p, vel.copy(n).multiplyScalar(0.7), 0.5, color, 0.026 * k, 0.55, -4.5, 1); const now = performance.now(); if (now - popT > 45) { popT = now; sfx.plop(k, kind); } mucky(p); }
// ---------- litter ----------
function suck() {
  for (const d of S.level.debris) { if (d.state) continue; const p = d.mesh.position; tmp.copy(p).sub(tipW); const l = tmp.length(); if (l > 1.5 || (l > 0.35 && tmp.dot(aim.d) / l < 0.9)) continue; grab(d, null); net.send({ t: 'v', i: d.id }); stats.litter++; }
}
function grab(d, by) { d.state = 1; d.t = 0; d.by = by; d.from = d.mesh.position.clone(); }
function litter(dt) {
  for (const d of S.level.debris) if (d.state === 1) { d.t += dt * 3.2; const to = d.by ? d.by.tip : tipW, k = Math.min(1, d.t), e = k * k * k; d.mesh.position.copy(d.from).lerp(to, e); d.mesh.position.y += Math.sin(k * 3.14) * 0.06; d.mesh.rotation.x += dt * 14; d.mesh.rotation.y += dt * 11; d.mesh.scale.setScalar(d.mesh.userData.k * (1 - 0.8 * e)); if (k >= 1) { d.state = 2; d.mesh.visible = false; sfx.pop(); if (!d.by) buzz(toolCtrl(), 0.8, 50); } }
}

// ---------- equipping ----------
function equip(i, quiet) { if (i !== S.tool) { S.last = S.tool; if (!quiet) { sfx.equip(); buzz(toolCtrl(), 0.5, 40); } } S.tool = i; edge = null; stats.tool = TOOLS[i].id; models.forEach((m, j) => { m.visible = j === i && S.mode === 'play'; }); }
const showTool = v => models.forEach((m, j) => { m.visible = v && j === S.tool; });

// ---------- the job sheet ----------
let menuRoute = 'home', code = '', joinMsg = '', picked = null;
const menu = new Clipboard(drawSheet); scene.add(menu.root);
const DEPTH = { home: 0, solo: 1, coop: 1, join: 2, host: 2, add: 2, mate: 2, scan: 2, loading: 3, pause: 4, pause2: 5, results: 5 };
const go = r => { if (r === 'coop') mates.next = 0; const b = DEPTH[r] < DEPTH[menuRoute]; menuRoute = r; menu.turn(b); };
const jobNo = () => net.code || String(1000 + S.seed % 9000), mapName = () => MAPS[S.mapId]?.name || 'My room', inPlay = () => ['play', 'pause'].includes(S.mode);
// the jobs on this site: surfaces that share a name are one line
const jobs = () => { const m = new Map(); for (const f of S.level.surfaces) { const j = m.get(f.name) || { name: f.name, n: 0, done: 0 }; j.n++; j.done += +f.done; m.set(f.name, j); } return [...m.values()]; };
const inkOn = new Map(); let inkT = 0, stampT = -1; // which ticks are already on the paper, and the ones being drawn now
function letterhead(p, no) { p.text('SPOTLESS', 66, 190, 76, 900, C.ink, 'left', -3.5); if (no) { p.text(jobNo(), 954, 190, 58, 700, C.red, 'right', 3); p.g.font = print(58, 700); p.text('Job', 954 - p.g.measureText(jobNo()).width - 32, 189, 30, 500, C.ink, 'right'); } p.rule(212, 7); }
function backRow(p, to, label = 'Back a page') { p.spot('back', 60, 1324, 330, 74, () => { net.close(); go(to); }); p.text('‹', 76, 1376, 56, 500); p.text(label, 112, 1373, 36, 700); }
function photo(p, id, x, y, w, h, rot, on, off) { // a print stuck on with tape
  const g = p.g, img = THUMBS[id]; p.spot(id, x - 14, y - 14, w + 28, h + 112, on, { off }); g.save(); g.translate(x + w / 2, y + h / 2); g.rotate(rot); g.globalAlpha = off ? .4 : 1;
  if (img) { g.fillStyle = 'rgba(60,40,0,.28)'; g.fillRect(-w / 2 + 5, -h / 2 + 7, w, h); g.fillStyle = '#fbfaf5'; g.fillRect(-w / 2, -h / 2, w, h); const iw = w - 28, ih = h - 28, k = Math.max(iw / img.width, ih / img.height); g.drawImage(img, (img.width - iw / k) / 2, (img.height - ih / k) / 2, iw / k, ih / k, -iw / 2, -ih / 2, iw, ih); g.fillStyle = 'rgba(236,226,196,.86)'; g.rotate(-rot * 3); g.fillRect(-58, -h / 2 - 20, 116, 38); }
  else { g.strokeStyle = C.ink; g.lineWidth = 3; g.setLineDash([14, 10]); g.strokeRect(-w / 2, -h / 2, w, h); g.setLineDash([]); g.font = print(30, 500); g.fillStyle = C.ink; g.textAlign = 'center'; g.fillText('No photo.', 0, -8); g.fillText(off ? 'Needs a Quest.' : 'You’re standing in it.', 0, 32); } g.restore(); g.globalAlpha = off ? .4 : 1; p.pen(id === 'room' ? 'my room' : MAPS[id].name.toLowerCase(), x + w / 2, y + h + 72, 70, { align: 'center' }); g.globalAlpha = 1; const k = p.pressed(id); if (k) tick(g, x + w - 110, y + h - 120, 130, k, 4);
}
function options(p, y) {
  if (S.pc) { [['E', 'swap tools'], ['F', 'show me what I missed'], ['X', 'job sheet'], ['WASD', 'move, Space to jump']].forEach(([k, t], i) => { p.text(k, 76 + (i % 2) * 380, y + ((i / 2) | 0) * 60, 34, 800); p.text(t, (i === 3 ? 192 : 122) + (i % 2) * 380, y + ((i / 2) | 0) * 60, 34, 500); }); return y + 150; }
  const set = (id, k, fn) => v => { S[k] = v; store.set(k, v); p.inked = { id, k: 0 }; p.dirty = true; }; y = p.choice('hand', y, 'Tool goes in my', [['left', 'Left'], ['right', 'Right']], S.hand, set('hand', 'hand'), S.pc);
  return p.choice('arms', y, 'I get around by', [[1, 'Arms'], [0, 'Stick']], +!!S.arms, set('arms', 'arms'), S.pc);
}
function drawSheet(g, p) {
  const r = menuRoute;
  if (r === 'home') {
    letterhead(p); p.text('Who’s on the job?', 70, 306, 40, 500); p.rule(342);
    let y = p.row('solo', 342, 210, 'Just me', 'Your own room, or one of our sites', () => go('solo'), { px: 92, box: 84 }); y = p.row('coop', y, 210, 'Me and mates', 'Up to four of you. Our sites only', () => go('coop'), { px: 92, box: 84 });
    p.text(S.pc ? 'Keys' : 'Circle one', 70, y + 76, 30, 500, C.soft); y = options(p, y + (S.pc ? 130 : 150)); p.choice('tut', y, 'Show me the ropes', [[0, 'Yes'], [1, 'No']], +!!store.get('tut', 0), v => { store.set('tut', v); p.inked = { id: 'tut', k: 0 }; p.dirty = true; });
    p.spot('exit', 60, 1324, 250, 74, exit); p.text('Clock off', 76, 1373, 36, 700); p.text('X puts this away while you work', 954, 1371, 29, 500, C.soft, 'right');
  } else if (r === 'solo' || r === 'host') {
    const solo = r === 'solo'; letterhead(p); p.text(solo ? 'Where’s the mess?' : 'Which site are you starting?', 70, 306, 40, 500);
    const at = [[84, 372], [548, 384], [80, 846], [552, 836]], ids = solo ? ['pool', 'garage', 'diner', 'room'] : ['pool', 'garage', 'diner']; ids.forEach((id, i) => photo(p, id, ...at[i], 396, 316, [-.022, .017, .02, -.012][i], () => solo ? (id === 'room' ? askForScan() : startMap(id)) : hostGame(id), id === 'room' && !S.xrAR));
    if (joinMsg) p.pen(joinMsg, 74, 1296, 46, { color: C.red }); else if (!solo) { g.font = print(32, 500); g.fillStyle = C.ink; wrap(g, 'You get a job number. Read it out and your mates can turn up any time.', 552, 930, 400, 44); } backRow(p, solo ? 'home' : 'coop');
  } else if (r === 'coop') {
    letterhead(p); let y = p.row('host', 212, 150, 'I’ll start one', '', () => { joinMsg = ''; go('host'); }, { px: 66 }); y = p.row('join', y, 150, 'I’ve got a job number', '', () => { code = ''; joinMsg = ''; go('join'); }, { px: 66 });
    p.text('Mates', 70, 604, 40, 500); p.spot('add', 700, 556, 264, 68, () => { code = ''; joinMsg = ''; go('add'); }); p.text('+ Add a mate', 954, 603, 36, 700, C.ink, 'right'); p.rule(632); const L = mates.sorted(); S.page = Math.min(S.page || 0, Math.max(0, Math.ceil(L.length / 6) - 1));
    if (!L.length) { g.font = print(34, 500); g.fillStyle = C.ink; wrap(g, 'Nobody yet. Play a job with someone and tap their name on the job sheet, or swap mate numbers.', 72, 700, 860, 48); }
    L.slice(S.page * 6, S.page * 6 + 6).forEach((m, i) => { const ry = 632 + i * 84, on = mates.on.get(m.id), h = 84; p.spot('m' + m.id, 70, ry + 4, on ? 560 : 884, h - 7, () => { picked = m; go('mate'); }); p.pen(m.name || spaced(m.id), 80, ry + 60, 66, { rot: 0, color: on ? C.pen : C.soft }); if (on) { p.spot('go' + m.id, 662, ry + 4, 292, h - 7, () => joinMate(m)); p.text('On a job', 650, ry + 53, 28, 500, C.ink, 'right'); p.text('Join ›', 940, ry + 57, 46, 800, C.ink, 'right'); } else p.text(on === false ? 'Not working' : 'Checking', 940, ry + 53, 28, 500, C.soft, 'right'); p.rule(ry + h, 1.5); });
    if (L.length > 6) { p.spot('more', 760, 1142, 204, 60, () => { S.page = (S.page + 1) % Math.ceil(L.length / 6); p.dirty = true; }, { now: 1 }); p.text('More ›', 954, 1184, 34, 700, C.ink, 'right'); }
    if (joinMsg) p.pen(joinMsg, 76, 1190, 54, { color: C.red }); p.rule(1216); p.text('You’re', 76, 1275, 32, 500); p.pen(mates.me.name, 184, 1280, 66, { rot: 0 }); p.text('Mate number', 660, 1275, 32, 500, C.ink, 'right'); p.pen(spaced(mates.me.id), 950, 1281, 62, { rot: 0, align: 'right' }); backRow(p, 'home');
  } else if (r === 'mate') {
    const m = picked; letterhead(p); p.pen(m.name || 'No name yet', 74, 330, 120); p.text('Mate number ' + spaced(m.id), 76, 392, 34, 500); p.rule(430); const on = mates.on.get(m.id); let y = p.row('goin', 430, 170, on ? 'Join them' : 'Not on a job right now', '', () => joinMate(m), { px: 60, off: !on }); p.row('drop', y, 170, 'Take them off my list', 'They keep you on theirs', () => { mates.drop(m.id); go('coop'); }, { px: 60 }); backRow(p, 'coop');
  } else if (r === 'join' || r === 'add') {
    const add = r === 'add', n = add ? 8 : 4, bw = add ? 98 : 204, st = add ? 110 : 224; letterhead(p); p.text(add ? 'Their mate number' : 'Job number', 70, 306, 40, 500); for (let i = 0; i < n; i++) { const x = 72 + i * st + (add && i > 3 ? 14 : 0); g.strokeStyle = C.ink; g.lineWidth = i === code.length ? 9 : 4; g.strokeRect(x, 340, bw, add ? 150 : 210); if (code[i]) p.pen(code[i], x + bw / 2, add ? 468 : 520, add ? 160 : 230, { align: 'center', rot: (i % 2 ? .05 : -.04) }); }
    if (add && !joinMsg) p.text('It’s at the bottom of their Mates page', 72, 556, 32, 500, C.soft);
    if (joinMsg) { g.font = '62px Pen'; g.fillStyle = joinMsg.startsWith('Looking') ? C.pen : C.red; wrap(g, joinMsg, 74, 626, 880, 56); }
    const X = 72, Y = 706, w = 293, h = 146; '123456789<0'.split('').forEach((c, i) => { const col = i < 9 ? i % 3 : i - 9, row = i < 9 ? (i / 3) | 0 : 3, x = X + col * w, y = Y + row * h; p.spot('k' + c, x + 6, y + 6, w - 12, h - 12, () => key(c), { now: 1 }); p.text(c === '<' ? 'Rub out' : c, x + w / 2, y + h / 2 + (c === '<' ? 13 : 30), c === '<' ? 38 : 84, c === '<' ? 700 : 800, C.ink, 'center'); }); g.fillStyle = C.ink; for (let i = 0; i < 5; i++) g.fillRect(X, Y + i * h, w * 3, 2); for (const i of [1, 2]) g.fillRect(X + i * w, Y, 2, h * 4); backRow(p, 'coop');
  } else if (r === 'pause') {
    if (!S.level) return; letterhead(p, 1); if (net.active) { loop(g, 712, 122, 276, 92, 1, 6, 7); p.text('Mates join with this number', 954, 256, 28, 500, C.soft, 'right'); } p.text(mapName(), 68, 306, 66, 800, C.ink, 'left', -2); p.text('On site ' + clock(S.time), 70, 358, 32, 500); p.pen(pct() + '%', 950, 366, 142, { align: 'right', rot: -.05 }); p.rule(386);
    const L = jobs(), trash = S.level.debris, bin = trash.filter(d => d.state).length, h = Math.min(78, (S.players.size ? 640 : 750) / (L.length + 1)); let y = 386, now = 0; L.concat({ name: 'Litter', n: trash.length, done: bin, trash: 1 }).forEach(j => {
      const id = 'j' + j.name, full = j.done === j.n, x = 70; p.spot(id, x, y + 3, 884, h - 4, () => { if (!full) { S.only = j.trash ? null : j.name; S.vision = 5; stats.visions++; } resume(); }); g.strokeStyle = C.ink; g.lineWidth = 3.5; g.strokeRect(76, y + h / 2 - 17, 34, 34); p.text(j.name, 134, y + h / 2 + 13, 37, 600);
      if (j.trash) p.pen(bin + ' of ' + j.n, 946, y + h / 2 + 18, 56, { align: 'right' }); else if (!full && j.done) tally(g, j.done, 700, y + h / 2 - 19, 38, j.n + j.done); if (!full && !j.trash) p.text(j.n > 1 ? j.n - j.done + ' to go' : '', 946, y + h / 2 + 11, 29, 500, C.soft, 'right');
      if (full) { let k = inkOn.get(j.name); if (k === undefined) { k = 0; inkOn.set(j.name, 0); } if (k < 1) now++; tick(g, 78, y + h / 2 - 20, 42, k, j.name.length * 7 + j.n); } y += h; p.rule(y, 1.5); });
    p.inking = now > 0; y += 46;
    if (S.players.size) { let x = 72; for (const [id, sc, w] of [[net.id, S.score, me?.wash], ...[...S.players.values()].map(q => [q.id, q.score || 0, q.ape.wash])]) { const tot = S.score + [...S.players.values()].reduce((a, q) => a + (q.score || 0), 0) || 1; const q = S.players.get(id), mid = q?.mid, mate = mid && mates.has(mid), wants = S.asked.has(id); if (q && !mate) p.spot('c' + id, x - 8, y - 42, 218, 124, () => matey(id), { now: 1, off: S.sent.has(id) && !wants }); p.pen(`${id === net.id ? 'You' : nameOf(id)}`, x, y + 6, 54, { color: PINK[id], rot: 0 }); p.text(`${Math.round(sc / tot * 100)}%, ${w?.clean ? 'clean' : 'filthy'}`, x + 2, y + 42, 25, 500); if (q) p.text(mate ? 'Mate' : wants ? 'Wants to be mates' : S.sent.has(id) ? 'Asked them' : '+ Be mates', x + 2, y + 74, 25, mate ? 500 : 800, wants ? C.red : C.ink); x += 226; } }
    TOOLS.forEach((t, i) => { const x = 66 + i * 180, ty = 1186, k = PRINTS[i]; p.spot('t' + i, x, ty - 14, 172, 142, () => { equipAs(i); }, { off: i === S.tool }); g.drawImage(k, x + 16, ty - 24, 140, 140); p.text(['Washer', 'Sponge', 'Foam', 'Squeegee', 'Vacuum'][i], x + 86, ty + 118, 26, 600, C.ink, 'center'); if (i === S.tool) loop(g, x - 2, ty - 22, 176, 158, 1, 31, 6); });
    if (S.note) p.pen(S.note, 72, 1382, 52, { rot: -.012 }); p.spot('over', 748, 1330, 216, 70, () => go('pause2')); p.text('Turn over ›', 954, 1376, 36, 700, C.ink, 'right');
  } else if (r === 'pause2') {
    const guest = net.role === 'guest'; letterhead(p, 1); p.text('Office use', 70, 306, 40, 500); p.rule(342); let y = 342; y = p.row('res', y, 150, 'Back to work', '', resume, { px: 60 }); y = p.row('skip', y, 150, tut.on ? 'Stop showing me the ropes' : 'Show me the ropes again', '', () => { tut.on ? tut.stop() : (stats = freshStats(), stats.tool = TOOLS[S.tool].id, tut.start(stats, S.mapId !== 'room')); resume(); }, { px: 52 });
    y = p.row('again', y, 150, 'Start this one over', guest ? 'Only whoever started the job can do that' : '', restart, { px: 52, off: guest }); y = p.row('quit', y, 150, 'Leave the job', net.active ? (guest ? 'The others carry on' : 'The others carry on without you') : 'Nothing gets saved', home, { px: 52 }); p.text(S.pc ? 'Keys' : 'Circle one', 70, y + 76, 30, 500, C.soft); options(p, y + (S.pc ? 130 : 150));
    p.spot('back', 60, 1324, 330, 74, () => go('pause')); p.text('‹', 76, 1376, 56, 500); p.text('Other side', 112, 1373, 36, 700);
  } else if (r === 'results') {
    const R = S.results; letterhead(p, 1); p.text(mapName(), 68, 306, 66, 800, C.ink, 'left', -2); p.rule(342); let y = 342; for (const [a, b, n] of [['Time on site', clock(R.time)], ['Your best', clock(R.best), R.record ? 'new one' : ''], ['Litter binned', String(R.litter)]]) { p.text(a, 76, y + 62, 38, 500); const w = p.pen(b, 948, y + 72, 92, { align: 'right' }); if (n) { p.pen(n, 640, y + 68, 58, { color: C.red, align: 'right' }); } y += 92; p.rule(y, 1.5); }
    if (R.shares.length > 1) { const tot = R.shares.reduce((a, q) => a + q.v, 0) || 1; let x = 76; R.shares.forEach(q => { p.pen(`${q.n} ${Math.round(q.v / tot * 100)}%`, x, y + 70, 60, { color: q.c }); x += 226; }); } else p.text('Every last bit. Go and have a look.', 76, y + 62, 36, 500);
    if (stampT >= 0) { const k = Math.min(1, stampT / .11), z = 1 + (1 - k) * 1.1; g.save(); g.translate(560, 880); g.rotate(-.115); g.scale(z * .98, z * .98); g.globalAlpha = .25 + .68 * k; g.globalCompositeOperation = 'multiply'; g.drawImage(stamp(), -410, -165); g.restore(); }
    const guest = net.role === 'guest'; y = 1062; p.rule(y); y = p.row('again', y, 118, guest ? 'Whoever started it picks the next one' : 'Mess it up again', '', restart, { px: guest ? 40 : 50, off: guest }); y = p.row('look', y, 118, 'Walk round and admire it', '', resume, { px: 50 }); p.row('home', y, 104, 'Next job', '', home, { px: 50 });
  } else if (r === 'scan') {
    letterhead(p); p.text('Site survey', 68, 306, 66, 800, C.ink, 'left', -2); g.font = '68px Pen'; g.fillStyle = C.pen; wrap(g, joinMsg, 74, 410, 880, 66); if (S.scanFail) { p.rule(760); p.row('cap', 760, 170, 'Scan my room', 'About a minute, once', captureRoom, { px: 66 }); p.row('box', 930, 170, 'Pretend it’s a plain box', 'Skips your furniture', () => startRoom(fakeRoom()), { px: 60 }); } p.spot('cancel', 60, 1324, 330, 74, home); p.text('‹', 76, 1376, 56, 500); p.text('Forget it', 112, 1373, 36, 700);
  } else { letterhead(p, 1); p.text(joinMsg || 'Getting it filthy', 70, 306, 40, 500); g.strokeStyle = C.ink; g.lineWidth = 5; g.strokeRect(72, 350, 880, 520); g.save(); g.beginPath(); g.rect(75, 353, 874, 514); g.clip(); scribble(g, 60, 380, 890, 460, Math.max(.04, S.load || 0), 9, 13); g.restore(); if (net.role === 'host' && net.code) { p.pen(net.code, 512, 1130, 260, { align: 'center' }); p.text('Read that out. It’s how your mates get in.', 512, 1210, 34, 500, C.ink, 'center'); } }
}
function equipAs(i) { resume(); equip(i); }
function key(c) {
  if (joinMsg.startsWith('Looking')) return; const add = menuRoute === 'add', n = add ? 8 : 4; if (c === '<') code = code.slice(0, -1); else if (code.length < n) code += c; joinMsg = ''; menu.dirty = true; if (code.length < n) return;
  if (!add) return joinGame(code); const id = code; if (mates.add(id)) { code = ''; go('coop'); } else { code = ''; joinMsg = id === mates.me.id ? 'That’s your own number' : 'Mate numbers don’t start with 0'; sfx.bad(); }
}
const joinMate = m => { joinMsg = ''; joinGame('', m); };
// being mates takes two: one asks, the other says yes
function matey(id) { const q = S.players.get(id); if (!q) return; if (S.asked.has(id)) { mates.add(S.asked.get(id), q.name); q.mid = S.asked.get(id); S.asked.delete(id); net.send({ t: 'mate', to: id, yes: 1, no: mates.me.id }); say(`You and ${nameOf(id)} are mates now`); sfx.join(); } else { S.sent.add(id); net.send({ t: 'mate', to: id, no: mates.me.id }); } menu.dirty = true; }
addEventListener('keydown', e => { if (S.pc && menu.open && ['join', 'add'].includes(menuRoute)) { if (/^[0-9]$/.test(e.key)) key(e.key); if (e.key === 'Backspace') key('<'); } });
const pct = () => S.level ? Math.min(100, Math.floor(S.level.progress() * 100)) : 0, clock = t => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
// where the clipboard lives: the free hand, or held up to the camera on a computer
const HOLD = V(-.1, -.15, -.045), boardM = new THREE.Matrix4(), BQ = new THREE.Quaternion();
function holdBoard() {
  const o = renderer.xr.isPresenting ? offCtrl() : null, side = S.hand === 'left' ? -1 : 1, host = S.pc || !renderer.xr.isPresenting ? camera : o || scene; if (menu.root.parent !== host) { host.add(menu.root); if (host === scene) { const f = fwd.clone().setY(0).normalize(); menu.root.position.copy(head).addScaledVector(f, .42).setY(head.y - .12); menu.root.lookAt(head); } }
  if (host === camera) { menu.root.scale.setScalar(1); menu.root.position.set(0, -.012, -.31); menu.root.rotation.set(-.07, 0, .012); } else if (host === o) { menu.root.scale.setScalar(1.18); menu.root.position.set(.1 * side, .142, -.06); menu.root.rotation.set(-.72, .1 * side, -.03 * side); } HOLD.x = -.1 * side;
}
function openMenu(r) { if (!me) { setMe(); me.wash.polish(); } menuRoute = r; updateAim(); holdBoard(); menu.show(); showTool(false); pen.visible = renderer.xr.isPresenting; voice(null, 0); jet.hide(); wheel.close(); tut.panel.mesh.visible = false; if (r === 'pause') inkT = -.25; if (r === 'results') { stampT = -1; S.stampIn = .75; menu.render(); } if (S.pc) unlock(); $('cross').hidden = true; }
function pause() { if (S.mode !== 'play') return; S.mode = 'pause'; joinMsg = ''; openMenu('pause'); }
function resume() { S.mode = 'play'; menu.show(false); dot.visible = pen.visible = false; showTool(true); inp.use = true; S.block = true; if (tut.on) tut.panel.mesh.visible = true; if (S.pc) { lock(); $('cross').hidden = false; } }
// ticks appear one after another when you look at the sheet, each with a scratch of the pen
function paperwork(dt) {
  mates.watching = menu.open && ['coop', 'mate'].includes(menuRoute); menu.update(dt); if (!menu.open) return;
  if (menuRoute === 'pause' && menu.inking) { inkT += dt; if (inkT > 0) { for (const [n, k] of inkOn) if (k < 1) { if (!k) { sfx.scratch(); buzz(offCtrl(), .3, 30); } const v = Math.min(1, k + dt * 7); inkOn.set(n, v); if (v >= 1) inkT = -.06; menu.dirty = true; break; } } }
  if (menuRoute === 'results' && S.stampIn > 0) { S.stampIn -= dt; if (S.stampIn <= 0) stampT = 0; } else if (menuRoute === 'results' && stampT >= 0 && stampT < .11) { stampT += dt; menu.dirty = true; if (stampT >= .11) { sfx.stamp(); menu.jolt = 1; buzz(offCtrl(), 1, 120); buzz(toolCtrl(), 1, 90); } }
  if (menuRoute === 'pause') { S.sheetT = (S.sheetT || 0) + dt; if (S.sheetT > 1) { S.sheetT = 0; menu.dirty = true; } }
}

// ---------- starting and stopping levels ----------
async function load(id, seed, planes) {
  S.busy = true; S.mode = 'loading'; S.load = 0; if (id !== 'room') joinMsg = ''; openMenu('loading'); clearLevel(); S.mapId = id; S.seed = seed; S.time = 0; S.score = 0; S.combo = 0; S.results = null; batch = []; stats = freshStats();
  const token = (S.token = {}), L = await makeLevel(id, seed, planes, k => { if (k - S.load > 0.12) { S.load = k; menu.render(); } }); if (S.token !== token) { L.dispose(); return false; }
  inkOn.clear(); S.note = ''; S.only = null; S.level = L; scene.add(L.group); scene.fog = env.uFogD.value ? new THREE.FogExp2(env.uFogC.value.getHex(), env.uFogD.value * 1.6) : null; body.reset(L); space(id); setMe(); for (const p of S.players.values()) p.ape.dirty(seed); wet.clear(); hemi.color.copy(env.uSky.value); hemi.groundColor.copy(env.uGround.value); hemi.intensity = 1.7; sun.color.copy(env.uSunC.value); sun.intensity = 1.8; sun.position.copy(env.uSun.value).multiplyScalar(5); if (env.uLampC.value.r > 0.1) sun.color.lerp(env.uLampC.value, 0.35);
  S.busy = false; return true;
}
function clearLevel() { S.cast = null; scene.fog = null; S.level?.dispose(); S.level = null; S.token = null; for (const o of occ.values()) o.removeFromParent(); occ.clear(); }
function begin() {
  if (S.mapId === 'room') { rig.position.set(0, 0, 0); rig.rotation.y = 0; } else {
    const sp = S.level.spawn, off = net.id ? [[0, 0], [-0.8, 0.1], [0.8, 0.1], [0, 0.7]][net.id] : [0, 0]; rig.rotation.y = S.level.spawnYaw; rig.position.set(0, 0, 0); mouse.yaw = 0; mouse.pitch = -0.18;
    if (renderer.xr.isPresenting) { rig.updateMatrixWorld(true); const c = renderer.xr.getCamera(); tmp.setFromMatrixPosition(c.matrix); hq.setFromRotationMatrix(c.matrix); fwd.set(0, 0, -1).applyQuaternion(hq); rig.rotation.y = Math.atan2(fwd.x, -fwd.z); tmp.applyAxisAngle(V(0, 1, 0), rig.rotation.y); rig.position.set(sp.x + off[0] - tmp.x, S.arms ? APE_EYE - tmp.y : 0, sp.z + off[1] - tmp.z); } else { rig.position.set(sp.x + off[0], sp.y, sp.z + off[1]); camera.position.set(0, PC_EYE, 0); }
  }
  S.mode = 'play'; equip(0, true); resume(); if (!store.get('tut', 0)) tut.start(stats, S.mapId !== 'room');
}
const PC_EYE = 1.1, newSeed = () => (Math.random() * 1e9) | 0;
async function startMap(id) { if (await load(id, newSeed())) begin(); }
async function restart() { const seed = newSeed(); if (net.role === 'host') net.send({ t: 'load', map: S.mapId, seed }); if (await load(S.mapId, seed, S.planes)) begin(); }
function home() { net.close(); dropPlayers(); tut.on = false; clearLevel(); S.scan = null; S.mode = 'home'; joinMsg = ''; rig.position.set(0, 0, 0); rig.rotation.y = 0; if (S.pc) { backdrop().then(() => { S.mode = 'home'; openMenu('home'); }); } else openMenu('home'); }
function finishLevel() {
  const key = 'best.' + S.mapId, old = store.get(key, 0), solo = !net.active, record = solo && (!old || S.time < old); if (record) store.set(key, S.time);
  S.results = { time: S.time, best: record || !old ? S.time : old, record: record && !!old, litter: S.level.debris.length, shares: [{ n: 'You', v: S.score, c: PINK[net.id] }, ...[...S.players.values()].map(p => ({ n: nameOf(p.id), v: p.score || 0, c: PINK[p.id] }))] };
  if (tut.on) tut.stop(); sfx.finish(); buzz(toolCtrl(), 1, 400); for (let i = 0; i < 140; i++) parts.emit(tmp.copy(head).add(tmp2.set((Math.random() - 0.5) * 3, 1 + Math.random(), (Math.random() - 0.5) * 3)), vel.set(0, 0, 0), 0.7, PCOL[i % 4], 0.028, 3.2, -1.1, 1);
  S.mode = 'over'; showTool(false); jet.hide(); voice(null, 0); S.overT = 0;
}

// ---------- my room (passthrough) ----------
const occ = new Map(), NAMES = { floor: 'Floor', wall: 'Wall', ceiling: 'Ceiling', table: 'Table', desk: 'Desk', couch: 'Couch', bed: 'Bed', shelf: 'Shelf', storage: 'Storage', screen: 'Screen', lamp: 'Lamp', plant: 'Plant', door: 'Door', window: 'Window' };
function scanRoom() { S.mode = 'scan'; S.scan = { t: 0, n: -1, same: 0 }; S.scanFail = false; joinMsg = 'Looking for your walls, floor and furniture…'; openMenu('scan'); }
async function captureRoom() { S.scanFail = false; joinMsg = 'Follow the headset’s room setup, then come back.'; menu.render(); S.scan = { t: -20, n: -1, same: 0 }; try { await renderer.xr.getSession().initiateRoomCapture(); S.scan = { t: 0, n: -1, same: 0 }; } catch { S.scanFail = true; S.scan = null; joinMsg = 'Room setup would not open from here. Run it in Quest Settings under Physical Space, or use the simple box.'; menu.render(); } }
const NZ = new THREE.Matrix4(), rot = new THREE.Matrix4(), HALF = Math.PI / 2;
function planeSpec(pl, frame, ref) {
  const pose = frame.getPose(pl.planeSpace, ref); if (!pose || pl.polygon.length < 3) return null; const lab = (pl.semanticLabel || 'other').toLowerCase(), kind = lab.includes('wall') && !lab.includes('art') ? 'wall' : lab;
  if (['door', 'window', 'wall art', 'opening', 'invisible wall face'].includes(lab)) return null; // they sit inside a wall that is already dirty
  const M = new THREE.Matrix4().fromArray(pose.transform.matrix), local = new THREE.Matrix4().makeRotationX(-HALF), ny = V().setFromMatrixColumn(M, 1), c = V().setFromMatrixPosition(M);
  const face = head.clone().sub(c).dot(ny) < 0; if (face) local.multiply(rot.makeRotationY(Math.PI)); // always face the player
  if (Math.abs(ny.y) < 0.5) { let best = -2, k = 0; for (let i = 0; i < 4; i++) { const y = V().setFromMatrixColumn(NZ.copy(M).multiply(local).multiply(rot.makeRotationZ(i * HALF)), 1).y; if (y > best) { best = y; k = i; } } local.multiply(rot.makeRotationZ(k * HALF)); }
  const back = local.clone().invert(), pts = pl.polygon.map(p => V(p.x, p.y, p.z).applyMatrix4(back)), xs = pts.map(p => p.x), ys = pts.map(p => p.y), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), w = x1 - x0, h = y1 - y0; if (w * h < 0.12 || w < 0.2 || h < 0.2) return null;
  local.multiply(rot.makeTranslation((x0 + x1) / 2, (y0 + y1) / 2, 0.008)); const poly = pts.map(p => [p.x - (x0 + x1) / 2, p.y - (y0 + y1) / 2]), rect = pts.length === 4 && pts.every(p => (Math.abs(p.x - x0) < 0.02 || Math.abs(p.x - x1) < 0.02) && (Math.abs(p.y - y0) < 0.02 || Math.abs(p.y - y1) < 0.02));
  return { w, h, poly: rect ? null : poly, kind, name: NAMES[kind] || 'Furniture', local, plane: pl, matrix: M.multiply(local), area: w * h };
}
function roomFrame(frame, ref, dt) {
  if (S.scan) {
    S.scan.t += dt; const set = frame.detectedPlanes, n = set?.size || 0; if (n && n === S.scan.n) S.scan.same += dt; else { S.scan.n = n; S.scan.same = 0; }
    if (n && S.scan.same > 1.2) { const specs = [...set].map(p => planeSpec(p, frame, ref)).filter(Boolean).sort((a, b) => b.area - a.area).slice(0, 26); S.scan = null; if (specs.length) startRoom(specs); else fail(); } else if (!n && S.scan.t > 4) fail();
  } else if (S.level && S.mapId === 'room') {
    for (const s of S.level.surfaces) { const p = s.plane?.plane; if (!p) continue; const pose = frame.getPose(p.planeSpace, ref); if (pose) s.setMatrix(NZ.fromArray(pose.transform.matrix).multiply(s.plane.local)); }
    // furniture meshes hide the grime that is really behind them
    if (frame.detectedMeshes) for (const m of frame.detectedMeshes) { if ((m.semanticLabel || '').includes('global')) continue; let o = occ.get(m); if (!o) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(m.vertices), 3)); g.setIndex(new THREE.BufferAttribute(new Uint32Array(m.indices), 1)); o = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ colorWrite: false, side: 2 })); o.renderOrder = -10; o.matrixAutoUpdate = false; o.frustumCulled = false; scene.add(o); occ.set(m, o); } const pose = frame.getPose(m.meshSpace, ref); if (pose) { o.matrix.fromArray(pose.transform.matrix); o.matrixWorldNeedsUpdate = true; } }
  }
  function fail() { S.scan = null; S.scanFail = true; joinMsg = 'The headset has not shared a room scan with me. Scan it now, it takes about a minute.'; menu.render(); }
}
async function startRoom(specs) { S.planes = specs; if (await load('room', newSeed(), specs)) begin(); }

// ---------- co-op ----------
const pending = []; let syncing = null; const mates = new Mates({ get active() { return net.active; }, get role() { return net.role; }, get code() { return net.code; }, accept: c => net.accept(c) }, () => { if (menu.open) menu.dirty = true; }); const bytes = b => b instanceof ArrayBuffer ? new Uint8Array(b) : new Uint8Array(b.buffer, b.byteOffset, b.byteLength);
const net = new Net({
  joining(id, send, ready) {
    addPlayer(id); send({ t: 'init', you: id, code: net.code, map: S.mapId, seed: S.seed, time: S.time }); ready();
    // snapshot now, compress in the background. Anything painted meanwhile is queued on their side.
    const L = S.level; if (!L) return; const packs = L.surfaces.map(s => s.done || !s.total ? null : s.pack()), done = L.surfaces.flatMap((s, i) => s.done ? [i] : []), gone = L.debris.filter(d => d.state).map(d => d.id);
    const all = new Uint8Array(packs.reduce((a, p) => a + (p?.length || 0), 0)); let o = 0; for (const p of packs) if (p) { all.set(p, o); o += p.length; } const furs = [[0, me], ...[...S.players.values()].filter(p => p.id !== id).map(p => [p.id, p.ape])].filter(f => f[1]?.wash).map(([i, x]) => [i, x.wash.pack()]);
    Promise.all([deflate(all), ...furs.map(f => deflate(f[1]))]).then(([z, ...w]) => send({ t: 'state', z, done, gone, furs: w.map((x, i) => [furs[i][0], x]) })); sfx.join();
  },
  left(id) { dropPlayer(id); }, msg: onMsg,
  hostLeft() { dropPlayers(); if (S.level && !S.busy) { say('The boss left. It’s yours now'); sfx.leave(); } else home(); },
});
function onMsg(m) {
  if (m.t === 'p') { const p = addPlayer(m.id); if (m.n && m.n !== p.raw) named(p, m.n); p.goal = m; p.score = m.s; return; } if (m.t === 'left') return dropPlayer(m.id);
  if (m.t === 'state') { syncing?.(m); return; } if (m.t === 'load') { guestLoad(m); return; }
  if (m.t === 'mate') { // asked, or said yes
    const q = S.players.get(m.id); if (!q || !isId(m.no)) return; if (m.yes) { if (!S.sent.has(m.id)) return; } else if (!S.sent.has(m.id)) { if (mates.has(m.no)) { q.mid = m.no; net.send({ t: 'mate', to: m.id, yes: 1, no: mates.me.id }); } else { S.asked.set(m.id, m.no); say(`${nameOf(m.id)} wants to be mates`); } return; } else net.send({ t: 'mate', to: m.id, yes: 1, no: mates.me.id });
    q.mid = m.no; mates.add(m.no, q.name); S.asked.delete(m.id); say(`You and ${nameOf(m.id)} are mates now`); sfx.join(); return;
  }
  if (syncing || S.busy || !S.level) { pending.push(m); return; } apply(m);
}
function apply(m) {
  if (m.t === 's') { const b = bytes(m.d), d = new Int16Array(b.slice().buffer); for (let i = 0; i + 6 < d.length; i += 7) applySplat(d, i, false); } else if (m.t === 'd') { const s = S.level.surfaces[m.i]; if (s) complete(s, false); } else if (m.t === 'w') lathered(m); else if (m.t === 'wd') spotlessApe(m.p, false); else if (m.t === 'v') { const d = S.level.debris[m.i]; if (d && !d.state) { const p = S.players.get(m.id); p ? grab(d, p) : (d.state = 2, d.mesh.visible = false); } }
}
async function guestLoad(m) { pending.length = 0; if (await load(m.map, m.seed)) { begin(); pending.splice(0).forEach(apply); } }
async function hostGame(id) { joinMsg = 'Getting you a number'; menu.render(); try { await net.host(); joinMsg = ''; if (await load(id, newSeed())) { begin(); pause(); } } catch (e) { net.close(); joinMsg = 'Didn’t work. ' + e.message; S.mode = 'home'; openMenu('host'); } }
async function joinGame(c, mate) {
  joinMsg = mate ? `Looking for ${mate.name || 'them'}…` : 'Looking for job ' + c + '…'; menu.render(); pending.length = 0; const state = new Promise(r => { syncing = r; });
  try { S.via = mate || null; const m = await net.join(c, mate && peerOf(mate.id)); if (!(await load(m.map, m.seed))) return; const st = await state, all = await inflate(bytes(st.z)); let o = 0; st.done.forEach(i => { const s = S.level.surfaces[i]; s.done = true; s.left = 0; s.data.fill(0); s.dirty = true; }); for (const s of S.level.surfaces) if (!s.done && s.total) { const n = s.data.length / 2; s.unpack(all.subarray(o, o + n)); o += n; }
    st.gone.forEach(i => { const d = S.level.debris[i]; d.state = 2; d.mesh.visible = false; }); S.level.clumps.snap(); for (const [i, x] of st.furs || []) if (i !== net.id) addPlayer(i).ape.wash?.unpack(await inflate(bytes(x))); S.time = m.time; syncing = null; begin(); say('Everyone here needs a wash'); pending.splice(0).forEach(apply); sfx.join(); } catch (e) { syncing = null; net.close(); code = ''; joinMsg = e.message || 'Could not join'; sfx.bad(); S.mode = 'home'; S.busy = false; openMenu(mate ? 'coop' : 'join'); }
}
function named(p, n) { // names arrive with the first pose
  p.raw = n; const first = !p.name; p.name = cleanName(n) || 'Player ' + (p.id + 1); p.tag.removeFromParent(); p.tag.material.map.dispose(); p.tag.material.dispose(); p.tag = nametag(p.name); p.tag.visible = false; p.g.add(p.tag); const v = S.via; if (v && (v.name ? v.name === p.name : p.id === 0 && !net.sentOn)) { p.mid = v.id; S.via = null; } if (p.mid && mates.has(p.mid)) mates.add(p.mid, p.name); if (first && net.role === 'host' && S.level) say(`${p.name} turned up. Filthy`); if (menu.open) menu.dirty = true;
}
function addPlayer(id) {
  let p = S.players.get(id); if (p) return p; const g = new THREE.Group(), ape = new Ape(id), th = new THREE.Group(); g.add(ape.root, th); const tag = nametag('Player ' + (id + 1)); g.add(tag);
  const ms = TOOLS.map(t => { const m = toolModel(t.id); m.visible = false; th.add(m); return m; }), jt = new Jet(scene); scene.add(g); p = { id, g, ape, tag, th, ms, jt, hp: V(), hq: new THREE.Quaternion(), op: V(), oq: new THREE.Quaternion(), tip: V(), goal: null, score: 0 }; g.visible = false; if (S.level) ape.dirty(S.seed); S.players.set(id, p); return p;
}
function dropPlayer(id) { const p = S.players.get(id); if (!p) return; p.g.removeFromParent(); p.jt.mesh.removeFromParent(); S.players.delete(id); S.asked.delete(id); S.sent.delete(id); if (S.level) { say(`${p.name || 'P' + (id + 1)} went home`); sfx.leave(); } }
function dropPlayers() { for (const id of [...S.players.keys()]) { const p = S.players.get(id); p.g.removeFromParent(); p.jt.mesh.removeFromParent(); S.players.delete(id); } }
const offPose = () => { const i = S.hand === 'left' ? 1 : 0; return S.pc || !byHand(i ? 'right' : 'left') ? null : [...r3(HV[i]), ...r3(HQ[i])]; };
const r3 = v => v.toArray().map(n => Math.round(n * 1000) / 1000); let poseT = 0;
function netFrame(dt) {
  if (net.active && S.level) {
    sendT += dt; if (batch.length && sendT > 0.08) { sendT = 0; net.send({ t: 's', d: new Uint8Array(new Int16Array(batch).buffer) }); batch = []; } if (wet.size && sendT + dt > .06) { for (const [p, d] of wet) net.send({ t: 'w', p, d: new Uint8Array(new Int16Array(d).buffer) }); wet.clear(); } poseT += dt;
    if (poseT > 0.066) { poseT = 0; toolRoot.getWorldPosition(tmp); toolRoot.getWorldQuaternion(q); net.send({ t: 'p', n: mates.me.name, h: r3(head), hq: r3(hq), k: r3(tmp), kq: r3(q), tool: S.tool, f: +(S.mode === 'play'), l: +(S.hand === 'left' && !S.pc), o: offPose(), u: useInfo && S.mode === 'play' ? [...r3(useInfo.a), ...r3(useInfo.b)] : null, s: Math.round(S.score) }); }
  }
  const k = 1 - Math.exp(-dt * 14); for (const p of S.players.values()) {
    const m = p.goal; if (!m) continue; const f = p.g.visible ? k : 1; p.g.visible = !!S.level; p.hp.lerp(tmp.fromArray(m.h), f); p.hq.slerp(q.fromArray(m.hq), f); if (m.o) { p.op.lerp(tmp.fromArray(m.o), f); p.oq.slerp(q.fromArray(m.o, 3), f); } p.th.position.lerp(tmp.fromArray(m.k), f); p.th.quaternion.slerp(q.fromArray(m.kq), f); p.ms.forEach((x, i) => { x.visible = !!m.f && i === m.tool; }); { p.th.updateMatrixWorld(true); const hold = { p: V(), q: new THREE.Quaternion(), fist: !!m.f }; if (m.f) gripOn(m.tool, !!m.l, p.th.matrixWorld, p.th.quaternion, hold.p, hold.q); else { hold.p.copy(p.th.position); hold.q.copy(p.th.quaternion); } const off = m.o ? { p: p.op, q: p.oq } : null; p.ape.pose(p.hp, p.hq, m.l ? [hold, off] : [off, hold], dt, !!m.u); p.ape.wash?.update(dt, p.hq, drip); p.tag.position.copy(p.hp); p.tag.position.y += 0.36; p.tag.visible = menu.open; }
    const T = TOOLS[m.tool]; p.g.updateMatrixWorld(true); p.tip.set(...T.tip).applyMatrix4(p.th.matrixWorld); if (m.u) { const a = tmp.fromArray(m.u), b = tmp2.fromArray(m.u, 3); if (T.kind === 'jet') drawJet(p.jt, T, p.tip, a.clone(), b.clone()); else p.jt.hide(); if (Math.random() < dt * 40) parts.emit(a.clone().lerp(b, Math.random()), vel.set(0, 0.3, 0), 0.5, '#eef8ff', 0.018, 0.4, -4, 0.8); if (T.kind === 'pad') { const mid = a.clone().add(b).multiplyScalar(0.5); p.th.worldToLocal(mid); setHead(p.ms[m.tool], mid, iq.identity()); } } else { p.jt.hide(); if (T.kind === 'pad') restHead(p.ms[m.tool]); }
  }
}

// ---------- moving ----------
let turned = false;
function move(dt) {
  if (S.pc) { camera.rotation.set(mouse.pitch, mouse.yaw, 0, 'YXZ'); }
  if (S.mapId === 'room' || !S.level?.bounds) return; const arms = !!S.arms && !S.pc;
  if (Math.abs(inp.turn) > 0.6) { if (!turned) { turned = true; const a = -Math.sign(inp.turn) * Math.PI / 6; tmp.copy(head).setY(0); rig.position.sub(tmp).applyAxisAngle(V(0, 1, 0), a).add(tmp); rig.rotation.y += a; body.vel.applyAxisAngle(V(0, 1, 0), a); rig.updateMatrixWorld(true); for (const h of body.hands) h.touch = false; } } else if (Math.abs(inp.turn) < 0.3) turned = false;
  walk.set(0, 0, 0); if (inp.mx || inp.my) { const f = fwd.clone().setY(0).normalize(), rt = V(-f.z, 0, f.x); walk.addScaledVector(f, -inp.my).addScaledVector(rt, inp.mx).clampLength(0, 1).multiplyScalar(arms ? 1.4 : 1.9); }
  const L = byHand('left'), R_ = byHand('right'), hp = (c, i) => c && !(inp.use && c === toolCtrl()) && !wheel.group.visible ? HP[i].setFromMatrixPosition(c.matrixWorld) : null;
  const before = body.moved; body.update({ rig, head, dt, walk, arms, jump: inp.jump, eye: S.pc ? camera.position.y : arms ? APE_EYE : head.y - rig.position.y, hands: arms ? [hp(L, 0), hp(R_, 1)] : [null, null] }, (i, v) => { if (v > 0.5) { sfx.thud(Math.min(1, v / 5)); buzz(i ? R_ : L, 0.25 + Math.min(0.6, v / 6), 28); } });
  stats.moved += body.moved - before; rig.updateMatrixWorld(true);
}
const walk = V(), HP = [V(), V()], HQ = [0, 1].map(() => new THREE.Quaternion()), HV = [V(), V()];
// where the hand sits on each tool: pistol grips are held sideways, poles and the vacuum handle from above
const GRIP = { pen: [.012, -.03, .1, -.9], washer: [.036, -.06, .055, -1.45], foam: [.036, -.056, .055, -1.45], sponge: [0, .03, .06, 0], scraper: [0, .03, .06, 0], vacuum: [0, .128, .062, 0] }, gq = new THREE.Quaternion(), ZAX = V(0, 0, 1);
function gripOn(tool, left, mat, quat, p, out) { const g = GRIP[tool === 'pen' ? tool : TOOLS[tool].id], s = left ? -1 : 1; p.set(g[0] * s, g[1], g[2]).applyMatrix4(mat); return out.copy(quat).multiply(gq.setFromAxisAngle(ZAX, g[3] * s)); }
// ---------- our own arms ----------
// a big launch gets a yell, yours at full volume and other players' by distance
Ape.onYell = a => sfx.scream(a.self ? 0.75 : Math.max(0, 1 - a.lastP.distanceTo(head) / 9));
function setMe() { if (me?.id !== net.id) { me?.root.removeFromParent(); me = new Ape(net.id, true); scene.add(me.root); } me.dirty(S.seed); }
function drawMe(dt) {
  if (!me) return; const show = (!!S.level && (S.mode === 'play' || S.mode === 'over')) || menu.root.visible; me.root.visible = show; if (!show) return; const board = menu.root.visible;
  const hs = [null, null], ti = S.hand === 'left' && !S.pc ? 0 : 1; const c = renderer.xr.isPresenting ? [byHand('left'), byHand('right')] : [null, null];
  for (const i of [0, 1]) if (c[i]) { HQ[i].setFromRotationMatrix(c[i].matrixWorld); HV[i].setFromMatrixPosition(c[i].matrixWorld); const h = body.hands[i]; if (S.arms && S.mapId !== 'room' && h.on && h.touch) HV[i].copy(h.anchor); hs[i] = { p: HV[i], q: HQ[i], fist: false }; }
  const holding = S.mode === 'play' || pen.visible; if (holding && (c[ti] || S.pc)) { toolRoot.updateWorldMatrix(true, false); toolRoot.getWorldQuaternion(q); gripOn(pen.visible ? 'pen' : S.tool, ti === 0, toolRoot.matrixWorld, q, HV[ti], HQ[ti]); hs[ti] = { p: HV[ti], q: HQ[ti], fist: true }; }
  if (S.pc) { HV[0].set(-0.34, -0.52, -0.1).applyQuaternion(hq).add(head); HQ[0].copy(hq); hs[0] = { p: HV[0], q: HQ[0], fist: false }; }
  if (board) { menu.tilt.updateWorldMatrix(true, false); boardM.copy(menu.tilt.matrixWorld); BQ.setFromRotationMatrix(boardM); const i = 1 - ti, sd = i ? 1 : -1; HV[i].copy(HOLD).applyMatrix4(boardM); HQ[i].copy(BQ).multiply(gq.setFromEuler(new THREE.Euler(1.25, 0, -.35 * sd))); hs[i] = { p: HV[i], q: HQ[i], fist: true }; if (S.pc) hs[ti] = null; }
  me.pose(head, hq, hs, dt); me.wash?.update(dt, hq, drip);
}

// ---------- frame ----------
const timer = { last: 0 }, am = new THREE.Matrix4(), aimM = () => { toolRoot.updateWorldMatrix(true, false); return am.copy(toolRoot.matrixWorld); };
// a frame always gets drawn. Without one the headset would sit on its loading screen for good.
let broke = 0; renderer.setAnimationLoop((now, frame) => { try { step(Math.min(0.05, (now - timer.last) / 1000 || 0.016), (timer.last = now), frame); } catch (e) { if (broke++ < 5) { BOOT.log('frame: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); console.error(e); } renderer.render(scene, camera); } });
function step(dt, now, frame) {
  env.uTime.value = now / 1000 % 1000; readInput(); if (!S.pc && !renderer.xr.isPresenting) { const a = now / 14000; camera.position.set(Math.sin(a) * 0.5 + 0.3, 1.25, 1.75); camera.rotation.set(-0.16, Math.sin(a) * 0.12 + 0.05, 0, 'YXZ'); acting(now); } else if (S.pc && S.mode === 'home') acting(now);
  rig.updateMatrixWorld(true); updateAim(); if (frame && renderer.xr.isPresenting) roomFrame(frame, renderer.xr.getReferenceSpace(), dt);
  if (S.block && !inp.use && !mouse.down) S.block = false; if (S.block) inp.use = false;
  if (menu.open) {
    holdBoard(); const xr = renderer.xr.isPresenting; let h = menu.hit(aim.o, aim.d), near = null; if (xr) { toolRoot.position.set(0, 0, 0); toolRoot.quaternion.identity(); near = menu.poke(tmp.set(0, 0, -.1).applyMatrix4(aimM())); if (near) h = near; } const press = near ? near.press || pressed('use') : xr ? pressed('use') : mouse.click, r = menu.point(h, press); if (r.changed) buzz(toolCtrl(), 0.2, 12); if (r.clicked) buzz(toolCtrl(), 0.55, 40);
    dot.visible = xr && !!h; if (h) { dot.position.copy(h.point); dot.quaternion.setFromRotationMatrix(menu.mesh.matrixWorld); } renderer.domElement.style.cursor = r.over ? 'pointer' : 'default'; if (S.mode === 'pause' && pressed('menu')) resume();
  } else if (S.mode === 'play' && S.level) {
    if (!S.results) S.time += dt; move(dt); if (pressed('menu')) pause(); else {
      if (pressed('grip')) { wheel.open(aim.o.clone().addScaledVector(aim.d, S.pc ? 0.62 : 0.5), head, S.tool); sfx.open(); } if (wheel.group.visible) { inp.use = false; if (wheel.aim(aim.o, aim.d)) { sfx.hover(); buzz(toolCtrl(), 0.4, 18); } if (!inp.grip) { const i = wheel.close(); if (i >= 0) equip(i); } }
      if (pressed('vision')) { S.vision = 3; S.only = null; stats.visions++; sfx.open(); } if (pressed('skip')) { if (tut.on) tut.next(); else equip(S.last); } tool(dt); tut.update(dt);
      if (tut.on) { // a new note shows up in front of you, then goes and sticks to your free hand
        const m = tut.panel.mesh, o = offCtrl(), hold = S.pc || !o ? 1e9 : 5; let sz = 1; if (S.pc) tmp.set(-.3, -.19, -.52).applyMatrix4(camera.matrixWorld); else if (tut.t < hold) { const f = fwd.clone(); f.y = Math.max(-.5, Math.min(.25, f.y)) - .28; tmp.copy(head).addScaledVector(f.normalize(), .55); } else { tmp.set(0, .135, -.01).applyMatrix4(o.matrixWorld); sz = .76; }
        if (tut.fresh || S.pc) { m.position.copy(tmp); if (tut.fresh) m.scale.setScalar(.3); tut.fresh = false; } else if (tut.t >= hold || m.position.distanceTo(tmp) > .12) m.position.lerp(tmp, 1 - Math.exp(-dt * (tut.t >= hold ? 12 : 4))); m.scale.setScalar(m.scale.x + (sz - m.scale.x) * Math.min(1, dt * 10)); m.lookAt(head); m.rotateZ(-.03); m.material.depthTest = tut.t >= hold; m.renderOrder = 30; }
      if (!S.results && S.level.progress() > 0.97) for (const s of S.level.surfaces) if (!s.done && s.frac < 0.2) complete(s, true); if (!S.results && !S.level.remaining() && S.level.debris.every(d => d.state)) finishLevel();
    }
  } else if (S.mode === 'over') { S.overT += dt; if (S.overT > 2.6) { S.mode = 'results'; openMenu('results'); } }
  if (S.level) { S.level.clumps?.update(dt, popped); litter(dt); for (const s of S.level.surfaces) s.update(dt); }
  S.vision = Math.max(0, S.vision - dt); { const k = Math.min(1, S.vision * 1.5); if (S.level && (k || S.lit)) for (const f of S.level.surfaces) f.u.uVision.value = !S.only || f.name === S.only ? k : 0; S.lit = k; if (!k) S.only = null; } wheel.update(dt); paperwork(dt); drawMe(dt); netFrame(dt);
  parts.u.h.value = renderer.xr.isPresenting ? renderer.xr.getBaseLayer?.()?.framebufferHeight || 1760 : renderer.domElement.height; parts.update(dt);
  mouse.click = false; if (!S.noRender) renderer.render(scene, camera);
}

// ---------- entering and leaving ----------
async function enterXR(given, then) {
  initAudio(); $('err').textContent = ''; const mode = S.xrAR ? 'immersive-ar' : 'immersive-vr';
  try {
    const s = given || await navigator.xr.requestSession(mode, { optionalFeatures: BOOT.SCAN }); S.pc = false; clearLevel(); $('landing').hidden = true; await renderer.xr.setSession(s); BOOT.log('session handed to the game'); renderer.xr.setFoveation(0.7); if (s.supportedFrameRates?.includes?.(90)) s.updateTargetFrameRate(90).catch(() => {});
    if (s.enabledFeatures?.includes?.('plane-detection')) store.set('scene', 1); s.addEventListener('end', leave); let n = 0; const wait = () => { if (++n === 1) BOOT.log('first frame'); if (n < 12) s.requestAnimationFrame(wait); else { BOOT.log('in'); if (then) then(); else { S.mode = 'home'; openMenu('home'); } } }; s.requestAnimationFrame(wait);
  } catch (e) { BOOT.log('VR failed: ' + e.name + ' ' + e.message); $('err').textContent = 'VR did not start: ' + e.message; given?.end().catch(() => {}); throw e; }
}
// the app launches without room scanning. Picking My room restarts VR with it, which is when the headset asks for permission.
async function askForScan() {
  const old = renderer.xr.getSession(); if (!old || !old.enabledFeatures || old.enabledFeatures.includes('plane-detection')) return scanRoom(); S.swap = true; let s = null, ok = true;
  try { await old.end(); await new Promise(r => setTimeout(r, 60)); try { s = await navigator.xr.requestSession('immersive-ar', { optionalFeatures: BOOT.SCAN }); } catch (e) { BOOT.log('scan refused: ' + e.message); ok = false; s = await navigator.xr.requestSession('immersive-ar', { optionalFeatures: BOOT.BASE }); } S.swap = false; await enterXR(s, () => { scanRoom(); if (!ok) { S.scan = null; S.scanFail = true; joinMsg = 'The headset won’t share your room with me. A plain box works too.'; menu.render(); } }); } catch (e) { S.swap = false; BOOT.log('restart failed: ' + e.message); APP ? location.reload() : leave(); }
}
function leave() { if (S.swap) return; net.close(); dropPlayers(); tut.on = false; menu.show(false); tut.panel.mesh.visible = false; wheel.close(); showTool(false); dot.visible = pen.visible = false; voice(null, 0); S.pc = false; S.scan = null; S.mode = 'landing'; $('landing').hidden = false; $('cross').hidden = true; rig.position.set(0, 0, 0); rig.rotation.y = 0; size(); backdrop(); }
function exit() { if (renderer.xr.isPresenting) renderer.xr.getSession().end(); else leave(); if (APP) window.close(); }
async function backdrop() {
  clearLevel(); S.mapId = 'pool'; const t = (S.token = {}), L = await makeLevel('pool', 77); if (S.token !== t) return L.dispose(); S.level = L; scene.add(L.group); scene.fog = new THREE.FogExp2(env.uFogC.value.getHex(), env.uFogD.value * 1.6); hemi.color.copy(env.uSky.value); hemi.groundColor.copy(env.uGround.value); hemi.intensity = 1.7; sun.color.copy(env.uSunC.value); sun.position.copy(env.uSun.value).multiplyScalar(5); sun.intensity = 1.8;
  const E = (x, y, z) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z, 'YXZ')), H = (p, q, fist) => ({ p, q, fist });
  S.cast = [[0, V(.55, .78, -.55), .55, 'washer'], [1, V(-1.0, .74, -1.05), -.5, 'vacuum'], [2, V(1.75, 1.66, -1.72), .2, null]].map(([id, p, yaw, tool]) => { const a = new Ape(id), g = new THREE.Group(); g.add(a.root); g.position.copy(p); g.rotation.y = Math.PI + yaw; L.group.add(g); if (tool) { const m = toolModel(tool); m.position.set(.22, -.28, -.3); m.rotation.set(-.25, .15, 0); g.add(m); } return { a, tool, H, E, seed: id }; });
}
function acting(now) { for (const c of S.cast || []) { const t = now / 1000 + c.seed * 2, { H, E } = c; c.a.pose(V(0, Math.sin(t * 1.6) * .008, 0), E(Math.sin(t * .7) * .06, Math.sin(t * .5) * .22, Math.sin(t * .9) * .04), c.tool ? (() => { const m = new THREE.Matrix4().compose(V(.22, -.28, -.3), E(-.25, .15, 0), V(1, 1, 1)), h = H(V(), new THREE.Quaternion(), true); gripOn(toolIndex(c.tool), false, m, E(-.25, .15, 0), h.p, h.q); return [H(V(-.24, -.38 + Math.sin(t * 1.3) * .02, -.3), E(.1, .2, .1)), h]; })() : [H(V(-.3, .22 + Math.sin(t * 6) * .03, -.12), E(1.3, .1, Math.sin(t * 6) * .35)), H(V(.3, -.55, -.16), E(0, -.2, 0))], .016, !!c.tool && Math.sin(t * .8) > .2); c.a.mood = c.tool ? 0 : .75; } }
$('vr').onclick = () => enterXR().catch(() => {}); $('pc').onclick = async () => { initAudio(); S.pc = true; $('landing').hidden = true; mouse.yaw = 0; mouse.pitch = 0; camera.position.set(0.2, 1.2, 1.75); camera.rotation.set(0, 0, 0); rig.updateMatrixWorld(true); S.mode = 'home'; openMenu('home'); };
(async () => {
  const has = m => navigator.xr?.isSessionSupported(m).catch(() => false) ?? false; S.xrAR = !!(await has('immersive-ar')); const vr = S.xrAR || (await has('immersive-vr')); $('get').hidden = APP; $('vr').disabled = !vr; $('vrt').textContent = vr ? 'Put the headset on' : 'Needs a Quest'; $('vrs').textContent = vr ? 'Your own room, or one of our sites' : 'Open this page in the headset’s browser'; if (matchMedia('(pointer: coarse)').matches && !vr) $('pc').hidden = true;
  if (!APP) return backdrop();
  // the session usually arrives before the game has loaded. If it is late, wait for it however long it takes.
  BOOT.log('game loaded'); let on = false; setTimeout(() => { if (!on) backdrop(); }, 4000); for (let i = 0; i < 3 && !on; i++) { const s = await BOOT.session(); on = true; S.xrAR = BOOT.mode === 'immersive-ar'; await enterXR(s).catch(() => { on = false; }); }
})();
if (params.has('test')) window.spotless = { spotlessApe, S, net, step, aim, mouse, keys, rig, camera, scene, renderer, menu, tut, wheel, equip, startMap, hostGame, joinGame, complete, pct, castLevel, scanRoom, go, menuRoute: () => menuRoute, mates, head, enterXR, body, stats: () => stats, me: () => me };
