// Playing against each other. A race: most dirt off before the clock runs out. A mud fight: cover someone head to toe for a point.
// The clock is a watch on your free wrist, so there is still nothing floating in front of you.
import * as THREE from '../vendor/three.module.js';
export const GAMES = { clean: { name: 'JUST CLEAN', about: 'TOGETHER, NO CLOCK' }, race: { name: 'CLEANING RACE', about: '3 MINUTES. MOST DIRT WINS', secs: 180, tag: 'RACE' }, mud: { name: 'MUD FIGHT', about: 'COVER THEM HEAD TO TOE. 1 POINT', secs: 150, tag: 'MUD FIGHT' } };
export const isGame = g => typeof g === 'string' && Object.hasOwn(GAMES, g), mmss = t => { t = Math.max(0, Math.ceil(t)); return (t / 60 | 0) + ':' + String(t % 60).padStart(2, '0'); };
export const COVERED = .55, SAFE = 3000; // how muddy is covered, and how long you are left alone afterwards
export class Round {
  constructor(kind, left = null) { this.kind = kind; this.t = left ?? GAMES[kind].secs; this.len = GAMES[kind].secs; this.go = left !== null; this.count = 0; this.ready = new Set(); this.waited = 0; this.alone = 0; this.over = false; }
  get hold() { return !this.go; }
}
export class Watch {
  constructor() {
    const g = this.group = new THREE.Group(), cv = this.cv = document.createElement('canvas'); cv.width = 256; cv.height = 176; this.tex = new THREE.CanvasTexture(cv); this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.anisotropy = 4; const M = (c, r) => new THREE.MeshStandardMaterial({ color: c, roughness: r, envMapIntensity: .6 });
    const box = new THREE.Mesh(new THREE.BoxGeometry(.074, .014, .054), M('#23252b', .5)), rim = new THREE.Mesh(new THREE.BoxGeometry(.068, .003, .048), M('#ffc81f', .4)), face = new THREE.Mesh(new THREE.PlaneGeometry(.062, .0426), new THREE.MeshBasicMaterial({ map: this.tex, toneMapped: false })), strap = new THREE.Mesh(new THREE.TorusGeometry(1, .16, 8, 32), M('#23252b', .8)); rim.position.y = .0078; face.rotation.x = -Math.PI / 2; face.position.y = .0098; strap.scale.set(.044, .044, .09); strap.rotation.y = Math.PI / 2; strap.position.y = -.047; g.add(box, rim, face, strap); this.strap = strap; g.visible = false; this.last = '';
  }
  show(big, small, hot) { const k = big + small + hot; if (k === this.last) return; this.last = k; const g = this.cv.getContext('2d'); g.fillStyle = '#0d1512'; g.fillRect(0, 0, 256, 176); g.textAlign = 'center'; g.fillStyle = hot ? '#ff7a4a' : '#ffd45e'; g.font = '132px VT323, monospace'; g.fillText(big, 128, 104); g.font = '58px VT323, monospace'; g.fillStyle = '#8fe388'; g.fillText(small, 128, 160); this.tex.needsUpdate = true; }
}
