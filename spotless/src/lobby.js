// The depot: a computer you type on with your finger, and a job board you slap.
import * as THREE from '../vendor/three.module.js';
import { sfx } from './audio.js';
import { MAPS } from './maps.js';
import { THUMBS } from './assets.js';
import { PUBLIC, cleanCode, MAX } from './net.js';
import { spaced, short, isId } from './mates.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }, texOf = c => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
const PX = .08, PY = .056, W = 960, H = 640, INK = '#0d1512', AMBER = '#ffd45e', DIM = '#a07f2c', HOT = '#ff7a4a', GREEN = '#8fe388';
const FN = [['CODE', '#ffc81f'], ['PUBLIC', '#58b52a'], ['MATES', '#3aa0d8'], ['YOU', '#ff8a3d'], ['MY ROOM', '#e85a9a'], ['SETUP', '#f4ead2']];
const ROWS = ['1234567890', 'QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'];

export class Depot {
  constructor(world, api) {
    this.api = api; this.w = world; this.group = new THREE.Group(); world.group.add(this.group); this.page = 'CODE'; this.text = ''; this.msg = ''; this.err = false; this.t = 0; this.dirty = true; this.field = 0; this.rows = []; this.hot = [null, null]; this.last = [V(), V()]; this.soon = null;
    const [sx, sy, sz, sw, sh] = world.info.screen; this.cv = mk(W, H); this.g = this.cv.getContext('2d'); this.tex = texOf(this.cv); this.screen = new THREE.Mesh(new THREE.PlaneGeometry(sw, sh), new THREE.MeshBasicMaterial({ map: this.tex, toneMapped: false })); this.screen.position.set(sx, sy, sz + .002); this.group.add(this.screen); this.keyboard(world.info.keys); this.board(world.info.jobs_at);
  }
  // ---------- keys ----------
  keyboard([x, y, z, tilt]) {
    const K = this.keys = [], add = (id, label, col, row, w, color, ink = '#23252b') => K.push({ id, label, x: (col + w / 2 - 5.5) * PX, z: (row - 2) * PY, w: w * PX - .009, d: PY - .009, color, ink, down: 0, y: 0 });
    FN.forEach(([n, c], i) => add('F' + n, n, i * 11 / 6, 0, 11 / 6, c)); [...ROWS[0]].forEach((c, i) => add(c, c, i, 1, 1, '#fbf6ea')); add('DEL', 'DEL', 10, 1, 1, '#e2533c', '#fff'); [...ROWS[1]].forEach((c, i) => add(c, c, i + .25, 2, 1, '#fbf6ea')); [...ROWS[2]].forEach((c, i) => add(c, c, i + .5, 3, 1, '#fbf6ea')); add('ENTER', 'ENTER', 9.5, 3, 1.5, '#58b52a', '#fff'); [...ROWS[3]].forEach((c, i) => add(c, c, i + 1, 4, 1, '#fbf6ea'));
    const n = K.length, C = 8, R = Math.ceil(n / C), cw = 176, ch = 96, cv = mk(C * cw, R * ch), g = cv.getContext('2d'), pos = [], uv = [], idx = [], nor = []; g.textAlign = 'center'; g.textBaseline = 'middle'; this.top = .022;
    K.forEach((k, i) => {
      const cx = i % C * cw, cy = (i / C | 0) * ch; g.fillStyle = k.color; g.fillRect(cx, cy, cw, ch); g.fillStyle = k.ink; g.font = `800 ${k.label.length > 1 ? 40 : 62}px Archivo, sans-serif`; g.save(); g.translate(cx + cw / 2, cy + ch / 2 + 4); const asp = k.w / k.d / (cw / ch); g.scale(1 / asp, 1); g.fillText(k.label, 0, 0); g.restore();
      const a = k.w / 2, b = k.d / 2, ti = .006, T = this.top, q = [[-a, 0, b], [a, 0, b], [a, 0, -b], [-a, 0, -b], [-a + ti, T, b - ti], [a - ti, T, b - ti], [a - ti, T, -b + ti], [-a + ti, T, -b + ti]], U = u => (cx + 4 + u * (cw - 8)) / cv.width, Vv = v => 1 - (cy + 4 + (1 - v) * (ch - 8)) / cv.height; k.v0 = pos.length / 3;
      for (const [f, nn, top] of [[[4, 5, 6, 7], [0, 1, 0], 1], [[0, 1, 5, 4], [0, .3, .95], 0], [[1, 2, 6, 5], [.95, .3, 0], 0], [[2, 3, 7, 6], [0, .3, -.95], 0], [[3, 0, 4, 7], [-.95, .3, 0], 0]]) { const s = pos.length / 3; f.forEach((v, j) => { pos.push(q[v][0] + k.x, q[v][1], q[v][2] + k.z); nor.push(...nn); uv.push(top ? U([0, 1, 1, 0][j]) : U(.02), top ? Vv([0, 0, 1, 1][j]) : Vv(.04)); }); idx.push(s, s + 1, s + 2, s, s + 2, s + 3); } k.v1 = pos.length / 3; });
    const G = this.kg = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); G.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); G.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); G.setIndex(idx); this.rest = Float32Array.from(pos); this.kb = new THREE.Mesh(G, new THREE.MeshStandardMaterial({ map: texOf(cv), roughness: .55, envMapIntensity: .3 })); this.kb.position.set(x, y, z); this.kb.rotation.x = tilt; this.kb.frustumCulled = false; this.group.add(this.kb);
  }
  sink(k, d) { k.down = d; const p = this.kg.attributes.position; for (let i = k.v0; i < k.v1; i++) p.setY(i, this.rest[i * 3 + 1] - d); p.needsUpdate = true; }
  // ---------- the job board ----------
  board(at) {
    this.jobs = Object.keys(MAPS).map((id, i) => { const cv = mk(768, 552), m = new THREE.Mesh(new THREE.PlaneGeometry(1.2, .862), new THREE.MeshBasicMaterial({ map: texOf(cv), toneMapped: false })), b = new THREE.Mesh(new THREE.CylinderGeometry(.098, .106, .05, 32).rotateZ(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#e0322f', roughness: .35, envMapIntensity: .6 })); m.position.set(at[i][0] + .004, at[i][1], at[i][2]); m.rotation.y = Math.PI / 2; b.position.set(at[i][0] + .115, .6, at[i][2]); this.group.add(m, b); const j = { id, cv, m, b, down: 0, x: b.position.x }; this.poster(j); return j; }); }
  poster(j) { // one big photo, one line of type
    const g = j.cv.getContext('2d'), img = THUMBS[j.id], M = MAPS[j.id], w = 768, h = 552, best = this.api.best(j.id); g.fillStyle = '#23252b'; g.fillRect(0, 0, w, h); if (img) { const k = Math.max(w / img.width, 430 / img.height); g.drawImage(img, (img.width - w / k) / 2, (img.height - 430 / k) / 2, w / k, 430 / k, 0, 0, w, 430); }
    g.fillStyle = '#ffc81f'; g.fillRect(0, 424, w, 128); g.fillStyle = '#23252b'; g.font = '900 66px Archivo, sans-serif'; g.letterSpacing = '-3px'; g.fillText(M.name, 26, 505); g.letterSpacing = '0px'; g.font = '600 27px Archivo, sans-serif'; g.textAlign = 'right'; g.fillText(best ? 'Best ' + best : 'Not done yet', w - 28, 503); g.textAlign = 'left';
    if (this.soon?.id === j.id) { g.fillStyle = 'rgba(20,20,18,.72)'; g.fillRect(0, 0, w, 424); g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = '900 300px Archivo, sans-serif'; g.fillText(Math.max(1, Math.ceil(this.soon.t)), w / 2, 318); g.textAlign = 'left'; } j.m.material.map.needsUpdate = true; }
  countdown(id) { if (this.soon) return; this.soon = { id, t: 3, n: 4 }; sfx.step(); }
  // ---------- the screen ----------
  line(s, x, y, px = 54, c = AMBER, al = 'left') { const g = this.g; g.font = `${px}px VT323, monospace`; g.fillStyle = c; g.textAlign = al; g.fillText(s, x, y); return g.measureText(s).width; }
  spot(x, y, w, h, on) { this.rows.push({ x, y, w, h, on }); }
  draw() {
    const g = this.g, A = this.api, st = A.status(); this.rows = []; g.fillStyle = INK; g.fillRect(0, 0, W, H); g.textBaseline = 'alphabetic'; g.shadowColor = 'rgba(255,190,60,.5)'; g.shadowBlur = 9;
    this.line('SPOTLESS DEPOT', 40, 70, 50, DIM); this.line(st.code ? `${st.code}  ${st.n}/${MAX}` : 'ON YOUR OWN', W - 40, 70, 50, st.code ? GREEN : DIM, 'right'); g.fillStyle = DIM; g.fillRect(40, 90, W - 80, 4);
    const P = this.page, blink = Math.floor(this.t * 2.4) % 2 ? ' ' : '_';
    if (P === 'CODE' || P === 'PUBLIC') {
      if (st.busy) { this.line(this.msg || 'HOLD ON', 40, 250, 84); this.line('.'.repeat(1 + Math.floor(this.t * 3) % 12), 40, 330, 84); this.line('DEL TO GIVE UP', 40, 560, 46, DIM); }
      else if (st.code) { this.line(st.pub ? 'YOU’RE IN A PUBLIC ROOM' : 'YOU’RE IN ROOM ' + st.code, 40, 168, 68); st.people.forEach((p, i) => { const x = 40 + (i % 2) * 440, y = 250 + (i / 2 | 0) * 74; g.fillStyle = p.color; g.fillRect(x, y - 38, 40, 40); this.line(short(p.name, 14).toUpperCase(), x + 58, y, 62); }); this.line(st.pub ? 'ANYONE CAN WALK IN' : 'MATES TYPE THE SAME CODE TO GET IN', 40, 510, 46, DIM); this.line('PICK A JOB ON THE WALL. DEL LEAVES', 40, 562, 46, DIM); }
      else if (P === 'PUBLIC') { this.line('PLAY WITH STRANGERS', 40, 190, 84); this.line('PRESS ENTER', 40, 300, 84, GREEN); if (this.msg) this.line(this.msg.toUpperCase(), 40, 420, 48, HOT); this.line('UP TO ' + MAX + ' OF YOU. BE NICE', 40, 562, 46, DIM); this.spot(20, 230, 600, 110, () => this.key('ENTER')); }
      else { this.line('TYPE A ROOM CODE', 40, 160, 62); g.strokeStyle = AMBER; g.lineWidth = 5; g.strokeRect(40, 190, W - 80, 170); this.line(this.text + (this.text.length < 8 ? blink : ''), 70, 330, 170); if (this.msg) this.line(this.msg.toUpperCase(), 40, 430, 48, this.err ? HOT : AMBER); else this.line('SAME CODE, SAME ROOM. MAKE ONE UP', 40, 430, 50); this.line(this.text ? 'ENTER TO GO IN' : 'THEN HIT ENTER', 40, 510, 50, this.text ? GREEN : DIM); }
    } else if (P === 'MATES') {
      const L = A.mates.sorted().slice(0, 4); this.line('YOUR MATE NUMBER', 40, 158, 48, DIM); this.line(spaced(A.mates.me.id), W - 40, 160, 64, AMBER, 'right'); if (!L.length) { this.line('NOBODY YET', 40, 270, 84); this.line('TYPE THEIR MATE NUMBER, THEN ENTER', 40, 330, 46, DIM); this.line('OR PRESS X IN A ROOM TO ADD PEOPLE', 40, 376, 46, DIM); }
      L.forEach((m, i) => { const y = 236 + i * 68, on = A.mates.on.get(m.id); this.line(short(m.name || spaced(m.id), 18).toUpperCase(), 40, y, 64, on ? AMBER : DIM); if (on) { g.fillStyle = GREEN; g.fillRect(W - 210, y - 47, 170, 58); this.line('JOIN', W - 125, y - 3, 60, INK, 'center'); this.spot(20, y - 52, W - 40, 66, () => A.joinMate(m)); } else this.line(on === false ? 'NOT PLAYING' : 'CHECKING', W - 40, y, 46, DIM, 'right'); });
      this.line(this.text ? spaced(this.text.padEnd(8, '-')) : '', 40, 500, 60); if (this.msg) this.line(this.msg.toUpperCase(), W - 40, 500, 46, this.err ? HOT : GREEN, 'right');
    } else if (P === 'MY ROOM') { this.line('CLEAN YOUR ACTUAL ROOM', 40, 180, 80); this.line('JUST YOU. NOBODY ELSE EVER SEES IT', 40, 244, 48, DIM); this.line('PRESS ENTER', 40, 370, 84, GREEN); this.spot(20, 300, 600, 110, () => this.key('ENTER')); if (st.code) this.line('YOU’LL LEAVE ROOM ' + st.code, 40, 450, 48, HOT); }
    else if (P === 'YOU') {
      const f = this.field, rgb = A.rgb(), box = (x, y, w, h, on) => { g.strokeStyle = on ? AMBER : DIM; g.lineWidth = on ? 6 : 3; g.strokeRect(x, y, w, h); }; this.line('NAME', 40, 146, 48, f === 0 ? AMBER : DIM); box(40, 162, W - 80, 104, f === 0); this.line(this.text + (f === 0 && this.text.length < 12 ? blink : ''), 62, 246, 104, f === 0 ? AMBER : GREEN); this.spot(20, 110, W - 40, 170, () => { this.field = 0; });
      this.line('COLOR', 40, 326, 48, f ? AMBER : DIM); rgb.forEach((v, i) => { const x = 40 + i * 150; box(x, 342, 130, 150, f === i + 1); this.line(String(v), x + 65, 470, 160, f === i + 1 && blink === ' ' ? DIM : AMBER, 'center'); this.line('RGB'[i], x + 65, 536, 44, ['#ff6a5a', '#8fe383', '#7db4ff'][i], 'center'); this.spot(x - 8, 330, 146, 214, () => { this.field = i + 1; }); });
      this.face(760, 412, A.color()); this.line(f ? '0 TO 9 EACH. IT CHANGES RIGHT AWAY' : 'TYPE IT, THEN ENTER', 40, 574, 40, DIM); }
    else { const O = A.options(); O.forEach((o, i) => { const y = 156 + i * 62; this.line(`${i + 1} ${o.name}`, 40, y, 56, AMBER); this.line(o.value, W - 60, y, 56, GREEN, 'right'); this.spot(20, y - 46, W - 40, 60, () => this.opt(i)); }); }
    g.shadowBlur = 0; FN.forEach(([n, c], i) => { const x = 40 + i * 148, on = n === P; if (on) { g.fillStyle = c; g.fillRect(x, 584, 140, 46); } this.line(n, x + 70, 620, 42, on ? INK : DIM, 'center'); if (!on) this.spot(x, 580, 140, 60, () => this.key('F' + n)); });
    g.fillStyle = 'rgba(0,0,0,.13)'; for (let y = 0; y < H; y += 5) g.fillRect(0, y, W, 2); const v = g.createRadialGradient(W / 2, H / 2, H * .45, W / 2, H / 2, W * .68); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.5)'); g.fillStyle = v; g.fillRect(0, 0, W, H); this.tex.needsUpdate = true;
  }
  face(x, y, c) { const g = this.g, o = (dx, dy, r, k, s = 1) => { g.fillStyle = k; g.beginPath(); g.ellipse(x + dx, y + dy, r * s, r, 0, 0, 7); g.fill(); }; g.shadowBlur = 0; for (const s of [-1, 1]) { o(s * 92, -8, 34, c); o(s * 92, -8, 20, '#f1dcc4'); } o(0, -20, 90, c); o(0, 14, 78, c, 1.08); for (const s of [-1, 1]) o(s * 32, -22, 38, '#f1dcc4'); o(0, 38, 48, '#f1dcc4', 1.4); for (const s of [-1, 1]) { o(s * 32, -22, 28, '#fff'); o(s * 30, -20, 17, '#141414'); o(s * 30 + 6, -27, 5, '#fff'); } g.strokeStyle = '#5a3a2a'; g.lineWidth = 5; g.beginPath(); g.arc(x, y + 26, 36, .5, Math.PI - .5); g.stroke(); g.shadowBlur = 9; }
  name() { if (this.page === 'YOU' && this.text.trim() && this.text !== this.api.mates.me.name) this.api.rename(this.text); }
  say(m, err = false) { this.msg = m; this.err = err; this.dirty = true; if (err) sfx.bad(); }
  opt(i) { const o = this.api.options()[i]; if (o) { o.next(); this.dirty = true; } }
  key(id) {
    const A = this.api, st = A.status(), P = this.page; this.dirty = true; if (id[0] === 'F' && id.length > 2) { this.name(); if (id === 'FYOU' && P === 'YOU') { this.field = this.field ? 0 : 1; return; } this.page = id.slice(1); this.field = 0; this.text = id === 'FYOU' ? A.mates.me.name.toUpperCase().slice(0, 12) : ''; this.msg = ''; A.mates.watching = this.page === 'MATES'; A.mates.next = 0; return; }
    if (P === 'YOU') { // your name, then three digits for your colour
      const f = this.field; if (id === 'ENTER') { if (f === 0) { this.name(); this.text = A.mates.me.name.toUpperCase().slice(0, 12); } this.field = f ? 0 : 1; } else if (f === 0) { if (id === 'DEL') this.text = this.text.slice(0, -1); else if (this.text.length < 12) this.text += id; }
      else if (id === 'DEL') this.field = Math.max(1, f - 1); else if (/^\d$/.test(id)) { A.setRgb(f - 1, +id); this.field = f % 3 + 1; } else sfx.bad(); return; }
    if (id === 'DEL') { if ((P === 'CODE' || P === 'PUBLIC') && (st.busy || (st.code && !this.text))) { A.leaveRoom(); this.msg = ''; } else this.text = this.text.slice(0, -1); this.msg = ''; return; }
    if (id === 'ENTER') { if (P === 'CODE' && !st.busy && !st.code) { const c = cleanCode(this.text); if (c.startsWith(PUBLIC)) return this.say('That one’s taken', true); c.length > 1 ? A.enter(c) : this.say('Two letters at least', true); } if (P === 'PUBLIC' && !st.busy && !st.code) A.enter(PUBLIC); if (P === 'MY ROOM') A.myRoom(); if (P === 'MATES' && this.text) { const n = this.text; this.text = ''; if (isId(n) && A.mates.add(n)) this.say('Added'); else this.say(n === A.mates.me.id ? 'That’s you' : 'Eight digits', true); A.mates.next = 0; } return; }
    if (P === 'SETUP') { if (id >= '1' && id <= '9') this.opt(+id - 1); return; } if (P === 'MATES' ? !/\d/.test(id) || this.text.length >= 8 : this.text.length >= 8) return; if (P === 'PUBLIC' || P === 'MY ROOM') { this.page = 'CODE'; this.text = ''; } if (st.code || st.busy) return; this.text += id; this.msg = '';
  }
  // ---------- touching it. tips: [{tip, palm} | null, ...], one per hand ----------
  update(dt, tips, buzz) {
    this.t += dt; const m = this.kb.matrixWorld, inv = this.inv ||= new THREE.Matrix4(); this.group.updateWorldMatrix(true, true); inv.copy(m).invert(); const held = new Set();
    tips.forEach((h, i) => {
      if (!h) { this.hot[i] = null; return; } const p = V().copy(h.tip).applyMatrix4(inv), was = this.last[i]; let key = null;
      if (p.y < this.top + .004 && p.y > -.075) key = this.keys.find(k => Math.abs(p.x - k.x) < k.w / 2 + .003 && Math.abs(p.z - k.z) < k.d / 2 + .003); // a finger that is already down has to lift before it presses something else
      if (key && (this.hot[i] === key || (!this.hot[i] && was.y > this.top - .012))) { held.add(key); if (this.hot[i] !== key) { this.hot[i] = key; this.press(key); buzz(i, .7, 26); } } else if (p.y > this.top + .01 || !key) { if (p.y > this.top + .006) this.hot[i] = null; } was.copy(p);
      // the glass itself
      const s = V().copy(h.tip); this.screen.worldToLocal(s); const G = this.screen.geometry.parameters, on = s.z < .012 && s.z > -.08 && Math.abs(s.x) < G.width / 2 && Math.abs(s.y) < G.height / 2; if (on && !this['g' + i]) { this.poke((s.x / G.width + .5) * W, (.5 - s.y / G.height) * H); buzz(i, .5, 20); } this['g' + i] = on;
      for (const j of this.jobs) { const d = V().copy(h.palm).sub(j.b.getWorldPosition(V())), close = Math.hypot(d.y, d.z) < .15; j.near = Math.max(j.near || 0, close ? Math.max(0, .1 - d.x) / .05 : 0); if (close && d.x < .088 && d.x > -.1 && !j.lock) { j.lock = 1; this.slap(j); buzz(i, 1, 60); } } });
    for (const k of this.keys) { const d = held.has(k) || k.tap > 0 ? .012 : 0; k.tap = Math.max(0, (k.tap || 0) - dt); if (Math.abs(k.down - d) > .0005) this.sink(k, k.down + (d - k.down) * Math.min(1, dt * 40)); }
    for (const j of this.jobs) { const d = j.lock || j.tap > 0 ? .03 : 0; if (j.lock && !j.near) j.lock = 0; j.near = 0; j.tap = Math.max(0, (j.tap || 0) - dt); j.down += (d - j.down) * Math.min(1, dt * 24); j.b.position.x = j.x - j.down; }
    if (this.soon) { const s = this.soon; s.t -= dt; const n = Math.ceil(s.t); if (n !== s.n && n > 0) { s.n = n; sfx.step(); this.poster(this.jobs.find(j => j.id === s.id)); } if (s.t <= 0) { this.soon = null; this.api.go(s.id); } }
    const tk = Math.floor(this.t * 2.4); if (tk !== this.tk) { this.tk = tk; this.dirty = true; } if (this.dirty) { this.dirty = false; this.draw(); }
  }
  press(k) { sfx.key(); k.tap = .09; this.key(k.id); }
  poke(x, y) { const r = this.rows.find(r => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h); if (r) { sfx.key(); r.on(); this.dirty = true; } }
  slap(j) { j.tap = .15; sfx.stamp(); if (!this.soon) this.api.pick(j.id); }
  // mouse version of the same thing
  click(o, d) { const R = this.rc ||= new THREE.Raycaster(); R.set(o, d); R.far = 6; this.group.updateWorldMatrix(true, true); const h = R.intersectObjects([this.screen, this.kb, ...this.jobs.flatMap(j => [j.b, j.m])])[0]; if (!h) return false; if (h.object === this.screen) this.poke(h.uv.x * W, (1 - h.uv.y) * H); else if (h.object === this.kb) { const k = this.keys.find(k => h.face.a >= k.v0 && h.face.a < k.v1); if (k) this.press(k); } else this.slap(this.jobs.find(j => j.b === h.object || j.m === h.object)); return true; }
  dispose() { this.name(); this.api.mates.watching = false; this.group.removeFromParent(); this.tex.dispose(); this.kg.dispose(); }
}
