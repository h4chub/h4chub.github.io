// First-day notes. Each one is a sticky note that shows up in front of you, then sticks to the back of your free hand.
// It watches what you actually do and moves on by itself.
import { Page, C, wrap, print, stroke, tick } from './sheet.js';
import { sfx } from './audio.js';

const STEPS = [
  { map: 1, title: 'Get moving', vr: 'Slap the floor and push yourself along. Walls, shelves, anything works. Right stick turns.', pc: 'WASD to move, Space to jump, mouse to look.', p: s => s.moved / 2.5 },
  { title: 'Blast it', vr: 'Point at the dirt and hold the trigger. Sweep slowly and watch it peel.', pc: 'Aim at the dirt and hold left click. Sweep slowly.', p: s => s.removed.washer / 60000 },
  { title: 'Open your tools', vr: 'Hold the grip button, point at the sponge, let go.', pc: 'Hold E, look at the sponge, let go. Keys 1 to 5 work too.', p: s => +(s.tool === 'sponge') },
  { title: 'Scrub the dark stains', vr: 'Hold the trigger near a surface. The pole stretches, so no bending down.', pc: 'Get close to a surface and hold left click.', p: s => s.removed.sponge / 40000 },
  { title: 'Foam the slime', vr: 'Grab the foam gun and coat something green. Foam makes everything else 3x faster.', pc: 'Pick the foam gun (3) and coat something green.', p: s => s.foam / 45 },
  { title: 'Slice it off', vr: 'Squeegee time. Drag it through the foam.', pc: 'Pick the squeegee (4) and drag it through the foam.', p: s => s.removed.scraper / 40000 },
  { title: 'Vacuum the litter', vr: 'Get the vacuum and point it at the cans, leaves and dust bunnies.', pc: 'Pick the vacuum (5) and point it at the litter.', p: s => s.litter / 3 },
  { title: 'Find what you missed', vr: 'Press B or Y and leftover dirt glows, even through walls and furniture.', pc: 'Press F and leftover dirt glows, even through walls and furniture.', p: s => +(s.visions > 0) },
  { title: 'All yours', vr: 'The last few smears wipe themselves. X brings up your job sheet.', pc: 'The last few smears wipe themselves. X brings up your job sheet.', wait: 7 },
];

export class Tutorial {
  constructor(scene, pc) { this.pc = pc; this.on = false; this.panel = new Page(640, 640, 0.15, (g, p) => this.draw(g, p)); scene.add(this.panel.mesh); }
  start(stats, isMap) { this.stats = stats; this.steps = STEPS.filter(s => isMap || !s.map); this.i = 0; this.t = 0; this.shown = 0; this.done = 0; this.on = true; this.fresh = true; this.panel.render(); this.panel.mesh.visible = true; sfx.paper(); }
  stop() { this.on = false; this.panel.mesh.visible = false; try { localStorage.setItem('spotless.tut', '1'); } catch {} }
  next() { if (!this.on) return; this.i++; this.t = 0; this.shown = 0; this.done = 0; if (this.i >= this.steps.length) this.stop(); else { this.fresh = true; this.panel.render(); sfx.paper(); } }
  get step() { return this.steps[this.i]; }
  update(dt) {
    if (!this.on) return; this.t += dt; const s = this.step, v = Math.min(1, s.wait ? this.t / s.wait : s.p(this.stats) || 0); if (Math.abs(v - this.shown) > 0.04 || (v >= 1 && this.shown < 1)) { this.shown = v; this.panel.render(); }
    if (v >= 1 && this.t > 0.6) { if (!this.done) { sfx.scratch(); sfx.step(); } this.done += dt * 1.6; if (this.done < .5) this.panel.render(); if (this.done >= 1) this.next(); }
  }
  // the pen line under the title grows as you get there, then it gets ticked off
  draw(g, p) {
    if (!this.steps) return; const s = this.steps[Math.min(this.i, this.steps.length - 1)]; const w = p.pen(s.title, 46, 138, s.title.length > 18 ? 84 : 104); stroke(g, [[50, 168], [w * .4 + 40, 160], [w + 50, 166]], this.shown, 7, C.pen, this.i + 3);
    g.font = print(45, 500); g.fillStyle = C.ink; wrap(g, this.pc() ? s.pc : s.vr, 50, 252, 550, 57); p.text(`${this.i + 1} of ${this.steps.length}`, 50, 590, 32, 500, C.soft); p.text(this.pc() ? 'T: next' : 'Click a stick: next', 590, 590, 32, 500, C.soft, 'right'); if (this.done) tick(g, 440, 430, 120, Math.min(1, this.done * 3), 5);
  }
}
