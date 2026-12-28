// Runs before anything else on the page, on purpose. When Spotless is opened as an app the headset shows its loading screen
// until the page starts VR, and it only allows that for a few seconds after the icon is tapped. So ask first, load the game after.
// The website host lets a headset keep old files for ten minutes. version.json is always fetched fresh and says which copy of every file is current,
// so an update is there the next time the game opens. FILE('assets/x') is that file's current address.
(() => {
  let ver = {}; window.FILE = p => ver[p] ? p + '?v=' + ver[p] : p;
  const put = (tag, o, text) => { const e = Object.assign(document.createElement(tag), o); if (text) e.textContent = text; document.head.append(e); return e; };
  const page = new Promise(r => document.readyState === 'loading' ? addEventListener('DOMContentLoaded', r, { once: true }) : r());
  const fresh = fetch('version.json', { cache: 'no-store', signal: AbortSignal.timeout(5000) }).then(r => r.ok ? r.json() : null).catch(() => null);
  Promise.all([fresh, page]).then(([j]) => {
    ver = j?.files || {}; window.BOOT.version = j?.v || 'local'; window.BOOT.log('version ' + window.BOOT.version); const js = Object.keys(ver).filter(f => /^(src|vendor)\/.*\.js$/.test(f)), here = f => new URL(FILE(f), location.href).href;
    put('script', { type: 'importmap' }, JSON.stringify({ imports: { three: here('vendor/three.module.js'), ...Object.fromEntries(js.map(f => [new URL(f, location.href).href, here(f)])) } }));
    for (const f of js) if (!/peerjs|boot/.test(f)) put('link', { rel: 'modulepreload', href: here(f) }); put('link', { rel: 'preload', as: 'fetch', crossOrigin: 'anonymous', href: here('assets/props.glb') });
    put('script', { src: here('vendor/peerjs.min.js') }); put('script', { type: 'module', src: here('src/start.js') });
  });
})();
(() => {
  const q = new URLSearchParams(location.search), app = q.has('app') || matchMedia('(display-mode: standalone)').matches || matchMedia('(display-mode: fullscreen)').matches, t0 = performance.now(), lines = [];
  const seen = k => { try { return localStorage.getItem('spotless.' + k); } catch { return null; } };
  const log = m => { lines.push(((performance.now()) / 1000).toFixed(2) + 's ' + m); try { localStorage.setItem('spotless.launch', JSON.stringify({ at: new Date().toString(), ua: navigator.userAgent, url: location.search, lines: lines.slice(-60) })); } catch {} };
  const BASE = ['local-floor', 'layers'], SCAN = [...BASE, 'plane-detection', 'mesh-detection'], waiting = []; let session = null, busy = false, taken = false;
  const B = window.BOOT = { app, log, BASE, SCAN, mode: null,
    // the first session to arrive, whenever that is
    session: () => new Promise(r => { if (session && !taken) { taken = true; r(session); } else waiting.push(r); }) };
  // the app starts the page with your Meta username on the end. It is read here and taken off the address again. A sign-in that has changed wins over the last one
  const me = /[#&]me=([^&]+)/.exec(location.hash); if (me) { try { localStorage.setItem('spotless.meta', JSON.stringify(decodeURIComponent(me[1]).slice(0, 40))); history.replaceState(null, '', location.pathname + location.search); } catch {} } log('username ' + (me ? 'came from the headset' : seen('meta') ? 'remembered' : 'not available'));
  addEventListener('error', e => log('error: ' + (e.message || 'could not load ' + (e.target?.src || e.target?.href || '?'))), true); addEventListener('unhandledrejection', e => log('error: ' + (e.reason?.message || e.reason))); if (!app) return;
  async function ask(why) {
    if (session || busy || !navigator.xr) return; busy = true;
    // Room scanning needs a permission prompt. Ask for it once it has been allowed before, or on the one launch after someone picked
    // My room and said yes. That note is torn up before asking, so if a headset gets stuck on it the next launch is a normal one.
    const once = seen('askscan') === '1'; if (once) try { localStorage.removeItem('spotless.askscan'); } catch {} const features = seen('scene') === '1' || once ? SCAN : BASE; if (once) log('asking for the room scan this time');
    for (const mode of ['immersive-ar', 'immersive-vr']) try {
      const s = await navigator.xr.requestSession(mode, { optionalFeatures: features }); log(why + ': ' + mode + ' started'); B.mode = mode; session = s;
      s.addEventListener('end', () => { if (!taken) { log('session ended before the game was ready'); session = null; setTimeout(() => ask('again'), 300); } }); if (waiting.length) { taken = true; waiting.shift()(s); } break;
    } catch (e) { log(why + ': ' + mode + ' refused, ' + e.name + ' ' + e.message); }
    busy = false;
  }
  log('opened as an app, xr ' + (navigator.xr ? 'yes' : 'NO')); navigator.xr?.addEventListener('sessiongranted', () => { log('headset said go'); ask('granted'); }); ask('launch');
  for (const n of ['pointerdown', 'keydown', 'click']) addEventListener(n, () => ask(n)); document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && ask('visible'));
  let n = 0; const again = setInterval(() => { if (session || ++n > 40) clearInterval(again); else ask('retry ' + n); }, 750);
})();
