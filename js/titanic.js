// The Titanic on the plain at 3,800 m: the bow section, the broken stern far behind it, and the things that fell out of her in between.
import { T, mat, Build, tube, loft, ball, xf, col, clamp, smooth, rng, noise, TAU } from './geo.js';
import { PLAIN, TITANIC, STERN, plainY, wreckD, rock } from './terrain.js';
import { solids } from './places.js';
import { Johnston, LIFE } from './ships.js';

export const WRECKAGE = { title: 'Titanic Wreckage', text: ['On April 14th, 1912, the Titanic struck an iceberg. The ship sank on April 15th, 1912, and now rests approximately 3,800 meters beneath the Atlantic Ocean.'], time: 26 };
const V3 = T.Vector3, a = new V3(), q = new T.Quaternion(), q2 = new T.Quaternion(), n = new V3(), UP = new V3(0, 1, 0), M = new T.Matrix4(), S = new V3(), E = new T.Euler();

/* ---------- what has settled on her in more than a hundred years ---------- */
const LIVES = {
  anemone: LIFE.anemone, sponge: LIFE.sponge, crinoid: LIFE.crinoid,
  bamboo() { const B = new Build(), R = rng(31); for (let k = 0; k < 3; k++) { const L = 0.55 + 0.5 * R(), A = R() * TAU, b = 0.10 + 0.12 * R(), P = (t) => [Math.cos(A) * b * t * t + 0.03 * Math.sin(t * 5 + k), L * t, Math.sin(A) * b * t * t]; B.add(tube([0, 0.25, 0.5, 0.75, 1].map(P), 0.0095, 0.004, { seg: 4, rings: 26 }), (x, y) => (Math.abs(((y * 14) % 1) - 0.5) > 0.40 ? col(0x3a2a22) : col(0xe9e2d4))); for (let i = 2; i < 15; i++) { const t = i / 15, p = P(t), e = R() * TAU, l = 0.020; B.add(tube([p, [p[0] + Math.cos(e) * l, p[1] + 0.010, p[2] + Math.sin(e) * l]], 0.0055, 0.0078, { seg: 3, rings: 1 }), 0xd98f7c); } } return B; }, // bamboo coral: white pieces of skeleton with dark joints between them
  fan() { const B = new Build(), R = rng(47); const grow = (p, d, r, k) => { const e = p.map((v, i) => v + d[i]); B.add(tube([p, p.map((v, i) => v + d[i] * 0.5 + (R() - 0.5) * 0.012), e], r, r * 0.7, { seg: 4, rings: 2 }), k > 2 ? 0xa8663a : 0xd9895a); if (k) for (let i = 0; i < 2 + (k > 2); i++) grow(e, [d[0] * 0.55 + (R() - 0.5) * 0.13, Math.abs(d[1]) * 0.62 + 0.025, d[2] * 0.55 + (R() - 0.5) * 0.13], r * 0.72, k - 1); else B.add(ball(r * 2.6, 4, 3), 0xf0b48c, { m: xf({ p: e }) }); }; grow([0, 0, 0], [0.01, 0.13, 0], 0.0075, 4); return B; }, // a golden coral, Chrysogorgia
  brisingid() { const B = new Build(), R = rng(63); B.add(ball(0.020, 9, 6), 0xd9622f, { m: xf({ p: [0, 0.03, 0], s: [1, 0.55, 1] }) }); const N = 11; for (let i = 0; i < N; i++) { const t = (i / N) * TAU + 0.12 * (R() - 0.5), L = 0.26 * (0.85 + 0.3 * R()), x = Math.cos(t), z = Math.sin(t), up = 0.5 + 0.45 * R(); B.add(tube([[x * 0.016, 0.03, z * 0.016], [x * L * 0.35, 0.02 + L * 0.10 * up, z * L * 0.35], [x * L * 0.68, 0.02 + L * 0.42 * up, z * L * 0.68], [x * L * 0.82, 0.02 + L * 0.85 * up, z * L * 0.82]], 0.0075, 0.0020, { seg: 4, rings: 9 }), (X, Y, Z) => col(0xe2713a).multiplyScalar(0.75 + 0.35 * Math.abs(Math.sin(Math.hypot(X, Z) * 170)))); for (let j = 1; j < 7; j++) { const s = j / 7, p = [x * L * 0.8 * s, 0.03 + L * 0.7 * up * s * s, z * L * 0.8 * s]; for (const e of [-1, 1]) B.add(tube([p, [p[0] - z * e * 0.020, p[1] + 0.006, p[2] + x * e * 0.020]], 0.0012, 0.0006, { seg: 3, rings: 1 }), 0xf2a878); } } return B; }, // a starfish that holds its many arms up to catch food
};
const HULL = { from: 2500, call: [3300, 4300, 60], see: 210, off: 380, layer: 'k', ground: plainY, life: LIVES, mix: true, warm: 1, sets: 12, gap: 9, wide: 4.5, least: 2 };
const BOW = { ...HULL, key: 'titanic', place: TITANIC, y: PLAIN, keel: 14.5, pitch: -0.0102, roll: 0.012, low: 15.4, seed: 1912, want: [{ anemone: 120, bamboo: 60, fan: 44, brisingid: 24, sponge: 16, crinoid: 16 }, { anemone: 300, bamboo: 150, fan: 110, brisingid: 60, sponge: 40, crinoid: 40 }] };
const AFT = { ...HULL, key: 'titanic-stern', place: STERN, y: PLAIN, keel: 9.5, pitch: 0, roll: -0.02, low: 10.4, seed: 1985, want: [{ anemone: 90, bamboo: 40, fan: 30, brisingid: 24, sponge: 16, crinoid: 12 }, { anemone: 220, bamboo: 90, fan: 70, brisingid: 50, sponge: 36, crinoid: 30 }] };

class Half extends Johnston {
  nigh(me) { return Math.hypot(me.p.x - this.at.x, me.p.z - this.at.z) < 430; }
  lie(x, z, yaw, out) { const e = 0.6; out.set(plainY(x - e, z) - plainY(x + e, z), 2 * e, plainY(x, z - e) - plainY(x, z + e)).normalize(); q.setFromUnitVectors(UP, out).multiply(q2.setFromAxisAngle(UP, yaw)); return q; }
  // what fell out of her: most of it round the stern, the rest in a trail that leads back to the bow
  field(part, m, keep) {
    if (this.S !== AFT) return; const R = rng(1904), put = [], from = this.G.matrixWorld.clone().invert(), dx = TITANIC.x - STERN.x, dz = TITANIC.z - STERN.z;
    // name, how many, how big, how deep it lies in the mud, how far out (1: all along the trail)
    const KINDS = [['boiler', 5, 3.2, 0.35, 0.12], ['shell', 3, 6.2, 0.5, 0.2], ['stack', 1, 5.2, 0.8, 0.1], ['bottom', 1, 7.4, 0.6, 0.14], ['plate0', 14, 2.4, 0.12, 0.7], ['plate1', 18, 1.4, 0.06, 0.9], ['girder', 12, 2.6, 0.12, 0.6], ['davit', 2, 2.0, 0.12, 0.5], ['bench', 5, 1.0, 0.07, 0.7], ['tub', 4, 1.0, 0.14, 0.6], ['basin', 6, 0.45, 0.06, 0.8], ['case', 6, 0.5, 0.06, 0.9], ['bottles', 6, 0.8, 0.02, 0.8], ['dishes', 5, 0.9, 0.03, 0.8], ['pot', 5, 0.35, 0.05, 0.9], ['coal', 26, 1.3, 0.03, 0.8], ['telegraph', 1, 0.9, 0.06, 0.15], ['lamp', 3, 0.5, 0.05, 0.8]];
    for (const [k, many, size, sink, wide] of KINDS) { if (!part[k]) continue; const list = [];
      for (let i = 0, tries = 0; i < many && tries < 500; tries++) { const t = R() < wide ? R() ** 1.7 * 0.92 : 0, A = R() * TAU, d = t ? 6 + 26 * Math.sqrt(R()) : 24 + 34 * R(), x = STERN.x + dx * t + Math.cos(A) * d, z = STERN.z + dz * t + Math.sin(A) * d; if (wreckD(x, z) < size * 0.9 + 1 || put.some((p) => Math.hypot(p[0] - x, p[1] - z) < (p[2] + size) * 0.8)) continue; const y = plainY(x, z); if (rock(x, y + size * 0.5 + 1.2, z) < size * 0.45 + 0.4) continue; put.push([x, z, size]); list.push([x, y - sink * (0.5 + R()), z, R() * TAU, (R() - 0.5) * 0.14, (R() - 0.5) * 0.14]); i++; const yaw = list[list.length - 1][3], l = size * 0.62; if (size > 1.9) solids.push([x - Math.cos(yaw) * l, y + (k === 'boiler' ? 1.5 : 0.2), z + Math.sin(yaw) * l, x + Math.cos(yaw) * l, y + (k === 'boiler' ? 1.5 : 0.2), z - Math.sin(yaw) * l, k === 'boiler' ? 2.4 : k === 'stack' || k === 'shell' || k === 'bottom' ? 1.6 : 0.6]); }
      if (!list.length) continue; const o = keep(new T.InstancedMesh(part[k], m, list.length)); list.forEach(([x, y, z, A, t, r], i) => { this.lie(x, z, A, n); q2.setFromEuler(E.set(t, 0, r)); q.multiply(q2); M.compose(a.set(x, y, z), q, S.setScalar(size > 2 ? 1 : 0.92 + 0.2 * R())); o.setMatrixAt(i, M.premultiply(from)); }); o.computeBoundingSphere(); (this.spread ||= []).push(o); this.G.add(o); }
  }
}

export class Titanic {
  constructor(o) { const once = () => { if (!this.met) { this.met = true; o.meet(); } }; let told = false; const hint = (g) => { if (!told) { told = true; o.hint(g); } }; this.bow = new Half({ ...o, meet: once, hint }, BOW); this.stern = new Half({ ...o, meet: once, hint }, AFT); this.halves = [this.bow, this.stern]; this.at = this.bow.at; }
  get ready() { return this.bow.ready; }
  update(dt, t, d, on, me) { for (const h of this.halves) h.update(dt, t, d, on, me); const trail = this.stern; if (trail.ready && on && Math.abs(d + PLAIN) < 110) { const x = me.p.x, z = me.p.z, u = clamp(((x - STERN.x) * (TITANIC.x - STERN.x) + (z - STERN.z) * (TITANIC.z - STERN.z)) / ((TITANIC.x - STERN.x) ** 2 + (TITANIC.z - STERN.z) ** 2)); if (Math.hypot(x - STERN.x - (TITANIC.x - STERN.x) * u, z - STERN.z - (TITANIC.z - STERN.z) * u) < 120) trail.G.visible = true; } }
}
