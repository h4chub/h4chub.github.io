// Turns a mesh with a unique unwrap into a list of dirt texels that know where they are in the world.
// Used in the browser and by art2/reach.mjs, so both agree on every texel.
export const CELL = .25;
export function texels(g, M) { // g: {pos, uv (0..1), job, idx}. Returns arrays sorted by world cell
  const { pos, uv, job, idx } = g, own = new Int32Array(M * M).fill(-1), near = new Float32Array(M * M).fill(9), P = 1.35;
  const T = idx.length / 3, nrm = new Int8Array(T * 3); let lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
  for (let t = 0; t < T; t++) {
    const a = idx[t * 3], b = idx[t * 3 + 1], c = idx[t * 3 + 2]; if (!job[a]) continue;
    const ax = uv[a * 2] * M, ay = uv[a * 2 + 1] * M, bx = uv[b * 2] * M, by = uv[b * 2 + 1] * M, cx = uv[c * 2] * M, cy = uv[c * 2 + 1] * M;
    const e = [pos[b * 3] - pos[a * 3], pos[b * 3 + 1] - pos[a * 3 + 1], pos[b * 3 + 2] - pos[a * 3 + 2]], f = [pos[c * 3] - pos[a * 3], pos[c * 3 + 1] - pos[a * 3 + 1], pos[c * 3 + 2] - pos[a * 3 + 2]];
    const nx = e[1] * f[2] - e[2] * f[1], ny = e[2] * f[0] - e[0] * f[2], nz = e[0] * f[1] - e[1] * f[0], nl = Math.hypot(nx, ny, nz) || 1; nrm[t * 3] = nx / nl * 127; nrm[t * 3 + 1] = ny / nl * 127; nrm[t * 3 + 2] = nz / nl * 127;
    for (const v of [a, b, c]) for (let k = 0; k < 3; k++) { const q = pos[v * 3 + k]; if (q < lo[k]) lo[k] = q; if (q > hi[k]) hi[k] = q; }
    let ar = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax); const s = ar < 0 ? -1 : 1; if (Math.abs(ar) < 1e-6) continue;
    const E = [[ax, ay, bx, by], [bx, by, cx, cy], [cx, cy, ax, ay]].map(([x, y, X, Y]) => { const l = Math.hypot(X - x, Y - y) || 1e-9; return [x, y, (X - x) / l * s, (Y - y) / l * s]; });
    const x0 = Math.max(0, Math.floor(Math.min(ax, bx, cx) - P)), x1 = Math.min(M - 1, Math.ceil(Math.max(ax, bx, cx) + P)), y0 = Math.max(0, Math.floor(Math.min(ay, by, cy) - P)), y1 = Math.min(M - 1, Math.ceil(Math.max(ay, by, cy) + P));
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { // inside, or within a texel and a bit so edges filter cleanly
      const X = x + .5, Y = y + .5; let d = 0; for (const q of E) { const k = (X - q[0]) * q[3] - (Y - q[1]) * q[2]; if (k > d) d = k; }
      const i = y * M + x; if (d <= P && d < near[i]) { near[i] = d; own[i] = t; }
    }
  }
  let n = 0; for (let i = 0; i < own.length; i++) if (own[i] >= 0) n++;
  lo = lo.map(v => Math.floor(v / CELL) - 1); const D = hi.map((v, k) => Math.floor(v / CELL) + 2 - lo[k]), cells = D[0] * D[1] * D[2], start = new Uint32Array(cells + 1), cell = new Uint32Array(n), id = new Uint32Array(n), p = new Float32Array(n * 3);
  for (let i = 0, q = 0; i < own.length; i++) {
    const t = own[i]; if (t < 0) continue; const a = idx[t * 3], b = idx[t * 3 + 1], c = idx[t * 3 + 2], X = i % M + .5, Y = Math.floor(i / M) + .5, ax = uv[a * 2] * M, ay = uv[a * 2 + 1] * M, ux = uv[b * 2] * M - ax, uy = uv[b * 2 + 1] * M - ay, vx = uv[c * 2] * M - ax, vy = uv[c * 2 + 1] * M - ay, dt = ux * vy - uy * vx;
    let B = ((X - ax) * vy - (Y - ay) * vx) / dt, C = (ux * (Y - ay) - uy * (X - ax)) / dt; B = Math.max(0, Math.min(1, B)); C = Math.max(0, Math.min(1, C)); if (B + C > 1) { const w = B + C; B /= w; C /= w; } const A = 1 - B - C;
    for (let k = 0; k < 3; k++) p[q * 3 + k] = pos[a * 3 + k] * A + pos[b * 3 + k] * B + pos[c * 3 + k] * C;
    cell[q] = (Math.floor(p[q * 3] / CELL) - lo[0]) + D[0] * ((Math.floor(p[q * 3 + 1] / CELL) - lo[1]) + D[1] * (Math.floor(p[q * 3 + 2] / CELL) - lo[2])); start[cell[q] + 1]++; id[q++] = i;
  }
  for (let i = 0; i < cells; i++) start[i + 1] += start[i];
  const at = start.slice(), o = { M, n, lo, D, start, ti: new Uint32Array(n), px: new Int16Array(n), py: new Int16Array(n), pz: new Int16Array(n), nx: new Int8Array(n), ny: new Int8Array(n), nz: new Int8Array(n), job: new Uint8Array(n), edge: new Uint8Array(n) };
  for (let q = 0; q < n; q++) { const k = at[cell[q]]++, t = own[id[q]]; o.ti[k] = id[q]; o.px[k] = p[q * 3] * 1000; o.py[k] = p[q * 3 + 1] * 1000; o.pz[k] = p[q * 3 + 2] * 1000; o.nx[k] = nrm[t * 3]; o.ny[k] = nrm[t * 3 + 1]; o.nz[k] = nrm[t * 3 + 2]; o.job[k] = job[idx[t * 3]]; o.edge[k] = near[id[q]] > 0 ? 1 : 0; }
  return o;
}
// The .bin written by art2/bake.py: one array after another
export function unpack(buf, info) {
  const n = info.verts; let o = 0; const take = (T, c, k = n) => { const a = new T(buf, o, k * c); o += a.byteLength; return a; };
  const g = { pos: take(Float32Array, 3), tile: take(Float32Array, 2), lm: take(Uint16Array, 2), nor: take(Int8Array, 4), a: take(Uint8Array, 8), idx: take(Uint32Array, 1, info.idx) };
  g.uv = Float32Array.from(g.lm, v => v / 65535); g.job = new Uint8Array(n); for (let i = 0; i < n; i++) g.job[i] = g.a[i * 8 + 1]; return g; // a: material, job, gloss, glow, tint rgb
}
// Everything solid: the map plus an unseen box round it, so a half-open door is something to look through and not a way out
export function solid(g, info) { // what you bump into: everything not marked see-through, a box round the outside, and any extra blocks the map asks for (behind mirrors)
  const B = info.bounds; if (!B) return { pos: g.pos, idx: g.idx.slice() }; const keep = g.idx.filter((_, i) => g.a[g.idx[i - i % 3] * 8 + 7]), n = g.pos.length / 3, e = .04, boxes = [[B[0] - e, -.04, B[1] - e, B[2] + e, info.ceil + (info.over || .02), B[3] + e], ...(info.blocks || [])], pos = new Float32Array(n * 3 + 24 * boxes.length), idx = new Uint32Array(keep.length + 36 * boxes.length); pos.set(g.pos); idx.set(keep);
  boxes.forEach(([x0, y0, z0, x1, y1, z1], b) => { [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]].forEach((v, i) => pos.set(v, (n + b * 8 + i) * 3)); [0, 2, 1, 0, 3, 2, 4, 5, 6, 4, 6, 7, 0, 1, 5, 0, 5, 4, 1, 2, 6, 1, 6, 5, 2, 3, 7, 2, 7, 6, 3, 0, 4, 3, 4, 7].forEach((v, i) => { idx[keep.length + b * 36 + i] = n + b * 8 + v; }); }); return { pos, idx };
}
