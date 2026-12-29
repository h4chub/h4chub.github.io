// The name list and the tip jar. No accounts: a player is a 12-character code kept on their headset, and only its hash is stored here.
// Names are unique whatever the capitals, dots or zeros. Everyone starts with a made-up one and may change it once; more changes cost tips.
const SITE = 'https://h4chub.github.io', ABC = '23456789ABCDEFGHJKMNPQRSTUVWXYZ', FIRST = ['GROUT', 'SUDS', 'MILDEW', 'SCRUBS', 'BLEACH', 'MOPSY', 'PLUNGER', 'RINSE', 'SMUDGE', 'DRIBBLE', 'CRUMBS', 'BUCKET'], KEPT = new Set(['ADMIN', 'MOD', 'HOST', 'YOU', 'OWNER', 'STAFF', 'DEV', 'SYSTEM', 'PLAYER', 'SPOTLESS', 'GRIMPS', 'MOPPY', 'GRIMBO', 'SUDSY'].map(key));
export const PRICES = { name: 500, t1: 150, t2: 250, t3: 400, t4: 600, t5: 900, b1: 200, b2: 250, b3: 300, b4: 400, b5: 500 }, PAY = { job: 40, pvp: 30 }, WIN = 40, RATE = 20, MOST = 260, DAY = 2500;
export const SCHEMA = 'CREATE TABLE IF NOT EXISTS players (h TEXT PRIMARY KEY, name TEXT NOT NULL, key TEXT NOT NULL UNIQUE, left INTEGER NOT NULL DEFAULT 1, tips INTEGER NOT NULL DEFAULT 0, own TEXT NOT NULL DEFAULT \'\', paid INTEGER NOT NULL, day TEXT NOT NULL DEFAULT \'\', today INTEGER NOT NULL DEFAULT 0, made INTEGER NOT NULL); CREATE TABLE IF NOT EXISTS fresh (k TEXT PRIMARY KEY, n INTEGER NOT NULL)';
function key(n) { return n.toUpperCase().replace(/[^A-Z0-9]/g, '').replace(/0/g, 'O').replace(/1/g, 'I'); }
const good = n => typeof n === 'string' && /^[A-Za-z0-9][A-Za-z0-9._-]{0,18}[A-Za-z0-9]$/.test(n) && key(n).length > 1 && !KEPT.has(key(n));
const hash = async s => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))].map(b => b.toString(16).padStart(2, '0')).join(''), pick = (a, r = crypto.getRandomValues(new Uint32Array(1))[0]) => a[r % a.length], isCode = c => typeof c === 'string' && c.length === 12 && [...c].every(x => ABC.includes(x));
const show = p => ({ name: p.name, left: p.left, tips: p.tips, own: p.own ? p.own.split(',') : [] }), clash = e => /UNIQUE/i.test(String(e?.message || e) + String(e?.cause?.message || ''));
export default {
  async fetch(req, env) {
    const h = { 'Access-Control-Allow-Origin': env.SITE || SITE, 'Access-Control-Allow-Headers': 'Content-Type', 'Access-Control-Allow-Methods': 'POST', 'Access-Control-Max-Age': '86400', Vary: 'Origin', 'Cache-Control': 'no-store', 'Content-Type': 'application/json' }, say = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: h }), no = (why, s = 400) => say({ error: why }, s);
    if (req.headers.get('Origin') !== (env.SITE || SITE)) return no('origin', 403); if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: h }); if (req.method !== 'POST') return no('method', 405);
    const ip = req.headers.get('CF-Connecting-IP') || '?'; if (env.LIMIT && !(await env.LIMIT.limit({ key: ip })).success) return no('slow', 429);
    let b; try { const t = await req.text(); if (t.length > 600) return no('big', 413); b = JSON.parse(t); } catch { return no('json'); } if (!b || typeof b !== 'object') return no('json');
    const DB = env.DB, op = new URL(req.url).pathname.slice(1), now = Date.now(), day = new Date(now).toISOString().slice(0, 10);
    try {
      if (op === 'new') { // want: names to try first, best one first
        const k = day + (await hash(day + ip + (env.SALT || ''))).slice(0, 16), n = await DB.prepare('INSERT INTO fresh (k, n) VALUES (?, 1) ON CONFLICT (k) DO UPDATE SET n = n + 1 RETURNING n').bind(k).first('n'); if (n > 25) return no('slow', 429); if (n === 1) await DB.prepare('DELETE FROM fresh WHERE k < ?').bind(day).run();
        const code = [...crypto.getRandomValues(new Uint8Array(64))].filter(v => v < 248).slice(0, 12).map(v => ABC[v % 31]).join(''), H = await hash(code), tries = (Array.isArray(b.want) ? b.want.slice(0, 2) : []).filter(good); for (let i = 0; i < 6; i++) tries.push(pick(FIRST) + (100 + crypto.getRandomValues(new Uint32Array(1))[0] % (i < 3 ? 9900 : 9999900)));
        for (const name of tries) try { await DB.prepare('INSERT INTO players (h, name, key, paid, made) VALUES (?, ?, ?, ?, ?)').bind(H, name, key(name), now, now).run(); return say({ code, name, left: 1, tips: 0, own: [] }); } catch (e) { if (!clash(e)) throw e; } return no('busy', 503); }
      if (!isCode(b.code)) return no('code', 404); const H = await hash(b.code), p = await DB.prepare('SELECT * FROM players WHERE h = ?').bind(H).first(); if (!p) return no('code', 404);
      if (op === 'me') return say(show(p));
      if (op === 'check' || op === 'name') {
        if (!good(b.name)) return no('bad'); const K = key(b.name); if (b.name === p.name) return say({ ...show(p), same: true }); if (p.left < 1) return no('locked', 403); const o = await DB.prepare('SELECT h FROM players WHERE key = ?').bind(K).first(); if (o && o.h !== H) return no('taken', 409); if (op === 'check') return say({ ...show(p), free: true });
        try { const r = await DB.prepare('UPDATE players SET name = ?, key = ?, left = left - 1 WHERE h = ? AND left > 0 AND name = ? RETURNING *').bind(b.name, K, H, p.name).first(); return r ? say(show(r)) : no('locked', 403); } catch (e) { if (clash(e)) return no('taken', 409); throw e; } }
      if (op === 'buy') {
        const cost = Object.hasOwn(PRICES, b.item) ? PRICES[b.item] : 0; if (!cost) return no('item'); if (b.item !== 'name' && p.own.split(',').includes(b.item)) return no('owned', 409); if (p.tips < cost) return no('poor', 402);
        const r = b.item === 'name' ? await DB.prepare('UPDATE players SET tips = tips - ?, left = left + 1 WHERE h = ? AND tips >= ? RETURNING *').bind(cost, H, cost).first() : await DB.prepare('UPDATE players SET tips = tips - ?, own = ? WHERE h = ? AND tips >= ? AND own = ? RETURNING *').bind(cost, p.own ? p.own + ',' + b.item : b.item, H, cost, p.own).first(); return r ? say(show(r)) : no('poor', 402); }
      if (op === 'earn') { // the game says how it went. It can't be proved from here, so nobody is ever paid for more time than has really gone by, and a day has a ceiling
        const base = Object.hasOwn(PAY, b.what) ? PAY[b.what] : 0; if (!base) return no('what'); const secs = Math.min(Number(b.secs) || 0, (now - p.paid) / 1000 + 5); if (!(secs >= 40)) return no('short'); const had = p.day === day ? p.today : 0, got = Math.max(0, Math.min(MOST, DAY - had, Math.round(base + (b.win === true ? WIN : 0) + secs / 60 * RATE)));
        const r = await DB.prepare('UPDATE players SET tips = tips + ?, paid = ?, day = ?, today = ? WHERE h = ? AND paid = ? RETURNING *').bind(got, now, day, had + got, H, p.paid).first(); return r ? say({ ...show(r), got }) : no('twice', 409); }
      return no('op', 404);
    } catch (e) { console.error(op, e?.message); return no('broke', 500); }
  },
};
