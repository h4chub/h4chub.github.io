// First thing that runs after boot.js: get a picture in front of your eyes, then load the actual game behind it.
import * as THREE from '../vendor/three.module.js';
import { Loader } from './loader.js';
const BOOT = window.BOOT, APP = BOOT.app, $ = id => document.getElementById(id);
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' }); renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.setSize(innerWidth, innerHeight); renderer.xr.enabled = true; renderer.xr.setReferenceSpaceType('local-floor'); renderer.toneMapping = THREE.NeutralToneMapping; $('stage').append(renderer.domElement);
const scene = new THREE.Scene(), rig = new THREE.Group(), camera = new THREE.PerspectiveCamera(72, innerWidth / innerHeight, .03, 60); rig.add(camera); scene.add(rig); camera.position.set(0, 1.2, 0);
// controllers are picked up here, because the headset announces them once and that's long before the game itself has loaded
const ctrls = [0, 1].map(i => { const c = renderer.xr.getController(i); rig.add(c); c.addEventListener('connected', e => { c.src = e.data; }); c.addEventListener('disconnected', () => { c.src = null; }); return c; });
const SHARP = Math.max(0, Math.min(3, JSON.parse(localStorage.getItem('spotless.sharp') || '2') | 0)); renderer.xr.setFramebufferScaleFactor([.9, 1.05, 1.2, 1.35][SHARP]); // how sharp it draws: this headset's own best, learned from the last launches
const loader = new Loader(rig), grips = [0, 1].map(i => { const g = renderer.xr.getControllerGrip(i); rig.add(g); g.addEventListener('connected', () => { g.on = true; }); g.addEventListener('disconnected', () => { g.on = false; }); return g; }), v = grips.map(() => new THREE.Vector3());
export const ctx = window.CTX = { renderer, scene, rig, camera, loader, grips, ctrls, session: null, hands: () => grips.map((g, i) => g.on ? v[i].setFromMatrixPosition(g.matrixWorld) : null) };
await Promise.race([document.fonts.load('40px Pen').catch(() => { }), new Promise(r => setTimeout(r, 1500))]); loader.show('Grimps', 'go on, wipe it'); let last = 0;
renderer.setAnimationLoop(now => { const dt = Math.max(0, Math.min(.25, (now - last) / 1000 || .016)); last = now; rig.updateMatrixWorld(true); loader.update(dt, renderer.xr.isPresenting ? renderer.xr.getCamera().matrixWorld : camera.matrixWorld, renderer.xr.isPresenting ? ctx.hands() : []); renderer.render(scene, camera); });
if (APP) { // put the picture in the headset as soon as the headset lets us in, however far the game has got
  ctx.ready = (async () => { for (let i = 0; i < 3; i++) { const s = await BOOT.session(); try { await renderer.xr.setSession(s); BOOT.log('loading screen in the headset'); renderer.xr.setFoveation(.35); if (s.supportedFrameRates?.includes?.(72)) s.updateTargetFrameRate(72).catch(() => { }); loader.placed = false; ctx.session = s; return s; } catch (e) { BOOT.log('VR failed: ' + e.name + ' ' + e.message); } } })(); }
loader.set(.05); import('./main.js').catch(e => { BOOT.log('could not load the game: ' + e.message); $('err').textContent = 'Could not load the game: ' + e.message; console.error(e); });
