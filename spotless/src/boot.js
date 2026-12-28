// Runs before anything else on the page, on purpose. When Spotless is opened as an app the headset shows its loading screen
// until the page starts VR, and it only allows that for a few seconds after the icon is tapped. So ask first, load the game after.
(() => {
  const q = new URLSearchParams(location.search), app = q.has('app') || matchMedia('(display-mode: standalone)').matches || matchMedia('(display-mode: fullscreen)').matches, t0 = performance.now(), lines = [];
  const seen = k => { try { return localStorage.getItem('spotless.' + k); } catch { return null; } };
  const log = m => { lines.push(((performance.now()) / 1000).toFixed(2) + 's ' + m); try { localStorage.setItem('spotless.launch', JSON.stringify({ at: new Date().toString(), ua: navigator.userAgent, url: location.search, lines: lines.slice(-60) })); } catch {} };
  const BASE = ['local-floor', 'layers'], SCAN = [...BASE, 'plane-detection', 'mesh-detection'], waiting = []; let session = null, busy = false, taken = false;
  const B = window.BOOT = { app, log, BASE, SCAN, mode: null,
    // the first session to arrive, whenever that is
    session: () => new Promise(r => { if (session && !taken) { taken = true; r(session); } else waiting.push(r); }) };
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
