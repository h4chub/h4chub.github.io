// Co-op over WebRTC. One player hosts, up to three join with a 4-digit code. The host relays.
// Nobody's room is ever sent: co-op only runs on the built-in maps.
const PREFIX = 'spotless-game-v1-';
const Q = new URLSearchParams(location.search);
// ?peer=host:port points at your own PeerServer instead of the free public one
// PeerJS's own relay servers are gone, so only name ones that answer
const config = { iceServers: [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }] };
export const peerOpts = () => { const p = Q.get('peer'); if (!p) return { config }; const [host, port] = p.split(':'); return { config, host, port: +port || 443, path: '/', secure: !/^(localhost|127\.)/.test(host) }; };
const zip = async (b, S) => new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new S('deflate-raw'))).arrayBuffer());
export const deflate = b => zip(b, CompressionStream), inflate = b => zip(b, DecompressionStream);

export class Net {
  constructor(on) { this.on = on; this.peers = new Map(); this.id = 0; this.role = null; this.code = '';
    // Headsets sleep and wifi drops without a goodbye, so both sides ping and give up on silence.
    setInterval(() => {
      const now = Date.now(); this.send({ t: 'ping' });
      if (this.role === 'guest' && now - this.heard > 9000) { this.close(); this.on.hostLeft(); }
      if (this.role === 'host') for (const p of [...this.peers.values()]) if (now - p.heard > 30000) p.gone();
    }, 2000);
  }
  get active() { return !!this.role; }
  async host() {
    for (let i = 0; i < 6; i++) {
      const code = String(1000 + Math.floor(Math.random() * 9000));
      try { await this.open(PREFIX + code); } catch (e) { if (e.type === 'unavailable-id') continue; throw e; }
      this.role = 'host'; this.code = code; this.id = 0; this.peer.on('connection', c => this.accept(c)); return code;
    }
    throw new Error('Could not find a free code');
  }
  open(id) {
    this.close();
    return new Promise((ok, no) => {
      if (!window.Peer) return no(new Error('Multiplayer library did not load'));
      const p = this.peer = id ? new window.Peer(id, peerOpts()) : new window.Peer(peerOpts()), t = setTimeout(() => no(new Error('The matchmaking server is not answering')), 12000);
      p.on('open', () => { clearTimeout(t); ok(p); }); p.on('error', e => { clearTimeout(t); no(e); this.onError?.(e); });
      // Losing the matchmaking server mid-game is fine, players stay connected. Reconnect so new people can join.
      p.on('disconnected', () => setTimeout(() => { if (this.peer === p && !p.destroyed && this.role === 'host') p.reconnect(); }, 3000));
    });
  }
  accept(c) {
    c.on('open', () => {
      const used = new Set([0, ...[...this.peers.values()].map(p => p.id)]); let id = 1; while (used.has(id)) id++;
      if (id > 3) { c.send({ t: 'full' }); setTimeout(() => c.close(), 500); return; }
      const p = { c, id, ready: false, heard: Date.now() }; this.peers.set(c.peer, p);
      c.on('data', m => { p.heard = Date.now(); this.fromGuest(p, m); }); const gone = p.gone = () => { if (this.peers.delete(c.peer)) { c.close(); this.on.left(id); this.send({ t: 'left', id }); } }; c.on('close', gone); c.on('error', gone);
      this.on.joining(id, m => c.send(m), () => { p.ready = true; });
    });
  }
  fromGuest(p, m) { if (!m || typeof m !== 'object') return; if (m.t === 'ping') return; m.id = p.id; if (m.to == null || m.to === 0) this.on.msg(m); for (const o of this.peers.values()) if (o !== p && o.ready && (m.to == null || m.to === o.id)) o.c.send(m); }
  // code is a job number; at is the full address of a mate instead
  async join(code, at) {
    if (at) this.sentOn = false;
    await this.open(null);
    return new Promise((ok, no) => {
      const fail = e => { clearTimeout(t); if (this.role) return; this.close(); no(e); }, t = setTimeout(() => fail(new Error('Nobody’s answering on that job')), 15000);
      this.onError = e => fail(e.type === 'peer-unavailable' ? new Error(at ? 'They just finished' : 'No job with that number') : e);
      const c = this.peer.connect(at || PREFIX + code, { reliable: true }); this.hostConn = c;
      c.on('data', m => {
        this.heard = Date.now(); if (m?.t === 'ping') return;
        if (m?.t === 'go') { clearTimeout(t); this.onError = null; this.sentOn = true; ok(this.join(m.code)); return; } if (m?.t === 'full') return fail(new Error('That job’s full'));
        if (m?.t === 'init') { clearTimeout(t); this.role = 'guest'; this.code = m.code || code; this.id = m.you; ok(m); return; }
        if (this.role) this.on.msg(m);
      });
      c.on('close', () => { if (this.role === 'guest') { this.close(); this.on.hostLeft(); } else if (this.hostConn === c) fail(new Error('Connection closed')); });
    });
  }
  send(m) { if (this.role === 'host') { m.id ??= 0; for (const p of this.peers.values()) if (p.ready && (m.to == null || m.to === p.id)) p.c.send(m); } else if (this.role === 'guest') this.hostConn.send(m); }
  close() { const p = this.peer; this.role = null; this.peer = null; this.peers.clear(); this.hostConn = null; this.onError = null; this.code = ''; this.id = 0; p?.destroy(); }
}
