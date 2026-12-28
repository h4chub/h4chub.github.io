// Spotless relay pass office. Gives players a short-lived login for Cloudflare's TURN relay. The real key never leaves this worker.
// Secrets: TURN_KEY_ID, TURN_KEY_TOKEN
const SITE = 'https://h4chub.github.io', TTL = 4 * 3600;
export default {
  async fetch(req, env) {
    const h = { 'Access-Control-Allow-Origin': SITE, 'Vary': 'Origin', 'Cache-Control': 'no-store', 'Content-Type': 'application/json' };
    if (req.method !== 'GET') return new Response('{}', { status: 405, headers: h });
    if (req.headers.get('Origin') !== SITE) return new Response('{}', { status: 403, headers: h });
    if (env.LIMIT) { const { success } = await env.LIMIT.limit({ key: req.headers.get('CF-Connecting-IP') || '?' }); if (!success) return new Response('{}', { status: 429, headers: h }); }
    const r = await fetch(`https://rtc.live.cloudflare.com/v1/turn/keys/${env.TURN_KEY_ID}/credentials/generate-ice-servers`, { method: 'POST', headers: { Authorization: `Bearer ${env.TURN_KEY_TOKEN}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ ttl: TTL }) });
    if (!r.ok) return new Response('{}', { status: 502, headers: h });
    return new Response(JSON.stringify({ iceServers: (await r.json()).iceServers, ttl: TTL }), { headers: h });
  },
};
