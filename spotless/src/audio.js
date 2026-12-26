// Recorded sounds from assets/sfx when they are there, synthesised ones for anything missing.
// Tool loops are padded with their own wrapped-around ends (art/sfx.py), so mp3 encoder gaps never land inside `loop: [start, length]`.
const BASE = new URL('../assets/sfx/', import.meta.url).href, bank = {};
let list = null; const loadList = () => (list ??= fetch(BASE + 'sfx.json').then(r => (r.ok ? r.json() : {})).catch(() => ({})));
async function loadSamples() {
  const j = await loadList(); await Promise.all(Object.entries(j).map(async ([id, d]) => { const got = await Promise.all(d.files.map(f => fetch(BASE + f).then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); }).then(b => ctx.decodeAudioData(b)).catch(() => null))); const bufs = got.filter(Boolean); if (bufs.length) bank[id] = { ...d, bufs, last: -1 }; }));
  for (const id in voices) if (bank[id]) sampleVoice(id);
}
// swap a tool's synth voice for its recording
function sampleVoice(id) {
  const b = bank[id], v = voices[id], g = gain(0), s = ctx.createBufferSource(), lp = f('lowpass', 16000), [from, len] = b.loop || [0, b.bufs[0].duration]; s.buffer = b.bufs[0]; s.loop = true; s.loopStart = from; s.loopEnd = from + len; chain(s, lp, g); g.connect(master); s.start(0, from + Math.random() * len);
  v.g.disconnect(); v.g = g; v.vol = b.vol ?? 0.8; const [lo, hi] = b.rate || [1, 1], [clo, chi] = b.cut || [16000, 16000]; v.mod = k => { s.playbackRate.setTargetAtTime(lo + (hi - lo) * k, ctx.currentTime, 0.05); lp.frequency.setTargetAtTime(clo + (chi - clo) * k, ctx.currentTime, 0.05); };
}
// play one take at random, never the same twice in a row. False means there is no recording, so use the synth.
function shot(id, vol = 1, rate = 1) {
  const b = bank[id]; if (!ctx || !b) return false; let i = Math.floor(Math.random() * b.bufs.length); if (i === b.last && b.bufs.length > 1) i = (i + 1) % b.bufs.length; b.last = i; const s = ctx.createBufferSource(), g = gain((b.vol ?? 0.8) * vol); s.buffer = b.bufs[i]; s.playbackRate.value = rate * (1 + (Math.random() - 0.5) * (b.vary ?? 0.12)); chain(s, g, master); s.start(); return true;
}
let ctx, master, noise; const voices = {};
const f = (type, freq, q = 0.7, gain = 0) => { const n = ctx.createBiquadFilter(); n.type = type; n.frequency.value = freq; n.Q.value = q; n.gain.value = gain; return n; };
const chain = (...n) => { n.reduce((a, b) => (a.connect(b), b)); return n[0]; };
const src = () => { const s = ctx.createBufferSource(); s.buffer = noise; s.loop = true; s.start(0, Math.random() * 2); return s; };
const osc = (type, freq) => { const o = ctx.createOscillator(); o.type = type; o.frequency.value = freq; o.start(); return o; };
const gain = v => { const g = ctx.createGain(); g.gain.value = v; return g; };

export function initAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
  ctx = new AC(); const comp = ctx.createDynamicsCompressor(); master = gain(0.7); master.connect(comp); comp.connect(ctx.destination);
  noise = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const mk = (id, build, vol) => { const g = gain(0); g.connect(master); voices[id] = { g, vol, ...build(g) }; };
  mk('washer', g => { const hit = f('peaking', 900, 0.8, 0); chain(src(), f('highpass', 350), f('peaking', 3200, 0.7, 7), hit, f('lowpass', 9500), gain(0.5), g); chain(osc('sawtooth', 58), f('lowpass', 190), gain(0.22), g); return { mod: k => hit.gain.setTargetAtTime(k * 13, ctx.currentTime, 0.05) }; }, 0.42);
  mk('foam', g => { const lfo = osc('sine', 17), lg = gain(0.22), am = gain(0.5); lfo.connect(lg); lg.connect(am.gain); chain(src(), f('bandpass', 2100, 0.6), am, g); return {}; }, 0.6);
  mk('vacuum', g => { const o = osc('sawtooth', 112), o2 = osc('square', 224.7), bp = f('bandpass', 850, 0.9); chain(o, f('lowpass', 620), gain(0.28), g); chain(o2, f('lowpass', 900), gain(0.06), g); chain(src(), bp, gain(0.7), g); return { mod: k => { o.frequency.setTargetAtTime(112 + k * 26, ctx.currentTime, 0.08); bp.frequency.setTargetAtTime(850 + k * 700, ctx.currentTime, 0.08); } }; }, 0.32);
  mk('sponge', g => { const bp = f('bandpass', 1300, 1.4); chain(src(), bp, g); return { mod: k => bp.frequency.setTargetAtTime(700 + k * 1500, ctx.currentTime, 0.03) }; }, 0.7);
  mk('scraper', g => { const o = osc('triangle', 900), bp = f('bandpass', 2600, 2); chain(o, gain(0.07), g); chain(src(), bp, gain(0.55), g); return { mod: k => { o.frequency.setTargetAtTime(620 + k * 760, ctx.currentTime, 0.04); bp.frequency.setTargetAtTime(1700 + k * 2200, ctx.currentTime, 0.04); } }; }, 0.6);
  loadSamples();
}
// level 0..1 loudness, mod 0..1 character (contact or speed)
export function voice(id, level, mod = 0) {
  if (!ctx) return;
  for (const k in voices) voices[k].g.gain.setTargetAtTime(k === id ? level * voices[k].vol : 0, ctx.currentTime, k === id && level ? 0.03 : 0.07);
  if (id && voices[id]?.mod) voices[id].mod(Math.min(1, mod));
}
function blip(type, f0, f1, dur, vol, at = 0) {
  if (!ctx) return; const t = ctx.currentTime + at, o = ctx.createOscillator(), g = gain(0); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.02);
}
const PENTA = [0, 2, 4, 7, 9], note = n => 523.25 * 2 ** ((PENTA[n % 5] + 12 * Math.floor(n / 5)) / 12);
const bell = (fq, at = 0, v = 0.22) => { blip('sine', fq, fq, 1.1, v, at); blip('sine', fq * 2.01, fq * 2.01, 0.6, v * 0.45, at); blip('triangle', fq * 3.98, fq * 3.98, 0.22, v * 0.2, at); };
// a puff of filtered noise that slides between two pitches: pen on paper, pages, a rubber stamp
function rub(f0, f1, dur, vol, q = 1.2, at = 0) { if (!ctx) return; const t = ctx.currentTime + at, s = ctx.createBufferSource(), b = f('bandpass', f0, q), g = gain(0); s.buffer = noise; b.frequency.setValueAtTime(f0, t); b.frequency.exponentialRampToValueAtTime(f1, t + dur); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + dur * .25); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); chain(s, b, g, master); s.start(t, Math.random() * 2); s.stop(t + dur + 0.02); }
export const sfx = {
  scratch: () => { rub(3400, 2300, .07, .3, 1.6); rub(2500, 4300, .13, .34, 1.6, .075); }, paper: () => { rub(900, 4200, .2, .3, .5); rub(3800, 1500, .1, .22, .7, .17); }, stamp: () => { blip('sine', 118, 46, .2, .75); rub(420, 170, .09, .6, .6); rub(1900, 700, .05, .22, .8); },
  hover: () => rub(2600, 3300, .045, .07, 1.2), equip: () => { blip('square', 210, 120, 0.05, 0.07); blip('sine', 640, 960, 0.1, 0.14, 0.04); },
  pop: () => { if (shot('pop')) return; blip('sine', 260 + Math.random() * 120, 900, 0.09, 0.32); blip('triangle', 1400, 500, 0.05, 0.1, 0.02); }, open: () => rub(700, 1700, .11, .2, .6), back: () => rub(2600, 700, .12, .22, .6),
  shine: n => { const b = n % 10; bell(note(b)); bell(note(b + 2), 0.09); bell(note(b + 4), 0.18, 0.16); }, step: () => { bell(note(3), 0, 0.14); bell(note(6), 0.1, 0.14); },
  finish: () => [0, 2, 4, 5, 7, 9, 10].forEach((n, i) => bell(note(n), i * 0.11, 0.24)), join: () => { bell(note(1), 0, 0.14); bell(note(4), 0.12, 0.14); }, leave: () => { bell(note(4), 0, 0.12); bell(note(1), 0.12, 0.12); }, thud: v => { if (shot('slap', 0.35 + v * 0.65, 1.08 - v * 0.16)) return; blip('sine', 150 + v * 60, 62, 0.11, 0.12 + v * 0.3); blip('triangle', 420, 160, 0.03, 0.05 + v * 0.08); }, plop: (k, kind) => { if (shot(kind === 'm' ? 'mud' : 'slime', 0.55 + Math.min(0.45, k * 0.35), 1.22 - Math.min(0.4, k * 0.25))) return; const f0 = 190 + Math.random() * 90 + 120 / (0.5 + k); blip('sine', f0, f0 * 2.3, 0.08, 0.2); blip('sine', f0 * 0.6, f0 * 0.3, 0.1, 0.1, 0.01); }, scream: v => shot('ape', v), bad: () => blip('triangle', 220, 150, 0.2, 0.2),
};
