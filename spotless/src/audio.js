// Everything you hear is a real recording (assets/sfx, cut by art/sfx.py). Nothing is synthesised except the room echo.
const BASE = 'assets/sfx/', bank = {}, loops = {}; let ctx, master, wet, room, tools, place = null, nextDrip = 0;
const gain = v => { const g = ctx.createGain(); g.gain.value = v; return g; }, clamp = v => Math.max(0, Math.min(1, v));
export function initAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; } const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
  ctx = new AC({ latencyHint: 'interactive' }); const lim = ctx.createDynamicsCompressor(); lim.threshold.value = -9; lim.ratio.value = 14; lim.knee.value = 6; lim.attack.value = .002; lim.release.value = .12; master = gain(.9); master.connect(lim); lim.connect(ctx.destination);
  tools = gain(1); tools.connect(master); room = ctx.createConvolver(); wet = gain(0); wet.connect(room); room.connect(master); load(); setInterval(ambient, 250);
}
// where voices get plugged in
export const speakers = () => ctx && { ctx, out: master };
async function load() {
  const j = await fetch(FILE(BASE + 'sfx.json')).then(r => r.json()).catch(() => ({})); await Promise.all(Object.entries(j).map(async ([id, d]) => { const b = await Promise.all(d.files.map(f => fetch(FILE(BASE + f)).then(r => r.arrayBuffer()).then(a => ctx.decodeAudioData(a)).catch(() => null))); bank[id] = { ...d, bufs: b.filter(Boolean), last: -1 }; })); if (place) space(place);
}
// one take at random, never the same twice running, always a hair different in pitch
function play(id, o = {}) {
  const b = bank[id]; if (!ctx || !b?.bufs.length) return; let i = o.take ?? Math.floor(Math.random() * b.bufs.length); if (o.take == null && i === b.last && b.bufs.length > 1) i = (i + 1) % b.bufs.length; b.last = i;
  const s = ctx.createBufferSource(), g = gain(o.vol ?? .7), t = ctx.currentTime + (o.at || 0); s.buffer = b.bufs[i % b.bufs.length]; s.playbackRate.value = (o.rate || 1) * (1 + (Math.random() - .5) * (o.vary ?? .1)); s.connect(g); let out = g;
  if (o.pan && ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = Math.max(-.9, Math.min(.9, o.pan)); g.connect(p); out = p; } out.connect(master); if (o.echo !== 0) { const e = gain(o.echo ?? 1); out.connect(e); e.connect(wet); } s.start(t);
}
// a loop that is always running, silently, until something turns it up
function loop(id) {
  if (loops[id]) return loops[id]; const b = bank[id]; if (!b?.bufs.length) return null; const s = ctx.createBufferSource(), lp = ctx.createBiquadFilter(), g = gain(0), [a, len] = b.loop; lp.type = 'lowpass'; lp.frequency.value = 18000; s.buffer = b.bufs[0]; s.loop = true; s.loopStart = a; s.loopEnd = a + len; s.connect(lp); lp.connect(g); g.connect(tools); const e = gain(.7); g.connect(e); e.connect(wet); s.start(0, a + Math.random() * len); return loops[id] = { s, lp, g };
}
function set(id, vol, rate = 1, tone = 18000, t = .04) { const l = vol > .001 || loops[id] ? loop(id) : null; if (!l) return; const n = ctx.currentTime; l.g.gain.setTargetAtTime(vol, n, vol ? t : .06); if (vol) { l.s.playbackRate.setTargetAtTime(rate, n, .06); l.lp.frequency.setTargetAtTime(tone, n, .05); } }
// the tool dips for a moment so whatever just happened cuts through it
function duck(k) { if (!ctx) return; const t = ctx.currentTime, g = tools.gain; g.cancelScheduledValues(t); g.setTargetAtTime(k, t, .008); g.setTargetAtTime(1, t + .07, .07); }
// ---------- tools ----------
// lvl is how hard it is working, mod is contact (jets and vacuum) or stroke speed (pads)
const TOOLS = {
  washer: { uses: ['jet', 'spatter'], start: () => { play('psst', { vol: .4, rate: .8 }); play('clack', { vol: .22, rate: 1.2 }); }, stop: () => { play('psst', { vol: .14, rate: 1.5 }); }, run: (l, m) => { set('jet', l * (.52 - m * .06), 1.05 - m * .06, 9000 + m * 8000); set('spatter', l * m * .5, .95 + m * .15, 9000 + m * 9000); } },
  foam: { uses: ['fizz', 'jet'], start: () => play('psst', { vol: .55 }), stop: () => play('splat', { vol: .16, rate: .8 }), run: (l, m) => { set('fizz', l * .62, .92 + m * .1, 9000 + m * 7000); set('jet', l * .12, 1.3, 6000); } },
  vacuum: { uses: ['vac', 'vaccarpet'], start: () => play('clack', { vol: .35, rate: .85 }), stop: () => {}, run: (l, m) => { set('vac', l * (.42 - m * .1), .94 + m * .1, 9000); set('vaccarpet', l * m * .5, 1, 12000); } },
  sponge: { uses: ['scrub'], run: (l, m) => { set('scrub', l * (.25 + m * .6), .72 + m * .5, 4000 + m * 12000, .02); } },
  scraper: { uses: ['squeal', 'spatter'], run: (l, m) => { set('squeal', l * (.1 + m * .34), .7 + m * .6, 3000 + m * 9000, .03); set('spatter', l * .07, 1.3, 12000); } },
}, USED = ['jet', 'spatter', 'fizz', 'vac', 'vaccarpet', 'scrub', 'squeal']; let cur = null;
export function voice(id, level, mod = 0) {
  if (!ctx) return; const on = id && level > 0 ? id : null; if (on !== cur) { if (cur) TOOLS[cur].stop?.(); if (on) TOOLS[on].start?.(); cur = on; }
  if (on) TOOLS[on].run(level, clamp(mod)); for (const k of USED) if (!on || !TOOLS[on].uses.includes(k)) set(k, 0);
}
// a pad changing direction: the wet part of scrubbing
export function turnStroke(id, v) { v = clamp(v); if (id === 'sponge') play('squelch', { vol: .16 + v * .34, rate: 1.25 - v * .3, vary: .2 }); else play('squelch', { vol: .1 + v * .14, rate: 1.5, vary: .2 }); }
// ---------- places ----------
const ROOMS = { lobby: [.9, .13, 4200], crew: [1, .16, 4000], ring: [1.1, .17, 3600], roof: [.6, .05, 5200], bath: [2.2, .3, 5200], pool: [2.7, .42, 4200], garage: [1.1, .2, 3200], diner: [.55, .13, 5200] };
export function space(id) {
  place = id; if (!ctx) return; const r = ROOMS[id]; for (const k of ['rainout', 'night']) set(k, 0); if (!r) { wet.gain.setTargetAtTime(0, ctx.currentTime, .1); return; }
  const n = Math.floor(ctx.sampleRate * r[0]), b = ctx.createBuffer(2, n, ctx.sampleRate); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); let y = 0; for (let i = 0; i < n; i++) { const t = i / n, k = Math.exp(-6.2 * t), a = Math.min(1, 2 * Math.PI * r[2] * (1 - t * .75) / ctx.sampleRate); y += ((Math.random() * 2 - 1) - y) * a; d[i] = i < 400 ? 0 : y * k; } } room.buffer = b; wet.gain.setTargetAtTime(r[1], ctx.currentTime, .2);
  if (id === 'lobby') set('night', .012, 1, 5000, 1); if (id === 'roof') set('night', .05, 1, 6000, 1); if (id === 'garage') set('rainout', .07, 1, 900, 1); if (id === 'diner') { set('night', .02, 1, 7000, 1); set('rainout', .04, 1, 500, 1); }
}
function ambient() { if (!ctx || (place !== 'pool' && place !== 'garage') || ctx.currentTime < nextDrip) return; nextDrip = ctx.currentTime + (place === 'pool' ? .7 : 2.5) + Math.random() * (place === 'pool' ? 3.4 : 7); play('drip', { vol: .05 + Math.random() * .1, rate: .75 + Math.random() * .5, echo: 1.6, pan: Math.random() * 1.8 - .9 }); }
// ---------- moments ----------
// one church bell, retuned: small and high for a job done, a run of them for a whole map
const PENTA = [0, 2, 4, 7, 9], ring = (n, at = 0, vol = .3) => { const hz = 1046.5 * 2 ** ((PENTA[((n % 5) + 5) % 5] + 12 * Math.floor(n / 5)) / 12); play('bell', { vol, at, rate: hz / (bank.bell?.hz || 767), vary: 0, echo: 1.3 }); };
const gunk = k => clamp((k - .5) / 1.2);
export const sfx = {
  hover: () => play('scratch', { vol: .05, rate: 1.5, echo: 0 }), scratch: () => play('scratch', { vol: .5, vary: .2, echo: .3 }), paper: () => play('paper', { vol: .55, vary: .2, echo: .4 }), stamp: () => play('stamp', { vol: .95, vary: 0 }), open: () => play('paper', { vol: .22, rate: 1.5 }), back: () => play('paper', { vol: .4, rate: .85 }), equip: () => play('clack', { vol: .5 }), key: () => play('clack', { vol: .34, rate: 1.7, vary: .24, echo: .5 }),
  pop: () => { play('bloop', { vol: .55, rate: 1.15, vary: .3 }); play('clack', { vol: .2, rate: 1.5, vary: .3 }); },
  // gunk letting go: small bits blip, big ones land like a dropped pie
  plop: (k = .5, kind) => { const g = gunk(k); duck(.62 - g * .3); if (kind === 'm') return play('mud', { vol: .4 + g * .4, rate: 1.15 - g * .3, vary: .24 }); play('splat', { vol: .55 + g * .45, rate: 1.3 - g * .5, vary: .26 }); if (g > .45) play('mud', { vol: g * .5, rate: .95 - g * .2 }); play('squelch', { vol: .22, rate: 1.3, vary: .3 }); },
  shine: n => { const b = n % 8; duck(.35); ring(b, .02, .3); ring(b + 2, .1, .26); ring(b + 4, .18, .24); }, step: () => { ring(3, 0, .2); ring(5, .1, .2); }, finish: () => [0, 2, 4, 5, 7, 9, 10].forEach((n, i) => ring(n, i * .13, .32)), join: () => { ring(1, 0, .22); ring(4, .13, .22); }, leave: () => { ring(4, 0, .18); ring(1, .14, .18); },
  boom: (v = 1, r = 1) => { duck(.4); play('boom', { vol: Math.min(1, v), rate: r, vary: .16, echo: 1.2 }); if (v > .5) play('crack', { vol: v * .4, rate: .9, vary: .3 }); }, clang: (v = 1) => play('clang', { vol: v * .7, vary: .24, echo: .8 }), whoosh: (v = 1) => play('whoosh', { vol: v * .8, vary: .2 }), splash: (v = 1) => play('splash', { vol: v, vary: .16, echo: 1.2 }), boing: (v = 1) => { play('slap', { vol: v * .8, rate: .5, vary: .2 }); play('bloop', { vol: v * .6, rate: .6, vary: .2 }); }, quack: (v = 1) => { for (let i = 0; i < 4; i++) play('bloop', { vol: v * .5, rate: 1.9, vary: .5, at: i * .09 }); }, bell: () => { ring(1, 0, .4); ring(1, .22, .4); ring(1, .44, .42); }, fuse: v => { if (ctx) set('fuse', v * .55, 1 + v * .25); },
  bad: () => { play('slap', { vol: .5, rate: .6 }); play('slap', { vol: .5, rate: .55, at: .13 }); },
};
