// Animal builders. Each returns a body about one unit long, nose toward +z.
import { V, eyeball, fine, fish } from './fish.js';
import { T, Build, col, clamp, smooth, TAU, rng, noise, xf, sheet, tube, ball } from './geo.js';

export { fish };
export { shark, ray, turtle, mola } from './swimmers.js';
function eye(b, x, y, z, r, o = {}) { eyeball(b, [x, y, z], [1, 0.08, 0.16], r, o); }
export function jelly(o) {
  const { bell = 0xbfe6ff, inner = 0xf3b6d8, rim = 0xffffff, r = 0.42, h = 0.3, arms = 4, armL = 0.5, armW = 0.03, tent = 24, tentL = 0.35, tentC = 0xffffff, rings = 0, glow = 0.25, opacity = 0.45, ring = null, halo = null, amp = 0.13, freq = 2.1, lobes = 0, core = 0 } = o;
  const b = new Build(), R = rng(7), n = fine(30, 20, 10), m = fine(96, 48, 20), p = [], idx = [], F = tent && !lobes ? 0.012 : 0;
  const prof = (t) => { const a = t * Math.PI * 0.5; return [r * Math.sin(a) ** 0.85, h * Math.cos(a)]; };
  for (let i = 0; i <= n + 4; i++) for (let j = 0; j < m; j++) { const outer = i <= n, t = outer ? i / n : 1 - (i - n) * 0.09, [rr, yy] = prof(clamp(t)), a = (j / m) * TAU, l = 1 + (lobes + F) * Math.cos(a * 16) * (outer ? t ** 6 : 0.6) + 0.012 * Math.cos(a * 8) * smooth(0.3, 0.8, t); p.push(Math.cos(a) * rr * l * (outer ? 1 : 0.97), yy - (outer ? 0 : 0.015), Math.sin(a) * rr * l * (outer ? 1 : 0.97)); }
  for (let i = 0; i < n + 4; i++) for (let j = 0; j < m; j++) { const q = i * m + j, s = i * m + ((j + 1) % m); idx.push(q, s, q + m, s, s + m, q + m); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setIndex(idx); g.computeVertexNormals();
  const B = V(bell), Rm = V(rim), Pale = B.clone().lerp(col(0xffffff), 0.35);
  b.add(g, (x, y, z) => { const q = Math.hypot(x, z) / r, a = Math.atan2(z, x); let c = B.clone().lerp(Rm, smooth(0.85, 1, q)); c.lerp(Pale, 0.4 * smooth(0.86, 1, Math.abs(Math.cos(a * 8))) * smooth(0.15, 0.5, q)).multiplyScalar(0.9 + 0.2 * noise(x * 30, y * 30, z * 30)); if (rings) c.lerp(Rm, 0.45 * smooth(0.6, 1, Math.abs(Math.cos(a * rings / 2))) * smooth(0.25, 0.6, q)); return c; }, { clear: true, glow });
  if (inner !== null) for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU + 0.4; b.add(new T.TorusGeometry(r * 0.17, r * 0.04, 10, 40, Math.PI * 1.5), inner, { m: xf({ p: [Math.cos(a) * r * 0.3, h * 0.62, Math.sin(a) * r * 0.3], r: [Math.PI / 2, 0, a] }), glow: glow * 1.6 }); }
  if (core) b.add(ball(core, 12, 10), inner ?? 0xff5533, { m: xf({ p: [0, h * 0.35, 0], s: [1, 1.1, 1] }), glow: glow * 2 });
  for (let i = 0; i < arms; i++) { // arms like wavy ribbons
    const a = (i / arms) * TAU, x = Math.cos(a) * r * 0.2, z = Math.sin(a) * r * 0.2, q = () => (R() - 0.5) * 0.08, c = new T.CatmullRomCurve3([[x * 0.8, h * 0.4, z * 0.8], [x, h * 0.05, z], [x * 1.4 + q(), -armL * 0.35, z * 1.4 + q()], [x * 1.1 + q(), -armL * 0.7, z * 1.1 + q()], [x * 1.5 + q(), -armL, z * 1.5 + q()]].map((v) => new T.Vector3(...v))), ph = R() * 6, C = V(inner ?? bell);
    for (const f of [1, -1]) b.add(sheet((s, t) => { const v = c.getPoint(t), k = armW * 2.1 * (1 - t * 0.75), u = (s - 0.5) * 2, e = Math.abs(u) ** 1.5, tw = ph + t * 3, w = k * (u + 0.25 * e * Math.sin(t * 70 + ph) * Math.sign(u)), d = k * 0.6 * e * Math.sin(t * 58 + u * 2 + ph) + f * 0.0012; return [v.x + Math.cos(tw) * w - Math.sin(tw) * d, v.y + 0.012 * e * Math.sin(t * 64), v.z + Math.sin(tw) * w + Math.cos(tw) * d]; }, fine(8, 6, 3), fine(80, 36, 12), (s, t) => { const v = c.getPoint(0.5), tw = ph + 1.5; return [v.x + Math.sin(tw) * f, v.y, v.z - Math.cos(tw) * f]; }), (X, Y, Z) => C.clone().multiplyScalar(0.8 + 0.4 * noise(X * 40, Y * 40, Z * 40)), { clear: true, glow }); }
  for (let i = 0; i < tent; i++) { const a = (i / tent) * TAU, L = tentL * (0.6 + R() * 0.6), x = Math.cos(a) * r * 0.96, z = Math.sin(a) * r * 0.96, q = () => 1 + (R() - 0.5) * 0.12; b.add(tube([[x, 0.004, z], [x * q(), -L * 0.22, z * q()], [x * q(), -L * 0.5, z * q()], [x * q(), -L * 0.76, z * q()], [x * q(), -L, z * q()]], 0.005, 0.0012, { seg: 5, rings: fine(24, 14, 6) }), tentC, { clear: true, glow }); }
  if (ring) for (let i = 0; i < 18; i++) { const a = (i / 18) * TAU, x = Math.cos(a) * r * 0.93, z = Math.sin(a) * r * 0.93; b.add(ball(0.014, 6, 5), ring, { m: xf({ p: [x, 0.02, z] }), glow: 2 }); b.halo(x, 0.02, z, 0.12, ring); }
  if (halo) b.halo(0, h * 0.4, 0, 1.6, V(halo).clone().multiplyScalar(0.5));
  return b.done({ mode: 4, amp, freq, k: 6, len: 1, opacity });
}

export function nautilus() {
  const b = new Build(), n = fine(220, 110, 50), m = fine(34, 20, 12), p = [], idx = [], turns = 2.35;
  for (let i = 0; i <= n; i++) { const t = i / n, a = t * turns * TAU, R = 0.032 * Math.exp(0.175 * a), rad = R * 0.62, c = R * 0.62; for (let j = 0; j < m; j++) { const q = (j / m) * TAU; const rr = c + rad * Math.cos(q); p.push(rad * 1.05 * Math.sin(q), rr * Math.sin(a), rr * Math.cos(a)); } }
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const q = i * m + j, s = i * m + ((j + 1) % m); idx.push(q, s, q + m, s, s + m, q + m); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setIndex(idx); g.computeVertexNormals();
  const end = turns * TAU, W = col(0xfaf0de), Rr = col(0xa8431f), turn = end + 1.42;
  b.add(g, (x, y, z) => { const a = Math.atan2(y, z), r = Math.hypot(y, z); const stripe = Math.sin(a * 13 + r * 26 + Math.abs(x) * 16); const back = smooth(-0.6, 0.3, Math.cos(a - end + 2.6)); return W.clone().lerp(Rr, 0.92 * back * smooth(-0.15, 0.25, stripe)).multiplyScalar(0.94 + 0.06 * Math.sin(a * 90 + r * 60)); }, { m: xf({ r: [turn * 1, 0, 0] }) });
  const R = rng(3), cy = -0.255, cz = 0.09, skin = (x, y, z) => col(0xe9c9a6).multiplyScalar(0.9 + 0.2 * noise(x * 40, y * 40, z * 40)); // the animal sits in the mouth of its shell
  b.add(ball(1, 34, 24), skin, { m: xf({ p: [0, cy - 0.02, cz - 0.06], s: [0.205, 0.2, 0.15] }) }); b.add(ball(1, 40, 26), (x, y, z) => W.clone().lerp(Rr, 0.85 * smooth(-0.05, 0.25, noise(x * 34, y * 34, z * 34))), { m: xf({ p: [0, cy + 0.125, cz - 0.01], r: [0.55, 0, 0], s: [0.185, 0.07, 0.19] }) });
  for (let i = 0; i < fine(64, 40, 18); i++) { const a = R() * TAU, r = 0.13 * Math.sqrt(R()), x = Math.cos(a) * r, y = cy - 0.035 + Math.sin(a) * r * 0.85, L = 0.15 + R() * 0.15, u = (R() - 0.5) * 0.08, v = (R() - 0.5) * 0.09; b.add(tube([[x, y, cz], [x * 1.3, y - 0.01, cz + 0.06 + L * 0.35], [x * 1.6 + u * 0.4, y - 0.025 + v * 0.3, cz + 0.07 + L * 0.7], [x * 1.9 + u, y - 0.045 + v, cz + 0.07 + L]], 0.0105, 0.004, { seg: 8, rings: 14 }), i % 3 ? 0xf1d9b8 : 0xdca77e); }
  b.pair(ball(1, 20, 14), skin, { m: xf({ p: [0.165, cy, cz + 0.005], s: [0.05, 0.062, 0.062] }) }); eyeball(b, [0.205, cy, cz + 0.012], [1, 0, 0.22], 0.045, { iris: 0xd8c49c, pupil: 0x140a04, open: 0.22, dome: 0.55, rim: 0xb89468 });
  return b.done({ mode: 0, len: 1 });
}
