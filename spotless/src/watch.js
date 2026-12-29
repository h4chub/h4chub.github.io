// The watch on your free wrist. It is the only clock in the game that is always with you, so nothing has to float in front of your face.
import * as THREE from '../vendor/three.module.js';
export const mmss = t => { t = Math.max(0, Math.ceil(t)); return (t / 60 | 0) + ':' + String(t % 60).padStart(2, '0'); };
export class Watch {
  constructor() {
    const g = this.group = new THREE.Group(), cv = this.cv = document.createElement('canvas'); cv.width = 256; cv.height = 176; this.tex = new THREE.CanvasTexture(cv); this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.anisotropy = 4; const M = (c, r) => new THREE.MeshStandardMaterial({ color: c, roughness: r, envMapIntensity: .6 });
    const box = new THREE.Mesh(new THREE.BoxGeometry(.074, .014, .054), M('#23252b', .5)), rim = new THREE.Mesh(new THREE.BoxGeometry(.068, .003, .048), M('#ffc81f', .4)), face = new THREE.Mesh(new THREE.PlaneGeometry(.062, .0426), new THREE.MeshBasicMaterial({ map: this.tex, toneMapped: false })), strap = new THREE.Mesh(new THREE.TorusGeometry(1, .16, 8, 32), M('#23252b', .8)); rim.position.y = .0078; face.rotation.x = -Math.PI / 2; face.position.y = .0098; strap.scale.set(.044, .044, .09); strap.rotation.y = Math.PI / 2; strap.position.y = -.047; g.add(box, rim, face, strap); this.strap = strap; g.visible = false; this.last = '';
  }
  show(big, small, hot) { const k = big + small + hot; if (k === this.last) return; this.last = k; const g = this.cv.getContext('2d'); g.fillStyle = '#0d1512'; g.fillRect(0, 0, 256, 176); g.textAlign = 'center'; g.fillStyle = hot ? '#ff7a4a' : '#ffd45e'; g.font = '132px VT323, monospace'; g.fillText(big, 128, 104); g.font = '54px VT323, monospace'; g.fillStyle = '#8fe388'; g.fillText(small, 128, 160); this.tex.needsUpdate = true; }
}
