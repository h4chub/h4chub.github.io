import * as THREE from '../vendor/three.module.js';
import { env } from './noise.js';
import { Level, makeLevel, drawnRoom, fakeRoom, MAPS, DONE } from './maps.js';
import { materials } from './world.js';
import { TOOLS, TICK, toolIndex, toolModel, paintTool, setHead, restHead, Jet, Particles } from './tools.js';
import { Wheel } from './ui.js';
import { Clipboard, Page, C, print, wrap, tick, loop, scribble, tally, engrave, stamp, nametag } from './sheet.js';
import { Mates, cleanName, isId, spaced, short } from './mates.js';
import { initAudio, voice, sfx, space, turnStroke } from './audio.js';
import { Net, deflate, inflate, MAX, PUBLIC } from './net.js';
import { Tutorial } from './tutorial.js';
import { loadProps, loadThumbs, group } from './assets.js';
import { Ape } from './ape.js';
import { MUD, SLING } from './wash.js';
import { Bank, PAINTS } from './bank.js';
import { Watch, mmss } from './watch.js';
import { Fight, MODES, ARENAS, dusk } from './pvp.js';
import { Hub, PLACES, HOWS, WHERE, decide } from './hub.js';
import { Body, Space, DROP } from './body.js';
import { Depot, face } from './lobby.js';
import { Voice } from './voice.js';
import { Wardrobe, Mirrors, loadWear, dress, pack as packLook, unpack as unpackLook, colorOf, STOCK, BARE } from './wear.js';

const $ = id => document.getElementById(id), V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), UPV = V(0, 1, 0);
const store = { get: (k, d) => { try { return JSON.parse(localStorage.getItem('spotless.' + k)) ?? d; } catch { return d; } }, set: (k, v) => { try { localStorage.setItem('spotless.' + k, JSON.stringify(v)); } catch {} } };
const params = new URLSearchParams(location.search), BOOT = window.BOOT, APP = BOOT.app, { renderer, scene, rig, camera, loader, grips } = window.CTX;
const PCOL = ['#ff9a3c', '#5b8cff', '#f060ad', '#7ddc4a'], PINK = ['#b8480a', '#1d3fbf', '#b81e6e', '#2f7d1c', '#8a6500', '#5a2fae']; // confetti, and each player's pen
{ let k = .05; const add = (w, p) => p.then(v => { k += w; loader.set(k); return v; }); await Promise.all([add(.15, loadProps()), add(.05, loadWear()), add(.05, loadThumbs()), add(.45, materials(renderer, f => { loader.set(k + .3 * f); })), ...['500 20px Archivo', '900 20px Archivo', '20px Pen', '600 20px Fredoka', '20px VT323'].map(f => document.fonts.load(f).catch(() => {}))]).catch(e => { $('err').textContent = 'Could not load the models: ' + e.message; throw e; }); }

// ---------- scene ----------
const hemi = new THREE.HemisphereLight('#fff', '#888', 1.5), sun = new THREE.DirectionalLight('#fff', 1.6); scene.add(hemi, sun);
const back = new THREE.Mesh(new THREE.SphereGeometry(28, 16, 10), new THREE.MeshBasicMaterial({ side: THREE.BackSide, toneMapped: false })); back.visible = false; back.renderOrder = -20; scene.add(back); // on the maps there is always something behind everything, never your real room
{ // a soft studio for reflections on tools and slime
  const s = new THREE.Scene(), g = new THREE.SphereGeometry(5, 24, 16), c = [], p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i) / 5, k = y > 0.75 ? 2.6 : 0.16 + 0.34 * Math.max(0, y) + 0.05; c.push(k, k * 1.02, k * 1.06); }
  g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); s.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide }))); const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(s, 0.04).texture; pm.dispose(); }
const body = new Body(); let me = null;
const parts = new Particles(scene), wheel = new Wheel(scene), jet = new Jet(scene);
const dot = new THREE.Mesh(new THREE.CircleGeometry(0.0021, 20), new THREE.MeshBasicMaterial({ color: C.pen, side: 2 })); dot.visible = false; scene.add(dot);
const size = () => { const w = innerWidth, h = innerHeight; if (!renderer.xr.isPresenting) renderer.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix(); }; addEventListener('resize', size); size();

// ---------- state ----------
const S = { mode: 'landing', level: null, depot: null, tool: 0, last: 1, time: 0, vision: 0, combo: 0, comboT: 0, pc: false, hand: store.get('hand', 'right'), stick: store.get('stick', 0), turn: store.get('turn', 'snap'), tilt: store.get('tilt', 0), acc: 0, results: null, specs: null, seed: 1, mapId: null, score: 0, players: new Map(), busy: false, asked: new Map(), sent: new Set(), note: '', only: null, xrAR: false, joining: false };
Object.assign(S, { how: 'last', hub: null, fight: null, votes: new Map(), going: null, last: null, paint: store.get('paint', 0), blast: store.get('blast', 0) }); S.rgb = store.get('rgb', null); S.on = { ...BARE, ...store.get('wear', {}) };
const myRgb = () => S.rgb || STOCK[net.id % 6], myLook = () => ({ rgb: myRgb(), on: S.on });
const freshStats = () => ({ moved: 0, removed: Object.fromEntries(TOOLS.map(t => [t.id, 0])), foam: 0, litter: 0, visions: 0, tool: 'washer' });
let stats = freshStats(); const isPC = () => S.pc, tut = new Tutorial(scene, isPC), inMap = () => !!S.level && !!MAPS[S.mapId], inHub = () => ['lobby', 'crew', 'ring'].includes(S.mapId), inArena = () => !!ARENAS[S.mapId], hubOf = id => MAPS[id] ? 'crew' : ARENAS[id] ? 'ring' : 'lobby';

// ---------- controllers ----------
const { ctrls } = window.CTX; ctrls.forEach((c, i) => { c.grip = grips[i]; });
const pcHand = new THREE.Group(); camera.add(pcHand); pcHand.position.set(0.23, -0.22, -0.36);
const toolRoot = new THREE.Group(), models = TOOLS.map(t => { const m = toolModel(t.id); m.visible = false; toolRoot.add(m); return m; }); pcHand.add(toolRoot);
const pen = group('pen'); pen.visible = false; pen.scale.setScalar(1.75); toolRoot.add(pen);
const PRINTS = TOOLS.map(t => engrave(renderer, toolModel(t.id)));
const byHand = h => ctrls.find(c => c.src?.handedness === h);
const toolCtrl = () => byHand(S.hand) || ctrls.find(c => c.src) || null, offCtrl = () => { const t = toolCtrl(); return ctrls.find(c => c.src && c !== t) || null; };
const buzz = (c, k, ms) => { const a = c?.src?.gamepad?.hapticActuators?.[0]; if (a?.pulse) a.pulse(Math.min(1, k), ms).catch?.(() => {}); };

// ---------- input ----------
const keys = new Set(), mouse = { x: 0, y: 0, down: false, click: false, yaw: 0, pitch: 0, locked: false }; let inp = {}, prev = {};
addEventListener('keydown', e => { if (!S.pc) return; if (S.mode === 'lobby' && S.typing && !e.repeat && !e.metaKey && !e.ctrlKey) { const k = e.key === 'Backspace' ? 'DEL' : e.key === 'Enter' ? 'ENTER' : /^[a-z0-9]$/i.test(e.key) ? e.key.toUpperCase() : null; if (e.key === 'Escape') { S.typing = false; return; } if (k) { const q = S.depot.keys.find(x => x.id === k); q ? S.depot.press(q) : 0; e.preventDefault(); return; } } if (e.code === 'Tab') e.preventDefault(); if (!e.repeat) keys.add(e.code); }); addEventListener('keyup', e => keys.delete(e.code)); addEventListener('blur', () => keys.clear());
renderer.domElement.addEventListener('pointermove', e => { mouse.x = e.clientX / innerWidth * 2 - 1; mouse.y = 1 - e.clientY / innerHeight * 2; if (mouse.locked && Math.abs(e.movementX) < 300) { mouse.yaw -= e.movementX * 0.0022; mouse.pitch = Math.max(-1.45, Math.min(1.45, mouse.pitch - e.movementY * 0.0022)); } });
renderer.domElement.addEventListener('pointerdown', e => { if (e.button === 0) { mouse.down = mouse.click = true; if (S.pc) { initAudio(); if (['play', 'lobby', 'fight'].includes(S.mode) && !mouse.locked && !params.has('test')) lock(); } } }); addEventListener('pointerup', () => { mouse.down = false; });
addEventListener('wheel', e => { if (S.pc && S.mode === 'play') equip((S.tool + (e.deltaY > 0 ? 1 : 4)) % 5); }, { passive: true });
const lock = () => { try { renderer.domElement.requestPointerLock()?.catch?.(() => {}); } catch {} }, unlock = () => document.exitPointerLock?.();
document.addEventListener('pointerlockchange', () => { mouse.locked = document.pointerLockElement === renderer.domElement; if (!mouse.locked && S.pc && ['play', 'lobby', 'fight'].includes(S.mode) && !params.has('test') && !menu.open) pause(); });

function readInput() {
  prev = inp; const k = c => keys.has(c), n = { use: false, grip: false, vision: false, menu: false, skip: false, mic: false, mx: 0, my: 0, turn: 0, jump: false };
  if (renderer.xr.isPresenting) {
    const t = toolCtrl(), o = offCtrl(), b = (c, i) => !!c?.src?.gamepad?.buttons[i]?.pressed, ax = (c, i) => { const v = c?.src?.gamepad?.axes[i] || 0; return Math.abs(v) < 0.15 ? 0 : v; };
    n.use = (t?.src?.gamepad?.buttons[0]?.value || 0) > 0.25; n.grip = b(t, 1); n.mic = b(t, 4); n.skip = b(t, 3) || b(o, 3); n.vision = b(t, 5) || b(o, 5); n.menu = b(o, 4);
    const l = byHand('left'), r = byHand('right'); n.mx = ax(l, 2); n.my = ax(l, 3); n.turn = ax(r, 2);
  } else if (S.pc) {
    n.use = mouse.down && (mouse.locked || params.has('test')); n.grip = k('KeyE') || k('Tab'); n.vision = k('KeyF'); n.menu = k('KeyX') || k('KeyM'); n.skip = k('KeyT'); n.mic = k('KeyV');
    n.mx = +k('KeyD') - +k('KeyA'); n.my = +k('KeyS') - +k('KeyW'); n.jump = k('Space'); for (let i = 0; i < 5; i++) if (k('Digit' + (i + 1)) && S.tool !== i && S.mode === 'play') equip(i);
  }
  inp = n;
}
const pressed = k => inp[k] && !prev[k];

// ---------- hands and aiming ----------
// The hand sits where the controller's grip is, palm facing in and fingers along the controller, the way your real one does.
const HV = [V(), V()], HQ = [0, 1].map(() => new THREE.Quaternion()), RAW = [V(), V()], TIP = [V(), V()], off = [V(), V()], gq = new THREE.Quaternion(), ZAX = V(0, 0, 1), XAX = V(1, 0, 0), ROLL = 1.36, sideOf = i => i ? 'right' : 'left';
const aim = { o: V(), d: V(0, 0, -1), right: V(1, 0, 0) }, q = new THREE.Quaternion(), head = V(), fwd = V(), hq = new THREE.Quaternion(), rc = new THREE.Raycaster();
function readHands() { // where the controllers really are, before the world gets a say
  for (const i of [0, 1]) { const c = renderer.xr.isPresenting ? byHand(sideOf(i)) : null; if (!c) { RAW[i].on = false; continue; } RAW[i].on = true; RAW[i].setFromMatrixPosition(c.grip.on ? c.grip.matrixWorld : c.matrixWorld); HQ[i].setFromRotationMatrix(c.matrixWorld); if (S.tilt) HQ[i].multiply(gq.setFromAxisAngle(XAX, S.tilt * Math.PI / 180)); HQ[i].multiply(gq.setFromAxisAngle(ZAX, i ? -ROLL : ROLL)); }
}
function placeHands() { // where they ended up
  for (const i of [0, 1]) { if (!RAW[i].on) continue; const h = body.hands[i]; if (h.on && inWorld()) { HV[i].copy(h.last); off[i].subVectors(h.last, RAW[i]); } else { HV[i].copy(RAW[i]); off[i].set(0, 0, 0); } TIP[i].copy(me ? me.side[i].tl : tmp.set(0, -.012, -.118)).applyQuaternion(HQ[i]).add(HV[i]); } }
// Your fingers do what yours do: trigger for the index, grip for the other three, thumb down when it rests on anything. Lift a finger off and it straightens.
function fingers(i) { const b = byHand(sideOf(i))?.src?.gamepad?.buttons; if (!b) return null; const v = k => b[k]?.value || 0, g = v(1), t = v(0), r = (a, z) => a + (1 - a) * z; return [b[0]?.touched || t > .02 ? r(.24, t) : 0, r(.12, g), r(.16, g), r(.21, g), [3, 4, 5, 6].some(k => b[k]?.touched || b[k]?.pressed) ? .85 : g * .3]; }
const inWorld = () => !!S.level && S.mapId !== 'room';
// The head comes straight from this frame's tracking. three.js only updates its own camera while drawing, which is a frame late and makes hands and head disagree.
const headL = new THREE.Matrix4().makeTranslation(0, 1.5, 0), headM = new THREE.Matrix4();
function trackHead(frame) { const ref = renderer.xr.getReferenceSpace(), v = frame && ref && frame.getViewerPose(ref); if (v) headL.fromArray(v.transform.matrix); }
function updateAim() {
  headM.copy(renderer.xr.isPresenting ? rig.matrixWorld : camera.matrixWorld); if (renderer.xr.isPresenting) headM.multiply(headL); head.setFromMatrixPosition(headM); hq.setFromRotationMatrix(headM); fwd.set(0, 0, -1).applyQuaternion(hq); const c = renderer.xr.isPresenting ? toolCtrl() : null;
  if (c) { aim.o.setFromMatrixPosition(c.matrixWorld).add(off[c.src?.handedness === 'left' ? 0 : 1]); q.setFromRotationMatrix(c.matrixWorld); aim.d.set(0, 0, -1).applyQuaternion(q); aim.right.set(1, 0, 0).applyQuaternion(q); }
  else if (S.pc && !mouse.locked && !['play', 'lobby', 'fight'].includes(S.mode)) { rc.setFromCamera(mouse, camera); aim.o.copy(rc.ray.origin); aim.d.copy(rc.ray.direction); }
  else { aim.o.copy(head); aim.d.copy(fwd); aim.right.set(1, 0, 0).applyQuaternion(hq); if (S.pc && S.mode === 'lobby' && !mouse.locked) { rc.setFromCamera(mouse, camera); aim.o.copy(rc.ray.origin); aim.d.copy(rc.ray.direction); } }
  const host = c || pcHand; if (toolRoot.parent !== host) host.add(toolRoot);
}
const seat = () => { const c = toolRoot.parent; if (c === pcHand) toolRoot.position.set(0, 0, 0); else toolRoot.position.copy(off[c.src?.handedness === 'left' ? 0 : 1]).applyQuaternion(q.setFromRotationMatrix(c.matrixWorld).invert()); }; // tools stay in the hand even when a wall is in the way of it
const surf = h => ({ s: { normal: h.normal, name: S.level.world.names[h.job - 1], done: !h.job || !!S.level.world.done[h.job], frac: h.job ? S.level.world.frac(h.job) : 0 }, t: h.distance, p: h.point, job: h.job });
const cast = (o, d, reach) => { const h = S.level.world.ray(o, d, reach); return h ? surf(h) : null; }, castLevel = reach => cast(aim.o, aim.d, reach);

// ---------- painting ----------
// One stroke: [tool, radius mm, from xyz mm, to xyz mm, direction x100]. The same numbers go to everyone in the room.
const N = 11, a3 = V(), b3 = V(), d3 = V(), WRAP = [-.12, -.35, -.4, -.35, -.3]; let batch = [], sendT = 0, edge = null;
function applySplat(d, i, mine) {
  const t = TOOLS[d[i]], w = S.level?.world; if (!t || !w) return 0; a3.set(d[i + 2], d[i + 3], d[i + 4]).multiplyScalar(.001); b3.set(d[i + 5], d[i + 6], d[i + 7]).multiplyScalar(.001); d3.set(d[i + 8], d[i + 9], d[i + 10]).multiplyScalar(.01); const got = w.splat(a3, b3, d[i + 1] * .001, d3, t.fx, WRAP[d[i]]);
  if (got) for (let j = 1; j <= w.names.length; j++) if (!w.done[j] && w.left[j] <= w.total[j] * DONE) complete(j, mine, b3); return got;
}
function stroke(op, r, a, b, dir) { const d = [op, r * 1000, a.x * 1000, a.y * 1000, a.z * 1000, b.x * 1000, b.y * 1000, b.z * 1000, dir.x * 100, dir.y * 100, dir.z * 100].map(Math.round); if (net.active) batch.push(...d); return applySplat(d, 0, true); }
function complete(j, mine, at) {
  const w = S.level.world, T = w.T; if (!w.finish(j, at || head)) return; if (mine) { net.send({ t: 'd', i: j, a: at ? [at.x, at.z].map(v => +v.toFixed(2)) : 0 }); S.combo = performance.now() - S.comboT < 20000 ? S.combo + 1 : 0; S.comboT = performance.now(); buzz(toolCtrl(), 0.9, 140); }
  sfx.shine(S.combo); const p = V(), n = V(); for (let i = 0, t = 0; i < 26 && t < 4000; t++) { const q = Math.random() * T.n | 0; if (T.job[q] !== j) continue; i++; p.set(T.px[q], T.py[q], T.pz[q]).multiplyScalar(.001); n.set(T.nx[q], T.ny[q], T.nz[q]).normalize(); p.addScaledVector(n, .03); if (w.moved) p.applyMatrix4(w.group.matrix); parts.emit(p, n.multiplyScalar(.5), .25, i % 3 ? '#fff' : '#ffe36b', .022, 1.1, -.35, 1); }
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
  rest.copy(h.rest).add(tmp2.set(Math.random() - .5, Math.random() - .5, Math.random() - .5).multiplyScalar(op === 2 ? .07 : .03)); const d = [op, rest.x * RQ, rest.y * RQ, rest.z * RQ].map(Math.round); rest.set(d[1] / RQ, d[2] / RQ, d[3] / RQ); const o = h.ape.wash.splat(op, rest, 1); if (net.active) { if (!wet.has(h.id)) wet.set(h.id, []); wet.get(h.id).push(...d); }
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


const rays = Array.from({ length: 5 }, () => ({ p: V(), on: false })), RD = V(), RO = V(); // the washer's fan, one ray per nozzle hole
function tool(dt) {
  const T = TOOLS[S.tool], m = models[S.tool], hit = castApe(castLevel(T.reach), T), on = inp.use; hitS = hit?.s || null; let speed = 0, got = 0; useInfo = null; seat();
  if (S.pc) { toolRoot.parent.updateWorldMatrix(true, false); tmp.copy(aim.o).addScaledVector(aim.d, hit ? Math.max(0.9, hit.t) : 4); toolRoot.parent.getWorldPosition(tmp2); toolRoot.parent.getWorldQuaternion(q); nm.lookAt(tmp2, tmp, hy.set(0, 1, 0)); toolRoot.quaternion.setFromRotationMatrix(nm).premultiply(q.invert()); }
  else { toolRoot.quaternion.identity(); if (on && T.kind === 'jet') toolRoot.position.add(tmp.set((Math.random() - 0.5) * 0.0016, (Math.random() - 0.5) * 0.0016, 0.004)); }
  toolRoot.updateWorldMatrix(true, true); tipW.set(...T.tip).applyMatrix4(toolRoot.matrixWorld);
  let A = null, B = null; // the working edge on the surface
  if (hit) { hx.copy(aim.right).addScaledVector(hit.s.normal, -aim.right.dot(hit.s.normal)); if (hx.lengthSq() < .01) hx.set(0, 1, 0).cross(hit.s.normal); hx.normalize(); const half = T.id === 'washer' ? Math.min(.34, .05 + hit.t * .07) : T.id === 'scraper' ? .165 : 0; A = hit.p.clone().addScaledVector(hx, -half); B = hit.p.clone().addScaledVector(hx, half); }
  if (T.kind === 'pad') { if (hit) { hy.crossVectors(hit.s.normal, hx); nm.makeBasis(hx, hy, hit.s.normal); pq.setFromRotationMatrix(nm); toolRoot.getWorldQuaternion(iq).invert(); const lift = on ? 0.002 : 0.05; tmp.copy(hit.p).addScaledVector(hit.s.normal, lift); toolRoot.worldToLocal(tmp); setHead(m, tmp, pq.premultiply(iq)); } else restHead(m); }
  if (on) {
    if (A && edge && edge.tool === S.tool) speed = Math.max(A.distanceTo(edge.a), B.distanceTo(edge.b)) / dt; S.acc = Math.min(S.acc + dt, TICK * 4);
    while (S.acc >= TICK) {
      S.acc -= TICK; if (hit?.ape) { got += lather(hit, S.tool, dt); edge = { a: A.clone(), b: B.clone(), tool: S.tool }; for (const r of rays) r.on = false; continue; }
      if (T.id === 'washer') rays.forEach((r, i) => { // every ray finds its own surface, so the stream bends round corners instead of stopping at them
        const k = i / 2 - 1; RD.copy(aim.d).addScaledVector(aim.right, k * .075).normalize(); RO.copy(aim.o).addScaledVector(aim.right, k * .03); const h = cast(RO, RD, T.reach); if (!h) { r.on = false; return; } const from = r.on && r.tool === S.tool && r.p.distanceTo(h.p) < .9 ? r.p : h.p; got += stroke(0, .052 + h.t * .014, from, h.p, RD); r.p.copy(h.p); r.on = true; r.tool = S.tool; });
      else if (T.id === 'foam') { for (let i = 0; i < 4; i++) { const a = Math.random() * 6.283, k = Math.sqrt(Math.random()) * .085; hy.crossVectors(aim.d, aim.right); RD.copy(aim.d).addScaledVector(aim.right, Math.cos(a) * k).addScaledVector(hy, Math.sin(a) * k).normalize(); const h = cast(aim.o, RD, T.reach); if (h) got += stroke(2, .085 + Math.random() * .06 + h.t * .012, h.p, h.p, RD); } stats.foam++; }
      else if (A) { // pads and the vacuum: a stripe from where they were to where they are, held against the surface
        const jump = edge && edge.tool === S.tool ? Math.max(A.distanceTo(edge.a), B.distanceTo(edge.b)) : 0, wide = T.id === 'scraper', n = wide && jump > .004 && jump < 1.1 ? Math.min(14, Math.ceil(jump / .034)) : 1; RD.copy(hit.s.normal).negate(); if (T.kind === 'suck') RD.addScaledVector(aim.d, .6).normalize();
        if (wide) for (let i = 1; i <= n; i++) { const k = i / n; got += stroke(3, .046, n > 1 ? edge.a.clone().lerp(A, k) : A, n > 1 ? edge.b.clone().lerp(B, k) : B, RD); } else got += stroke(S.tool, T.fx.radius, jump > .004 && jump < 1.1 ? edge.a : A, A, RD); }
      edge = A ? { a: A.clone(), b: B.clone(), tool: S.tool } : null;
    }
    if (T.kind === 'pad') { if (A && lastA && speed > .3) { tmp2.copy(A).sub(lastA); if (tmp2.dot(dirA) < -1e-5 && now2() - turnT > 90) { turnT = now2(); turnStroke(T.id, speed / 2); } if (tmp2.lengthSq() > 4e-6) dirA.copy(tmp2); } lastA = A ? (lastA || V()).copy(A) : null; }
    stats.removed[T.id] += got; S.score += got; if (T.kind === 'suck') suck(dt); effects(T, hit, A, B, got, speed, dt);
    const contact = !!hit, k = T.kind === 'pad' ? (contact ? Math.min(1, speed / 1.2) : 0) : 1; voice(T.id, k, T.kind === 'pad' ? speed / 2.2 : contact ? (got ? 1 : 0.5) : 0);
    buzz(toolCtrl(), T.kind === 'pad' ? (contact ? 0.12 + Math.min(0.5, speed * 0.22) + (got ? 0.12 : 0) : 0) : 0.2 + (got ? 0.22 : 0), 26);
    if (A || T.kind === 'jet') useInfo = { a: A || aim.o.clone().addScaledVector(aim.d, 3), b: B || aim.o.clone().addScaledVector(aim.d, 3) };
  } else { edge = null; for (const r of rays) r.on = false; S.acc = TICK; voice(null, 0); }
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
let menuRoute = 'depot', scanMsg = '';
const menu = new Clipboard(drawSheet); scene.add(menu.root);
const DEPTH = { depot: 0, scan: 1, pause: 4, pause2: 5, results: 5 };
const go = r => { const b = DEPTH[r] < DEPTH[menuRoute]; menuRoute = r; menu.turn(b); };
const jobNo = () => net.code || String(1000 + S.seed % 9000), mapName = () => MAPS[S.mapId]?.name || ({ lobby: 'The lobby', crew: 'Cleaning', ring: 'PvP' }[S.mapId] || ARENAS[S.mapId]?.name || 'My room');
const jobs = () => { const w = S.level.world; return w.names.map((name, k) => ({ name, j: k + 1, done: w.done[k + 1], frac: w.frac(k + 1) })).filter(j => w.total[j.j] > 500); };
const inkOn = new Map(); let inkT = 0, stampT = -1; // which ticks are already on the paper, and the ones being drawn now
function letterhead(p, no) { p.text('GRIMPS', 66, 190, 76, 900, C.ink, 'left', -3.5); if (no) { const s = jobNo(); p.text(s, 954, 190, s.length > 6 ? 44 : 58, 700, C.red, 'right', 3); p.g.font = print(s.length > 6 ? 44 : 58, 700); p.text(net.code ? 'Room' : 'Job', 954 - p.g.measureText(s).width - 40, 189, 30, 500, C.ink, 'right'); } p.rule(212, 7); }
const cycle = (list, v) => list[(list.indexOf(v) + 1) % list.length], keep = (k, v) => { S[k] = v; store.set(k, v); };
const setHand = v => { keep('hand', v); equip(S.tool, true); };
function options(p, y) {
  if (S.pc) { [['E', 'swap tools'], ['F', 'show me what I missed'], ['X', 'job sheet'], ['WASD', 'move, Space to jump']].forEach(([k, t], i) => { p.text(k, 76 + (i % 2) * 380, y + ((i / 2) | 0) * 60, 34, 800); p.text(t, (i === 3 ? 192 : 122) + (i % 2) * 380, y + ((i / 2) | 0) * 60, 34, 500); }); return y + 150; }
  const set = (id, fn) => v => { fn(v); p.inked = { id, k: 0 }; p.dirty = true; }; y = p.choice('hand', y, 'Tool goes in my', [['left', 'Left'], ['right', 'Right']], S.hand, set('hand', setHand)); y = p.choice('turn', y, 'Turning', [['snap', 'Clicks'], ['smooth', 'Smooth']], S.turn, set('turn', v => keep('turn', v))); return p.choice('stick', y, 'Left stick walks', [[0, 'No'], [1, 'Yes']], +!!S.stick, set('stick', v => keep('stick', v)));
}
function people(p, y) { // everyone in the room, with a way to keep them
  let x = 72; const tot = S.score + [...S.players.values()].reduce((a, q) => a + (q.score || 0), 0) || 1, all = [[net.id, S.score, me?.wash], ...[...S.players.values()].map(q => [q.id, q.score || 0, q.ape.wash])], w = all.length > 4 ? 150 : 226;
  for (const [id, sc, ws] of all) { const Q = S.players.get(id), mid = Q?.mid, mate = mid && mates.has(mid), wants = S.asked.has(id); if (Q && !mate) p.spot('c' + id, x - 8, y + 18, w - 8, 66, () => matey(id), { now: 1, off: S.sent.has(id) && !wants }); p.pen(short(id === net.id ? 'You' : nameOf(id), w < 200 ? 8 : 9), x, y + 6, w < 200 ? 40 : 54, { color: PINK[id % 6], rot: 0 }); p.text(inMap() ? `${Math.round(sc / tot * 100)}%, ${ws?.clean ? 'clean' : 'filthy'}` : '', x + 2, y + 42, w < 200 ? 20 : 25, 500); if (Q) p.text(mate ? 'Mate' : wants ? 'Wants to be mates' : S.sent.has(id) ? 'Asked them' : '+ Be mates', x + 2, y + 74, w < 200 ? 20 : 25, mate ? 500 : 800, wants ? C.red : C.ink); if (Q) { p.spot('v' + id, x - 8, y - 42, w - 8, 58, () => { vc.hush(id); menu.dirty = true; sfx.scratch(); }, { now: 1 }); if (vc.shut.has(id)) p.text('Muted', x + 2, y + 104, w < 200 ? 20 : 25, 800, C.red); } x += w; } }
function drawSheet(g, p) {
  const r = menuRoute; if (!S.level && r !== 'scan') return;
  if (r === 'depot') {
    letterhead(p, !!net.code); p.text(mapName() + (inArena() ? ', ' + MODES[S.how].name.toLowerCase() : ''), 68, 306, 66, 800, C.ink, 'left', -2); p.rule(342); g.font = print(36, 500); g.fillStyle = C.ink; let y = wrap(g, inArena() ? (S.fight?.st(net.id).out ? 'You’re out. Watch, or throw the barrels up here at whoever is left.' : { last: 'Grip grabs a barrel, let go to throw it. Fall off and you’re out.', knock: 'Send people off the edge. Falling only costs you time.', tick: 'If the barrel is on your back, touch someone before it blows.', tide: 'The soap comes up. Stay above it, and don’t let anyone else.' }[S.how]) : S.mapId === 'ring' ? 'Slap a map and a way to play. Whatever gets the most votes wins. On your own you get three bots.' : S.mapId === 'crew' ? 'Slap the place you want to clean. Most votes wins.' : net.code ? 'Anyone who types the same room code turns up here. Climb into a pod on the left and you all go.' : 'Type a code on the computer to play with people. The games are through the red door on the left.', 72, 410, 880, 50) + 20; p.rule(y); y += 70; if (S.players.size) { people(p, y); y += 130; p.rule(y - 26); }
    y = options(p, y + 40); if (S.note) p.pen(S.note, 72, 1290, 52, { rot: -.012 }); S.mapId === 'lobby' ? (p.spot('exit', 60, 1324, 250, 74, exit), p.text('Clock off', 76, 1373, 36, 700)) : (p.spot('exit', 60, 1324, 400, 74, () => toDepot(0)), p.text('‹ ' + (inArena() ? 'Leave this one' : 'Back to the lobby'), 76, 1373, 36, 700)); p.text('X puts this away', 954, 1371, 29, 500, C.soft, 'right');
  } else if (r === 'pause') {
    letterhead(p, 1); if (net.active) p.text('Mates get in with this', 954, 256, 28, 500, C.soft, 'right'); p.text(mapName(), 68, 306, 66, 800, C.ink, 'left', -2); p.text('On site ' + clock(S.time), 70, 358, 32, 500); p.pen(pct() + '%', 950, 366, 142, { align: 'right', rot: -.05 }); p.rule(386);
    const L = jobs(), trash = S.level.debris, bin = trash.filter(d => d.state).length, h = Math.min(78, (S.players.size ? 640 : 750) / (L.length + 1)); let y = 386, now = 0; L.concat({ name: 'Litter', trash: 1, done: bin === trash.length }).forEach(j => {
      const id = 'j' + j.name, full = j.done; p.spot(id, 70, y + 3, 884, h - 4, () => { if (!full) { S.only = j.trash ? null : j.name; S.vision = 6; stats.visions++; } resume(); }); g.strokeStyle = C.ink; g.lineWidth = 3.5; g.strokeRect(76, y + h / 2 - 17, 34, 34); p.text(j.name, 134, y + h / 2 + 13, 37, 600);
      if (j.trash) p.pen(bin + ' of ' + trash.length, 946, y + h / 2 + 18, 56, { align: 'right' }); else if (!full) { const k = 1 - Math.max(0, j.frac - DONE) / (1 - DONE); if (k > .02) scribble(g, 560, y + h / 2 - 15, 380 * k, 28, 1, j.name.length * 5, 6); g.strokeStyle = C.ink; g.lineWidth = 2; g.strokeRect(556, y + h / 2 - 19, 392, 38); }
      if (full) { let k = inkOn.get(j.name); if (k === undefined) { k = 0; inkOn.set(j.name, 0); } if (k < 1) now++; tick(g, 78, y + h / 2 - 20, 42, k, j.name.length * 7); } y += h; p.rule(y, 1.5); });
    p.inking = now > 0; y += 46; if (S.players.size) people(p, y);
    TOOLS.forEach((t, i) => { const x = 66 + i * 180, ty = 1186, k = PRINTS[i]; p.spot('t' + i, x, ty - 14, 172, 142, () => { equipAs(i); }, { off: i === S.tool }); g.drawImage(k, x + 16, ty - 24, 140, 140); p.text(['Washer', 'Sponge', 'Foam', 'Squeegee', 'Vacuum'][i], x + 86, ty + 118, 26, 600, C.ink, 'center'); if (i === S.tool) loop(g, x - 2, ty - 22, 176, 158, 1, 31, 6); });
    if (S.note) p.pen(S.note, 72, 1382, 52, { rot: -.012 }); p.spot('over', 748, 1330, 216, 70, () => go('pause2')); p.text('Turn over ›', 954, 1376, 36, 700, C.ink, 'right');
  } else if (r === 'pause2') {
    const guest = net.role === 'guest'; letterhead(p, 1); p.text('Office use', 70, 306, 40, 500); p.rule(342); let y = 342; y = p.row('res', y, 140, 'Back to work', '', resume, { px: 60 }); y = p.row('skip', y, 140, tut.on ? 'Stop showing me the ropes' : 'Show me the ropes again', '', () => { tut.on ? tut.stop() : (stats = freshStats(), stats.tool = TOOLS[S.tool].id, tut.start(stats, S.mapId !== 'room')); resume(); }, { px: 52 });
    y = p.row('again', y, 140, 'Start this one over', guest ? 'Only whoever opened the room can do that' : '', restart, { px: 52, off: guest }); y = p.row('quit', y, 140, S.mapId === 'room' ? 'Back to the lobby' : 'Back to pick another', net.active ? (guest ? 'You leave the room, the others carry on' : 'Takes everyone with you') : 'Nothing gets saved', toDepot, { px: 52 }); options(p, y + (S.pc ? 110 : 90)); p.spot('back', 60, 1324, 330, 74, () => go('pause')); p.text('‹', 76, 1376, 56, 500); p.text('Other side', 112, 1373, 36, 700);
  } else if (r === 'results') {
    const R = S.results; letterhead(p, 1); p.text(mapName(), 68, 306, 66, 800, C.ink, 'left', -2); if (R.tips === null) p.pen('tip comes later', 950, 312, 60, { align: 'right', rot: -.02 }); else if (R.tips > 0) p.pen('+' + R.tips + ' tips', 950, 316, 92, { align: 'right', rot: -.03, color: C.red }); p.rule(342); let y = 342; for (const [a, b, n] of [['Time on site', clock(R.time)], ['Your best', clock(R.best), R.record ? 'new one' : ''], ['Litter binned', String(R.litter)]]) { p.text(a, 76, y + 62, 38, 500); p.pen(b, 948, y + 72, 92, { align: 'right' }); if (n) p.pen(n, 640, y + 68, 58, { color: C.red, align: 'right' }); y += 92; p.rule(y, 1.5); }
    if (R.shares.length > 1) { const tot = R.shares.reduce((a, q) => a + q.v, 0) || 1; let x = 76; R.shares.forEach(q => { p.pen(`${q.n} ${Math.round(q.v / tot * 100)}%`, x, y + 70, R.shares.length > 4 ? 42 : 60, { color: q.c }); x += R.shares.length > 4 ? 150 : 226; }); } else p.text('Every last bit. Go and have a look.', 76, y + 62, 36, 500);
    if (stampT >= 0) { const k = Math.min(1, stampT / .11), z = 1 + (1 - k) * 1.1; g.save(); g.translate(560, 880); g.rotate(-.115); g.scale(z * .98, z * .98); g.globalAlpha = .25 + .68 * k; g.globalCompositeOperation = 'multiply'; g.drawImage(stamp(), -410, -165); g.restore(); }
    const guest = net.role === 'guest'; y = 1062; p.rule(y); y = p.row('home', y, 118, S.mapId === 'room' ? 'Back to the lobby' : 'Pick another one', '', () => toDepot(1), { px: 50 }); y = p.row('look', y, 118, 'Walk round and admire it', '', resume, { px: 50 }); p.row('again', y, 104, 'Mess it up again', '', restart, { px: 50, off: guest });
  } else { // my room
    letterhead(p); p.text('Your room', 68, 306, 66, 800, C.ink, 'left', -2); g.font = '64px Pen'; g.fillStyle = C.pen; wrap(g, scanMsg, 74, 400, 880, 64);
    if (S.scanStep === 'ask') { p.rule(640); let y = p.row('draw', 640, 190, 'Draw it', 'Point at each corner of your floor. Works right now', startDrawing, { px: 72 }); if (S.canScan) { y = p.row('scan', y, 170, 'Use the headset’s scan', 'Knows your furniture too', scanRoom, { px: 60 }); y = p.row('cap', y, 150, 'Scan it again first', 'About a minute', captureRoom, { px: 52 }); } else p.row('next', y, 170, 'Use the headset’s scan', S.asked1 ? 'Sorted. Close Grimps, open it again and say yes' : 'It has to ask you, and it can only do that while opening', () => { try { localStorage.setItem('spotless.askscan', '1'); } catch {} S.asked1 = true; menu.dirty = true; sfx.stamp(); }, { px: 60, off: S.asked1, done: S.asked1 }); }
    p.spot('cancel', 60, 1324, 330, 74, () => toDepot()); p.text('‹', 76, 1376, 56, 500); p.text('Forget it', 112, 1373, 36, 700);
  }
}
function equipAs(i) { resume(); equip(i); }
// being mates takes two: one asks, the other says yes
function matey(id) { const q = S.players.get(id); if (!q) return; if (S.asked.has(id)) { mates.add(S.asked.get(id), q.name); q.mid = S.asked.get(id); S.asked.delete(id); net.send({ t: 'mate', to: id, yes: 1, no: mates.me.id }); say(`You and ${nameOf(id)} are mates now`); sfx.join(); } else { S.sent.add(id); net.send({ t: 'mate', to: id, no: mates.me.id }); } menu.dirty = true; }
const pct = () => S.level ? Math.min(100, Math.floor(S.level.progress() * 100)) : 0, clock = t => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
// where the clipboard lives: the free hand, or held up to the camera on a computer
const HOLD = V(-.1, -.15, -.045), boardM = new THREE.Matrix4(), BQ = new THREE.Quaternion();
function holdBoard() {
  const o = renderer.xr.isPresenting ? offCtrl() : null, side = S.hand === 'left' ? -1 : 1, host = S.pc || !renderer.xr.isPresenting ? camera : o || scene; if (menu.root.parent !== host) { host.add(menu.root); if (host === scene) { const f = fwd.clone().setY(0).normalize(); menu.root.position.copy(head).addScaledVector(f, .42).setY(head.y - .12); menu.root.lookAt(head); } }
  if (host === camera) { menu.root.scale.setScalar(1); menu.root.position.set(0, -.012, -.31); menu.root.rotation.set(-.07, 0, .012); } else if (host === o) { menu.root.scale.setScalar(1.18); menu.root.position.set(.1 * side, .142, -.06); menu.root.rotation.set(-.72, .1 * side, -.03 * side); } HOLD.x = -.1 * side;
}
function openMenu(r) { menuRoute = r; updateAim(); holdBoard(); menu.show(); showTool(false); pen.visible = renderer.xr.isPresenting; voice(null, 0); jet.hide(); wheel.close(); tut.panel.mesh.visible = false; if (r === 'pause') inkT = -.25; if (r === 'results') { stampT = -1; S.stampIn = .75; menu.render(); } if (S.pc) unlock(); $('cross').hidden = true; }
const closeMenu = () => { menu.show(false); dot.visible = pen.visible = false; };
function pause() { if (S.mode === 'play') { S.mode = 'pause'; openMenu('pause'); } else if (S.mode === 'lobby' || S.mode === 'fight') { S.was = S.mode; S.mode = 'sheet'; openMenu('depot'); } }
function resume() { S.mode = S.mode === 'sheet' ? S.was || 'lobby' : 'play'; closeMenu(); showTool(S.mode === 'play'); inp.use = true; S.block = true; if (tut.on) tut.panel.mesh.visible = true; if (S.pc) { if (!params.has('test')) lock(); $('cross').hidden = false; } }
// ticks appear one after another when you look at the sheet, each with a scratch of the pen
function paperwork(dt) {
  menu.update(dt); if (!menu.open) return;
  if (menuRoute === 'pause' && menu.inking) { inkT += dt; if (inkT > 0) { for (const [n, k] of inkOn) if (k < 1) { if (!k) { sfx.scratch(); buzz(offCtrl(), .3, 30); } const v = Math.min(1, k + dt * 7); inkOn.set(n, v); if (v >= 1) inkT = -.06; menu.dirty = true; break; } } }
  if (menuRoute === 'results' && S.stampIn > 0) { S.stampIn -= dt; if (S.stampIn <= 0) stampT = 0; } else if (menuRoute === 'results' && stampT >= 0 && stampT < .11) { stampT += dt; menu.dirty = true; if (stampT >= .11) { sfx.stamp(); menu.jolt = 1; buzz(offCtrl(), 1, 120); buzz(toolCtrl(), 1, 90); } }
  if (menuRoute === 'pause' || menuRoute === 'depot') { S.sheetT = (S.sheetT || 0) + dt; if (S.sheetT > 1) { S.sheetT = 0; menu.dirty = true; } }
}

// ---------- going places ----------
const newSeed = () => (Math.random() * 1e9) | 0, NOTES = { lobby: '', crew: '', ring: 'gloves on', roof: 'don’t look down', bath: 'can you swim', pool: 'mind the slime', garage: 'poor van', diner: 'kitchen’s closed', room: 'no judgement' }; let hands0 = null;
// Everything that moves you somewhere comes through here: up goes the dirty window, the old place goes, the new one loads, down it comes.
async function load(id, seed, specs) {
  S.busy = true; S.mode = 'loading'; closeMenu(); showTool(false); voice(null, 0); jet.hide(); wheel.close(); tut.panel.mesh.visible = false; $('cross').hidden = true; const token = S.token = {}; if (!loader.busy) loader.show(id === 'room' ? 'Your room' : id === 'lobby' ? 'Grimps' : id === 'crew' ? 'Cleaning' : id === 'ring' ? 'PvP' : (MAPS[id] || ARENAS[id]).name, NOTES[id]); loader.set(.2); await new Promise(r => setTimeout(r, 40)); clearLevel(); S.token = token;
  let L; try { L = await makeLevel(renderer, id, seed, specs, k => loader.set(.2 + .6 * k)); } catch (e) { S.busy = false; BOOT.log('load ' + id + ': ' + e.message); if (id !== 'lobby') { S.note = 'That place wouldn’t load'; await load('lobby', 1); arrive(); } else throw e; return false; } if (S.token !== token) { L.dispose(); return false; }
  Object.assign(S, { mapId: id, seed, level: L, time: 0, score: 0, combo: 0, results: null, only: null, vision: 0}); S.note = S.note || ''; batch = []; stats = freshStats(); inkOn.clear(); scene.add(L.group); space(id); light(); back.visible = id !== 'room'; { const sk = L.info.sky === 'dusk' ? dusk() : null; if (back.material.map !== sk) { back.material.map = sk; back.material.needsUpdate = true; } back.material.color.set(sk ? '#fff' : L.info.bg || '#777'); } if (L.info.screen) S.depot = new Depot(L.world, depotApi); if (L.info.pods) S.hub = new Hub(L.world, id, hubApi); if (L.info.pads) { S.fight = new Fight(L, ringApi, ARENAS[id] ? S.how : null); if (ARENAS[id] && !S.players.size && net.role !== 'guest') S.fight.fill(3); } S.votes.clear(); S.count = null; S.going = null; if (id === 'lobby') { S.ward = new Wardrobe(L.world, { look: myLook, color: () => colorOf(myRgb()), wear: (s, n) => { S.on = { ...S.on, [s]: n }; store.set('wear', S.on); } }); S.mirrors = new Mirrors(L.world); } setMe(); for (const p of S.players.values()) muddy(p.ape); wet.clear(); S.busy = false; return true;
}
const light = () => { hemi.color.copy(env.uSky.value); hemi.groundColor.copy(env.uGround.value); hemi.intensity = 2.1; sun.color.copy(env.uSunC.value); sun.intensity = 2; sun.position.copy(env.uSun.value).multiplyScalar(5); if (env.uLampC.value.r > .1) sun.color.lerp(env.uLampC.value, .35); };
const muddy = ape => { ape.dirty(S.seed); if (!inMap()) ape.wash.polish(); };
function clearLevel() { S.cast = null; S.depot?.dispose(); S.hub?.dispose(); S.fight?.dispose(); S.hub = S.fight = null; S.ward?.dispose(); S.mirrors?.dispose(); S.depot = S.ward = S.mirrors = null; S.level?.dispose(); S.level = null; S.token = null; back.visible = false; for (const o of occ.values()) o.removeFromParent(); occ.clear(); S.draw = null; drawG.visible = false; }
const SPOTS = [[0, 0], [-.7, .15], [.7, .15], [-.35, .75], [.35, .75], [0, 1.3]], PC_EYE = .95;
function stand(at) { // put you on the spot, facing in, wherever you happen to be in your real room
  rig.position.set(0, 0, 0); rig.rotation.y = 0; if (S.mapId === 'room') { rig.updateMatrixWorld(true); return; } const A = S.fight?.arena, sp = at || (A ? S.fight.st(net.id).out ? S.fight.stand() : S.fight.spawns[net.id % 6] : S.level.spawn), o = at || A ? [0, 0] : SPOTS[net.id % 6], face = A ? Math.atan2(sp.x, sp.z) : 0; body.drop = S.pc ? PC_EYE : DROP; mouse.yaw = face; mouse.pitch = -.12;
  if (renderer.xr.isPresenting) { tmp.setFromMatrixPosition(headL); hq.setFromRotationMatrix(headL); fwd.set(0, 0, -1).applyQuaternion(hq); rig.rotation.y = Math.atan2(fwd.x, -fwd.z) + face; tmp.applyAxisAngle(UPV, rig.rotation.y); rig.position.set(sp.x + o[0] - tmp.x, sp.y + DROP + .02 - tmp.y, sp.z + o[1] - tmp.z); } else { rig.position.set(sp.x + o[0], sp.y, sp.z + o[1]); camera.position.set(0, PC_EYE + .02, 0); }
  rig.updateMatrixWorld(true); updateAim(); body.S = null; settle(); }
const settle = () => { S.space = new Space(S.level.world.bvh); body.reset(S.space, rig, head); };
function arrive() { // the window goes down
  stand(); equip(0, true); const lobby = inHub() || inArena(); S.mode = inArena() ? 'fight' : lobby ? 'lobby' : 'play'; showTool(!lobby); S.block = true; inp.use = true; if (S.pc) { $('cross').hidden = false; if (!params.has('test')) lock(); } loader.done().then(() => { stand(); loader.hide(); if (S.fight?.arena && net.role === 'guest') { net.send({ t: 'rdy', to: 0 }); if (S.early) { S.early = false; S.fight.on({ t: 'go' }); S.fight.count = .3; } } if (!lobby && !store.get('tut', 0)) tut.start(stats, S.mapId !== 'room'); }); }
// a pod: on your own, or with your friends in a private room. In a public room you leave the strangers behind
function travel(to) {
  if (S.busy || S.joining) return; if (to === 'room') return roomPage(); if (net.active && net.isPublic) { leaveRoom(true); return startMap(to); } if (net.role === 'guest') return net.send({ t: 'pick', map: to, to: 0 }); if (!S.players.size) return startMap(to);
  if (S.going) return; S.going = { to, t: 2.6 }; net.send({ t: 'say', x: 'Everyone’s off to ' + WHERE[to] }); say('Everyone’s off to ' + WHERE[to]); }
async function startMap(id, seed = newSeed()) { if (ARENAS[id]) S.how = MODES[S.how] ? S.how : 'last'; net.send({ t: 'load', map: id, seed, how: S.how }); if (await load(id, seed)) arrive(); }
// ---------- voting. Whoever runs the room counts ----------
function vote(kind, i, id = net.id) { const v = S.votes.get(id) || [null, null]; v[kind] = i; S.votes.set(id, v); if (id === net.id) net.send({ t: 'vote', k: kind, i }); }
function counting(dt) {
  if (S.going) { const a = Math.ceil(S.going.t); S.going.t -= dt; if (Math.ceil(S.going.t) !== a) sfx.step(); if (S.going.t <= 0) { const to = S.going.to; S.going = null; startMap(to); } return; }
  if (!S.hub || !S.hub.boards.length || S.busy) return; const pvp = S.mapId === 'ring', n = 1 + S.players.size, full = [...S.votes.values()].filter(v => v[0] !== null && (!pvp || v[1] !== null)).length; if (S.count !== null) { const a = Math.ceil(S.count); S.count -= dt; if (Math.ceil(S.count) !== a && S.count > 0 && S.count < 5) sfx.step(); }
  if (net.role === 'guest') return; if (!S.votes.size) { S.count = null; return; } const top = full >= n ? 3 : n < 2 ? (pvp ? 6 : 3) : 14; if (S.count === null || S.count > top + .2) { S.count = Math.min(S.count ?? 99, top); net.send({ t: 'vt', s: S.count }); }
  if (S.count <= 0) { S.count = null; const w = decide(S.votes, 0, PLACES[S.mapId].length); let id = PLACES[S.mapId][w]; if (id === 'any') id = Object.keys(ARENAS)[Math.random() * Object.keys(ARENAS).length | 0]; if (pvp) S.how = HOWS[decide(S.votes, 1, HOWS.length)]; startMap(id); } }
const hubApi = { face, votes: S.votes, get id() { return net.id; }, color: id => id === net.id ? colorOf(myRgb()) : S.players.get(id)?.ape.color || '#888', vote: (k, i) => vote(k, i), left: () => S.count ?? null, last: () => S.mapId === 'ring' ? S.last : null, count: () => 1 + S.players.size, travel, spark: p => parts.emit(p, vel.set(0, 1.6, 0), .2, '#fff', .02, 1.1, .2, .8) };
async function restart() { if (S.mapId === 'room') { if (await load('room', newSeed(), S.specs)) arrive(); } else if (net.role !== 'guest') startMap(S.mapId); }
// out of whatever this is: a map goes back to where you voted for it, a waiting room goes back to the lobby
async function toDepot(done) { const to = hubOf(S.mapId); if (net.role === 'guest') { if (done === 1) return net.send({ t: 'pick', map: to, to: 0 }), resume(); leaveRoom(true); } tut.on = false; startMap(to); }
const shares = () => [{ id: net.id, n: 'You', v: S.score, c: PINK[net.id % 6] }, ...[...S.players.values()].map(p => ({ id: p.id, n: nameOf(p.id), v: p.score || 0, c: PINK[p.id % 6] }))];
// ---------- barrels: what the fight needs to know about you ----------
const palm = (p, q, i, r) => ({ p: V(0, -.035 - r, -.055).applyQuaternion(q).add(p), q: new THREE.Quaternion().copy(q).multiply(gq.setFromAxisAngle(ZAX, Math.PI / 2)) });
const ringApi = {
  get net() { return net; }, parts, body, get players() { return S.players; }, get head() { return head; }, get pc() { return S.pc; }, me: () => me, name: nameOf, color: () => colorOf(myRgb()), blast: () => S.blast, fwd: () => fwd.clone(), buzz: (i, k, ms) => buzz(byHand(sideOf(i)), k, ms), buzzAll: (k, ms) => { for (const c of ctrls) buzz(c, k, ms); },
  hand: i => S.pc ? null : RAW[i].on && !menu.open ? HV[i] : null, grip: i => (byHand(sideOf(i))?.src?.gamepad?.buttons[1]?.value || 0) > .45, hold: (i, r) => S.pc ? { p: V(.2, -.2, -.5 - r).applyQuaternion(hq).add(head), q: hq.clone() } : RAW[i].on ? palm(HV[i], HQ[i], i, r) : null,
  theirs: (id, h, r) => { const p = S.players.get(id), m = p?.goal; if (!m) return null; if (m.pc) return { p: V(.2, -.2, -.5 - r).applyQuaternion(p.hq).add(p.hp), q: p.hq.clone() }; const main = (m.l ? 0 : 1) === h; return main ? palm(p.th.position, p.th.quaternion, h, r) : m.o ? palm(p.op, p.oq, h, r) : null; },
  fling: v => body.fling(v), tug: v => { body.vel.add(v); body.stun = Math.max(body.stun || 0, .06); }, put: at => { stand(at); }, over: R => { S.last = { ...R, at: performance.now(), tips: 0 }; const L = S.last; bank.earn('pvp', Math.round(R.secs), R.win === net.id).then(n => { L.tips = n || 0; }); setTimeout(() => { if (S.last === L && inArena() && net.role !== 'guest' && !S.busy) startMap('ring'); }, 6500); } };
const watch = new Watch(), WQ = new THREE.Quaternion(), WAT = V(0, .034, .075); scene.add(watch.group);
function wearWatch() { // on the free wrist, while there is a clock to look at
  const F = S.fight, i = S.hand === 'left' && !S.pc ? 1 : 0, on = !!F?.arena && !loader.busy && !menu.open && S.mode === 'fight' && (S.pc || RAW[i].on); watch.group.visible = on; if (!on) return; watch.show(...F.watch()); watch.strap.visible = !S.pc;
  if (S.pc) { watch.group.position.set(-.21, -.15, -.42).applyMatrix4(camera.matrixWorld); watch.group.quaternion.copy(hq).multiply(gq.setFromAxisAngle(XAX, 1.45)); watch.group.scale.setScalar(1.3); } else { watch.group.scale.setScalar(1); WQ.setFromAxisAngle(UPV, i ? -Math.PI / 2 : Math.PI / 2); watch.group.position.copy(WAT).applyQuaternion(HQ[i]).add(HV[i]); watch.group.quaternion.copy(HQ[i]).multiply(WQ); } }
function payday() { const R = S.results; R.tips = 'wait'; bank.earn('job', Math.round(S.time), false).then(n => { R.tips = n; if (menu.open) menu.dirty = true; if (n > 0 && S.results === R) sfx.pop(); }); }
function finishLevel() {
  if (S.results) return;
  const key = 'best.' + S.mapId, old = store.get(key, 0), solo = !net.active, record = solo && (!old || S.time < old); if (record) store.set(key, S.time);
  S.results = { time: S.time, best: record || !old ? S.time : old, record: record && !!old, litter: S.level.debris.length, shares: shares(), tips: 0 };
  if (tut.on) tut.stop(); sfx.finish(); buzz(toolCtrl(), 1, 400); for (let i = 0; i < 140; i++) parts.emit(tmp.copy(head).add(tmp2.set((Math.random() - 0.5) * 3, 1 + Math.random(), (Math.random() - 0.5) * 3)), vel.set(0, 0, 0), 0.7, PCOL[i % 4], 0.028, 3.2, -1.1, 1); S.mode = 'over'; showTool(false); jet.hide(); voice(null, 0); S.overT = 0;
}

// ---------- the depot's computer ----------
const depotApi = {
  get mates() { return mates; }, best: id => { const t = store.get('best.' + id, 0); return t ? clock(t) : ''; }, myRoom: () => roomPage(), at: () => S.mapId, enter: c => joinRoom(c === PUBLIC ? PUBLIC + ({ crew: 'C', ring: 'P' }[S.mapId] || '') : c), leaveRoom: () => leaveRoom(), joinMate,
  status: () => ({ code: net.isPublic ? 'PUBLIC' : net.code, pub: net.isPublic, busy: S.joining, n: 1 + S.players.size, people: [{ id: net.id, name: mates.me.name, color: colorOf(myRgb()) }, ...[...S.players.values()].map(p => ({ id: p.id, name: nameOf(p.id), color: p.ape.color || colorOf(STOCK[p.id % 6]) }))] }),
  rgb: myRgb, color: () => colorOf(myRgb()), setRgb: (i, v) => { S.rgb = [...myRgb()]; S.rgb[i] = v; store.set('rgb', S.rgb); }, get bank() { return bank; }, blast: () => S.blast, setBlast: n => { S.blast = n; store.set('blast', n); }, paint: () => S.paint, setPaint: n => { S.paint = n; store.set('paint', n); },
  options: () => [{ name: 'TURNING', value: S.turn === 'snap' ? 'CLICKS' : 'SMOOTH', next: () => keep('turn', cycle(['snap', 'smooth'], S.turn)) }, { name: 'HAND ANGLE', value: S.tilt ? (S.tilt > 0 ? '+' : '') + S.tilt : 'STRAIGHT', next: () => keep('tilt', cycle([0, 10, 20, 30, -30, -20, -10], S.tilt)) }, { name: 'TOOL HAND', value: S.hand.toUpperCase(), next: () => setHand(cycle(['left', 'right'], S.hand)) }, { name: 'LEFT STICK WALKS', value: S.stick ? 'YES' : 'NO', next: () => keep('stick', S.stick ? 0 : 1) }, { name: 'YOUR MIC', value: vc.blocked ? 'BLOCKED' : vc.asking ? 'ASKING' : vc.live ? 'ON' : 'MUTED', next: mic }, { name: 'OTHERS’ VOICES', value: vc.deaf ? 'OFF' : 'ON', next: () => { vc.deaf = !vc.deaf; store.set('deaf', vc.deaf ? 1 : 0); } }, { name: 'SHOW ME THE ROPES', value: store.get('tut', 0) ? 'NO' : 'YES', next: () => store.set('tut', store.get('tut', 0) ? 0 : 1) }] };

// ---------- my room (passthrough) ----------
const occ = new Map(), NAMES = { floor: 'Floor', wall: 'Wall', ceiling: 'Ceiling', table: 'Table', desk: 'Desk', couch: 'Couch', bed: 'Bed', shelf: 'Shelf', storage: 'Storage', screen: 'Screen', lamp: 'Lamp', plant: 'Plant', door: 'Door', window: 'Window' };
// Starting VR again to get at the scan would close the app, so this never does. Either the headset already said yes, or you draw the room.
function roomPage() {
  if (net.active) leaveRoom(true); const s = renderer.xr.getSession(); if (!s && !S.pc) return; S.canScan = !!s?.enabledFeatures?.includes?.('plane-detection'); if (S.pc) return startRoom(fakeRoom()); if (!S.xrAR) { S.depot?.say('This headset has no see-through view', true); return; }
  clearLevel(); S.votes.clear(); S.mapId = 'room'; rig.position.set(0, 0, 0); rig.rotation.y = 0; S.mode = 'scan'; S.scan = null; S.scanStep = 'ask'; scanMsg = S.canScan ? 'Want the scan your headset already has, or draw it?' : 'That’s your actual room. Tell me where the walls are.'; openMenu('scan');
}
function scanRoom() { S.scanStep = 'look'; S.scan = { t: 0, n: -1, same: 0 }; scanMsg = 'Looking for your walls, floor and furniture…'; menu.dirty = true; }
async function captureRoom() { S.scanStep = 'look'; scanMsg = 'Follow the headset’s room setup, then come back.'; menu.render(); S.scan = { t: -20, n: -1, same: 0 }; try { await renderer.xr.getSession().initiateRoomCapture(); S.scan = { t: 0, n: -1, same: 0 }; } catch { S.scan = null; S.scanStep = 'ask'; scanMsg = 'Room setup wouldn’t open from here. It’s in Quest Settings under Physical Space. Or just draw it.'; menu.render(); } }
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
    const a = S.specs?.[0]; if (a?.plane) { const pose = frame.getPose(a.plane.planeSpace, ref); if (pose) { NZ.fromArray(pose.transform.matrix).multiply(a.local).multiply(a.inv ||= a.matrix.clone().invert()); S.level.world.place(NZ); } } // the whole room moves as one when the headset re-centres
    // furniture meshes hide the grime that is really behind them
    if (frame.detectedMeshes) for (const m of frame.detectedMeshes) { if ((m.semanticLabel || '').includes('global')) continue; let o = occ.get(m); if (!o) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(m.vertices), 3)); g.setIndex(new THREE.BufferAttribute(new Uint32Array(m.indices), 1)); o = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ colorWrite: false, side: 2 })); o.renderOrder = -10; o.matrixAutoUpdate = false; o.frustumCulled = false; scene.add(o); occ.set(m, o); } const pose = frame.getPose(m.meshSpace, ref); if (pose) { o.matrix.fromArray(pose.transform.matrix); o.matrixWorldNeedsUpdate = true; } }
  }
  function fail() { S.scan = null; S.scanStep = 'ask'; scanMsg = 'The headset has no scan of this room yet. Draw it, or let the headset scan it.'; menu.render(); }
}
async function startRoom(specs) { S.specs = specs; if (await load('room', newSeed(), specs)) arrive(); }
// drawing it: aim at the floor, one click per corner, back to the first one to finish
const drawG = new THREE.Group(), drawPts = [], ring = new THREE.Mesh(new THREE.RingGeometry(.035, .05, 32).rotateX(-HALF), new THREE.MeshBasicMaterial({ color: '#ffd23e', side: 2, toneMapped: false })), beam = new THREE.Mesh(new THREE.CylinderGeometry(.0016, .0016, 1, 6).rotateX(HALF).translate(0, 0, -.5), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .55, toneMapped: false })), walls = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color: '#ffd23e', transparent: true, opacity: .22, side: 2, depthWrite: false, toneMapped: false })), note = new Page(640, 420, .17, (g, p) => { p.pen(S.draw?.title || '', 44, 118, 88); g.font = print(42, 500); g.fillStyle = C.ink; wrap(g, S.draw?.text || '', 48, 200, 550, 52); p.text(S.draw?.n ? 'Grip: undo' : 'X: forget it', 48, 380, 32, 500, C.soft); }); drawG.add(ring, beam, walls, note.mesh); drawG.visible = false; scene.add(drawG);
function startDrawing() { closeMenu(); S.mode = 'draw'; drawPts.length = 0; drawG.visible = true; note.mesh.visible = true; S.block = true; say2(); }
function say2() { const n = drawPts.length; S.draw = { n, title: n ? n + (n > 1 ? ' corners' : ' corner') : 'Draw your room', text: n < 1 ? 'Point at a corner where the floor meets the walls and pull the trigger.' : n < 3 ? 'Now the next corner. Go round the room in order.' : 'Keep going, or click the first corner again to finish.' }; note.render(); sfx.paper(); }
function drawing() {
  const c = toolCtrl(), o = offCtrl(); if (o) { note.mesh.position.set(0, .14, -.02).applyMatrix4(o.matrixWorld); note.mesh.lookAt(head); } if (pressed('menu')) { drawG.visible = false; return roomPage(); } if (pressed('grip') && drawPts.length) { drawPts.pop(); say2(); }
  const t = aim.d.y < -.03 ? (rig.position.y - aim.o.y) / aim.d.y : 0, ok = c && t > 0 && t < 12; ring.visible = beam.visible = !!ok; const P = [...drawPts]; if (ok) { const p = tmp.copy(aim.o).addScaledVector(aim.d, t).clone(), home = drawPts.length > 2 && p.distanceTo(drawPts[0]) < .22; if (home) p.copy(drawPts[0]); ring.position.copy(p).setY(p.y + .004); ring.scale.setScalar(home ? 2 : 1); beam.position.copy(aim.o); beam.lookAt(p); beam.rotateY(Math.PI); beam.scale.z = aim.o.distanceTo(p); P.push(p);
    if (pressed('use')) { buzz(c, .7, 40); if (home) { drawG.visible = false; const w = Math.max(...drawPts.map(a => a.distanceTo(drawPts[0]))); if (w < .8) { drawPts.length = 0; drawG.visible = true; return say2(); } return startRoom(drawnRoom(drawPts)); } if (!drawPts.length || p.distanceTo(drawPts.at(-1)) > .15) { drawPts.push(p); sfx.stamp(); say2(); } } }
  const v = []; for (let i = 0; i + 1 < P.length; i++) { const a = P[i], b = P[i + 1], h = 2.4; v.push(a.x, a.y, a.z, b.x, b.y, b.z, b.x, b.y + h, b.z, a.x, a.y, a.z, b.x, b.y + h, b.z, a.x, a.y + h, a.z); } walls.geometry.setAttribute('position', new THREE.Float32BufferAttribute(v.length ? v : [0, 0, 0], 3)); walls.geometry.computeBoundingSphere(); walls.frustumCulled = false;
}

// ---------- rooms ----------
const pending = [], bytes = b => b instanceof ArrayBuffer ? new Uint8Array(b) : new Uint8Array(b.buffer, b.byteOffset, b.byteLength); let syncing = null;
const mates = new Mates({ get active() { return net.active; }, get role() { return net.role; }, get code() { return net.code; } }, () => { if (menu.open) menu.dirty = true; if (S.depot) S.depot.dirty = true; });
const net = new Net({
  joining(id, send, ready) {
    if (S.fight?.bots.length && !S.busy) startMap('ring'); // a real person beats three bots
    if (S.busy || !S.level) return setTimeout(() => net.peers.size && this.joining(id, send, ready), 250); // half way through going somewhere: let them in on the other side
    addPlayer(id); send({ t: 'init', how: S.how, you: id, code: net.code, map: S.mapId, seed: S.seed, time: S.time , ...(S.fight?.save() || {}) }); ready(); for (const [v, w] of S.votes) for (const k of [0, 1]) if (w[k] !== null) net.send({ t: 'vote', k, i: w[k], who: v, to: id }); if (S.count !== null && S.count !== undefined) net.send({ t: 'vt', s: S.count, to: id }); if (S.depot) S.depot.dirty = true;
    // snapshot now, compress in the background. Anything painted meanwhile is queued on their side.
    const L = S.level; if (!L) return; const w = L.world, done = w.names.flatMap((n, k) => w.done[k + 1] ? [k + 1] : []), gone = L.debris.filter(d => d.state).map(d => d.id), pack = w.names.length ? w.pack() : new Uint8Array(1), furs = inMap() ? [[0, me], ...[...S.players.values()].filter(p => p.id !== id).map(p => [p.id, p.ape])].filter(f => f[1]?.wash).map(([i, x]) => [i, x.wash.pack()]) : [];
    Promise.all([deflate(pack), ...furs.map(f => deflate(f[1]))]).then(([z, ...x]) => send({ t: 'state', z, done, gone, furs: x.map((v, i) => [furs[i][0], v]) })); sfx.join(); },
  left(id) { dropPlayer(id); }, msg: onMsg,
  // the headset that was passing things along is gone: everyone asks for the room again and whoever is first runs it
  lost(code, id) { dropPlayers(); syncing = null; if (S.depot) S.depot.dirty = true; if (!S.level) return; say('Hang on, sorting the room out'); setTimeout(() => { if (!net.active) joinRoom(code, true); }, 500 + id * 700); },
});
// ---------- talking ----------
const vc = new Voice(net, camera, { log: m => BOOT.log(m), changed: () => { if (vc.blocked && !S.micTold) { S.micTold = true; say(APP ? 'Mic’s blocked. Get the newest Grimps app, then say yes when it asks' : 'Mic’s blocked. Allow it in the site settings, by the address bar'); } if (S.depot) S.depot.dirty = true; if (menu.open) menu.dirty = true; } }); vc.deaf = !!store.get('deaf', 0);
const bank = new Bank(() => [mates.me.typed ? mates.me.name : null, cleanName(store.get('meta', '')) || null, mates.me.name], () => { mates.called(bank.name); if (S.paint && !bank.own.includes('t' + S.paint)) { S.paint = 0; store.set('paint', 0); } if (S.depot) S.depot.renamed(); }); if (bank.name) mates.called(bank.name);
function mic() { vc.toggle(); buzz(toolCtrl(), .5, 40); } // off when you arrive. Press once for on, again for off
function onMsg(m) {
  if (m.t === 'p') { const p = addPlayer(m.id); if (m.n && m.n !== p.raw) named(p, m.n); p.goal = m; p.score = m.s; if (m.v !== p.v) { p.v = m.v; dress(p.ape, unpackLook(String(m.v))); if (S.depot) S.depot.dirty = true; } return; } if (m.t === 'left') return dropPlayer(m.id);
  if (m.t === 'state') { syncing?.(m); return; } if (m.t === 'load') { guestLoad(m); return; }
  if (m.t === 'say') { say(cleanName(String(m.x).replace('’', ' ')) ? String(m.x).slice(0, 60) : ''); sfx.step(); return; } if (m.t === 'vt') { S.count = +m.s || 0; return; } if (m.t === 'vote') { const who = m.id === 0 && Number.isInteger(m.who) ? m.who : m.id, k = m.k ? 1 : 0; if (S.hub && Number.isInteger(m.i) && m.i >= 0 && m.i < 9) { vote(k, m.i, who === net.id ? 99 : who); S.votes.delete(99); } return; }
  if (m.t === 'pick') { if (net.role !== 'host' || S.busy) return; if (['lobby', 'crew', 'ring'].includes(m.map) && (inHub() || (S.results && m.map === hubOf(S.mapId)))) { if (inHub()) travel(m.map); else startMap(m.map); } return; } if (m.t === 'go' && !S.fight) { S.early = true; return; } if (['rdy', 'go', 'fin', 'bs', 'bg', 'bt', 'bk', 'bx', 'fall', 'hot', 'blow'].includes(m.t)) { if (m.t === 'rdy' && !S.fight?.arena) (S.eager ??= new Set()).add(m.id); if (!S.busy) S.fight?.on(m); return; }
  if (m.t === 'mate') { // asked, or said yes
    const q = S.players.get(m.id); if (!q || !isId(m.no)) return; if (m.yes) { if (!S.sent.has(m.id)) return; } else if (!S.sent.has(m.id)) { if (mates.has(m.no)) { q.mid = m.no; net.send({ t: 'mate', to: m.id, yes: 1, no: mates.me.id }); } else { S.asked.set(m.id, m.no); say(`${nameOf(m.id)} wants to be mates`); } return; } else net.send({ t: 'mate', to: m.id, yes: 1, no: mates.me.id });
    q.mid = m.no; mates.add(m.no, q.name); S.asked.delete(m.id); say(`You and ${nameOf(m.id)} are mates now`); sfx.join(); return; }
  if (syncing || S.busy || !S.level) { pending.push(m); return; } apply(m);
}
function apply(m) {
  if (m.t === 's') { const b = bytes(m.d), d = new Int16Array(b.slice().buffer); for (let i = 0; i + N - 1 < d.length; i += N) applySplat(d, i, false); } else if (m.t === 'd') { if (m.i <= S.level.world.names.length) complete(m.i, false, m.a ? V(m.a[0], 0, m.a[1]) : null); } else if (m.t === 'w') lathered(m); else if (m.t === 'wd') spotlessApe(m.p, false); else if (m.t === 'v') { const d = S.level.debris[m.i]; if (d && !d.state) { const p = S.players.get(m.id); p ? grab(d, p) : (d.state = 2, d.mesh.visible = false); } } }
async function guestLoad(m) { pending.length = 0; S.early = false; if (MODES[m.how]) S.how = m.how; if (await load(m.map, m.seed)) { arrive(); pending.splice(0).forEach(apply); } }
// type a code, get a room. quiet: getting back into the one we were just in
async function joinRoom(code, quiet) {
  if (S.joining) return; S.joining = true; pending.length = 0; const state = new Promise(r => { syncing = r; }), tell = t => { if (S.depot) S.depot.say(t); }; if (!quiet) tell('Hold on');
  try {
    const m = await net.enter(code, tell); setMe(); vc.enter(quiet); vc.sync(); if (!m) { syncing = null; S.joining = false; sfx.join(); tell(''); if (quiet) say('Room’s yours now'); muddyMe(quiet); return; } if (MODES[m.how]) S.how = m.how; if (m.map !== S.mapId || (!['lobby', 'crew', 'ring'].includes(m.map) && m.seed !== S.seed)) { if (!(await load(m.map, m.seed))) throw Object.assign(new Error(''), { quiet: 1 }); } else muddyMe(quiet);
    const st = await Promise.race([state, new Promise((_, n) => setTimeout(() => n(new Error('The room went quiet')), 15000))]), w = S.level.world; S.time = m.time; S.votes.clear(); S.count = null; for (const b of [...(S.fight?.barrels.values() || [])]) S.fight.gone(b); const mf = m.fight; if (w.names.length) { w.unpack(await inflate(bytes(st.z))); st.done.forEach(i => w.clear(i)); st.gone.forEach(i => { const d = S.level.debris[i]; if (d) { d.state = 2; d.mesh.visible = false; } }); S.level.clumps?.snap(); }
    for (const [i, x] of st.furs || []) if (i !== net.id) addPlayer(i).ape.wash?.unpack(await inflate(bytes(x))); syncing = null; S.joining = false; if (S.mode === 'loading') arrive(); if (mf) S.fight?.resume(mf); tell(''); pending.splice(0).forEach(apply); sfx.join();
  } catch (e) { syncing = null; S.joining = false; if (e.quiet && S.mode !== 'loading') { tell(''); return; } net.close(); dropPlayers(); setMe(); if (S.mode === 'loading') { await load('lobby', 1); arrive(); } if (e.message) { if (S.depot) S.depot.say(e.message, true); else say('Lost the others. It’s just you now'); } }
}
const muddyMe = keepIt => { if (!keepIt && me) muddy(me); };
function leaveRoom(quiet) { if (!net.active && !S.joining) return; net.close(); S.votes.clear(); S.count = null; vc.leave(); S.joining = false; syncing = null; dropPlayers(); setMe(); if (me && !inMap()) muddy(me); if (S.depot) S.depot.dirty = true; if (!quiet) sfx.leave(); }
async function joinMate(m) { if (S.joining || !S.depot) return; S.depot.page = 'CODE'; S.depot.say('Finding ' + (m.name || 'them')); S.joining = true; try { const code = await mates.where(m.id); S.joining = false; leaveRoom(true); joinRoom(code); } catch (e) { S.joining = false; S.depot?.say(e.message, true); } }
const tagOf = (p, n) => { p.tag?.removeFromParent(); p.tag?.material.map.dispose(); p.tag?.material.dispose(); p.tag = nametag(n); p.g.add(p.tag); };
function named(p, n) { p.raw = n; const first = !p.name; p.name = cleanName(n) || 'Player ' + (p.id + 1); tagOf(p, p.name); if (p.mid && mates.has(p.mid)) mates.add(p.mid, p.name); if (first && S.level && !S.busy) say(`${p.name} turned up`); if (menu.open) menu.dirty = true; if (S.depot) S.depot.dirty = true; } // names arrive with the first pose
function addPlayer(id) {
  let p = S.players.get(id); if (p) return p; const g = new THREE.Group(), ape = new Ape(id); dress(ape, { rgb: STOCK[id % 6], on: BARE }); const th = new THREE.Group(); g.add(ape.root, th); const ms = TOOLS.map(t => { const m = toolModel(t.id); m.visible = false; th.add(m); return m; }), jt = new Jet(scene); scene.add(g); p = { id, g, ape, th, ms, jt, hp: V(), hq: new THREE.Quaternion(), op: V(), oq: new THREE.Quaternion(), tip: V(), goal: null, score: 0 }; tagOf(p, 'Player ' + (id + 1)); g.visible = false; if (S.level) muddy(ape); S.players.set(id, p); if (S.depot) S.depot.dirty = true; return p; }
function dropPlayer(id) { const p = S.players.get(id); if (!p) return; S.votes.delete(id); S.fight?.left(id); p.g.removeFromParent(); p.jt.mesh.removeFromParent(); S.players.delete(id); S.asked.delete(id); S.sent.delete(id); if (S.depot) S.depot.dirty = true; if (S.level) { say(`${p.name || 'P' + (id + 1)} went home`); sfx.leave(); } }
function dropPlayers() { for (const p of S.players.values()) { p.g.removeFromParent(); p.jt.mesh.removeFromParent(); } S.players.clear(); S.asked.clear(); S.sent.clear(); if (S.depot) S.depot.dirty = true; }
const offPose = () => { const i = S.hand === 'left' ? 1 : 0; return S.pc || !RAW[i].on ? null : [...r3(HV[i]), ...r3(HQ[i])]; }, r3 = v => v.toArray().map(n => Math.round(n * 1000) / 1000); let poseT = 0;
function netFrame(dt) {
  if (net.active && S.level) {
    sendT += dt; if (batch.length && sendT > 0.08) { sendT = 0; net.send({ t: 's', d: new Uint8Array(new Int16Array(batch).buffer) }); batch = []; } if (wet.size && sendT + dt > .06) { for (const [p, d] of wet) net.send({ t: 'w', p, d: new Uint8Array(new Int16Array(d).buffer) }); wet.clear(); } poseT += dt;
    if (poseT > .05) { poseT = 0; const ti = S.hand === 'left' && !S.pc ? 0 : 1, f = +(S.mode === 'play'); if (f || S.pc) { toolRoot.getWorldPosition(tmp); toolRoot.getWorldQuaternion(q); } else { tmp.copy(RAW[ti].on ? HV[ti] : head); q.copy(HQ[ti]); } net.send({ t: 'p', n: mates.me.name, v: packLook(myRgb(), S.on), h: r3(head), hq: r3(hq), k: r3(tmp), kq: r3(q), tool: S.tool, pc: +S.pc, j: S.paint, f, l: +(S.hand === 'left' && !S.pc), o: offPose(), c: me ? me.side.flatMap(a => a.curl.map(v => Math.round(v * 9))).join('') : 0, u: useInfo && f ? [...r3(useInfo.a), ...r3(useInfo.b)] : null, s: Math.round(S.score) }); }
  }
  const k = 1 - Math.exp(-dt * 16); for (const p of S.players.values()) {
    const m = p.goal; if (!m) continue; const f = p.g.visible ? k : 1; p.g.visible = !!S.level && !loader.busy; p.hp.lerp(tmp.fromArray(m.h), f); p.hq.slerp(q.fromArray(m.hq), f); if (m.o) { p.op.lerp(tmp.fromArray(m.o), f); p.oq.slerp(q.fromArray(m.o, 3), f); } p.th.position.lerp(tmp.fromArray(m.k), f); p.th.quaternion.slerp(q.fromArray(m.kq), f); p.ms.forEach((x, i) => { x.visible = !!m.f && i === m.tool; if (x.visible) paintTool(x, +m.j || 0); }); { p.th.updateMatrixWorld(true); const hold = { p: V(), q: new THREE.Quaternion(), fist: !!m.f }; if (m.f) gripOn(m.tool, !!m.l, p.th.matrixWorld, p.th.quaternion, hold.p, hold.q); else { hold.p.copy(p.th.position); hold.q.copy(p.th.quaternion); } const of = m.o ? { p: p.op, q: p.oq } : null, hs = m.l ? [hold, of] : [of, hold]; if (/^\d{10}$/.test(m.c)) hs.forEach((h, i) => { if (h) h.curl = [...m.c.slice(i * 5, i * 5 + 5)].map(v => v / 9); }); p.ape.pose(p.hp, p.hq, hs, dt, !!m.u); p.ape.wash?.update(dt, p.hq, drip); p.tag.position.copy(p.hp); p.tag.position.y += .33; p.ape.root.visible = p.tag.visible = p.hp.distanceToSquared(head) > .1; // standing in someone's head shows you nothing instead of the inside of it
    }
    const T = TOOLS[m.tool] || TOOLS[0]; p.g.updateMatrixWorld(true); p.tip.set(...T.tip).applyMatrix4(p.th.matrixWorld); if (m.u) { const a = tmp.fromArray(m.u), b = tmp2.fromArray(m.u, 3); if (T.kind === 'jet') drawJet(p.jt, T, p.tip, a.clone(), b.clone()); else p.jt.hide(); if (Math.random() < dt * 40) parts.emit(a.clone().lerp(b, Math.random()), vel.set(0, 0.3, 0), 0.5, '#eef8ff', 0.018, 0.4, -4, 0.8); if (T.kind === 'pad') { const mid = a.clone().add(b).multiplyScalar(0.5); p.th.worldToLocal(mid); setHead(p.ms[m.tool], mid, iq.identity()); } } else { p.jt.hide(); if (T.kind === 'pad') restHead(p.ms[m.tool]); }
  }
}

// ---------- moving ----------
let turned = false; const walk = V();
function move(dt) { // free: hands are busy with paperwork, so you just sit there
  if (S.pc) camera.rotation.set(mouse.pitch, mouse.yaw, 0, 'YXZ'); if (!inWorld() || !body.S) return; const free = menu.open || loader.busy;
  if (!free && S.turn === 'smooth') { if (Math.abs(inp.turn) > .2) body.turn(-inp.turn * 130 * dt, rig, head); } else if (Math.abs(inp.turn) > .6) { if (!turned && !free) { turned = true; body.turn(-Math.sign(inp.turn) * 30, rig, head); } } else if (Math.abs(inp.turn) < .3) turned = false; rig.updateMatrixWorld(true); readHands();
  walk.set(0, 0, 0); if (!free && (S.pc || S.stick) && (inp.mx || inp.my)) { const f = fwd.clone().setY(0).normalize(), rt = V(-f.z, 0, f.x); walk.addScaledVector(f, -inp.my).addScaledVector(rt, inp.mx).clampLength(0, 1).multiplyScalar(2.1); }
  if (menu.open && S.perch) { body.pause(head, rig); return; } S.perch = body.grounded || body.hands.some(h => h.touch); const was = body.moved; body.update({ rig, head, dt, walk, jump: inp.jump && !free, hands: [0, 1].map(i => RAW[i].on && !free ? RAW[i] : null) }, (i, v) => { if (v > .35) buzz(byHand(sideOf(i)), .12 + Math.min(.4, v / 8), 18); }); stats.moved += body.moved - was; rig.updateMatrixWorld(true); readHands();
}
// where the hand sits on each tool: pistol grips are held sideways, poles and the vacuum handle from above
const GRIP = { pen: [.012, -.03, .1, -.9], washer: [.036, -.06, .055, -1.45], foam: [.036, -.056, .055, -1.45], sponge: [0, .03, .06, 0], scraper: [0, .03, .06, 0], vacuum: [0, .128, .062, 0] };
function gripOn(tool, left, mat, quat, p, out) { const g = GRIP[tool === 'pen' ? tool : TOOLS[tool].id], s = left ? -1 : 1; p.set(g[0] * s, g[1], g[2]).applyMatrix4(mat); return out.copy(quat).multiply(gq.setFromAxisAngle(ZAX, g[3] * s)); }
// ---------- our own arms ----------
function setMe() { if (me?.id !== net.id) { const w = me?.wash?.pack(); me?.root.removeFromParent(); me = new Ape(net.id, true); scene.add(me.root); me.dirty(S.seed); if (w) me.wash.unpack(w); } if (S.busy || !me.wash) muddy(me); dress(me, myLook()); }
const HX = [V(), V()], HXQ = [0, 1].map(() => new THREE.Quaternion());
function drawMe(dt) {
  if (!me) return; const show = !!S.level && !loader.busy && (['play', 'over', 'lobby', 'fight'].includes(S.mode) || menu.root.visible) || S.mode === 'scan'; me.root.visible = show; if (!show) return; const board = menu.root.visible, hs = [null, null], ti = S.hand === 'left' && !S.pc ? 0 : 1;
  for (const i of [0, 1]) if (RAW[i].on) hs[i] = { p: HV[i], q: HQ[i], curl: fingers(i) };
  const holding = S.mode === 'play' || pen.visible; if (holding && (hs[ti] || S.pc)) { toolRoot.updateWorldMatrix(true, false); toolRoot.getWorldQuaternion(q); gripOn(pen.visible ? 'pen' : S.tool, ti === 0, toolRoot.matrixWorld, q, HX[ti], HXQ[ti]); const f = S.pc ? null : fingers(ti), pull = S.pc ? +inp.use : inp.use || !f ? 1 : (f[0] - .24) / .76; hs[ti] = { p: HX[ti], q: HXQ[ti], curl: [.62 + .38 * Math.max(0, pull), 1, 1, 1, 1] }; }
  if (S.pc) { HX[0].set(-0.34, -0.52, -0.1).applyQuaternion(hq).add(head); HXQ[0].copy(hq); hs[0] = { p: HX[0], q: HXQ[0], fist: false }; if (S.mode === 'lobby' || S.mode === 'fight') { const b = S.fight?.held[1]; hs[1] = b ? { p: HX[1].copy(b.p).add(V(0, -.05, .1).applyQuaternion(hq)), q: HXQ[1].copy(hq), fist: false } : null; } }
  if (board) { menu.tilt.updateWorldMatrix(true, false); boardM.copy(menu.tilt.matrixWorld); BQ.setFromRotationMatrix(boardM); const i = 1 - ti, sd = i ? 1 : -1; HX[i].copy(HOLD).applyMatrix4(boardM); HXQ[i].copy(BQ).multiply(gq.setFromEuler(new THREE.Euler(1.25, 0, -.35 * sd))); hs[i] = { p: HX[i], q: HXQ[i], fist: true }; if (S.pc) hs[ti] = null; }
  dress(me, myLook()); S.hs = hs; me.pose(head, hq, hs, dt); me.wash?.update(dt, hq, drip);
}

// ---------- frame ----------
const timer = { last: 0 }, am = new THREE.Matrix4(), aimM = () => { toolRoot.updateWorldMatrix(true, false); return am.copy(toolRoot.matrixWorld); }, IDLE = [V(.15, 1.05, 2.35), V(-.6, .8, -3)];
// a frame always gets drawn. Without one the headset would sit on its loading screen for good.
// if the headset can't keep up, back off a step at a time: softer edges of view, then simpler surfaces, then a slightly lower resolution from the next launch
// Quality: drop a notch when it struggles, climb back when it copes. How sharp it draws can only change between launches, so that is remembered.
const pace = { n: 0, t: 0, lv: 0, good: 0, up: 0, sharp: store.get('sharp', 2), ok: 0 }, setPace = lv => { pace.lv = lv; renderer.xr.setFoveation([.35, .8, 1][lv]); env.uLow.value = lv > 1 ? 1 : 0; };
function keepPace(dt) { const s = renderer.xr.getSession(); if (!s || loader.busy || !dt || dt > .2) { pace.n = pace.t = 0; return; } pace.n++; pace.t += dt; if (pace.t < 3) return; const fps = pace.n / pace.t, want = s.frameRate || 72; pace.n = pace.t = 0;
  if (fps < want * .88) { pace.good = 0; if (pace.lv < 2) { setPace(pace.lv + 1); BOOT.log(`${fps.toFixed(0)} of ${want} fps, down to ${pace.lv}`); } else if (++pace.bad > 3 && !pace.told) { pace.told = 1; store.set('sharp', Math.max(0, pace.sharp - 1)); } }
  else if (fps > want * .96) { pace.bad = 0; if (++pace.good > 5) { pace.good = 0; if (pace.lv && pace.up < 4) { pace.up++; setPace(pace.lv - 1); } else if (!pace.lv && ++pace.ok === 8 && !pace.told) { pace.told = 1; store.set('sharp', Math.min(3, pace.sharp + 1)); } } } }
let broke = 0; renderer.setAnimationLoop((now, frame) => { try { timer.real = Math.max(0, Math.min(.25, (now - timer.last) / 1000 || .016)); step(Math.max(.001, Math.min(.05, timer.real)), (timer.last = now), frame); } catch (e) { if (broke++ < 5) { BOOT.log('frame: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); console.error(e); } renderer.render(scene, camera); } });
function step(dt, now, frame) {
  env.uTime.value = now / 1000 % 1000; if (!params.has('test')) keepPace(timer.real); readInput(); if (!S.pc && !renderer.xr.isPresenting) { const a = now / 14000; camera.position.copy(IDLE[0]).x += Math.sin(a) * .35; camera.lookAt(tmp.copy(IDLE[1])); acting(now); }
  rig.updateMatrixWorld(true); trackHead(frame); readHands(); updateAim(); if (frame && renderer.xr.isPresenting) roomFrame(frame, renderer.xr.getReferenceSpace(), dt); move(dt); placeHands(); updateAim();
  if (S.block && !inp.use && !mouse.down) S.block = false; if (S.block) inp.use = false; loader.update(timer.real || dt, headM, renderer.xr.isPresenting ? [0, 1].map(i => RAW[i].on ? RAW[i] : null) : []);
  if (menu.open) {
    holdBoard(); const xr = renderer.xr.isPresenting; let h = menu.hit(aim.o, aim.d), near = null; if (xr) { toolRoot.position.set(0, 0, 0); toolRoot.quaternion.identity(); near = menu.poke(tmp.set(0, 0, -.1).applyMatrix4(aimM())); if (near) h = near; } const press = near ? near.press || pressed('use') : xr ? pressed('use') : mouse.click, r = menu.point(h, press); if (r.changed) buzz(toolCtrl(), 0.2, 12); if (r.clicked) buzz(toolCtrl(), 0.55, 40);
    dot.visible = xr && !!h; if (h) { dot.position.copy(h.point); dot.quaternion.setFromRotationMatrix(menu.mesh.matrixWorld); } renderer.domElement.style.cursor = r.over ? 'pointer' : 'default'; if (['pause', 'sheet'].includes(S.mode) && pressed('menu')) resume();
  } else if (loader.busy && S.mode !== 'landing') { /* hands are for wiping the window */ }
  else if (S.mode === 'draw') drawing();
  else if (S.mode === 'lobby') { if (pressed('menu')) pause(); else if (S.pc && mouse.click) { S.typing = !!S.depot?.click(aim.o, aim.d); if (!S.typing && !S.hub?.click(aim.o, aim.d) && !S.ward?.click(aim.o, aim.d)) S.fight?.click(aim.o, aim.d); } }
  else if (S.mode === 'fight') { if (pressed('menu')) pause(); else if (S.pc && mouse.click) S.fight.click(aim.o, aim.d); }
  else if (S.mode === 'play' && S.level) {
    if (!S.results) S.time += dt; if (pressed('menu')) pause(); else {
      if (pressed('grip')) { wheel.open(aim.o.clone().addScaledVector(aim.d, S.pc ? 0.62 : 0.5), head, S.tool); sfx.open(); } if (wheel.group.visible) { inp.use = false; if (wheel.aim(aim.o, aim.d)) { sfx.hover(); buzz(toolCtrl(), 0.4, 18); } if (!inp.grip) { const i = wheel.close(); if (i >= 0) equip(i); } }
      if (pressed('vision')) { S.vision = 4; S.only = null; stats.visions++; sfx.open(); } if (pressed('skip')) { if (tut.on) tut.next(); else equip(S.last); } tool(dt); tut.update(dt);
      if (tut.on) { // a new note shows up in front of you, then goes and sticks to your free hand
        const m = tut.panel.mesh, o = offCtrl(), hold = S.pc || !o ? 1e9 : 5; let sz = 1; if (S.pc) tmp.set(-.3, -.19, -.52).applyMatrix4(camera.matrixWorld); else if (tut.t < hold) { const f = fwd.clone(); f.y = Math.max(-.5, Math.min(.25, f.y)) - .1; tmp.copy(head).addScaledVector(f.normalize(), .55); } else { tmp.set(0, .135, -.01).applyMatrix4(o.matrixWorld); sz = .76; }
        if (tut.fresh || S.pc) { m.position.copy(tmp); if (tut.fresh) m.scale.setScalar(.3); tut.fresh = false; } else if (tut.t >= hold || m.position.distanceTo(tmp) > .12) m.position.lerp(tmp, 1 - Math.exp(-dt * (tut.t >= hold ? 12 : 4))); m.scale.setScalar(m.scale.x + (sz - m.scale.x) * Math.min(1, dt * 10)); m.lookAt(head); m.rotateZ(-.03); m.material.depthTest = tut.t >= hold; m.renderOrder = 30; }
      const L = S.level, w = L.world; if (!S.results && L.progress() > .985) for (let j = 1; j <= w.names.length; j++) if (!w.done[j] && w.frac(j) < .16) complete(j, true); if (!S.results && !L.remaining() && L.debris.every(d => d.state)) finishLevel(); }
  } else if (S.mode === 'over') { S.overT += dt; if (S.overT > 2.6) { payday(); S.mode = 'pause'; openMenu('results'); } }
  counting(dt); if (S.fight && !loader.busy) { if (S.eager) { for (const i of S.eager) S.fight.ready.add(i); S.eager = null; } S.fight.update(dt); }
  if (S.depot && !loader.busy) { const ok = S.mode === 'lobby', hd = [0, 1].map(i => ok && RAW[i].on ? { tip: TIP[i], palm: HV[i] } : null); S.hub?.update(dt, hd, ok ? head : V(99, 0, 99), (i, k, ms) => buzz(byHand(sideOf(i)), k, ms)); S.depot?.update(dt, [0, 1].map(i => ok && RAW[i].on ? { tip: TIP[i], palm: HV[i] } : null), (i, k, ms) => buzz(byHand(sideOf(i)), k, ms)); S.ward?.update(dt, [0, 1].map(i => ok && RAW[i].on ? { tip: TIP[i], palm: HV[i] } : null), head, (i, k, ms) => buzz(byHand(sideOf(i)), k, ms)); } if (S.level) { S.level.clumps?.update(dt, popped); litter(dt); S.level.world.update(dt); }
  if (pressed('mic') && S.mode !== 'landing' && !loader.busy) mic(); S.vision = Math.max(0, S.vision - dt); env.uVision.value = Math.min(1, S.vision * 1.5); env.uOnly.value = S.only && S.level ? S.level.world.names.indexOf(S.only) + 1 : 0; wheel.update(dt); paperwork(dt); drawMe(dt); wearWatch(); netFrame(dt); paintTool(models[S.tool], S.paint); vc.update(dt, S.players, head, hq, loader.busy || menu.open || S.mode === 'landing');
  parts.u.h.value = renderer.xr.isPresenting ? renderer.xr.getBaseLayer?.()?.framebufferHeight || 1760 : renderer.domElement.height; parts.update(dt); mouse.click = false; S.fr = (S.fr || 0) + 1; const mir = !loader.busy && S.mirrors?.pick(head, fwd, pace.lv > 1 ? 3 : 9); if (!S.noRender) { renderer.render(scene, camera); if (mir) reflect(dt); }
}
// you, whole, for the mirror: the one you walk round in has no head, since you're looking out of it
let twin = null;
function reflect(dt) { twin ??= new Ape(0); if (me?.root.visible && S.hs) { dress(twin, myLook()); twin.say = vc.say; twin.pose(head, hq, S.hs, dt); } twin.root.visible = !!me?.root.visible; S.mirrors.render(renderer, camera, [twin.root, S.ward.group, ...[...S.players.values()].filter(p => p.g.visible).map(p => p.g)], scene); }

// ---------- entering and leaving ----------
async function enterXR(given) { // from the website. The app is already in by the time this file has loaded
  initAudio(); $('err').textContent = ''; try { S.pc = false; const s = given || await navigator.xr.requestSession(S.xrAR ? 'immersive-ar' : 'immersive-vr', { optionalFeatures: BOOT.SCAN }); $('landing').hidden = true; loader.show('Grimps', 'go on, wipe it'); await renderer.xr.setSession(s); renderer.xr.setFoveation(.35); if (s.supportedFrameRates?.includes?.(72)) s.updateTargetFrameRate(72).catch(() => {}); await inside(s); } catch (e) { BOOT.log('VR failed: ' + e.name + ' ' + e.message); $('err').textContent = 'VR did not start: ' + e.message; $('landing').hidden = false; given?.end().catch(() => {}); throw e; } }
async function inside(s) { if (s.enabledFeatures?.includes?.('plane-detection')) store.set('scene', 1); S.cast = null; s.addEventListener('end', leave); for (const e of ['selectstart', 'squeezestart']) s.addEventListener(e, () => initAudio()); initAudio(); BOOT.log('in'); if (S.mapId === 'lobby' && S.level) { S.level.group.remove(...S.level.group.children.filter(o => o.userData.extra)); S.busy = true; setMe(); S.busy = false; } else await load('lobby', 1); arrive(); }
function leave() { net.close(); vc.leave(); S.joining = false; dropPlayers(); tut.on = false; closeMenu(); tut.panel.mesh.visible = false; wheel.close(); showTool(false); voice(null, 0); S.pc = false; S.scan = null; drawG.visible = false; S.mode = 'landing'; $('landing').hidden = false; $('cross').hidden = true; rig.position.set(0, 0, 0); rig.rotation.y = 0; size(); backdrop(); }
function exit() { if (renderer.xr.isPresenting) renderer.xr.getSession().end(); else leave(); if (APP) window.close(); }
// behind the front page: the depot, with a couple of the crew in it
async function backdrop() {
  if (!(await load('lobby', 1))) return; S.mode = 'landing'; me.root.visible = false; loader.done().then(() => loader.hide()); const E = (x, y, z) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z, 'YXZ')), H = (p, q, fist) => ({ p, q, fist });
  S.cast = [[0, V(.75, .5, .7), .5, 'washer'], [1, V(1.55, .5, -.6), .75, 'vacuum'], [2, V(-3.2, 2.27, -2.75), -.5, null]].map(([id, p, yaw, tool]) => { const a = new Ape(id), g = new THREE.Group(); dress(a, { rgb: STOCK[id], on: { ...BARE, ...[{ hat: 1 }, { hat: 5, body: 3 }, { hat: 9, face: 2 }][id] } }); g.userData.extra = 1; g.add(a.root); g.position.copy(p); g.rotation.y = Math.PI + yaw; S.level.group.add(g); if (tool) { const m = toolModel(tool); m.position.set(.22, -.24, -.3); m.rotation.set(-.12, .15, 0); g.add(m); } return { a, tool, H, E, seed: id }; });
}
function acting(now) { for (const c of S.cast || []) { const t = now / 1000 + c.seed * 2, { H, E } = c; c.a.pose(V(0, Math.sin(t * 1.6) * .008, 0), E(Math.sin(t * .7) * .06, Math.sin(t * .5) * .22, Math.sin(t * .9) * .04), c.tool ? (() => { const m = new THREE.Matrix4().compose(V(.22, -.24, -.3), E(-.12, .15, 0), V(1, 1, 1)), h = H(V(), new THREE.Quaternion(), true); gripOn(toolIndex(c.tool), false, m, E(-.12, .15, 0), h.p, h.q); return [H(V(-.26, -.42 + Math.sin(t * 1.3) * .02, -.26), E(.1, .2, .1)), h]; })() : [H(V(-.3, .22 + Math.sin(t * 6) * .03, -.12), E(1.3, .1, Math.sin(t * 6) * .35)), H(V(.3, -.44, -.16), E(0, -.2, 0))], .016, !!c.tool && Math.sin(t * .8) > .2); c.a.mood = c.tool ? 0 : .75; } }
$('vr').onclick = () => enterXR().catch(() => {}); $('pc').onclick = async () => { initAudio(); S.pc = true; S.cast = null; $('landing').hidden = true; loader.show('Grimps', ''); if (await load('lobby', 1)) arrive(); };
(async () => {
  const has = m => navigator.xr?.isSessionSupported(m).catch(() => false) ?? false; S.xrAR = !!(await has('immersive-ar')); const vr = S.xrAR || (await has('immersive-vr')); $('get').hidden = APP; if (vr && !APP) { const st = await navigator.permissions?.query({ name: 'microphone' }).catch(() => null), m = $('mic'); m.hidden = st?.state === 'granted'; m.onclick = async () => { try { (await navigator.mediaDevices.getUserMedia({ audio: true })).getTracks().forEach(t => t.stop()); m.lastElementChild.textContent = 'Done. A turns it on and off in the game'; m.disabled = true; } catch { m.lastElementChild.textContent = 'The browser said no. Allow it in the site settings, by the address bar'; } }; } $('vr').disabled = !vr; $('vrt').textContent = vr ? 'Put the headset on' : 'Needs a Quest'; $('vrs').textContent = vr ? 'Drops you in the depot' : 'Open this page in the headset’s browser'; if (matchMedia('(pointer: coarse)').matches && !vr) $('pc').hidden = true;
  if (!APP) return backdrop(); BOOT.log('game loaded'); let on = false; setTimeout(() => { if (!on) backdrop(); }, 6000); const s = await window.CTX.ready; on = true; S.xrAR = BOOT.mode === 'immersive-ar'; if (s) { $('landing').hidden = true; await inside(s); } else backdrop();
})();
if (params.has('test')) window.spotless = { vote, travel, MODES, bank, watch, finishLevel, get vc() { return vc; }, THREE, V, spotlessApe, S, net, step, aim, mouse, keys, rig, camera, scene, renderer, menu, tut, wheel, equip, startMap, joinRoom, leaveRoom, toDepot, complete, pct, castLevel, roomPage, scanRoom, startDrawing, go, menuRoute: () => menuRoute, mates, head, enterXR, body, HV, HQ, TIP, RAW, loader, env, back, stats: () => stats, me: () => me, pause, resume, drawPts };
