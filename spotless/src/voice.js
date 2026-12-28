// Voice chat. Everyone in the room gets a sound-only line to everyone else, straight from headset to headset (or through the relay when wifi
// won't allow it), and hears them from where they are. Nothing is recorded. The microphone is not even asked for until you unmute.
import * as THREE from '../vendor/three.module.js';
import { speakers } from './audio.js';
const wait = ms => new Promise(r => setTimeout(r, ms)), v = new THREE.Vector3(), iq = new THREE.Quaternion(), WANT = { audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } };

const HUSH = { open: 0, wide: 0, round: 0 }, ss = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
// Listens to a voice and says what the mouth making it looks like. How loud it is opens the jaw; where the energy sits tells an "ah" from an "ee", an "oo" or an "s".
export function ear(ctx) {
  const an = ctx.createAnalyser(); an.fftSize = 1024; an.smoothingTimeConstant = .1; const t = new Float32Array(1024), f = new Float32Array(512), hz = ctx.sampleRate / 1024, say = { open: 0, wide: 0, round: 0 }, band = (a, b) => { let s = 0; for (let i = Math.max(1, Math.round(a / hz)); i < b / hz && i < 512; i++) s += 10 ** (f[i] / 10); return s; };
  const E = { an, rms: 0, top: .04, say, read(dt) {
    an.getFloatTimeDomainData(t); let s = 0; for (const x of t) s += x * x; s = E.rms = Math.sqrt(s / 1024); E.top = Math.max(.03, s, E.top * Math.exp(-dt * .3)); const loud = Math.max(0, Math.min(1, (s - .006) / (E.top * .62))) ** .7; let open = 0, wide = 0, round = 0;
    if (loud > .02) { an.getFloatFrequencyData(f); const lo = band(120, 460), mid = band(520, 1300), hi = band(1800, 3400), sss = band(4200, 9000), v = lo + mid + hi + 1e-12, hiss = ss(.35, .7, sss / (v + sss)); open = loud * (.3 + .7 * ss(.12, .5, mid / v)) * (1 - .72 * hiss); wide = Math.max(hiss * .7, ss(.05, .3, hi / v) * (1 - ss(.3, .6, mid / v))) * ss(.05, .3, loud); round = ss(.8, .95, lo / v) * (1 - hiss) * ss(.05, .3, loud); }
    say.open += (Math.min(.85, open) - say.open) * Math.min(1, dt * (open > say.open ? 45 : 26)); say.wide = wide; say.round = round; return say; } }; return E; }

export class Voice {
  // o: {log, changed}. changed() runs whenever the mute state or the reason for it does
  constructor(net, camera, o) {
    this.net = net; this.o = o; this.live = false; this.asking = false; this.blocked = false; this.deaf = false; this.lines = new Map(); this.early = new Map(); this.shut = new Set(); this.say = HUSH; this.show = 0; this.fade = 0; this.t = 0; this.icon = icon(); camera.add(this.icon);
    net.on.call = c => this.incoming(c); net.on.who = () => this.sync(); setInterval(() => this.sync(), 3000);
  }
  // what the others hear: silence until the mic is plugged into it. The line itself never has to be set up again.
  get out() { const a = speakers(); if (!a) return null; if (!this.dest) { this.dest = a.ctx.createMediaStreamDestination(); this.tap = a.ctx.createGain(); this.tap.gain.value = 0; this.tap.connect(this.dest); } return this.dest.stream; }
  toggle() { this.show = 2.2; this.live || this.asking ? this.mute() : this.unmute(); return this.live; }
  mute() { this.live = this.asking = false; if (this.tap) this.tap.gain.value = 0; this.mic?.getTracks().forEach(t => { t.enabled = false; }); clearTimeout(this.let); this.let = setTimeout(() => this.unplug(), 12000); this.o.changed(); }
  unplug() { this.mic?.getTracks().forEach(t => t.stop()); this.src?.disconnect(); this.mic = this.src = null; }
  async unmute() {
    clearTimeout(this.let); this.blocked = this.late = false; if (this.mic?.getAudioTracks()[0]?.readyState === 'live') return this.plug(this.mic); this.asking = true; this.o.changed(); const n = this.n = (this.n || 0) + 1;
    if (!navigator.mediaDevices?.getUserMedia) return this.fail('this browser has no microphone'); const got = navigator.mediaDevices.getUserMedia(WANT).then(m => { if (n !== this.n || (!this.asking && !this.late)) { m.getTracks().forEach(t => t.stop()); return true; } this.plug(m); return true; });
    try { if (!(await Promise.race([got, wait(12000)])) && this.asking && n === this.n) { this.late = true; got.catch(() => {}); this.fail('no answer to the microphone question'); } } catch (e) { if (n === this.n) this.fail(e.name + ' ' + e.message); }
  }
  plug(m) { this.asking = this.late = false; if (!this.out) return this.fail('no sound yet'); if (m !== this.mic) { this.unplug(); this.mic = m; this.src = speakers().ctx.createMediaStreamSource(m); this.src.connect(this.tap); this.ear = ear(speakers().ctx); this.src.connect(this.ear.an); m.getAudioTracks()[0].addEventListener('ended', () => { if (this.mic === m && this.live) { this.o.log('mic went away'); this.mute(); } }); } m.getTracks().forEach(t => { t.enabled = true; }); this.tap.gain.value = 1; this.live = true; this.blocked = false; this.show = 1.6; this.o.log('mic on'); this.o.changed(); }
  fail(why) { this.asking = this.live = false; this.blocked = true; this.show = 3; this.o.log('mic: ' + why); this.o.changed(); }
  // walking into a room always starts you muted. again: the room fell over and put itself back together, so you carry on as you were
  enter(again) { if (again) { if (this.back && !this.live) this.unmute(); } else if (this.live || this.asking) this.mute(); this.back = false; }
  leave() { this.back = this.live; if (this.live || this.asking) { this.live = this.asking = false; if (this.tap) this.tap.gain.value = 0; } this.unplug(); for (const id of [...this.lines.keys()]) this.hang(id); this.early.clear(); this.shut.clear(); }
  // ---------- lines. The one with the higher number rings the one with the lower, so nobody rings each other at once ----------
  sync() {
    if (!this.net.active) { if (this.lines.size) this.leave(); return; } const me = this.net.id, who = new Map(this.net.who.filter(([i]) => i !== me).map(([i, p]) => [p, i])), P = this.net.peer, now = performance.now(); for (const [p, l] of this.lines) if (!who.has(p) || (!l.src && now - l.at > 14000)) this.hang(p);
    if (!P?.open || !this.out) return; for (const [p, i] of who) { const c = this.early.get(p); if (c) { this.early.delete(p); this.line(p, i, c); c.answer(this.out); } else if (!this.lines.has(p) && me > i && !P.disconnected) { const c = P.call(p, this.out); if (c) this.line(p, i, c); } }
  }
  incoming(c) { this.hang(c.peer); this.early.set(c.peer, c); this.sync(); setTimeout(() => { if (this.early.get(c.peer) === c) { this.early.delete(c.peer); c.close(); } }, 12000); }
  line(p, id, c) { const l = { id, c, at: performance.now(), level: 0 }, gone = () => { if (this.lines.get(p) === l) this.hang(p); }; this.lines.set(p, l); c.on('stream', s => this.hear(l, s)); c.on('close', gone); c.on('error', gone); }
  hear(l, s) {
    if (l.src) return; const { ctx, out } = speakers(); l.el = new Audio(); l.el.muted = true; l.el.srcObject = s; l.el.play().catch(() => {}); // Chrome only lets a call into the mixer while something is "playing" it
    l.src = ctx.createMediaStreamSource(s); l.ear = ear(ctx); l.g = ctx.createGain(); l.pan = new PannerNode(ctx, { panningModel: 'HRTF', distanceModel: 'inverse', refDistance: 1.2, rolloffFactor: .45, maxDistance: 40, positionZ: -1 }); l.src.connect(l.ear.an); l.src.connect(l.g).connect(l.pan).connect(out); this.o.log('hearing player ' + (l.id + 1));
  }
  hang(p) { const l = this.lines.get(p); if (!l) return; this.lines.delete(p); for (const n of [l.src, l.g, l.pan]) n?.disconnect(); if (l.el) l.el.srcObject = null; l.c.close(); }
  hush(id) { this.shut.has(id) ? this.shut.delete(id) : this.shut.add(id); }
  // each voice comes from its monkey's mouth, and the mouth moves with it
  update(dt, players, head, hq, away) {
    iq.copy(hq).invert(); for (const l of this.lines.values()) { if (!l.src) continue; const p = players.get(l.id), quiet = this.deaf || this.shut.has(l.id); l.g.gain.value = quiet ? 0 : 1.5; if (!p) continue; v.copy(p.hp).sub(head).applyQuaternion(iq); if (v.lengthSq() < .01) v.set(0, 0, -.1); l.pan.positionX.value = v.x; l.pan.positionY.value = v.y; l.pan.positionZ.value = v.z; p.ape.say = quiet ? HUSH : l.ear.read(dt); l.level = l.ear.rms; }
    this.say = this.live && this.ear ? this.ear.read(dt) : HUSH; // your own mouth, for the mirror
    // muted in a room: the icon stays. Otherwise it only turns up for a moment when you press the button.
    this.t += dt; this.show = Math.max(0, this.show - dt); const on = !away && (this.show > 0 || (this.net.active && !this.live)); this.fade += ((on ? 1 : 0) - this.fade) * Math.min(1, dt * 14); const m = this.icon.material; this.icon.visible = this.fade > .02; m.opacity = this.fade * (this.asking ? .45 + .4 * Math.sin(this.t * 9) : .92); m.map = this.live ? this.icon.on : this.icon.off;
  }
}
// a plain white microphone, struck through in red when nobody can hear you
function icon() {
  const draw = off => { const c = document.createElement('canvas'); c.width = c.height = 192; const g = c.getContext('2d'); g.lineCap = 'round'; g.strokeStyle = g.fillStyle = '#fff'; g.lineWidth = 11; g.beginPath(); g.roundRect(73, 26, 46, 84, 23); g.fill(); g.beginPath(); g.arc(96, 88, 41, 0, Math.PI); g.stroke(); g.beginPath(); g.moveTo(96, 130); g.lineTo(96, 158); g.moveTo(70, 160); g.lineTo(122, 160); g.stroke();
    if (off) { const slash = () => { g.beginPath(); g.moveTo(42, 34); g.lineTo(150, 160); g.stroke(); }; g.globalCompositeOperation = 'destination-out'; g.lineWidth = 30; slash(); g.globalCompositeOperation = 'source-over'; g.strokeStyle = '#ff3b30'; g.lineWidth = 13; slash(); }
    const o = document.createElement('canvas'); o.width = o.height = 192; const h = o.getContext('2d'); h.shadowColor = 'rgba(0,0,0,.8)'; for (const r of [4, 9, 16]) { h.shadowBlur = r; h.drawImage(c, 0, 0); } const t = new THREE.CanvasTexture(o); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
  const on = draw(false), off = draw(true), m = new THREE.Mesh(new THREE.PlaneGeometry(.105, .105), new THREE.MeshBasicMaterial({ map: off, transparent: true, depthTest: false, depthWrite: false, toneMapped: false, fog: false })); m.position.set(-.5, -.12, -.88); m.rotation.y = Math.atan2(.5, .88); m.renderOrder = 999; m.visible = false; m.frustumCulled = false; return Object.assign(m, { on, off });
}
