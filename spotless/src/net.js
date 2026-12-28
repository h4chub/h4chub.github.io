// Rooms over WebRTC. Type a code: if nobody has that room yet it's yours, otherwise you walk in. One headset in the room
// passes everything along; if that one leaves, the others take the room over by themselves. Your real room is never sent anywhere.
const PREFIX = 'spotless-room-v2-', Q = new URLSearchParams(location.search);
export const MAX = 6, PUBLIC = 'PUBLIC';
// RELAY hands out short-lived logins for a relay, for the friends whose wifi won't talk to each other directly. Empty, slow or down: play without it.
const RELAY = Q.get('relay') ?? 'https://spotless-relay.hassanqtr166.workers.dev/';
// ?peer=host:port points at your own PeerServer instead of the free public one
const config = { iceServers: [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }] };
let pass = 0; export async function relay() {
  if (!RELAY || Date.now() < pass) return; try { const j = await (await fetch(RELAY, { signal: AbortSignal.timeout(4000) })).json(); if (j.iceServers?.length) { config.iceServers = j.iceServers; pass = Date.now() + (j.ttl || 3600) * 500; } } catch {} }
export const peerOpts = () => { const p = Q.get('peer'); if (!p) return { config }; const [host, port] = p.split(':'); return { config, host, port: +port || 443, path: '/', secure: !/^(localhost|127\.)/.test(host) }; };
const zip = async (b, S) => new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new S('deflate-raw'))).arrayBuffer());
export const deflate = b => zip(b, CompressionStream), inflate = b => zip(b, DecompressionStream);
export const cleanCode = s => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
const wait = ms => new Promise(r => setTimeout(r, ms));

export class Net {
  constructor(on) { this.on = on; this.peers = new Map(); this.id = 0; this.role = null; this.code = ''; this.open_ = false; this.try = 0; this.who = []; // who: [player number, matchmaking name] of everyone here, so they can ring each other for voice
    // Headsets sleep and wifi drops without a goodbye, so both sides ping and give up on silence.
    setInterval(() => { const now = Date.now(); this.send({ t: 'ping' }); if (this.role === 'guest' && now - this.heard > 9000) this.lost(); if (this.role === 'host') for (const p of [...this.peers.values()]) if (now - p.heard > 25000) p.gone(); }, 2000);
  }
  get active() { return !!this.role; }
  get isPublic() { return this.code.startsWith(PUBLIC); }
  // code: what was typed, or PUBLIC for the first public room with a space. Resolves to the room's state as a guest, or null as its first player.
  async enter(code, note = () => { }) {
    this.close(); const me = ++this.try, stale = () => { if (me !== this.try) throw Object.assign(new Error('Cancelled'), { quiet: 1 }); };
    await relay(); stale();
    for (let n = 1; n < 40; n++) {
      const room = code === PUBLIC ? PUBLIC + '-' + n : code; note(code === PUBLIC ? (n > 1 ? 'That one is full, trying the next' : 'Finding people') : 'Knocking on ' + room);
      for (let t = 0; t < 3; t++) {
        try { await this.claim(room); stale(); return null; } catch (e) { if (me !== this.try) stale(); if (e.type !== 'unavailable-id') throw nice(e); }
        try { const m = await this.join(room); stale(); return m; } catch (e) { stale(); if (e.full) { if (code === PUBLIC) break; throw e; } if (e.type !== 'peer-unavailable' && t === 2) { if (code === PUBLIC) break; throw nice(e); } await wait(700); } // the last owner may be just leaving
      }
    }
    throw new Error('Every public room is full');
  }
  async claim(room) { const p = await this.peerUp(PREFIX + room); this.role = 'host'; this.code = room; this.id = 0; p.on('connection', c => this.accept(c)); }
  peerUp(id) {
    this.drop(); return new Promise((ok, no) => {
      if (!window.Peer) return no(new Error('Multiplayer did not load')); const p = this.peer = id ? new window.Peer(id, peerOpts()) : new window.Peer(peerOpts()), t = setTimeout(() => no(new Error('The matchmaking server is not answering')), 12000);
      p.on('open', () => { clearTimeout(t); ok(p); }); p.on('error', e => { clearTimeout(t); no(e); this.onError?.(e); }); p.on('call', c => this.on.call?.(c));
      // Losing the matchmaking server mid-game is fine, players stay connected. Reconnect so new people can join.
      p.on('disconnected', () => setTimeout(() => { if (this.peer === p && !p.destroyed && this.role) p.reconnect(); }, 3000)); });
  }
  accept(c) {
    c.on('open', () => {
      const used = new Set([0, ...[...this.peers.values()].map(p => p.id)]); let id = 1; while (used.has(id)) id++; if (id >= MAX) { c.send({ t: 'full' }); setTimeout(() => c.close(), 500); return; }
      const p = { c, id, ready: false, heard: Date.now() }; this.peers.set(c.peer, p); c.on('data', m => { p.heard = Date.now(); this.fromGuest(p, m); }); const gone = p.gone = () => { if (this.peers.delete(c.peer)) { c.close(); this.on.left(id); this.send({ t: 'left', id }); this.tell(); } }; c.on('close', gone); c.on('error', gone);
      this.on.joining(id, m => c.send(m), () => { p.ready = true; this.tell(); }); });
  }
  tell() { this.who = [[0, this.peer.id], ...[...this.peers.values()].filter(p => p.ready).map(p => [p.id, p.c.peer])]; this.send({ t: 'who', l: this.who }); this.on.who?.(); }
  fromGuest(p, m) { if (!m || typeof m !== 'object' || m.t === 'ping' || m.t === 'who') return; m.id = p.id; if (m.to == null || m.to === 0) this.on.msg(m); for (const o of this.peers.values()) if (o !== p && o.ready && (m.to == null || m.to === o.id)) o.c.send(m); }
  async join(room) {
    await this.peerUp(null); return new Promise((ok, no) => {
      const fail = e => { clearTimeout(t); if (this.role) return; this.drop(); no(e); }, t = setTimeout(() => fail(new Error('Someone is in there but the connection didn’t go through')), 14000); this.onError = fail;
      const c = this.hostConn = this.peer.connect(PREFIX + room, { reliable: true });
      c.on('data', m => { this.heard = Date.now(); if (m?.t === 'ping') return; if (m?.t === 'full') return fail(Object.assign(new Error('That room is full'), { full: 1 })); if (m?.t === 'init') { clearTimeout(t); this.role = 'guest'; this.code = room; this.id = m.you; ok(m); return; } if (m?.t === 'who') { if (this.role && Array.isArray(m.l)) { this.who = m.l.filter(x => Number.isInteger(x?.[0]) && typeof x[1] === 'string').slice(0, MAX); this.on.who?.(); } return; } if (this.role) this.on.msg(m); });
      c.on('close', () => { if (this.role === 'guest' && this.hostConn === c) this.lost(); else if (this.hostConn === c) fail(new Error('They hung up')); }); });
  }
  // whoever was passing things along has gone. Ask for the same room again; the first to get there takes over.
  lost() { const code = this.code, id = this.id; this.drop(); this.on.lost(code, id); }
  send(m) { if (this.role === 'host') { m.id ??= 0; for (const p of this.peers.values()) if (p.ready && (m.to == null || m.to === p.id)) p.c.send(m); } else if (this.role === 'guest') this.hostConn?.send(m); }
  drop() { const p = this.peer; this.role = null; this.peer = null; this.peers.clear(); this.who = []; this.hostConn = null; this.onError = null; this.code = ''; this.id = 0; p?.destroy(); }
  close() { this.try++; this.drop(); }
}
const nice = e => e.type === 'network' || e.type === 'server-error' || e.type === 'socket-error' ? new Error('No internet, or the matchmaker is down') : e;
