// The map on the laptop: a sea chart that is worked out from the same formulas as the sea itself. Drag it, zoom in and out, tap a place, and set a marker to swim to.
import { clamp, lerp, smooth } from './geo.js';
import { PLACES, HOLE, FLOOR, SHELF, PLAIN, FAR, ground, edgeZ, biome, pinsNear, southZ, plainEdge, h3 } from './terrain.js';

const nf = new Intl.NumberFormat('en'), round = (d) => (d < 100 || d > FLOOR - 5 ? Math.round(d) : Math.round(d / 10) * 10), far = (d) => `${nf.format(round(d))} m`, font = (n, w = 600) => `${w} ${n}px "Barlow Semi Condensed", Arial, sans-serif`;
const WAYS = ['north', 'northeast', 'east', 'southeast', 'south', 'southwest', 'west', 'northwest'], way = (dx, dz) => WAYS[(Math.round(Math.atan2(dx, -dz) / (Math.PI / 4)) + 8) % 8];
const make = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text !== undefined) n.textContent = text; return n; };

/* ---------- the shape and the colour of the bottom ---------- */
export function bed(x, z, s = 0.01) { // how high the bottom is here, seen from above. Below zero is water
  if (z < edgeZ(x)) return ground(x, z, s);
  let y = z > plainEdge(x) ? PLAIN : z > southZ(x, SHELF) ? SHELF : -FLOOR; // the trench, the ledge and the wide plain
  for (const p of pinsNear(x, z, 56)) { const q = Math.hypot(x - p.x, z - p.z), top = p.isle ? 4 : p.top; y = Math.max(y, q < p.r * 0.92 ? top : q < p.r + 52 ? top - Math.max(0, q - p.r * 0.92) * (p.isle ? 0.55 : 0.16) - Math.max(0, q - p.r) ** 1.8 * 0.18 : -FLOOR); } return y;
}
const deepness = (d) => Math.log2(1 + Math.max(0, d)) / Math.log2(1 + FLOOR), hex = (s) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16)), LUT = new Uint8Array(1025 * 3);
{ const S = [[0, '#a5e0cf'], [2.5, '#7fd0c6'], [6, '#5abdbf'], [10, '#3fa3b1'], [15, '#30899f'], [22, '#266f8b'], [40, '#1d5876'], [124, '#143f5c'], [400, '#102f4a'], [1500, '#0d2640'], [3800, '#0b2036'], [6460, '#08172a'], [FLOOR, '#050d1c']].map(([d, c]) => [deepness(d), hex(c)]); for (let i = 0; i <= 1024; i++) { const t = i / 1024; let k = 0; while (k < S.length - 2 && S[k + 1][0] < t) k++; const f = clamp((t - S[k][0]) / (S[k + 1][0] - S[k][0])); for (let c = 0; c < 3; c++) LUT[i * 3 + c] = lerp(S[k][1][c], S[k + 1][1][c], f); } }
const LINES = [2, 5, 10, 15, 20, 30, 50, 100, 200, 500, 1000, 2000, 4000, 8000], N = 128, STEP = 2, M = N / STEP + 3; // N: dots along a tile. STEP: every second dot is worked out
const heights = new Float32Array(M * M), life = new Float32Array(M * M * 3);

function* paint(L, i, j, cv) { // one square of the chart, a few rows at a time
  const size = N / 2 ** L, s = size / (N / STEP), x0 = i * size, z0 = j * size; // metres
  for (let b = 0; b < M; b++) { for (let a = 0; a < M; a++) { const x = x0 + (a - 1) * s, z = z0 + (b - 1) * s, q = b * M + a, y = (heights[q] = bed(x, z, s)); const o = q * 3; life[o] = life[o + 1] = life[o + 2] = 0; if (y < -1.2 && y > -34 && z < 0) { const m = biome(x, z); life[o] = m.coral; life[o + 1] = m.grass; life[o + 2] = m.weed; } } if (b % 6 === 5) yield; }
  const g = cv.getContext('2d'), im = g.createImageData(N, N), D = im.data, one = size / N;
  for (let b = 0; b < N; b++) for (let a = 0; a < N; a++) {
    const u = a / STEP + 1, v = b / STEP + 1, ai = u | 0, bi = v | 0, fu = u - ai, fv = v - bi, q = bi * M + ai, h0 = heights[q], h1 = heights[q + 1], h2 = heights[q + M], h33 = heights[q + M + 1], y = (h0 * (1 - fu) + h1 * fu) * (1 - fv) + (h2 * (1 - fu) + h33 * fu) * fv, gx = ((h1 - h0) * (1 - fv) + (h33 - h2) * fv) / s, gz = ((h2 - h0) * (1 - fu) + (h33 - h1) * fu) / s, o = (b * N + a) * 4; let r, G, B;
    if (y > -0.4) { const k = smooth(0.4, 2.6, y); r = lerp(226, 104, k); G = lerp(206, 134, k); B = lerp(150, 84, k); } else { const t = ((deepness(-y) * 1024) | 0) * 3; r = LUT[t]; G = LUT[t + 1]; B = LUT[t + 2]; const w = q * 3, c = life[w] * 0.3, e = life[w + 1] * 0.42, f = life[w + 2] * 0.48; r = lerp(r, 214, c); G = lerp(G, 122, c); B = lerp(B, 104, c); r = lerp(r, 70, e); G = lerp(G, 138, e); B = lerp(B, 84, e); r = lerp(r, 142, f); G = lerp(G, 112, f); B = lerp(B, 46, f); }
    const up = y > -140 ? 2.4 : 0.5, nx = gx * up, nz = gz * up, lit = clamp(0.6 + (0.5 * (nx + nz) + 0.4) / Math.sqrt(1 + nx * nx + nz * nz), 0.52, 1.3); r *= lit; G *= lit; B *= lit; // light from the northwest, as on a paper map
    const steep = Math.hypot(gx, gz) * one, d = -y; let k = 0; if (steep > 1e-5) for (const l of LINES) { if (l > d + steep) break; const w = Math.abs(d - l) / steep; if (w < 0.9) k = Math.max(k, 1 - Math.max(0, w - 0.3) / 0.6); } if (k) { const dark = d < 60, m = k * (dark ? 0.34 : 0.3); r = lerp(r, dark ? 5 : 150, m); G = lerp(G, dark ? 40 : 205, m); B = lerp(B, dark ? 58 : 220, m); } // lines of the same depth
    D[o] = r; D[o + 1] = G; D[o + 2] = B; D[o + 3] = 255;
  }
  g.putImageData(im, 0, 0);
}

const drop = (g, x, y, s) => { g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x - s * 0.2, y - s * 0.7, x - s * 0.78, y - s * 0.95, x - s * 0.78, y - s * 1.55); g.arc(x, y - s * 1.55, s * 0.78, Math.PI, 0); g.bezierCurveTo(x + s * 0.78, y - s * 0.95, x + s * 0.2, y - s * 0.7, x, y); g.closePath(); };
const boat = (g, x, y, s) => { g.beginPath(); g.moveTo(x - s, y - s * 0.1); g.lineTo(x + s, y - s * 0.1); g.lineTo(x + s * 0.55, y + s * 0.6); g.lineTo(x - s * 0.55, y + s * 0.6); g.closePath(); g.moveTo(x - s * 0.05, y - s * 0.25); g.lineTo(x - s * 0.05, y - s * 1.15); g.lineTo(x + s * 0.65, y - s * 0.25); g.closePath(); };
const sub = (g, x, y, s) => { g.beginPath(); g.ellipse(x, y, s * 1.15, s * 0.55, 0, 0, Math.PI * 2); g.rect(x - s * 0.35, y - s * 0.95, s * 0.6, s * 0.6); };
const gem = (g, x, y, s) => { g.beginPath(); g.moveTo(x, y - s); g.lineTo(x + s, y); g.lineTo(x, y + s); g.lineTo(x - s, y); g.closePath(); };

export class Atlas {
  // o: { canvas, side, bar, P, touch, seen, met (found animals), spots {id: [x, z, depth]}, trail, sub(), mark(), setMark(m), animal(id), openAnimal(sp), sing(k) }
  constructor(o) {
    this.o = o; this.cv = o.canvas; this.g = this.cv.getContext('2d'); this.x = 0; this.z = -60; this.k = 1; this.goal = null; this.follow = true; this.tiles = new Map(); this.jobs = []; this.job = null; this.n = 0; this.pick = null; this.show = { life: true, path: true }; this.hits = []; this.fly = null; this.t = 0; this.first = true; this.listen();
  }
  get wide() { return this.w || 1; }
  start() { this.size(); if (this.first) { this.first = false; const reach = Math.max(230, Math.hypot(this.o.P.pos.x, this.o.P.pos.z) * 0); this.k = this.want = clamp(Math.min(this.w, this.h) / (reach * 2), this.least, 5); } if (this.follow) { this.x = this.o.P.pos.x; this.z = this.o.P.pos.z; } this.panel(); }
  get least() { return Math.min(this.w, this.h) / (2 * FAR * 1.04); }
  size() { const c = this.cv, w = c.clientWidth, h = c.clientHeight, q = Math.min(devicePixelRatio || 1, 2), W = Math.round(w * q), H = Math.round(h * q); if (c.width !== W || c.height !== H) { c.width = W; c.height = H; } this.w = w; this.h = h; this.q = q; }
  X(x) { return this.w / 2 + (x - this.x) * this.k; } Y(z) { return this.h / 2 + (z - this.z) * this.k; }
  at(px, py) { return [this.x + (px - this.w / 2) / this.k, this.z + (py - this.h / 2) / this.k]; }
  /* ---------- hands on the map ---------- */
  listen() {
    const c = this.cv, F = new Map(); let moved = 0, gap = 0; const spot = (e) => { const r = c.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    c.addEventListener('pointerdown', (e) => { if (e.button) return; c.setPointerCapture(e.pointerId); F.set(e.pointerId, spot(e)); if (F.size === 1) moved = 0; else moved = 99; gap = 0; this.fly = null; });
    c.addEventListener('pointermove', (e) => { const a = F.get(e.pointerId), b = spot(e); this.over = e.pointerType === 'mouse' ? b : null; if (!a) { c.style.cursor = this.near(b, 14) ? 'pointer' : ''; return; } const n = F.size, dx = (b[0] - a[0]) / n, dy = (b[1] - a[1]) / n; F.set(e.pointerId, b); moved += Math.abs(dx) + Math.abs(dy); if (moved > 6) { this.follow = false; this.x -= dx / this.k; this.z -= dy / this.k; c.classList.add('held'); } if (n === 2) { const [p, q] = [...F.values()], g = Math.hypot(p[0] - q[0], p[1] - q[1]); if (gap) this.zoom(g / gap, (p[0] + q[0]) / 2, (p[1] + q[1]) / 2, true); gap = g; } });
    const up = (e) => { const had = F.delete(e.pointerId); gap = 0; if (!F.size) c.classList.remove('held'); if (had && e.type === 'pointerup' && moved <= 6 && !F.size) this.tap(spot(e), e.pointerType === 'mouse' ? 16 : 26); }; c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up); c.addEventListener('pointerleave', () => { this.over = null; });
    c.addEventListener('wheel', (e) => { e.preventDefault(); const p = spot(e); this.zoom(Math.exp(-e.deltaY * (e.deltaMode ? 0.05 : 0.0016)), ...p); }, { passive: false });
    c.addEventListener('keydown', (e) => { const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (d) { e.preventDefault(); this.follow = false; this.fly = { x: (this.fly?.x ?? this.x) + (d[0] * 90) / this.k, z: (this.fly?.z ?? this.z) + (d[1] * 90) / this.k }; } else if (e.key === '+' || e.key === '=') this.zoom(1.5); else if (e.key === '-') this.zoom(1 / 1.5); else if (e.key === 'Enter') this.tap([this.w / 2, this.h / 2], 20); });
  }
  zoom(f, px = this.w / 2, py = this.h / 2, now) { const to = clamp((now ? this.k : this.want) * f, this.least, 6); this.want = to; if (this.follow && !now) { px = this.w / 2; py = this.h / 2; } this.pin = [px, py, ...this.at(px, py)]; if (now) this.scale(to); }
  scale(k) { this.k = k; const p = this.pin; if (p) { this.x = p[2] - (p[0] - this.w / 2) / k; this.z = p[3] - (p[1] - this.h / 2) / k; } }
  go(x, z, k) { this.follow = false; this.pin = null; this.fly = { x, z }; if (k && this.want < k) this.want = k; }
  me() { this.follow = true; this.fly = null; this.pin = null; if (this.want < 0.5) this.want = 1; }
  near([a, b], r) { let best = null, bd = r; for (const h of this.hits) { const d = Math.hypot(h.x - a, h.y - b) - (h.big || 0); if (d < bd) { bd = d; best = h; } } return best; }
  tap(p, r) { const h = this.near(p, r); this.o.sing?.(h ? 1 : 0); if (h) { this.choose(h.sel); return; } const [x, z] = this.at(...p); if (Math.hypot(x, z) > FAR) return; this.choose({ kind: 'spot', x, z }); }
  choose(sel) { this.pick = sel; this.panel(); this.o.side.scrollTop = 0; }
  /* ---------- beside the map ---------- */
  from(x, z) { const P = this.o.P.pos, dx = x - P.x, dz = z - P.z, d = Math.hypot(dx, dz); return d < 6 ? 'You are here' : `${far(d)} ${way(dx, dz)} of you`; }
  deepAt(x, z) { const y = bed(x, z); return y > -0.5 ? 'This is land.' : `The bottom is ${far(-y)} down.`; }
  panel() {
    const { side, seen, P } = this.o, out = [], s = this.pick, m = this.o.mark(), b = (text, fn, cls) => { const n = make('button', cls, text); n.type = 'button'; n.onclick = fn; return n; }, p = (t, c) => make('p', c, t);
    const marker = (x, z, y, name, id) => (m && Math.hypot(m.x - x, m.z - z) < 1 ? b('Remove the marker', () => { this.o.setMark(null); this.panel(); }, 'hot on') : b('Swim here: set marker', () => { this.o.setMark({ x, z, y, name, id }); this.panel(); }, 'hot'));
    if (s) {
      out.push(b('All places', () => this.choose(null), 'back')); const live = p('', 'where'); this.live = [live, s];
      if (s.kind === 'place') { const q = s.p, on = seen.has(q.id); const f = make('div', on ? 'shot' : 'shot none', on ? undefined : '?'); if (on) { const i = PLACES.indexOf(q); f.style.backgroundPosition = `${(i % 3) * 50}% ${Math.floor(i / 3) * 50}%`; f.setAttribute('role', 'img'); f.setAttribute('aria-label', q.name); } out.push(f, make('h3', '', on ? q.name : 'Not found yet'), live, p(on ? q.note : 'Nobody has written this place down. Swim there and see what it is.'), p(q.y < -60 ? `It lies ${far(-q.y)} deep${-q.y > 610 ? ', so take the submarine' : -q.y > 200 ? ', so take the metal suit or the submarine' : ''}.` : this.deepAt(q.x, q.z), 'dim'), marker(q.x, q.z, q.y, on ? q.name : 'Unknown place', q.id)); }
      else if (s.kind === 'life') { const a = this.o.animal(s.id); out.push(make('h3', '', a.name), live, p(`You met it here, ${far(s.d)} deep.`), b('Open its page', () => this.o.openAnimal(a)), marker(s.x, s.z, -s.d, a.name)); }
      else if (s.kind === 'boat') out.push(make('h3', '', 'Your boat'), live, p('The bangka waits here. You can also go back at any time with the Back to boat button.'), marker(0, 0, 0, 'Boat'));
      else if (s.kind === 'sub') out.push(make('h3', '', 'Your submarine'), live, p(`It waits ${far(Math.max(0, -this.o.sub().y))} deep. The compass already points to it.`));
      else if (s.kind === 'mark') out.push(make('h3', '', m?.name || 'Your marker'), live, p('The compass and the yellow arrow in the water lead you there.'), marker(m.x, m.z, m.y));
      else { const e = Math.round(s.x), n = Math.round(-s.z); out.push(make('h3', '', bed(s.x, s.z) > -0.5 ? 'Dry land' : 'This spot'), live, p(`${this.deepAt(s.x, s.z)}`), p(`${nf.format(Math.abs(n))} m ${n < 0 ? 'south' : 'north'} and ${nf.format(Math.abs(e))} m ${e < 0 ? 'west' : 'east'} of the boat`, 'dim')); if (bed(s.x, s.z) < -0.5) out.push(marker(s.x, s.z)); }
    } else {
      this.live = null; if (m) { const c = make('div', 'now'), t = make('b', '', m.name || 'Marker'), w = make('span'); this.live = [w, { kind: 'mark', x: m.x, z: m.z }]; c.append(t, w, b('Remove', () => { this.o.setMark(null); this.panel(); })); out.push(c); }
      out.push(make('h3', '', 'Places'), p(`${seen.size} of ${PLACES.length} found`, 'dim')); const L = make('ol'), away = (q) => Math.hypot(q.x - P.pos.x, q.z - P.pos.z);
      for (const q of [...PLACES].sort((a, c) => seen.has(c.id) - seen.has(a.id) || away(a) - away(c))) { const li = make('li'), n = b('', () => { this.choose({ kind: 'place', p: q, x: q.x, z: q.z }); this.go(q.x, q.z, 1.1); }, seen.has(q.id) ? 'ok' : ''), t = make('b', '', seen.has(q.id) ? q.name : 'Not found yet'); n.append(t, make('span', '', `${far(away(q))} ${way(q.x - P.pos.x, q.z - P.pos.z)}${q.y < -60 ? `, ${far(-q.y)} deep` : ''}`)); li.append(n); L.append(li); }
      out.push(L, p('Tap the map to set a marker anywhere.', 'dim'));
    }
    side.replaceChildren(...out); this.tell(); this.o.bar?.();
  }
  tell() { if (!this.live) return; const [n, s] = this.live, w = s.kind === 'boat' ? { x: 0, z: 0 } : s.kind === 'sub' ? this.o.sub() || s : s, t = this.from(w.x, w.z); if (n.textContent !== t) n.textContent = t; }
  /* ---------- the squares ---------- */
  tile(L, i, j) { return this.tiles.get(`${L},${i},${j}`); }
  ask(L, i, j, first) { const key = `${L},${i},${j}`; if (this.tiles.has(key)) return; if (this.job?.key === key) return; const q = this.jobs.find((e) => e.key === key); if (q) { q.n = this.n; return; } this.jobs[first ? 'unshift' : 'push']({ key, L, i, j, n: this.n }); }
  work(ms) {
    const t0 = performance.now(); do {
      if (!this.job) { this.jobs = this.jobs.filter((e) => this.n - e.n < 4); const e = this.jobs.shift(); if (!e) return; e.cv = document.createElement('canvas'); e.cv.width = e.cv.height = N; e.run = paint(e.L, e.i, e.j, e.cv); this.job = e; }
      if (this.job.run.next().done) { const e = this.job; this.tiles.set(e.key, { cv: e.cv, n: this.n, base: e.L <= -3 }); this.job = null; if (this.tiles.size > 260) for (const [k, v] of this.tiles) { if (this.tiles.size <= 220) break; if (!v.base && this.n - v.n > 3) this.tiles.delete(k); } }
    } while (performance.now() - t0 < ms);
  }
  chart(g) {
    const K = this.k * this.q, L = clamp(Math.ceil(Math.log2(K) - 0.35), -4, 3), size = N / 2 ** L, [x0, z0] = this.at(0, 0), [x1, z1] = this.at(this.w, this.h), out = [];
    for (let i = Math.floor(-FAR / 1024); i <= 1; i++) for (let j = Math.floor(-FAR / 1024); j <= 1; j++) this.ask(-3, i, j); // the whole sea in a few big squares, so there is always something to see
    for (let j = Math.floor(z0 / size); j * size < z1; j++) for (let i = Math.floor(x0 / size); i * size < x1; i++) out.push([i, j, Math.hypot((i + 0.5) * size - this.x, (j + 0.5) * size - this.z)]); out.sort((a, b) => a[2] - b[2]);
    g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; for (const [i, j] of out) { const px = Math.round(this.X(i * size) * this.q) / this.q, py = Math.round(this.Y(j * size) * this.q) / this.q, pw = Math.round(this.X((i + 1) * size) * this.q) / this.q - px, ph = Math.round(this.Y((j + 1) * size) * this.q) / this.q - py; let l = L, a = i, b = j, sx = 0, sy = 0, sw = N, e = this.tile(l, a, b); if (!e) this.ask(L, i, j); while (!e && l > -5) { sx = sx / 2 + (a & 1 ? N / 2 : 0); sy = sy / 2 + (b & 1 ? N / 2 : 0); sw /= 2; l--; a >>= 1; b >>= 1; e = this.tile(l, a, b); } if (e) { e.n = this.n; g.drawImage(e.cv, sx, sy, sw, sw, px, py, pw, ph); } }
  }
  /* ---------- everything on it ---------- */
  tick(dt) {
    const o = this.o, P = o.P.pos, c = this.cv; if (!c.clientWidth) return; this.t += dt; this.n++; if (c.clientWidth !== this.w || c.clientHeight !== this.h) this.size(); const e = 1 - Math.exp(-dt * 9);
    if (Math.abs(this.want / this.k - 1) > 0.001) this.scale(Math.exp(lerp(Math.log(this.k), Math.log(this.want), e))); else if (this.k !== this.want) { this.scale(this.want); this.pin = null; }
    if (this.follow) { this.x = lerp(this.x, P.x, e); this.z = lerp(this.z, P.z, e); } else if (this.fly) { this.x = lerp(this.x, this.fly.x, e * 0.7); this.z = lerp(this.z, this.fly.z, e * 0.7); if (Math.hypot(this.x - this.fly.x, this.z - this.fly.z) * this.k < 0.5) this.fly = null; } this.x = clamp(this.x, -FAR, FAR); this.z = clamp(this.z, -FAR, FAR);
    const g = this.g, w = this.w, h = this.h; g.setTransform(this.q, 0, 0, this.q, 0, 0); g.fillStyle = '#050d1c'; g.fillRect(0, 0, w, h); this.chart(g); this.work(7); if (this.n % 12 === 0) this.tell(); this.hits = []; const hit = (x, y, sel, big) => this.hits.push({ x, y, sel, big }), inside = (x, y, m = 14) => x > -m && y > -m && x < w + m && y < h + m;
    g.lineJoin = 'round'; g.lineCap = 'round'; g.textBaseline = 'middle'; this.edge(g); this.depths(g);
    if (this.show.path && o.trail.length > 1) { g.beginPath(); let pen = false; for (const q of [...o.trail, o.trail.at(-1) && Math.hypot(o.trail.at(-1)[0] - P.x, o.trail.at(-1)[1] - P.z) < 40 ? [P.x, P.z] : null]) { if (!q) { pen = false; continue; } if (pen) g.lineTo(this.X(q[0]), this.Y(q[1])); else g.moveTo(this.X(q[0]), this.Y(q[1])); pen = true; } g.strokeStyle = 'rgba(4,20,28,.55)'; g.lineWidth = 4.5; g.stroke(); g.strokeStyle = '#ffd43a'; g.lineWidth = 2; g.setLineDash([1, 6]); g.stroke(); g.setLineDash([]); }
    if (this.show.life) for (const id of Object.keys(o.spots)) { const [x, z, d] = o.spots[id], a = this.X(x), b = this.Y(z); if (!inside(a, b) || !o.met.has(id)) continue; const on = this.pick?.kind === 'life' && this.pick.id === id; g.beginPath(); g.arc(a, b, on ? 6 : 3.6, 0, 7); g.fillStyle = on ? '#fff' : '#ffb29c'; g.fill(); g.strokeStyle = 'rgba(4,20,28,.8)'; g.lineWidth = 1.6; g.stroke(); hit(a, b, { kind: 'life', id, x, z, d }, -5); if (on || this.k > 3.4) this.label(g, o.animal(id).name, a, b, on ? '#fff' : '#ffd9cd', on ? 15 : 13); }
    for (const p of PLACES) { const a = this.X(p.x), b = this.Y(p.z), on = o.seen.has(p.id), hot = this.pick?.p === p; if (!inside(a, b)) continue; gem(g, a, b, hot ? 12 : 9); g.fillStyle = on ? '#fff7e2' : '#5fe3ea'; g.fill(); g.strokeStyle = 'rgba(4,20,28,.85)'; g.lineWidth = 2; g.stroke(); if (!on) { g.fillStyle = '#05222e'; g.font = font(hot ? 16 : 13, 700); g.textAlign = 'center'; g.fillText('?', a, b + 0.5); } hit(a, b, { kind: 'place', p, x: p.x, z: p.z }); if (on || hot || (p.y < -60 && this.k > 0.3)) this.label(g, on ? p.name : p.y < -60 ? `${nf.format(round(-p.y))} m deep` : 'Not found yet', a, b, on ? '#fff7e2' : '#a9eff2', 15, 13); }
    { const a = clamp(this.X(0), 24, w - 24), b = clamp(this.Y(0), 26, h - 24); boat(g, a, b, 11); g.strokeStyle = 'rgba(4,20,28,.85)'; g.lineWidth = 3; g.stroke(); g.fillStyle = '#ffd43a'; g.fill(); this.label(g, 'Boat', a, b, '#ffd43a', 15, 15); hit(a, b, { kind: 'boat', x: 0, z: 0 }); } const S = o.sub(); if (S) { const a = this.X(S.x), b = this.Y(S.z); if (inside(a, b)) { sub(g, a, b, 11); g.strokeStyle = 'rgba(4,20,28,.85)'; g.lineWidth = 3; g.stroke(); g.fillStyle = '#ffd43a'; g.fill(); this.label(g, 'Submarine', a, b, '#ffd43a', 15, 17); hit(a, b, { kind: 'sub', x: S.x, z: S.z }); } }
    if (this.pick?.kind === 'spot') { const a = this.X(this.pick.x), b = this.Y(this.pick.z); g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); g.arc(a, b, 9, 0, 7); for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { g.moveTo(a + i * 5, b + j * 5); g.lineTo(a + i * 15, b + j * 15); } g.stroke(); }
    const m = o.mark(); { const a = this.X(P.x), b = this.Y(P.z); if (m) { const c0 = this.X(m.x), d0 = this.Y(m.z); g.strokeStyle = 'rgba(255,106,77,.9)'; g.lineWidth = 2; g.setLineDash([7, 6]); g.lineDashOffset = -this.t * 16; g.beginPath(); g.moveTo(a, b); g.lineTo(c0, d0); g.stroke(); g.setLineDash([]); drop(g, c0, d0, 14); g.fillStyle = '#ff6a4d'; g.fill(); g.strokeStyle = '#fff7e2'; g.lineWidth = 2; g.stroke(); g.beginPath(); g.arc(c0, d0 - 21.5, 4, 0, 7); g.fillStyle = '#fff7e2'; g.fill(); hit(c0, d0 - 14, { kind: 'mark', x: m.x, z: m.z }, 4); }
      const yaw = o.P.yaw, R = 62, fan = g.createRadialGradient(a, b, 4, a, b, R); fan.addColorStop(0, 'rgba(255,247,226,.5)'); fan.addColorStop(1, 'rgba(255,247,226,0)'); g.fillStyle = fan; g.beginPath(); g.moveTo(a, b); g.arc(a, b, R, -Math.PI / 2 - yaw - 0.55, -Math.PI / 2 - yaw + 0.55); g.closePath(); g.fill(); const r = 11 + (this.t % 2.2) * 11; g.beginPath(); g.arc(a, b, r, 0, 7); g.strokeStyle = `rgba(255,247,226,${0.6 * (1 - (this.t % 2.2) / 2.2)})`; g.lineWidth = 2; g.stroke();
      g.save(); g.translate(a, b); g.rotate(-yaw); g.beginPath(); g.moveTo(0, -12); g.lineTo(8.5, 9.5); g.lineTo(0, 4.5); g.lineTo(-8.5, 9.5); g.closePath(); g.strokeStyle = '#fff7e2'; g.lineWidth = 4; g.stroke(); g.fillStyle = '#d9331f'; g.fill(); g.restore(); }
    this.frame(g);
  }
  label(g, s, x, y, c, n = 15, off = 13) { g.font = font(n, 700); const left = x > this.w - g.measureText(s).width - off - 18; g.textAlign = left ? 'right' : 'left'; const o = left ? -off : off; g.lineWidth = 4; g.strokeStyle = 'rgba(4,22,32,.82)'; g.strokeText(s, x + o, y); g.fillStyle = c; g.fillText(s, x + o, y); }
  edge(g) { const a = this.X(0), b = this.Y(0); g.strokeStyle = 'rgba(255,106,77,.75)'; g.lineWidth = 2; g.setLineDash([10, 8]); g.beginPath(); g.arc(a, b, FAR * this.k, 0, 7); g.stroke(); g.setLineDash([]); }
  depths(g) { // numbers in the water, as on a real chart
    let s = 5; for (const n of [10, 20, 50, 100, 200, 500, 1000]) { if (s * this.k >= 74) break; s = n; } const [x0, z0] = this.at(0, 0), [x1, z1] = this.at(this.w, this.h); this.sounds ||= new Map(); if (this.sounds.size > 4000) this.sounds.clear(); g.textAlign = 'center'; g.font = font(12.5, 500);
    for (let i = Math.floor(x0 / s); i * s < x1; i++) for (let j = Math.floor(z0 / s); j * s < z1; j++) { const x = (i + 0.2 + 0.6 * h3(i, j, 81)) * s, z = (j + 0.2 + 0.6 * h3(i, j, 82)) * s; if (Math.hypot(x, z) > FAR) continue; const key = `${s},${i},${j}`; let y = this.sounds.get(key); if (y === undefined) this.sounds.set(key, (y = bed(x, z))); if (y > -1) continue; g.fillStyle = y > -14 ? 'rgba(4,48,66,.62)' : 'rgba(190,226,232,.5)'; g.fillText(nf.format(round(-y)), this.X(x), this.Y(z)); }
  }
  frame(g) { // the edge of the chart is a ruler: each light or dark piece is the same number of metres
    let s = 10; for (const n of [20, 50, 100, 200, 500, 1000]) { if (s * this.k >= 58) break; s = n; } const w = this.w, h = this.h, T = 7, cream = '#e8e4d2', ink = '#0a2a38'; g.fillStyle = ink; g.fillRect(0, 0, w, T); g.fillRect(0, h - T, w, T); g.fillRect(0, 0, T, h); g.fillRect(w - T, 0, T, h); g.fillStyle = cream; const [x0, z0] = this.at(0, 0), [x1, z1] = this.at(w, h);
    for (let i = Math.floor(x0 / s); i * s < x1; i++) if (i & 1) for (const y of [1.5, h - T + 1.5]) { const a = Math.max(1.5, this.X(i * s)), b = Math.min(w - 1.5, this.X((i + 1) * s)); if (b > a) g.fillRect(a, y, b - a, T - 3); } for (let j = Math.floor(z0 / s); j * s < z1; j++) if (j & 1) for (const x of [1.5, w - T + 1.5]) { const a = Math.max(1.5, this.Y(j * s)), b = Math.min(h - 1.5, this.Y((j + 1) * s)); if (b > a) g.fillRect(x, a, T - 3, b - a); }
    const px = s * this.k, a = 18, b = h - 22; g.fillStyle = 'rgba(4,22,32,.8)'; g.beginPath(); g.roundRect(a - 4, b - 12, px + 66, 24, 5); g.fill(); g.fillStyle = cream; g.fillRect(a + 2, b - 3, px, 5); g.fillStyle = ink; g.fillRect(a + 3, b - 2, px / 2 - 1, 3); g.fillStyle = cream; g.font = font(13, 700); g.textAlign = 'left'; g.fillText(`${nf.format(s)} m`, a + px + 9, b + 0.5);
  }
}
export { way, far, round };
