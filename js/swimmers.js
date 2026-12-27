// Shapes for the big swimmers: solid fins like the wing of a plane, sharks, rays, turtles and the sunfish. About one unit long, nose toward +z.
import { T, detail, Build, col, lerp, clamp, smooth, TAU, xf, loft, sheet, fin, tube, ball, noise } from './geo.js';
import { V, dim, shade, profAt, fine, flesh, eyeball, blade, aim, flap, soften } from './fish.js';

// A point on a smooth curve through pts, s from 0 to 1
export function along(pts, s) { const N = pts.length - 1, u = clamp(s) * N, i = Math.min(Math.floor(u), N - 1), t = u - i, g = (j) => pts[clamp(j, 0, N)], a = g(i - 1), b = g(i), c = g(i + 1), d = g(i + 2); return b.map((_, k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3)); }
// Makes sure that the outside of a closed shape faces out
export function solid(p, idx) {
  let v = 0; for (let i = 0; i < idx.length; i += 3) { const [a, b, c] = [idx[i] * 3, idx[i + 1] * 3, idx[i + 2] * 3]; v += p[a] * (p[b + 1] * p[c + 2] - p[b + 2] * p[c + 1]) + p[a + 1] * (p[b + 2] * p[c] - p[b] * p[c + 2]) + p[a + 2] * (p[b] * p[c + 1] - p[b + 1] * p[c]); }
  if (v < 0) for (let i = 0; i < idx.length; i += 3) { const q = idx[i + 1]; idx[i + 1] = idx[i + 2]; idx[i + 2] = q; }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('ray', new T.Float32BufferAttribute(new Float32Array(p.length / 3), 1)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
// A solid fin: round in front, sharp behind. lead and trail are its two edges [z, y] from root to tip. bend curls the tip sideways.
export function foil(lead, trail, { thick = 0.12, bend = 0, bumps = 0, hi = 1 } = {}) { // hi: more points, for fins with a pattern
  const ns = Math.round(fine(18, 11, 4) * hi), nt = Math.round(fine(9, 6, 3) * Math.min(hi, 2)), N = nt * 2, p = [], idx = [];
  for (let i = 0; i <= ns; i++) { const s = i / ns, L = along(lead, s), R = along(trail, s), ch = Math.hypot(L[0] - R[0], L[1] - R[1]), th = 5 * thick * ch * (1 - s * 0.25); if (bumps) L[0] += bumps * Math.abs(Math.sin(s * 28)) * Math.sin(Math.PI * s);
    for (let j = 0; j < N; j++) { const side = j <= nt ? 1 : -1, e = Math.abs(1 - j / nt), q = 1 - Math.cos(e * Math.PI / 2), y = lerp(L[1], R[1], q), t = th * Math.max(0, 0.2969 * Math.sqrt(q) - 0.126 * q - 0.3516 * q * q + 0.2843 * q ** 3 - 0.1036 * q ** 4); p.push((j === 0 || j === nt ? 0 : side * t) + bend * y * Math.abs(y), y, lerp(L[0], R[0], q)); } }
  for (let i = 0; i < ns; i++) for (let j = 0; j < N; j++) { const a = i * N + j, b = i * N + ((j + 1) % N); idx.push(a, b, a + N, b, b + N, a + N); }
  const c0 = p.length / 3; let cx = 0, cy = 0, cz = 0; for (let j = 0; j < N; j++) { cx += p[j * 3] / N; cy += p[j * 3 + 1] / N; cz += p[j * 3 + 2] / N; } p.push(cx, cy, cz); for (let j = 0; j < N; j++) idx.push(c0, (j + 1) % N, j);
  return solid(p, idx);
}
// The two nearest of a set of points: used for the plates of a shell and for big scales
export function cells(pts, x, z) { let a = 1e9, b = 1e9, k = 0; pts.forEach(([u, v, w = 0], i) => { const d = Math.hypot(x - u, z - v) - w; if (d < a) { b = a; a = d; k = i; } else if (d < b) b = d; }); return [b - a, a, k]; }
const hash = (i, j) => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); };
export function pebble(u, v) { let a = 9, b = 9, k = 0; const i0 = Math.floor(u), j0 = Math.floor(v); for (let i = i0 - 1; i <= i0 + 1; i++) for (let j = j0 - 1; j <= j0 + 1; j++) { const d = Math.hypot(u - i - 0.2 - 0.6 * hash(i, j), v - j - 0.2 - 0.6 * hash(j + 9, i)); if (d < a) { b = a; a = d; k = hash(i + 3, j + 5); } else if (d < b) b = d; } return [b - a, k]; }
// Follows the skin: a line from angle a0 to a1 at z (can slant)
export const wrap = (sec, f, n = 8, up = 0) => { const L = []; for (let i = 0; i <= n; i++) { const [z, a] = f(i / n), [, w, h, y] = profAt(sec, z), lift = typeof up === 'function' ? up(z, a) : up; L.push([(w + lift) * Math.cos(a), y + (h + lift) * Math.sin(a), z]); } return L; };

export function shark(o) {
  const { h = 0.17, w = 0.15, top = 0x5c6f7c, belly = 0xe4e9ea, side, tailUp = 0.2, tailDn = 0.1, d1 = 0.12, d1z = 0.08, pect = 0.2, hammer = 0, paint, gills = 5, snout = 1, eyeR = 0.011, eyeO = { iris: 0x20242a }, freq = 2.4, amp = 0.09, tailLen = 0.12, blunt = 0, teeth = 1, extra } = o;
  const b = new Build(), S = snout, dk = new T.Color(0.05, 0.035, 0.035), Tp = V(top), Bl = V(belly);
  const sec = (blunt ? [[0.5, 0.7, 0.3], [0.492, 0.86, 0.42], [0.47, 0.98, 0.56], [0.42, 1.04, 0.72], [0.34, 1.05, 0.88], [0.18, 1, 1], [-0.02, 0.82, 0.86], [-0.2, 0.44, 0.5], [-0.32, 0.2, 0.24], [-0.41, 0.09, 0.14], [-0.45, 0.02, 0.1]]
    : [[0.502, 0.02, 0.02, 0.09], [0.497, 0.17 * S, 0.12, 0.088], [0.484, 0.32 * S, 0.22, 0.082], [0.455, 0.5 * S, 0.37, 0.068], [0.41, 0.68 * S, 0.55, 0.045], [0.34, 0.84 * Math.sqrt(S), 0.76, 0.02], [0.26, 0.95, 0.92, 0.005], [0.15, 1, 1], [-0.02, 0.84, 0.87], [-0.18, 0.5, 0.56], [-0.3, 0.27, 0.3], [-0.37, 0.2, 0.2], [-0.42, 0.1, 0.17], [-0.455, 0.02, 0.1]]).map(([z, a, c, y = 0]) => [z, a * w / 2, c * h / 2, y * h]);
  const sh = shade(top, belly, side), c1 = new T.Color(), line = side === undefined && Tp.r + Tp.g + Tp.b < Bl.r + Bl.g + Bl.b - 0.35; // most sharks have a clear, uneven line between the dark back and the pale belly
  const tone = (x, y, z, ny) => { if (!line) return sh(ny).clone(); const e = ny + noise(x * 40, y * 26, z * 26) * 0.16 + noise(z * 9, 3) * 0.12 + 0.9 * smooth(-0.26, -0.42, z); c1.copy(Bl).lerp(Tp, smooth(-0.26, 0.04, e)); return c1.multiplyScalar(1 - 0.22 * smooth(0.55, 1, ny)).clone(); };
  const seg = fine(blunt ? 100 : 56, 32, 16), rings = fine(blunt ? 230 : 140, 64, 30), pt = paint ? soften(paint, 0.36 / rings, 0.9 * h / seg) : null, ridges = blunt ? [0.5, 0.95, 0.12] : [];
  const bump = (z, a) => { let d = 0; for (const r of ridges) { const q = (Math.abs(Math.atan2(Math.sin(a), Math.abs(Math.cos(a)))) - r) / 0.055; if (Math.sin(a) > 0) d += 0.006 * Math.exp(-q * q) * smooth(0.36, 0.2, z) * smooth(-0.44, -0.1, z); } return d + (Math.abs(Math.cos(a)) > 0.5 ? 0.012 * h / 0.17 * Math.exp(-(((z - 0.24) / 0.035) ** 2)) * smooth(0.5, 0.9, Math.abs(Math.cos(a))) : 0) + (blunt ? 0 : 0.01 * Math.exp(-(((z - 0.415) / 0.02) ** 2)) * smooth(0.55, 0.95, Math.sin(a)) * 0.4); };
  b.add(flesh(sec, { seg, rings, bump: detail.q === 1 ? bump : null }), (x, y, z, nx, ny) => { const c = tone(x, y, z, ny); return pt ? pt(c, x, y, z, ny) : c; });
  const f1 = (x, y, z, nx, ny) => { const c = Tp.clone().multiplyScalar(0.9); return paint && !blunt ? paint(c, x, y, z, 1) || c : c; }, f2 = (x, y, z, nx, ny) => { const c = ny > 0 ? Tp.clone().multiplyScalar(0.94) : Tp.clone().lerp(Bl, smooth(0, -0.35, ny) * 0.92); return paint && !blunt ? paint(c, x, y, z, ny) || c : c; };
  // gill slits, bent along the skin
  for (let i = 0; i < gills; i++) { const z = 0.284 - i * 0.0185, a = blunt ? 0.62 : 0.5; b.pair(tube(wrap(sec, (t) => [z - 0.012 * Math.sin(t * Math.PI) - 0.006 * t, lerp(a, -0.62, t)], 8, (z, a) => bump(z, a) + 0.0002), 0.0022, 0.001, { seg: 5, rings: fine(18, 12, 6), bulge: (t) => 0.0003 + 0.0019 * Math.sin(Math.PI * t) ** 0.6 }), Tp.clone().multiplyScalar(0.2)); }
  // back fins
  const y1 = profAt(sec, d1z)[2] * 0.93; b.add(foil([[d1z + 0.085, y1 - 0.012], [d1z + 0.045, y1 + d1 * 0.42], [d1z - 0.005, y1 + d1 * 0.82], [d1z - 0.048, y1 + d1]], [[d1z - 0.05, y1 - 0.014], [d1z - 0.036, y1 + d1 * 0.36], [d1z - 0.038, y1 + d1 * 0.76], [d1z - 0.052, y1 + d1 * 0.995]]), f1);
  b.add(foil([[d1z - 0.03, y1 + 0.004], [d1z - 0.06, y1 + 0.01], [d1z - 0.085, y1 + 0.004]], [[d1z - 0.03, y1 - 0.012], [d1z - 0.06, y1 - 0.004], [d1z - 0.087, y1 + 0.003]]), f1);
  for (const u of [1, -1]) { const zz = u > 0 ? -0.225 : -0.235, y2 = profAt(sec, zz)[2] * 0.85 * u; b.add(foil([[zz + 0.022, y2 - 0.004 * u], [zz - 0.008, y2 + 0.022 * u], [zz - 0.03, y2 + 0.034 * u]], [[zz - 0.022, y2 - 0.004 * u], [zz - 0.026, y2 + 0.012 * u], [zz - 0.034, y2 + 0.033 * u]]), u > 0 ? f1 : f2); }
  // tail: a long upper lobe with a notch near its tip, and a shorter lower one
  const L = tailLen; b.add(foil([[-0.36, 0.006], [-0.405 - L * 0.18, tailUp * 0.36], [-0.425 - L * 0.55, tailUp * 0.72], [-0.435 - L * 0.85, tailUp * 0.95], [-0.445 - L, tailUp]], [[-0.452, -0.008], [-0.478 - L * 0.12, tailUp * 0.2], [-0.488 - L * 0.42, tailUp * 0.5], [-0.478 - L * 0.78, tailUp * 0.76], [-0.45 - L * 1.03, tailUp * 0.985]], { thick: 0.075 }), f1);
  b.add(foil([[-0.36, -0.004], [-0.4, -tailDn * 0.5], [-0.44, -tailDn * 0.88], [-0.47, -tailDn]], [[-0.455, 0.012], [-0.466, -tailDn * 0.36], [-0.472, -tailDn * 0.75], [-0.478, -tailDn * 0.985]], { thick: 0.075 }), f1);
  if (tailUp - tailDn < 0.07 && !blunt) b.pair(ball(1, 14, 8), f2, { m: xf({ p: [w * 0.09, 0, -0.355], s: [w * 0.13, 0.006, 0.06] }) }); // keel of the fast swimmers
  // side fins, claspers side
  { const [, pw, ph, py] = profAt(sec, 0.155); b.pair(foil([[0.055, -0.02], [0.03, pect * 0.36], [-0.025, pect * 0.78], [-0.075, pect]], [[-0.05, -0.02], [-0.036, pect * 0.3], [-0.055, pect * 0.72], [-0.08, pect * 0.985]], { bend: -0.5 }), f2, { m: aim([pw * 0.8, py - ph * 0.52, 0.165], [0.86, -0.42, -0.2], [0.42, 1, 0.12]) }); }
  { const [, pw, ph, py] = profAt(sec, -0.12); b.pair(foil([[0.03, -0.01], [0.002, 0.036], [-0.032, 0.056]], [[-0.03, -0.01], [-0.034, 0.022], [-0.04, 0.054]]), f2, { m: aim([pw * 0.42, py - ph * 0.8, -0.12], [0.6, -0.72, -0.3], [0.7, 0.6, 0]) }); }
  const under = (x, z, lift = 0) => { const [, ww, hh, yy] = profAt(sec, z); return [x, yy - (hh + lift) * Math.sqrt(Math.max(0, 1 - (x / ww) ** 2)), z]; };
  if (hammer) {
    const H = hammer, wing = foil([[0.056, -0.004], [0.05, H * 0.35], [0.046, H * 0.75], [0.03, H * 1.02]], [[-0.066, -0.004], [-0.034, H * 0.35], [-0.02, H * 0.75], [-0.012, H * 1.02]], { thick: 0.24 });
    b.pair(wing, (x, y, z, nx, ny) => tone(x, y, z, ny), { m: aim([0, 0.012, 0.462], [1, 0, 0], [0, 1, 0]) }); b.pair(ball(1, 12, 8), (x, y, z, nx, ny) => tone(x, y, z, ny), { m: xf({ p: [H * 0.985, 0.012, 0.472], s: [0.012, 0.0125, 0.022] }) }); eyeball(b, [H * 0.985 + 0.009, 0.013, 0.474], [1, 0.05, 0.1], 0.0085, { rim: dim(Tp, 0.6), ...eyeO }); b.pair(ball(1, 8, 6), dk, { m: xf({ p: [H * 0.8, 0.006, 0.503], s: [0.012, 0.002, 0.004] }) });
  } else { const ez = blunt ? 0.445 : 0.415, a = blunt ? -0.05 : 0.18, [, ew, eh, ey] = profAt(sec, ez), n = [1, 0.12, blunt ? 0.25 : 0.42]; eyeball(b, [ew * Math.cos(a) - eyeR * 0.1, ey + eh * Math.sin(a), ez], n, eyeR, { rim: dim(tone(ew, 0, ez, 0.2), 0.62), ...eyeO }); }
  if (blunt) { // a wide mouth right at the front
    const nz = 0.499, [, mw, mh, my] = profAt(sec, 0.492), M = []; for (let i = 0; i <= 12; i++) { const x = (i / 6 - 1) * 1; M.push([x * mw * 1.02, my - mh * 0.12 - 0.006 * (1 - x * x), nz + 0.004 - 0.03 * x ** 4]); }
    b.add(tube(M, 0.006, 0.006, { seg: 9, rings: 40, bulge: (t) => 0.003 + 0.0065 * Math.sin(Math.PI * t) }), dk); const lip = (dy, r) => tube(M.map(([x, y, z]) => [x * 1.01, y + dy * (1 - (x / mw / 1.02) ** 2 * 0.7), z + 0.001]), r, r, { seg: 8, rings: 40, bulge: (t) => 0.0015 + r * Math.sin(Math.PI * t) }); b.add(lip(0.011, 0.006), dim(Tp, 0.85)); b.add(lip(-0.012, 0.007), dim(Bl, 0.8));
  } else if (detail.q === 1) { // a curved mouth under the snout, with teeth
    const zm = 0.418, mw = profAt(sec, 0.36)[1] * (hammer ? 0.6 : 0.74), arc = (t, r = 1, dz = 0, lift = 0) => { const x = Math.sin(t * Math.PI / 2) * mw * r; return under(x, zm + dz - 0.062 * t * t, lift); }, M = []; for (let i = -8; i <= 8; i++) M.push(arc(i / 8, 1, 0, 0.0005));
    b.add(tube(M, 0.005, 0.005, { seg: 8, rings: 48, bulge: (t) => 0.0012 + 0.0042 * Math.sin(Math.PI * t) ** 0.6 }), (x, y, z) => dk.clone().lerp(V(0x7a2a2c), 0.35)); const J = []; for (let i = -8; i <= 8; i++) J.push(arc(i / 8, 0.93, -0.0085, 0.001)); b.add(tube(J, 0.005, 0.005, { seg: 8, rings: 40, bulge: (t) => 0.001 + 0.0052 * Math.sin(Math.PI * t) ** 0.6 }), dim(Bl, 0.86));
    if (teeth && detail.fin > 0) { const n = fine(11, 7, 4), t0 = 0.0075 * teeth; for (let i = 0; i <= n; i++) { const t = (i / n) * 0.86, q = arc(t, 1.0, 0.0025, 0.0022), g = new T.ConeGeometry(0.0032 * teeth, t0 * (1 - t * 0.4), 4); (i ? b.pair.bind(b) : b.add.bind(b))(g, 0xf4f1e6, { part: -100, m: xf({ p: [q[0], q[1] - t0 * 0.38, q[2]], r: [Math.PI + 0.35, 0, 0], s: [1, 1, 0.45] }) }); } }
    b.pair(ball(1, 8, 6), dk, { m: xf({ p: under(profAt(sec, 0.462)[1] * 0.5, 0.462, 0.0004), r: [0, 0.5, 0], s: [0.006, 0.002, 0.0026] }) });
  }
  if (extra) extra(b, (z) => profAt(sec, z));
  return b.done({ mode: 1, amp, freq, k: 3.6, len: 1, skin: 2 });
}

export function ray(o) {
  const { span = 1.1, top = 0x1d2a35, belly = 0xe6edf0, horns = 0, tail = 0.6, thick = 0.07, round = 0, amp = 0.16, freq = 1.7, paint, back = 0.26 } = o;
  const b = new Build(), sh = shade(top, belly), Tp = V(top), Bl = V(belly), dk = new T.Color(0.03, 0.03, 0.035), n = fine(84, 48, 20), m = fine(34, 22, 10), p = [], idx = [], N = m * 2;
  const rim = (s) => { const a = Math.abs(s); if (round) { const f = a < 0.12 ? lerp(0.5, 0.42, smooth(0, 0.12, a)) : lerp(0.42, 0.04, ((a - 0.12) / 0.88) ** 1.35), r = -0.36 * Math.sqrt(Math.max(0, 1 - a ** 2.2)) + 0.03; return [f - 0.02 * Math.sin(a * Math.PI * 2), Math.min(r, f)]; }
    const f = lerp(0.36, -0.2, a ** 1.7) - 0.05 * smooth(0.12, 0.3, a) * (1 - a) + (a < 0.12 ? -0.02 * (1 - a / 0.12) : 0), r = lerp(-back, -0.25, a ** 0.6) + 0.15 * Math.sin(Math.min(1, a * 1.05) * Math.PI) ** 0.9; return [f, Math.min(r, f - 0.004)]; };
  const high = (a, t) => thick * (round ? 0.75 * Math.exp(-((a / 0.2) ** 2)) + 0.36 * (1 - a) ** 0.8 : 0.72 * Math.exp(-((a / 0.13) ** 2)) + 0.42 * (1 - a) ** 1.1) * Math.sin(Math.PI * clamp(t) ** 0.72) ** 0.62;
  for (let i = 0; i <= n; i++) { const e = (i / n) * 2 - 1, s = Math.sign(e) * Math.abs(e) ** 1.15, a = Math.abs(s), [f, r] = rim(s); for (let j = 0; j < N; j++) { const up = j <= m ? 1 : -1, t = (1 - Math.cos((j <= m ? j / m : 2 - j / m) * Math.PI)) / 2, y = high(a, t); p.push(s * span / 2, up > 0 ? y : -y * 0.62, lerp(f, r, t)); } }
  for (let i = 0; i < n; i++) for (let j = 0; j < N; j++) { const q = i * N + j, r = i * N + ((j + 1) % N); idx.push(q, r, q + N, r, r + N, q + N); }
  const pt = paint ? soften(paint, 0.008, 0, 0.5 * span / n) : null, spot = (x, z) => noise(x * 26, 1, z * 26) * 0.6 + noise(x * 60, 4, z * 60) * 0.4;
  b.add(solid(p, idx), (x, y, z, nx, ny) => { let c = sh(ny * 2.2).clone(); if (round) c.multiplyScalar(0.86 + 0.5 * smooth(0.05, 0.4, spot(x, z)) - 0.25 * smooth(0.05, 0.4, -spot(x, z))); else if (ny < 0) c.lerp(Tp, 0.75 * smooth(0.36, 0.5, Math.abs(x) / span + 0.12 * noise(x * 14, z * 14))); return pt ? pt(c, x, y, z, ny) : c; });
  const under = (x, z) => { const a = Math.abs(x) / (span / 2), [f, r] = rim(a); return -0.62 * high(a, clamp((f - z) / (f - r))); }, over = (x, z) => { const a = Math.abs(x) / (span / 2), [f, r] = rim(a); return high(a, clamp((f - z) / (f - r))); };
  for (let i = 0; i < 5; i++) { const z = 0.2 - i * 0.034, x0 = 0.035 + i * 0.002, L = []; for (let k = 0; k <= 5; k++) { const x = x0 + k * (round ? 0.009 : 0.014); L.push([x, under(x, z - k * 0.003) - 0.0006, z - k * 0.003]); } b.pair(tube(L, 0.003, 0.001, { seg: 5, rings: 8, bulge: (t) => 0.0006 + 0.0028 * Math.sin(Math.PI * t) }), dim(Bl, 0.28)); }
  if (horns) { // the two lobes that steer plankton into the wide mouth
    b.pair(foil([[0.034, -0.03], [0.034, 0.05], [0.02, 0.11], [0.004, 0.15]], [[-0.03, -0.03], [-0.026, 0.05], [-0.018, 0.11], [-0.004, 0.149]], { thick: 0.16, bend: -1.6 }), (x, y, z, nx) => (nx < 0 ? Bl.clone().lerp(Tp, 0.25) : Tp), { m: aim([0.094, -0.002, 0.318], [0.02, -0.12, 1], [1, 0.25, 0]) });
    b.add(ball(1, 24, 12), dk, { m: xf({ p: [0, -0.004, 0.33], s: [0.08, 0.017, 0.014] }) }); b.add(tube([[-0.085, -0.012, 0.325], [-0.04, -0.021, 0.338], [0.04, -0.021, 0.338], [0.085, -0.012, 0.325]], 0.007, 0.007, { seg: 8, rings: 24 }), dim(Bl, 0.85));
    b.pair(ball(1, 14, 10), Tp, { m: xf({ p: [0.1, 0.004, 0.292], s: [0.02, 0.022, 0.034] }) }); eyeball(b, [0.1185, 0.004, 0.297], [1, 0.05, 0.25], 0.0125, { iris: 0x2a3036, rim: dim(Tp, 0.8) });
    const y = over(0, -back + 0.06); b.add(foil([[-back + 0.075, y - 0.01], [-back + 0.045, y + 0.03], [-back + 0.02, y + 0.045]], [[-back + 0.02, y - 0.02], [-back + 0.02, y + 0.012], [-back + 0.012, y + 0.044]]), Tp);
  } else { const y = over(0.055, 0.24); b.pair(ball(1, 16, 12), dim(Tp, 0.9), { m: xf({ p: [0.055, y * 0.92, 0.24], s: [0.024, 0.022, 0.036] }) }); eyeball(b, [0.066, y + 0.008, 0.248], [1, 0.75, 0.35], 0.015, { iris: 0x9a8a5a, slit: 0.35, rim: dim(Tp, 0.6) }); b.pair(ball(1, 10, 8), dk, { m: xf({ p: [0.062, over(0.062, 0.198) + 0.001, 0.198], s: [0.011, 0.004, 0.008] }) });
    b.pair(foil([[0.06, -0.02], [0.03, 0.06], [-0.05, 0.12]], [[-0.07, -0.02], [-0.07, 0.05], [-0.065, 0.118]], { thick: 0.09 }), Tp, { m: aim([0.05, 0, -0.33], [0.72, 0, -0.7], [0, 1, 0]) }); for (let i = 0; i < fine(16, 9, 0); i++) { const z = 0.1 - i * 0.052, y = z > -0.32 ? over(0, z) : 0.011; b.add(new T.ConeGeometry(0.005, 0.016, 6), dim(Tp, 1.5), { part: -100, m: xf({ p: [0, y + 0.004, z], r: [-0.9, 0, 0] }) }); }
    for (const z of [-0.34 - tail * 0.72, -0.34 - tail * 0.86]) b.add(foil([[z + 0.03, 0.002], [z, 0.026], [z - 0.02, 0.032]], [[z - 0.03, 0.002], [z - 0.026, 0.016], [z - 0.026, 0.031]]), Tp); }
  if (tail) { const z0 = round ? -0.29 : -back + 0.06; b.add(tube([[0, 0, z0], [0, 0.004, z0 - tail * 0.35], [0, 0, z0 - tail * 0.7], [0, -0.008, z0 - tail]], round ? 0.026 : 0.017, 0.002, { seg: fine(12, 8, 5), rings: 26 }), Tp); }
  return b.done({ mode: 3, amp, freq, k: 3.2, len: 1, skin: 2 });
}

export function turtle(o) {
  const { top = 0x3a2a18, plate = 0xa67c42, belly = 0xe5dcae, skin = 0x4c3a24, ridge = 0, h = 0.2, w = 0.62 } = o || {};
  const b = new Build(), A = V(top), P = V(plate), B = V(belly), S = V(skin), L = col(0xd8cf9a), dk = dim(A, 0.32), W = w / 2;
  // plates: five along the middle, four on each side, a row of small ones around the edge
  const plates = []; for (let i = 0; i < 5; i++) plates.push([0, 0.2 - i * 0.118 + (i === 4 ? 0.012 : 0), 0.028]); for (const s of [1, -1]) for (let i = 0; i < 4; i++) plates.push([s * (0.176 - (i === 3 ? 0.062 : i === 0 ? 0.03 : 0.004 * i)), 0.142 - i * 0.116, 0.036]);
  const out = (t) => { const a = t * TAU, c = Math.cos(a), s = Math.sin(a); return [W * c * (s > 0 ? 1 : 1 - 0.22 * s * s) * Math.abs(c) ** -0.12 * 1, (s > 0 ? 0.29 : 0.37) * s * (1 + 0.0 * c)]; };
  if (!ridge) for (let i = 0; i < 24; i++) { const [x, z] = out((i + 0.5) / 24); plates.push([x * 0.985, z * 0.985, -0.03]); }
  const shell = (s, t) => { const [x0, z0] = out(s), up = t < 0.62, r = up ? Math.sin((t / 0.62) * Math.PI / 2) : Math.max(0, 1 - (t - 0.62) / 0.38), x = x0 * r, z = z0 * r; let y; if (up) { y = h * 0.62 * (1 - r ** 2.1) ** 0.72; if (ridge) y += 0.011 * Math.max(0, Math.cos((x / W) * Math.PI * 3.5 / (1 - 0.35 * Math.max(0, -z / 0.37)))) ** 6 * smooth(1, 0.75, r); else { const [e] = cells(plates, x, z); y += 0.0055 * smooth(0, 0.022, e) * smooth(0.0, 0.1, r + 0.1); } } else y = -h * 0.24 * (1 - r ** 3); return [x, y - (r > 0.9 ? 0.012 * (r - 0.9) * 10 : 0) + (up ? 0 : -0.006 * (1 - r)), z]; };
  const paintShell = (x, y, z, nx, ny) => { if (ny < -0.25) return B.clone().multiplyScalar(0.9 + 0.12 * noise(x * 12, z * 12)); if (ridge) { const q = noise(x * 85, y * 85, z * 85); return A.clone().lerp(L, 0.4 * smooth(0.45, 0.6, q)).multiplyScalar(0.85 + 0.3 * noise(x * 20, z * 20)); } const [e, d, k] = cells(plates, x, z), [px, pz] = plates[k], a = Math.atan2(x - px, z - pz), st = noise(a * 5.5 + k * 9, k) * 0.7 + noise(a * 13 + k * 4, d * 30) * 0.5; const c = A.clone().lerp(P, smooth(-0.12, 0.4, st)).lerp(L, 0.4 * smooth(0.3, 0.65, st)).lerp(V(0x55602e), 0.35 * smooth(0.1, 0.5, noise(x * 7 + 3, z * 7))); return c.lerp(dk, 1 - smooth(0.003, 0.014, e)).lerp(L, 0.25 * smooth(0.012, 0.018, e) * (1 - smooth(0.018, 0.03, e))); };
  b.add(sheet(shell, fine(140, 72, 22), fine(80, 40, 12), () => [0, 0, 0]), paintShell);
  // big scales with pale edges on the head and flippers
  const scaly = (k, pale = 0.75) => (x, y, z, nx, ny) => { if (ridge) return S.clone().lerp(L, 0.4 * smooth(0.45, 0.6, noise(x * 75, y * 75, z * 75))).lerp(B, smooth(-0.1, -0.6, ny) * 0.6); const [e, id] = pebble(x * k + 7, (z + y * 0.6) * k), c = dim(S, 0.55 + 0.6 * id); return c.lerp(L, (1 - smooth(0.04, 0.2, e)) * pale).lerp(B, smooth(-0.15, -0.7, ny) * 0.8); };
  const head = [[0.505, 0.004, 0.006, -0.012], [0.5, 0.018, 0.022, -0.006], [0.48, 0.034, 0.038, 0.002], [0.45, 0.049, 0.05, 0.008], [0.41, 0.057, 0.055, 0.01], [0.37, 0.053, 0.05, 0.006], [0.33, 0.044, 0.042, 0], [0.27, 0.052, 0.045, -0.004], [0.2, 0.07, 0.05, -0.008]];
  b.add(flesh(head, { seg: fine(48, 28, 14), rings: fine(90, 44, 18), bump: (z, a) => (z < 0.35 ? 0.0022 * Math.sin(z * 420) * smooth(0.35, 0.32, z) : z > 0.4 && Math.sin(a) > 0.2 ? 0.005 * Math.exp(-(((z - 0.445) / 0.022) ** 2)) * smooth(0.2, 0.5, Math.sin(a)) * smooth(0.95, 0.7, Math.sin(a)) : 0) }), (x, y, z, nx, ny) => { const c = scaly(38)(x, y, z, nx, ny); return z > 0.468 ? c.lerp(ridge ? S : V(0x8f8550), smooth(0.468, 0.482, z) * 0.6) : c; });
  eyeball(b, [0.0445, 0.021, 0.452], [1, 0.25, 0.45], 0.0125, { iris: 0x3a3020, open: 0.68, rim: dim(S, 0.45) }); b.pair(tube([[0.004, -0.016, 0.5035], [0.022, -0.017, 0.492], [0.04, -0.018, 0.462], [0.05, -0.014, 0.43]], 0.0016, 0.0012, { seg: 5, rings: 14 }), dim(S, 0.18)); b.pair(ball(0.0024, 6, 5), dk, { m: xf({ p: [0.0075, 0.006, 0.5] }) });
  // long front flippers that beat like wings, short back ones that steer
  const F = ridge ? 0.5 : 0.42; b.pair(flap(foil([[0.05, -0.04], [0.082, F * 0.2], [0.06, F * 0.42], [-0.02, F * 0.75], [-0.11, F]], [[-0.05, -0.04], [-0.034, F * 0.2], [-0.05, F * 0.42], [-0.085, F * 0.74], [-0.118, F * 0.985]], { thick: 0.13, hi: 2.6 }), 1), scaly(24), { m: aim([W * 0.62, -0.018, 0.2], [0.9, -0.12, -0.12], [0.12, 1, 0.05]) });
  b.pair(flap(foil([[0.04, -0.03], [0.052, 0.07], [0.01, 0.15], [-0.03, 0.18]], [[-0.04, -0.03], [-0.056, 0.07], [-0.062, 0.14], [-0.036, 0.179]], { thick: 0.11, hi: 1.7 }), 0.5), scaly(26), { m: aim([W * 0.36, -0.024, -0.255], [0.5, -0.12, -0.9], [0, 1, -0.1]) }); b.add(tube([[0, -0.012, -0.34], [0, -0.014, -0.4], [0, -0.02, -0.43]], 0.016, 0.003, { seg: 8, rings: 8 }), S);
  return b.done({ mode: 2, amp: 0.012, freq: 1.9, k: 1.4, len: 1, skin: 2 });
}

export function mola() {
  const b = new Build(), sh = shade(0x60727c, 0xc3cdcf), F = col(0x74868f), dk = col(0x45545c);
  const sec = [[0.372, 0.004, 0.008, -0.006], [0.366, 0.026, 0.034, -0.006], [0.345, 0.05, 0.075], [0.3, 0.075, 0.135], [0.2, 0.1, 0.228], [0.06, 0.112, 0.29], [-0.08, 0.098, 0.3], [-0.19, 0.066, 0.282], [-0.27, 0.032, 0.262], [-0.305, 0.012, 0.25]];
  const skin = (x, y, z, nx, ny) => { const c = sh(y * 3.2).clone(), s = noise(x * 5, y * 15, z * 15) * 0.65 + noise(x * 9, y * 38, z * 38) * 0.35; return c.lerp(col(0xf2f6f6), 0.55 * smooth(0.12, 0.42, s)).lerp(dk, 0.35 * smooth(0.1, 0.45, -s)); };
  b.add(flesh(sec, { seg: fine(60, 32, 16), rings: fine(110, 50, 24), px: 1.12, bump: (z, a) => 0.004 * noise(z * 30, Math.sin(a) * 9, Math.cos(a) * 4) }), skin);
  for (const u of [1, -1]) b.add(foil([[-0.03, u * 0.235], [-0.09, u * 0.37], [-0.165, u * 0.52], [-0.24, u * 0.63]], [[-0.27, u * 0.225], [-0.245, u * 0.37], [-0.25, u * 0.52], [-0.262, u * 0.622]], { thick: 0.12 }), (x, y, z) => F.clone().lerp(dk, smooth(0.3, 0.6, Math.abs(y))));
  b.add(blade([[-0.27, 0.262], [-0.33, 0.235], [-0.372, 0.17], [-0.352, 0.13], [-0.392, 0.07], [-0.37, 0.03], [-0.398, -0.03], [-0.366, -0.075], [-0.386, -0.13], [-0.35, -0.17], [-0.33, -0.235], [-0.27, -0.262]], { thick: 1.6 }), (x, y, z) => F.clone().lerp(dk, smooth(-0.32, -0.38, z) * 0.6));
  b.pair(flap(blade([[0.03, 0], [0.045, 0.05], [0.02, 0.1], [-0.03, 0.11], [-0.055, 0.07], [-0.03, 0]], { n: 3 }), 0.9), F, { m: aim([0.104, -0.005, 0.07], [0.6, 0.1, -0.8], [1, 0.1, 0.4]) });
  eyeball(b, [0.071, 0.052, 0.285], [1, 0.05, 0.4], 0.021, { iris: 0xb8c0be, open: 0.55, rim: dk }); b.pair(tube([[0.074, 0.05, 0.31], [0.066, 0.052, 0.322]], 0.004, 0.001, { seg: 5 }), dk);
  b.add(new T.TorusGeometry(0.019, 0.0085, 10, 24), col(0xaab6ba), { m: xf({ p: [0, -0.006, 0.368], s: [1, 1.15, 0.8] }) }); b.add(ball(0.015, 10, 8), 0x140a0c, { m: xf({ p: [0, -0.006, 0.366], s: [1, 1.15, 0.5] }) }); b.pair(tube([[0.088, 0.02, 0.135], [0.095, -0.02, 0.13], [0.088, -0.05, 0.14]].map(([x, y, z]) => [x + 0.007, y, z]), 0.004, 0.002, { seg: 6 }), dim(dk, 0.35));
  return b.done({ mode: 1, amp: 0.03, freq: 1.3, k: 2, len: 1, skin: 2 });
}
