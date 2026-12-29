// Mates: who you are, who you know, and whether they are in a room right now. No accounts and no server of our own.
// Everyone has a random 8-digit mate number kept on their device. While you are in a room your number is
// reachable through the matchmaking server, so anyone who has it can see that and walk straight in.
import { peerOpts } from './net.js';
const PREFIX = 'spotless-mate-v1-', NAMES = ['Grout', 'Suds', 'Mildew', 'Scrubs', 'Bleach', 'Mopsy', 'Plunger', 'Rinse', 'Smudge', 'Dribble', 'Crumbs', 'Bucket'];
const load = (k, d) => { try { return JSON.parse(localStorage.getItem('spotless.' + k)) ?? d; } catch { return d; } }, save = (k, v) => { try { localStorage.setItem('spotless.' + k, JSON.stringify(v)); } catch {} };
export const cleanName = s => String(s ?? '').replace(/[^\p{L}\p{N} ._-]/gu, '').trim().slice(0, 20), isId = s => /^\d{8}$/.test(s);
export const short = (s, n) => s.length > n ? s.slice(0, n - 1) + '…' : s;
export const spaced = id => id.slice(0, 4) + ' ' + id.slice(4), peerOf = id => PREFIX + id;

export class Mates {
  constructor(net, changed) {
    this.net = net; this.changed = changed; this.list = load('mates', []).filter(m => isId(m?.id)).map(m => ({ id: m.id, name: cleanName(m.name) })); this.on = new Map(); this.watching = false; this.beacon = null; this.asker = null;
    this.me = load('me', null); if (!isId(this.me?.id)) { const r = crypto.getRandomValues(new Uint32Array(2)); this.me = { id: String(10000000 + r[0] % 90000000), name: NAMES[r[1] % NAMES.length] }; save('me', this.me); } const meta = cleanName(load('meta', '')); if (meta && !this.me.typed && meta !== this.me.name) { this.me.name = meta; save('me', this.me); } // the headset's own username beats the made-up one, but not one you typed in
    setInterval(() => this.tick(), 1000);
  }
  // what the name list says you are called
  called(n) { n = cleanName(n); if (!n || n === this.me.name && this.me.typed) return; this.me.name = n; this.me.typed = true; save('me', this.me); }
  has(id) { return this.list.some(m => m.id === id); }
  add(id, name = '') { if (!isId(id) || id === this.me.id) return false; const m = this.list.find(x => x.id === id); name = cleanName(name); if (m) { if (name) m.name = name; } else this.list.push({ id, name }); save('mates', this.list); this.changed(); return true; }
  drop(id) { this.list = this.list.filter(m => m.id !== id); this.on.delete(id); save('mates', this.list); this.changed(); }
  // on a job first, then by name
  sorted() { return [...this.list].sort((a, b) => (this.on.get(b.id) ? 1 : 0) - (this.on.get(a.id) ? 1 : 0) || a.name.localeCompare(b.name)); }
  tick() {
    const now = Date.now(); if (this.net.active && !this.beacon && now > (this.again || 0)) this.shine(); if (!this.net.active && this.beacon) { this.beacon.destroy(); this.beacon = null; }
    if (this.watching && this.list.length && now > (this.next || 0)) { this.next = now + 9000; this.ask(); } if (!this.watching && this.asker) { this.asker.destroy(); this.asker = null; this.next = 0; }
  }
  shine() { // be findable while in a room
    if (!window.Peer) return; const p = this.beacon = new window.Peer(peerOf(this.me.id), peerOpts()); p.on('error', e => { if (e.type === 'unavailable-id' && this.beacon === p) { this.beacon = null; this.again = Date.now() + 15000; p.destroy(); } });
    p.on('disconnected', () => setTimeout(() => { if (this.beacon === p && !p.destroyed) p.reconnect(); }, 3000));
p.on('connection', c => c.on('open', () => { if (!c.metadata?.ask) c.send({ t: 'go', code: this.net.code }); setTimeout(() => c.close(), 2500); }));
  }
  // someone who is on a job answers the matchmaker's knock. Nobody home means no answer.
  ask() {
    if (!window.Peer) return; if (!this.asker || this.asker.destroyed) { this.asker = new window.Peer(peerOpts()); this.asker.on('error', () => {}); this.asker.on('disconnected', () => { this.asker?.destroy(); this.asker = null; }); }
    const p = this.asker, go = () => { for (const m of this.list) { const c = p.connect(peerOf(m.id), { metadata: { ask: 1 } }); if (!c) continue; const t0 = Date.now(), k = setInterval(() => { const yes = !!c.peerConnection?.remoteDescription; if (yes || Date.now() - t0 > 6500) { clearInterval(k); c.close(); if (this.on.get(m.id) !== yes) { this.on.set(m.id, yes); this.changed(); } } }, 120); } };
    p.open ? go() : p.once('open', go);
  }
  where(id) { return new Promise((ok, no) => { if (!window.Peer) return no(new Error('Multiplayer did not load')); const p = new window.Peer(peerOpts()), end = (f, v) => { clearTimeout(t); p.destroy(); f(v); }, t = setTimeout(() => end(no, new Error('They are not in a room')), 9000); p.on('error', () => end(no, new Error('They are not in a room'))); p.on('open', () => p.connect(peerOf(id)).on('data', m => m?.t === 'go' && end(ok, m.code))); }); }
}
