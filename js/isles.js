// The islands you see from the boat: steep limestone peaks with jungle on top and a beach at the foot, like the ones around Palawan.
import { SUN } from './sky.js';
import { T, Build, col, lerp, clamp, smooth, rng, noise, mat, xf, tube, lite, TAU } from './geo.js';
import { ISLES } from './terrain.js';

const v = new T.Vector3(), Q = new T.Quaternion(), E = new T.Euler(), S = new T.Vector3(), M = new T.Matrix4();
const ridge = (x, z, y) => 1 - Math.abs(noise(x, z, y)) * 2; // sharp crests

// The height of one island in metres, x and z measured from its middle. w is its radius, h how high it gets.
function shape(n, w, h) {
  const R = rng(n * 131 + 17), peaks = []; for (let i = 0; i < 9; i++) { const a = i ? R() * TAU : 1, d = i ? (0.18 + 0.5 * R()) * w : 0.12 * w; peaks.push([Math.cos(a) * d, Math.sin(a) * d, w * (0.17 + 0.2 * R()) * (i ? 1 : 1.35), h * (i ? 0.4 + 0.6 * R() : 1.12)]); }
  return (x, z) => {
    const a = Math.atan2(z, x), q = Math.hypot(x, z) / (w * (1 + 0.13 * noise(Math.cos(a) * 1.6 + n, Math.sin(a) * 1.6, 3) + 0.04 * noise(Math.cos(a) * 6, Math.sin(a) * 6, n)));
    if (q > 1.12) return -3; const wx = x + 7 * noise(x * 0.045, z * 0.045, n), wz = z + 7 * noise(x * 0.045 + 9, z * 0.045, n + 4); let y = 0;
    for (const [px, pz, r, top] of peaks) { const d = Math.hypot(wx - px, wz - pz) / r; if (d < 1.25) y = Math.max(y, top * (0.62 * (1 - smooth(0.55, 1.0, d)) + 0.38 * (1 - smooth(0, 1.15, d)))); } // a tower with steep sides and a round top
    y += (0.2 * h * ridge(x * 0.03 + n, z * 0.03, 1) + 0.1 * h * ridge(x * 0.075, z * 0.075, n) + 0.045 * h * noise(x * 0.2, z * 0.2, n)) * smooth(0.02, 0.3, y / h) + 0.1 * h * smooth(0.95, 0.45, q) * (1 + noise(x * 0.04, z * 0.04, n));
    return y * smooth(0.99, 0.84, q) + lerp(-2.6, 1.7 + 0.8 * noise(x * 0.06, z * 0.06, 2), smooth(1.08, 0.9, q));
  };
}

const stone = [col(0x9d988b), col(0x6d6a62), col(0xb5a88e)], green = [col(0x2d4a22), col(0x47662c), col(0x5f7a34), col(0x39552e)], beach = col(0xe6d6ae), c = new T.Color(), c2 = new T.Color();

function crown() { // one tree seen from far: a few leafy lumps
  const b = new Build(), R = rng(3); for (const [x, y, z, r, k0] of [[0, 0.72, 0, 0.6, 1], [0.38, 0.52, 0.14, 0.44, 0], [-0.32, 0.48, -0.12, 0.46, 0]]) { const g = new T.IcosahedronGeometry(1, k0), P = g.attributes.position; for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i); const k = 0.82 + 0.34 * noise(v.x * 2 + x * 9, v.y * 2, v.z * 2 + z * 9); P.setXYZ(i, v.x * k, v.y * k * 0.8, v.z * k); } g.computeVertexNormals(); b.add(g, (X, Y) => col(0xffffff).multiplyScalar(0.42 + 0.62 * smooth(0, 1.2, Y) + 0.1 * R()), { m: xf({ p: [x, y, z], s: r }) }); } return b.geo();
}
function palm() {
  const b = new Build(); b.add(tube([[0, -0.4, 0], [0.25, 2.2, 0], [0.7, 4.6, 0.1], [1.35, 6.8, 0.2]], 0.17, 0.09, { seg: 6, rings: 8 }), (x, y) => col(0x8a7a62).multiplyScalar(0.75 + 0.12 * Math.sin(y * 9)));
  for (let i = 0; i < 11; i++) { const a = (i / 11) * TAU + 0.3 * (i % 3), up = i % 2 ? 0.75 : 0.3, P = [], I = [], N = 6; for (let k = 0; k <= N; k++) { const f = k / N, r = 3.1 * f, y = up * 2.6 * f - 3.1 * f * f, w = 0.42 * Math.sin(Math.PI * Math.min(1, 0.12 + f * 0.9)); for (const s of [-1, 0, 1]) P.push(Math.cos(a) * r - Math.sin(a) * w * s, y - Math.abs(s) * 0.16, Math.sin(a) * r + Math.cos(a) * w * s); if (k < N) for (const s of [0, 1]) { const q = k * 3 + s; I.push(q, q + 3, q + 1, q + 1, q + 3, q + 4); } } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); b.add(g, (x, y, z) => col(i % 3 ? 0x5d7f33 : 0x7a8f3c).multiplyScalar(0.75 + 0.13 * Math.hypot(x, z)), { m: xf({ p: [1.35, 6.8, 0.2] }) }); } return b.geo();
}

export function isles() {
  const G = new T.Group(), rockM = mat({ rock: 4, glow: 0, side: T.FrontSide }), leafM = mat({ side: T.FrontSide }), palmM = mat({ mode: 9, amp: 0.012, freq: 1.2 }), trees = [], palms = [], A = lite ? 110 : 190, K = lite ? 44 : 76;
  ISLES.forEach(([cx, cz, w, h0], n) => {
    const h = h0 * 1.35, H = shape(n + 1, w, h), D = 128, L = w * 1.2, F = new Float32Array(D * D), R = rng(n * 77 + 5); // heights on a square grid first, so light and shade can look around quickly
    for (let j = 0; j < D; j++) for (let i = 0; i < D; i++) F[j * D + i] = H((i / (D - 1) * 2 - 1) * L, (j / (D - 1) * 2 - 1) * L);
    const at = (x, z) => { const u = clamp((x / L + 1) / 2 * (D - 1), 0, D - 1.001), t = clamp((z / L + 1) / 2 * (D - 1), 0, D - 1.001), i = u | 0, j = t | 0, a = u - i, b = t - j, q = j * D + i; return lerp(lerp(F[q], F[q + 1], a), lerp(F[q + D], F[q + D + 1], a), b); };
    const sunK = (x, y, z) => { let lit = 1; for (let i = 1; i < 14; i++) { const s = 2.2 * i + i * i * 0.35; lit = Math.min(lit, 0.5 + (y + 0.8 + SUN.y * s - at(x + SUN.x * s, z + SUN.z * s)) * 0.35); if (lit <= 0) return 0; } return lit; };
    const g = new T.BufferGeometry(), C = (A + 1) * (K + 1), P = new Float32Array(C * 3), Co = new Float32Array(C * 3), Ry = new Float32Array(C), I = [];
    for (let j = 0, q = 0; j <= K; j++) for (let i = 0; i <= A; i++, q++) { const a = (i / A) * TAU, r = w * 1.17 * (j / K) ** 0.8, x = Math.cos(a) * r, z = Math.sin(a) * r; P.set([x, H(x, z), z], q * 3); if (j < K && i < A) { const d = q + A + 1; I.push(q, q + 1, d, q + 1, d + 1, d); } }
    g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); const N = g.attributes.normal.array;
    for (let q = 0; q < C; q++) { // stone where it is steep, forest where trees can stand, sand at the foot
      const x = P[q * 3], y = P[q * 3 + 1], z = P[q * 3 + 2], ny = N[q * 3 + 1], u = noise(x * 0.05, z * 0.05, n + 7), wood = smooth(0.34, 0.6, ny + 0.2 * u) * smooth(2.2, 4.2, y + 1.2 * u), sand = smooth(3.4, 2.0, y + u) * smooth(0.6, 0.85, ny);
      c.copy(stone[0]).lerp(stone[1], smooth(-0.1, 0.5, noise(x * 0.07, y * 0.02, z * 0.07 + n))).lerp(stone[2], 0.5 * smooth(0.1, 0.5, noise(x * 0.03 + 5, y * 0.09, z * 0.03))); if (y < 2.4) c.multiplyScalar(lerp(0.42, 1, smooth(0.9, 2.4, y)));
      const e = (noise(x * 0.035, z * 0.035, 21) * 0.5 + 0.5) * 2.99, t = Math.floor(e); c2.copy(green[t]).lerp(green[t + 1], e - t); c.lerp(c2, wood).lerp(beach, sand);
      const o = 6, dip = (at(x + o, z) + at(x - o, z) + at(x, z + o) + at(x, z - o)) / 4 - y, open = clamp(0.92 - dip * 0.075, 0.4, 1.12), s = y > 0.2 ? sunK(x, y, z) : 1; c.multiplyScalar(open * lerp(0.5, 1.05, clamp(s))); if (s < 1) c.b *= 1 + 0.1 * (1 - clamp(s)); c.toArray(Co, q * 3); Ry[q] = wood - 0.0 + 2 * Math.round(sand * 100); // whole hundreds of 2 carry the sand
    }
    g.setAttribute('color', new T.BufferAttribute(Co, 3)); g.setAttribute('glow', new T.BufferAttribute(Float32Array.from(Ry, (r) => Math.floor(r / 2) / 100), 1)); g.setAttribute('ray', new T.BufferAttribute(Float32Array.from(Ry, (r) => r - 2 * Math.floor(r / 2)), 1)); g.computeBoundingSphere();
    const m = new T.Mesh(g, rockM); m.position.set(cx, -0.6, cz); G.add(m);
    const many = Math.round((lite ? 0.014 : 0.032) * w * w); for (let i = 0, t = 0; i < many && t < many * 6; t++) { const a = R() * TAU, r = w * 0.97 * Math.sqrt(R()), x = Math.cos(a) * r, z = Math.sin(a) * r, y = at(x, z), sl = Math.hypot(at(x + 2, z) - at(x - 2, z), at(x, z + 2) - at(x, z - 2)) / 4; if (y < 3.4 || sl > 1.5 + 0.9 * R()) { if (y > 1.2 && y < 2.8 && sl < 0.35 && R() < 0.6 && palms.length < 260) palms.push([cx + x, y - 0.6, cz + z, 0.75 + 0.5 * R(), R() * TAU, 1]); continue; } i++; const s = 2.6 + 3.6 * R() ** 1.6; c.copy(green[Math.floor(R() * 4)]).lerp(green[2], 0.3 * R()).multiplyScalar(lerp(0.55, 1.18, clamp(sunK(x, y + s * 0.7, z)))); trees.push([cx + x, y - 0.6 - s * 0.14, cz + z, s, R() * TAU, c.clone()]); }
  });
  const crowd = (L, geo, m) => { const o = new T.InstancedMesh(geo, m, L.length); geo.setAttribute('aPh', new T.InstancedBufferAttribute(Float32Array.from(L, (_, i) => i * 1.7), 1)); L.forEach(([x, y, z, s, a, k], i) => { E.set(0, a, 0); o.setMatrixAt(i, M.compose(v.set(x, y, z), Q.setFromEuler(E), S.set(s, s * (k === 1 ? 1 : 0.95), s))); o.setColorAt(i, k === 1 ? c.set(0xffffff) : k); }); o.computeBoundingSphere(); G.add(o); return o; };
  crowd(trees, crown(), leafM); crowd(palms, palm(), palmM); return G;
}
