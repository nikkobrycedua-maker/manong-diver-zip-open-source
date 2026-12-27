// Fish. The body is one smooth skin with a gill cover, cheeks and lips worked into it. Everything is about one unit long, nose toward +z.
import { T, detail, Build, col, lerp, clamp, smooth, TAU, xf, loft, sample, fin, tube, ball, box, cone } from './geo.js';

export const V = (h) => (h && h.isColor ? h : col(h)), dim = (c, k) => V(c).clone().multiplyScalar(k);
// Dark back, pale belly: the way most ocean animals hide in open water.
export function shade(top, belly, side) {
  const t = V(top), b = V(belly), s = side !== undefined ? V(side) : null, c = new T.Color();
  return (ny) => { if (s) { return ny > 0.1 ? c.copy(s).lerp(t, smooth(0.1, 0.75, ny)) : c.copy(b).lerp(s, smooth(-0.75, 0.05, ny)); } return c.copy(b).lerp(t, smooth(-0.35, 0.4, ny)); };
}
const tables = new WeakMap(), TN = 900;
export function profAt(sec, z) { // body half width, half height and centre at a given z. Worked out once for each body, then read from a table.
  let q = tables.get(sec); if (!q) { const z0 = sec[0][0], z1 = sec[sec.length - 1][0], a = new Float64Array((TN + 1) * 3); let t = 0; const find = (Z) => { let lo = t, hi = 1; for (let i = 0; i < 20; i++) { const m = (lo + hi) / 2; if (sample(sec, m)[0] > Z) lo = m; else hi = m; } return (t = lo); }; for (let i = 0; i <= TN; i++) { const v = sample(sec, find(lerp(z0, z1, i / TN))); a[i * 3] = v[1]; a[i * 3 + 1] = v[2]; a[i * 3 + 2] = v[3] || 0; } tables.set(sec, q = { z0, z1, a }); }
  const u = clamp((z - q.z0) / (q.z1 - q.z0)) * TN, i = Math.min(Math.floor(u), TN - 1), k = u - i, a = q.a, e = i * 3; return [z, a[e] + (a[e + 3] - a[e]) * k, a[e + 1] + (a[e + 4] - a[e + 1]) * k, a[e + 2] + (a[e + 5] - a[e + 2]) * k];
}
// how fine the skin is: 2 for an animal you meet alone, 1 in a group, 0 in a big school or far away
export const fine = (a, b, c) => (detail.q < 1 ? c : detail.fin > 1 ? a : detail.fin ? b : c);

// A body with a skin. px, py above 1 pinch the cross section (a fish is narrow at its back and belly). bump(z, a) pushes the skin out. mask(z, a) is 1 where there are no scales.
export function flesh(sec, { seg = 40, rings = 80, px = 1, py = 1, bump = null, mask = null } = {}) {
  if (detail.q < 1) { seg = Math.max(6, Math.round(seg * detail.q)); rings = Math.max(sec.length + 1, Math.round(rings * detail.q)); }
  const p = [], ray = [], idx = [], pw = (v, k) => (k === 1 ? v : Math.sign(v) * Math.abs(v) ** k);
  for (let r = 0; r <= rings; r++) { const [z, w0, h0, y] = sample(sec, r / rings), w = Math.max(w0, 0.0008), h = Math.max(h0, 0.0008);
    for (let s = 0; s < seg; s++) { const a = (s / seg) * TAU, c = Math.cos(a), n = Math.sin(a), d = bump ? bump(z, a, w, h) : 0, l = d ? Math.hypot(c * h, n * w) || 1 : 1; p.push(w * pw(c, px) + (c * h / l) * d, y + h * pw(n, py) + (n * w / l) * d, z); ray.push(mask ? mask(z, a) : 0); } }
  for (let r = 0; r < rings; r++) for (let s = 0; s < seg; s++) { const a = r * seg + s, b = r * seg + ((s + 1) % seg), c = a + seg, d = b + seg; idx.push(a, c, b, b, c, d); }
  const cap = (r, f) => { const c = p.length / 3, [z, , , y] = sample(sec, r / rings); p.push(0, y, z); ray.push(mask ? mask(z, 0) : 0); for (let s = 0; s < seg; s++) { const a = r * seg + s, b = r * seg + ((s + 1) % seg); if (f) idx.push(c, a, b); else idx.push(c, b, a); } };
  cap(0, true); cap(rings, false);
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('ray', new T.Float32BufferAttribute(ray, 1)); g.setIndex(idx); g.computeVertexNormals(); return g;
}

// One eye on each side: a flat dome that lies in the skin, with a dark pupil, a thin bright ring and an iris that is darker above, and a rim of skin around it.
// n: which way it looks. slit: 0 a round pupil, above 0 a wide one (octopus), below 0 a tall one (shark)
export function eyeball(b, p, n, r, { iris = 0xa59a70, pupil = 0x030405, glow = 0, rim = null, open = 0.5, slit = 0, dome = 0.5, m = null, only = 0, jt = null } = {}) { // only: 1 or -1 for an eye on one side
  const R = fine(10, 7, 4), S = fine(26, 16, 9), pos = [], cs = [], idx = [], I = V(iris), P = V(pupil), c = new T.Color();
  for (let i = 0; i <= R; i++) for (let j = 0; j < S; j++) { const q = i / R, a = (j / S) * TAU, y = Math.sin(a) * q, z = Math.cos(a) * q; pos.push(dome * r * (Math.sqrt(Math.max(0, 1 - q * q * 0.96)) - 0.2), y * r, z * r);
    const e = Math.hypot(z * (slit > 0 ? 1 - slit * 0.45 : 1 - slit), y * (slit > 0 ? 1 + slit : 1 + slit * 0.45)) / open; if (e < 1) c.copy(P); else if (e < 1.16) c.copy(I).lerp(V(0xffffff), 0.16 * Math.min(1, I.r + I.g + I.b)); else c.copy(I).multiplyScalar((0.66 + 0.16 * Math.sin(a * 23)) * lerp(1, 0.42, smooth(-0.1, 0.8, y))); if (q > 0.9) c.multiplyScalar(0.25); cs.push(c.r, c.g, c.b); }
  for (let i = 0; i < R; i++) for (let j = 0; j < S; j++) { const a = i * S + j, d = i * S + ((j + 1) % S), e = a + S, f = d + S; idx.push(a, d, e, d, f, e); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); let k = 0;
  const q = new T.Quaternion().setFromUnitVectors(new T.Vector3(1, 0, 0), new T.Vector3(...n).normalize()), M = new T.Matrix4().compose(new T.Vector3(...p), q, new T.Vector3(1, 1, 1)); if (m) M.premultiply(m);
  const paint = () => { const i = (k++ % (cs.length / 3)) * 3; return c.setRGB(cs[i], cs[i + 1], cs[i + 2]); };
  const put = (geo, color, opt) => { if (jt) opt = { ...opt, jt }; if (!only) b.pair(geo, color, opt); else b.add(geo, color, only > 0 ? opt : { ...opt, m: new T.Matrix4().makeScale(-1, 1, 1).multiply(opt.m) }); }; put(g, paint, { m: M, glow, part: -100 });
  if (rim !== null && detail.q === 1) put(new T.TorusGeometry(r * 1.02, r * 0.13, fine(8, 6, 4), fine(26, 16, 9)), rim, { m: M.clone().multiply(xf({ r: [0, Math.PI / 2, 0] })) });
}

// Bends the straight lines of an outline into curves
export function curvy(pts, n = 3) {
  const out = [], N = pts.length; if (detail.q < 1) return pts; if (detail.fin < 1) n = 2;
  for (let i = 0; i < N - 1; i++) for (let k = 0; k < n; k++) { const t = k / n, g = (j) => pts[clamp(j, 0, N - 1)], a = g(i - 1), b = g(i), c = g(i + 1), d = g(i + 2), f = (j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3); out.push([f(0), f(1)]); }
  out.push(pts[N - 1]); return out;
}
// A fin that is bent like a hand: cup is how far its tip curls sideways
export function blade(pts, { cup = 0, n = 3, thick = 1, rays = 1 } = {}) {
  const g = fin(curvy(pts, n), { thick, rays }); if (cup) { const P = g.attributes.position; for (let i = 0; i < P.count; i++) P.setX(i, P.getX(i) + cup * Math.max(P.getY(i), 0) ** 2); g.computeVertexNormals(); } return g;
}

// Painted patterns are taken from five points around each one, so that their edges are smooth
export function soften(paint, dz, dy, dx = 0) { const out = new T.Color(), near = detail.q === 1 && detail.fin > 0; return (c0, x, y, z, ny) => { if (!near) return paint(c0, x, y, z, ny) || c0; out.setRGB(0, 0, 0); for (const [i, j] of [[0, 0], [1, 1], [-1, 1], [1, -1], [-1, -1]]) { const c = c0.clone(); out.add(paint(c, x + i * dx, y + j * dy, z + (dx ? j : i) * dz, ny) || c); } return out.multiplyScalar(0.2).clone(); }; }
// Puts a fin at p, pointing along dir, with its flat side facing nrm
export function aim(p, dir, nrm) { const Y = new T.Vector3(...dir).normalize(), X = new T.Vector3(...nrm); X.addScaledVector(Y, -X.dot(Y)).normalize(); const Z = new T.Vector3().crossVectors(X, Y); return new T.Matrix4().makeBasis(X, Y, Z).setPosition(...p); }
// Marks a fin that beats up and down by itself: the shader moves each point by how far it is from the root
export function flap(g, k = 1) { const P = g.attributes.position, R = g.attributes.ray; for (let i = 0; i < P.count; i++) R.setX(i, R.getX(i) + 1000 * Math.round(clamp(P.getY(i) * k * 200, 0, 200))); return g; }

const tails = {
  fork: (s) => [[-0.345, 0.028], [-0.385, s * 0.36], [-0.44, s * 0.74], [-0.52, s * 1.02], [-0.56, s * 1.06], [-0.542, s * 0.78], [-0.51, s * 0.4], [-0.485, 0.0], [-0.51, -s * 0.4], [-0.542, -s * 0.78], [-0.56, -s * 1.06], [-0.52, -s * 1.02], [-0.44, -s * 0.74], [-0.385, -s * 0.36], [-0.345, -0.028]],
  lunate: (s) => [[-0.375, 0.016], [-0.395, s * 0.36], [-0.43, s * 0.8], [-0.51, s * 1.22], [-0.53, s * 1.2], [-0.478, s * 0.72], [-0.445, s * 0.3], [-0.432, 0], [-0.445, -s * 0.3], [-0.478, -s * 0.72], [-0.53, -s * 1.2], [-0.51, -s * 1.22], [-0.43, -s * 0.8], [-0.395, -s * 0.36], [-0.375, -0.016]],
  round: (s) => [[-0.35, 0.04], [-0.39, s * 0.55], [-0.45, s * 0.8], [-0.495, s * 0.74], [-0.52, s * 0.42], [-0.528, 0], [-0.52, -s * 0.42], [-0.495, -s * 0.74], [-0.45, -s * 0.8], [-0.39, -s * 0.55], [-0.35, -0.04]],
  point: (s) => [[-0.2, s * 0.5], [-0.4, s * 0.25], [-0.6, 0], [-0.4, -s * 0.25], [-0.2, -s * 0.5]],
};
const std = [[0.5, 0.06, 0.05, -0.05], [0.475, 0.3, 0.24, -0.04], [0.44, 0.52, 0.44, -0.01], [0.38, 0.72, 0.68], [0.29, 0.9, 0.87], [0.14, 1, 1], [-0.04, 0.9, 0.93], [-0.2, 0.6, 0.64], [-0.31, 0.29, 0.33], [-0.385, 0.12, 0.2]];
const profs = {
  std,
  torpedo: [[0.5, 0.05, 0.04], [0.47, 0.3, 0.24], [0.42, 0.55, 0.47], [0.33, 0.82, 0.74], [0.2, 0.97, 0.94], [0.06, 1, 1], [-0.12, 0.76, 0.78], [-0.26, 0.4, 0.42], [-0.35, 0.18, 0.15], [-0.4, 0.1, 0.09]],
  long: [[0.5, 0.1, 0.08], [0.47, 0.34, 0.3], [0.42, 0.62, 0.54], [0.34, 0.9, 0.8], [0.18, 1, 1], [-0.02, 0.92, 0.95], [-0.2, 0.62, 0.68], [-0.32, 0.36, 0.4], [-0.39, 0.18, 0.24]],
  taper: [[0.5, 0.12, 0.1], [0.485, 0.4, 0.4, 0.02], [0.45, 0.68, 0.72, 0.05], [0.37, 1, 1, 0.04], [0.22, 0.86, 0.92], [0.02, 0.5, 0.62], [-0.18, 0.26, 0.36], [-0.36, 0.1, 0.16], [-0.55, 0.02, 0.03]],
  big: [[0.5, 0.35, 0.3], [0.485, 0.62, 0.58], [0.45, 0.85, 0.8], [0.36, 1, 1], [0.18, 0.92, 0.9], [-0.02, 0.6, 0.62], [-0.2, 0.34, 0.38], [-0.33, 0.18, 0.24], [-0.4, 0.1, 0.18]],
  tad: [[0.5, 0.25, 0.16], [0.485, 0.55, 0.42], [0.45, 0.82, 0.72], [0.36, 1, 1], [0.2, 0.86, 0.86], [0.02, 0.42, 0.5], [-0.18, 0.2, 0.32], [-0.38, 0.08, 0.16], [-0.54, 0.01, 0.03]],
  oval: [[0.5, 0.1, 0.05, -0.12], [0.47, 0.34, 0.17, -0.1], [0.42, 0.58, 0.42, -0.04], [0.34, 0.8, 0.74], [0.2, 0.97, 0.97], [0.04, 1, 1], [-0.14, 0.8, 0.86], [-0.27, 0.46, 0.5], [-0.345, 0.22, 0.2], [-0.39, 0.12, 0.16]],
  snout: [[0.5, 0.12, 0.035, -0.1], [0.455, 0.26, 0.06, -0.09], [0.4, 0.42, 0.16, -0.06], [0.33, 0.72, 0.56, 0], [0.22, 0.95, 0.92], [0.06, 1, 1], [-0.12, 0.8, 0.86], [-0.25, 0.46, 0.48], [-0.33, 0.24, 0.16], [-0.385, 0.12, 0.12]],
};

export function fish(o) {
  const { h = 0.3, w = 0.14, top = 0x3a6a8a, belly = 0xdfeaf0, side, paint, tail = 'fork', tailS = 0.16, eyeR = 0.022, eyeZ = 0.4, eyeY = 0.25, eyeO, finC, dorsal = [[0.2, -0.22, 0.09]], anal = [[-0.08, -0.26, 0.07]], pect = Math.min(0.13, 0.045 + h * 0.29), pectZ = 0.22, pelvic = 0.07, fang = 0, jaw = 0, spots = 0, spotC = 0x7fe8ff, lure = 0, lureC = 0x9ffcff, chin = 0, glow = 0, scutes = 0, bill = 0, amp = 0.09, freq = 5, k = 4.5, spiny = 0, margin = null, falc = tail === 'lunate', finlets = null } = o;
  const b = new Build(), sec = (o.sec || profs[o.prof || 'std']).map(([z, a, c, y = 0]) => [z, a * w / 2, c * h / 2, y * h / 2]), skin = o.skin ?? (o.prof === 'big' || o.prof === 'tad' ? 2 : 1), jawed = jaw || fang;
  const sh = shade(top, belly, side), gz = pectZ + 0.045, cover = !o.sec && w < h * 1.35 ? 0.06 * w : 0, edgeZ = (n) => gz - 0.036 * Math.cos(n * 1.35), dk = new T.Color(0.045, 0.03, 0.03);
  // the gill cover: a plate that starts behind the eye and ends in a sharp edge, with a dark gap behind it
  const plate = (z, n) => { const d = z - edgeZ(n), m = 1 - smooth(0.62, 0.92, Math.abs(n + 0.1)); return [m * (d < 0 ? 0 : smooth(0, 0.006, d) * (1 - 0.85 * smooth(0.015, 0.13, d))), m * Math.exp(-(((d + 0.004) / 0.007) ** 2))]; };
  const bump = (z, a) => { const n = Math.sin(a); if (!cover || z < 0.1 || z > 0.44) return 0; const [u, g] = plate(z, n); return cover * (u - 0.45 * g); };
  const seg = fine(56, 28, 18), rings = fine(132, 54, 30), soft = paint ? soften(paint, 0.36 / rings, 0.7 * h / seg) : null;
  const body = (x, y, z, nx, ny) => { let c = sh(ny).clone(); if (paint) c = soft(c, x, y, z, ny); if (cover && z > 0.1 && z < 0.4) { const [, bh, by] = [0, ...profAt(sec, z).slice(2)], g = plate(z, clamp((y - by) / (bh || 1), -1, 1))[1]; if (g > 0.02) c.lerp(dk, g * 0.7); } return c; };
  b.add(flesh(sec, { seg, rings, px: skin === 1 ? 1.16 : 1.05, bump, mask: skin === 1 ? (z) => smooth(0.2, 0.34, z) * 0.85 : null }), body, { glow });
  const F = V(finC ?? top), M = margin === null ? null : V(margin), root = dim(F, 0.8);
  const pale = F.clone().lerp(new T.Color(1, 1, 1), 0.16), fc = (e = null) => (x, y, z) => { let c = F.clone(); if (e) { const q = e(z, y); c.copy(root).lerp(F, smooth(0, 0.5, q)).lerp(pale, smooth(0.5, 1, q)); } if (paint && o.paintFins) c = paint(c, x, y, z, 0) || c; if (M && e) c.lerp(M, smooth(0.86, 0.97, e(z, y))); return c; };
  if (tail) { const pts = tails[tail](tailS); b.add(blade(pts, { n: tail === 'point' ? 3 : 2 }), fc((z) => clamp((-0.37 - z) / 0.17))); }
  // back and belly fins stand on the outline of the body. spiny: hard spines in the front part, with the skin cut in between them
  const edge = (z0, z1, hh, up, sweep = 0.05, spin = 0) => { const n = fine(spin ? 27 : 16, spin ? 21 : 10, 7), base = [], tip = [], bh = (z) => { const [, , q, y] = profAt(sec, z); return [q, y]; };
    for (let i = 0; i <= n; i++) { const t = i / n, z = lerp(z0, z1, t), [q, by] = bh(z), ez = z - sweep * Math.sin(Math.PI * (0.15 + 0.85 * t) * 0.9) - sweep * 0.3; let H = Math.sin(Math.PI * (0.1 + 0.8 * t)) ** 0.65 * (1 - t * 0.42); if (spin && t < spin) { const s = t / spin; H = (0.35 + 0.65 * Math.sin(Math.PI * (0.12 + 0.62 * s))) * (i % 2 ? 1 : 0.7) * 0.92; } let zt = ez; if (falc && !spin) { H = smooth(-0.02, 0.2, t) * (0.98 * (1 - t) ** 2.6 + 0.13 * (1 - 0.7 * t)); zt = z - hh * 0.62 * H ** 1.25 - 0.008; } base.push([z, by + up * q * 0.9]); tip.push([zt, by + up * (q * 0.9 + hh * H)]); }
    const g = fin([...base, ...tip.reverse()], { rays: 1 }), P = g.attributes.position, R = g.attributes.ray; for (let i = 0; i < P.count; i++) R.setX(i, 200 + ((P.getZ(i) + 0.45 * up * P.getY(i)) - z0) / 0.0125); return [g, (z, y) => { const [q, by] = bh(z + sweep * 0.5); return clamp((up * (y - by) - q * 0.9) / hh); }]; };
  for (const [a, c, hh, sw] of dorsal) { const [g, e] = edge(a, c, hh, 1, sw, spiny && a > 0.05 ? spiny : 0); b.add(g, fc(e)); }
  for (const [a, c, hh, sw] of anal) { const [g, e] = edge(a, c, hh, -1, sw); b.add(g, fc(e)); }
  if (finlets !== null) for (let i = 0; i < 8; i++) { const z = -0.17 - i * 0.026, s = 1 - i * 0.07; for (const u of [1, -1]) { if (u < 0 && i < 1) continue; const [, , q, y] = profAt(sec, z); b.add(blade([[0, 0], [-0.006, 0.013 * s], [-0.021, 0.021 * s], [-0.017, 0.006], [-0.02, 0]], { n: 1 }), finlets, { m: xf({ p: [0, y + u * q * 0.93, z], r: [0, 0, u > 0 ? 0 : Math.PI] }) }); } } // the row of small fins on a tuna's tail
  if (pect) { const [, pw, ph, py] = profAt(sec, pectZ), L = pect; b.pair(flap(blade(tail === 'lunate' ? [[0.017, 0], [0.018, L * 0.4], [0.004, L * 0.85], [-0.02, L * 1.25], [-0.027, L * 1.22], [-0.026, L * 0.8], [-0.03, L * 0.35], [-0.018, 0]] : [[0.02, 0], [0.033, L * 0.35], [0.027, L * 0.75], [0.008, L * 1.04], [-0.012, L * 1.06], [-0.038, L * 0.84], [-0.05, L * 0.58], [-0.044, L * 0.3], [-0.02, 0]], { cup: -0.9 / Math.max(L * 9, 1), n: 2, rays: 1.2 })), (x, y, z) => fc()(x, y, z).lerp(root, 0.35), { m: aim([pw * 0.95, py - ph * 0.22, pectZ - 0.004], [0.5, -0.3, -0.82], [1, 0.12, 0.35]) }); }
  if (pelvic) { const [, pw, ph, py] = profAt(sec, 0.14), L = pelvic; b.pair(flap(blade([[0.022, 0], [0.012, L * 0.6], [-0.02, L], [-0.046, L * 0.92], [-0.048, L * 0.5], [-0.02, 0]], { n: 2 }), 0.5), F, { m: aim([pw * 0.3, py - ph * 0.9, 0.14], [0.3, -0.72, -0.62], [1, 0.3, 0]) }); }
  const spot = (z, a, lift = 0) => { const [, ew, eh, ey] = profAt(sec, z), [, w2, h2] = profAt(sec, z + 0.02), [, w3, h3] = profAt(sec, z - 0.02), c = Math.cos(a), s = Math.sin(a), n = new T.Vector3(c * eh, s * ew, (ew * eh) * ((Math.abs(c) * (w3 - w2) + Math.abs(s) * (h3 - h2)) / 0.04) / Math.max(ew, eh, 1e-3)).normalize(); return { p: [ew * c + n.x * lift, ey + eh * s + n.y * lift, z + n.z * lift], n: [n.x, n.y, n.z] }; };
  { const a = Math.asin(clamp(eyeY, -0.95, 0.95)), { p, n } = spot(eyeZ, a, 0), probe = body(p[0], p[1], p[2], n[0], n[1]); eyeball(b, [p[0] - n[0] * eyeR * 0.12, p[1] - n[1] * eyeR * 0.12, p[2] - n[2] * eyeR * 0.12], [n[0], n[1] * 0.45, n[2] * 0.8], eyeR, { rim: dim(probe, 0.72), ...eyeO }); }
  if (jawed) { // open mouth with teeth
    const [, mw, mh, my] = profAt(sec, 0.45), J = jaw || 0.1, lipC = sh(-0.2).clone().multiplyScalar(0.72), tilt = Math.min(0.6, J * 2.6);
    b.add(flesh([[0.172, mw * 0.12, 0.007, 0.008], [0.165, mw * 0.42, 0.013, 0.004], [0.14, mw * 0.74, 0.018], [0.07, mw * 1.03, 0.027], [-0.04, mw * 0.97, 0.03]], { seg: fine(24, 16, 10), rings: fine(20, 14, 8) }), (x, y, z, nx, ny) => (ny > 0.5 ? dk.clone().lerp(V(0x5a1c20), 0.4) : lipC), { m: xf({ p: [0, my - mh * 0.72, 0.36], r: [tilt, 0, 0] }) });
    b.add(ball(1, 16, 12), 0x1a0709, { m: xf({ p: [0, my - mh * 0.35, 0.44], s: [mw * 0.86, J * 0.62, 0.07] }) });
    if (fang) { const n = fine(8, 6, 5); for (let i = 0; i < n; i++) { const a = i / (n - 1), x = mw * (0.95 - a * 0.72), z = 0.44 + a * 0.065, L = fang * (i % 2 ? 0.5 + 0.2 * Math.sin(i * 7) : 1), tooth = (len, dir) => tube([[0, 0, 0], [0, dir * len * 0.5, 0.004 + len * 0.06], [0, dir * len, -len * 0.04]], 0.005, 0.0004, { seg: fine(7, 5, 4), rings: 6, bulge: (t) => 0.0055 * (1 - t) ** 0.7 + 0.0003 }); b.pair(tooth(L, -1), 0xe9e6d2, { part: -100, m: xf({ p: [x * 0.95, my - mh * 0.3 + 0.012, z] }) }); b.pair(tooth(L * 0.9, 1), 0xe9e6d2, { part: -100, m: xf({ p: [x * 0.85, my - mh * 0.76 - (z - 0.36) * Math.tan(tilt), z - 0.012] }) }); } }
  } else if (detail.q === 1 && !o.sec) { // two lips and the line between them
    const nz = sec[0][0], ml = o.mouth ?? 0.052, lip = (off) => { const L = []; for (let i = 0; i <= 7; i++) { const t = i / 7, z = lerp(nz - 0.002, nz - ml, t), [, pw, ph, py] = profAt(sec, z), y0 = profAt(sec, nz - 0.006), u = clamp((y0[3] - y0[2] * 0.2 - (nz - z) * (o.frown ?? 0.32) + off * 0.02 * (1 - t * 0.8) - py) / ph, -0.95, 0.95); L.push([pw * Math.sqrt(1 - u * u) * 0.99 * Math.min(1, t * 6), py + ph * u, z + (t ? 0 : 0.003)]); } return L; }, C = body(0.02, 0, nz - 0.03, 0.9, -0.1);
    b.pair(tube(lip(0.32), 0.0056, 0.002, { seg: 7, rings: 14 }), dim(C, 0.86)); b.pair(tube(lip(-0.36), 0.0054, 0.002, { seg: 7, rings: 14 }), dim(C, 0.8)); b.pair(tube(lip(0), 0.0034, 0.0022, { seg: 5, rings: 14 }), dk);
    if (detail.fin > 1) { const { p } = spot(lerp(eyeZ, nz, 0.55), Math.asin(0.42)); b.pair(ball(0.0042, 8, 6), dk, { m: xf({ p, s: [0.5, 0.8, 1.2] }) }); }
  }
  if (bill) b.add(loft([[0.5 + bill, 0.002, 0.002], [0.5 + bill * 0.5, 0.008, 0.005], [0.46, 0.02, 0.014]], { seg: 10, rings: 10 }), top);
  for (let i = 0; i < spots; i++) { const z = lerp(0.38, -0.34, i / (spots - 1)), [, pw, ph, py] = profAt(sec, z); b.pair(ball(0.0062, 8, 6), spotC, { m: xf({ p: [pw * 0.72, py - ph * 0.68, z] }), glow: 1.6 }); if (i % 2 === 0) { b.halo(pw * 0.8, py - ph * 0.7, z, 0.05, spotC); b.halo(-pw * 0.8, py - ph * 0.7, z, 0.05, spotC); } }
  if (scutes) for (let i = 0; i < 9; i++) b.pair(box(0.006, 0.012, 0.016), 0x1a2c34, { m: xf({ p: [0.012 + i * 0.0014, 0, -0.38 + i * 0.022] }) });
  if (lure) { const [, , ph, py] = profAt(sec, 0.38), y0 = py + ph * 0.9; b.add(tube([[0, y0, 0.36], [0, y0 + lure * 0.75, 0.44], [0, y0 + lure * 0.95, 0.58], [0, y0 + lure * 0.6, 0.68]], 0.008, 0.004, { seg: 7, rings: 20 }), top); b.add(ball(0.022, 14, 10), lureC, { m: xf({ p: [0, y0 + lure * 0.55, 0.685] }), glow: 2 }); b.halo(0, y0 + lure * 0.55, 0.69, 0.55, lureC); }
  if (chin) { const [, , ph, py] = profAt(sec, 0.42), y0 = py - ph; b.add(tube([[0, y0, 0.42], [0, y0 - chin * 0.5, 0.4], [0, y0 - chin, 0.46]], 0.005, 0.003, { seg: 6 }), top); b.add(ball(0.012, 10, 8), lureC, { m: xf({ p: [0, y0 - chin, 0.465] }), glow: 2 }); b.halo(0, y0 - chin, 0.465, 0.2, lureC); }
  if (o.extra) o.extra(b, (z) => profAt(sec, z), spot);
  return b.done({ mode: 1, amp, freq, k, len: 1, skin });
}
