// Draws the ocean's rock: only the pieces near you, built from the formulas in terrain.js as you swim.
import { T, Build, col, lerp, clamp, smooth, rng, noise, fbm, mat, xf, tube, ball, cyl, loft, lite, TAU, depthMat } from './geo.js';
import { ledge, FLOOR, SHELF, bottomY, scree, southZ, shelfY, shelfEdge, hullD, PLAIN, plainY, plainZ, plainEdge, wreckD, HOLE, ISLES, wallZ, edgeZ, ground, holeR, biome, pinR, pinTop, pinsNear, h3 } from './terrain.js';
import { placeModels } from './places.js';
import { clownHome } from './homes.js';
import { Plants, weedMat, weedShapes } from './plants.js';
import { reader } from './models.js';

/* ---------- things that grow on rock ---------- */
function growths() {
  const G = {}, R = rng(11), W = col(0xffffff), w8 = (v) => col(0xffffff).multiplyScalar(v);
  { const b = new Build(); const grow = (p, d, r, n) => { const e = p.map((v, i) => v + d[i]); b.add(tube([p, p.map((v, i) => v + d[i] * 0.5 + (R() - 0.5) * 0.05), e], r, r * 0.72, { seg: 4, rings: 2 }), (x, y) => w8(0.55 + y * 0.55)); if (n) for (let i = 0; i < 3; i++) grow(e, [(R() - 0.5) * 0.42, 0.16 + R() * 0.16, (R() - 0.5) * 0.42], r * 0.72, n - 1); }; for (let i = 0; i < 4; i++) grow([0, -0.1, 0], [(R() - 0.5) * 0.5, 0.3, (R() - 0.5) * 0.5], 0.055, 2); G.branch = b; }
  { const b = new Build(); b.add(cyl(0.07, 0.14, 0.42, 8), w8(0.5), { m: xf({ p: [0, 0.1, 0] }) }); const g = cyl(0.85, 0.12, 0.17, 22); b.add(g, (x, y, z) => w8(0.55 + 0.5 * smooth(0.3, 0.8, Math.hypot(x, z)) + 0.12 * noise(x * 12, z * 12)), { m: xf({ p: [0, 0.38, 0], r: [0.08, 0, 0.05] }) }); G.table = b; }
  { const b = new Build(), g = ball(0.5, 22, 16), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), k = 1 + 0.05 * Math.sin(noise(x * 5, y * 5, z * 5) * 16); P.setXYZ(i, x * k, y * k * 0.75, z * k); } g.computeVertexNormals(); b.add(g, (x, y, z) => w8(0.62 + 0.4 * Math.abs(Math.sin(noise(x * 5, y * 5, z * 5) * 8)))); G.brain = b; }
  { const b = new Build(); const grow = (x, y, a, L, r, n) => { const X = x + Math.sin(a) * L, Y = y + Math.cos(a) * L; b.add(tube([[x, y, 0], [(x + X) / 2, (y + Y) / 2, 0.01], [X, Y, 0]], r, r * 0.75, { seg: 3, rings: 2 }), w8(0.7 + 0.25 * R())); if (n) { grow(X, Y, a - 0.22 - R() * 0.35, L * 0.8, r * 0.75, n - 1); grow(X, Y, a + 0.22 + R() * 0.35, L * 0.8, r * 0.75, n - 1); if (n > 3) grow(X, Y, a + (R() - 0.5) * 0.3, L * 0.8, r * 0.7, n - 2); } }; grow(0, -0.1, 0, 0.36, 0.03, 4); G.fan = b; }
  { const b = new Build(); for (let i = 0; i < 5; i++) { const a = R() * TAU, h = 0.4 + R() * 0.6, x = Math.cos(a) * 0.17, z = Math.sin(a) * 0.17, r = 0.07 + R() * 0.04; b.add(tube([[x, -0.1, z], [x * 1.5, h * 0.5, z * 1.5], [x * 1.9, h, z * 1.9]], r, r, { seg: 8, rings: 5, bulge: (t) => r * (0.65 + 0.5 * t) }), (X, y) => w8(0.5 + y * 0.5)); b.add(ball(r * 1.02, 8, 5), w8(0.14), { m: xf({ p: [x * 1.9, h - 0.01, z * 1.9], s: [1, 0.25, 1] }) }); } G.sponge = b; }
  { const b = new Build(); b.add(cyl(0.34, 0.24, 0.24, 14), w8(0.5)); for (let i = 0; i < 70; i++) { const a = R() * TAU, r = 0.36 * Math.sqrt(R()), x = Math.cos(a) * r, z = Math.sin(a) * r, h = 0.24 + R() * 0.14; b.add(tube([[x, 0.08, z], [x * 1.25, 0.08 + h * 0.6, z * 1.25], [x * 1.5, 0.08 + h, z * 1.5]], 0.024, 0.02, { seg: 4, rings: 2 }), (X, y) => w8(0.55 + 0.9 * smooth(0.22, 0.4, y))); } G.anemone = b; }
  { const b = new Build(); for (let i = 0; i < 4; i++) { const h = 0.9 + R() * 1.1, a = R() * TAU; b.add(tube([[0, -0.1, 0], [Math.cos(a) * 0.14, h * 0.5, Math.sin(a) * 0.14], [Math.cos(a + 1) * 0.3, h, Math.sin(a + 1) * 0.3]], 0.022, 0.012, { seg: 5, rings: 12 }), W); } G.whip = b; }
  { const b = new Build(); b.add(loft([[0, 0.05, 0.05], [0.25, 0.09, 0.09], [0.6, 0.22, 0.22], [0.95, 0.27, 0.27], [1.0, 0.2, 0.2]], { seg: 12, rings: 12 }), (x, y, z) => w8(0.6 + 0.4 * Math.abs(Math.sin(z * 40) * Math.cos(Math.atan2(x, y) * 8))), { m: xf({ r: [-Math.PI / 2, 0, 0] }) }); G.vase = b; }
  { const b = new Build(), g = ball(0.5, 13, 9), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), k = 0.86 + 0.42 * noise(x * 2.6 + 3, y * 2.6, z * 2.6); P.setXYZ(i, x * k * 1.25, y * k * 0.8, z * k); } g.computeVertexNormals(); b.add(g, (x, y, z) => w8(0.75 + 0.3 * noise(x * 5, y * 5, z * 5))); G.stone = b; }
  const out = {}; for (const k in G) { out[k] = G[k].geo(); out[k].setAttribute('aPh', new T.InstancedBufferAttribute(Float32Array.from({ length: 1500 }, () => R() * TAU), 1)); } return out;
}

const rockC = [col(0x7d7466), col(0x4e5660), col(0x3b4149), col(0x55534f)], algae = [col(0xb0567a), col(0x5f8f5a), col(0xc98a3f), col(0x7a5aa8)], silt = col(0xb9ad93), pale = col(0xd9d4c4);
const lay = new T.Color(), LAYERS = [0x6b5a47, 0x4a4540, 0x7d6c55, 0x39393b, 0x5a5248, 0x86785f, 0x443a33, 0x5d6058].map((h) => col(h));
function rockColor(c, x, y, z, ny) {
  const d = -y, n = fbm(x * 0.35, y * 0.35, z * 0.35), life = 1 - smooth(20, 170, d);
  c.copy(rockC[0]).lerp(rockC[1], smooth(20, 260, d)).lerp(rockC[2], smooth(600, 2500, d)).lerp(rockC[3], smooth(5000, 9000, d)).multiplyScalar(0.8 + 0.5 * n);
  if (life > 0.02) { const k = Math.floor((noise(x * 0.5, y * 0.5, z * 0.5) * 0.5 + 0.5) * 3.99); c.lerp(algae[k], life * smooth(-0.1, 0.35, noise(x * 1.1 + 4, y * 1.1, z)) * 0.7); }
  if (d > 5400) { const k = smooth(5400, 6300, d), u = (y + 9 * noise(x * 0.013, z * 0.013, 51) + 1.5 * noise(x * 0.07, y * 0.07, z * 0.07 + 52)) / 5.2, i = Math.floor(u), t = u - i, a = LAYERS[Math.floor(h3(i, 3, 53) * LAYERS.length)], b = LAYERS[Math.floor(h3(i + 1, 3, 53) * LAYERS.length)]; c.lerp(lay.copy(a).lerp(b, smooth(0.86, 1, t)).multiplyScalar(0.62 + 0.55 * h3(i, 7, 54) + 0.45 * n), 0.72 * k); } // layers of old mud, ash and lava, one on top of the other
  return c.lerp(silt, smooth(0.35, 0.8, ny) * (0.35 + 0.3 * smooth(200, 3000, d)));
}
const attrs = (g, n) => { for (const k of ['position', 'normal', 'color']) g.setAttribute(k, new T.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('glow', new T.BufferAttribute(new Float32Array(n), 1)); g.setAttribute('ray', new T.BufferAttribute(new Float32Array(n), 1)); return [g.attributes.position, g.attributes.normal, g.attributes.color]; };
const fresh = (g) => { for (const k of ['position', 'normal', 'color']) g.attributes[k].needsUpdate = true; }, tmpC = new T.Color(), rockT = new T.Color(), v = new T.Vector3(), UP = new T.Vector3(0, 1, 0), M = new T.Matrix4(), Q = new T.Quaternion(), Q2 = new T.Quaternion(), S = new T.Vector3(), E = new T.Euler();

/* ---------- real 3D corals, sponges, sea fans and rocks (models/reef.glb): four versions of each, from close by to far away ---------- */
const SOFT = new Set(['fan', 'soft', 'anemone', 'whip', 'feather']), CRAGS = ['crag0', 'crag1', 'crag2', 'crag3'], OLD = { lump: 'brain', plate: 'table', cups: 'brain', soft: 'branch', feather: 'whip', stone: 'stone' };
export async function reefModels(url) {
  const gltf = await reader().loadAsync(url), out = {}, R = rng(5); gltf.scene.updateMatrixWorld(true);
  gltf.scene.traverse((o) => {
    if (!o.isMesh) return; const [kind, lod] = o.name.split('_'), g0 = o.geometry, n = g0.attributes.position.count, g = new T.BufferGeometry(), P = new Float32Array(n * 3), N = new Float32Array(n * 3), C = new Float32Array(n * 3), G = new Float32Array(n), B = new Float32Array(n), a = g0.attributes;
    for (let i = 0; i < n; i++) { v.fromBufferAttribute(a.position, i).applyMatrix4(o.matrixWorld).toArray(P, i * 3); v.fromBufferAttribute(a.normal, i).transformDirection(o.matrixWorld).toArray(N, i * 3); const sh = a.color.getX(i); C[i * 3] = C[i * 3 + 1] = C[i * 3 + 2] = kind.startsWith('crag') ? 0.45 + 0.65 * sh : 0.16 + 1.0 * sh; G[i] = a.color.getY(i); B[i] = a.color.getZ(i); if (kind.startsWith('crag')) { G[i] = 0; B[i] = 1; } }
    g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('normal', new T.BufferAttribute(N, 3)); g.setAttribute('color', new T.BufferAttribute(C, 3)); g.setAttribute('glow', new T.BufferAttribute(G, 1)); g.setAttribute('ray', new T.BufferAttribute(B, 1)); g.setIndex(g0.index); g.computeBoundingSphere();
    (out[kind] ||= [])[+lod] = g; g0.dispose();
  }); return out;
}

/* ---------- cliffs: a slab is a 56 m tall piece of the drop-off or of a rock tower ---------- */
const H = 56, NX = lite ? 96 : 136, NY = lite ? 26 : 40, W = 260, KINDS = ['fan', 'sponge', 'whip', 'vase', 'table', 'brain', 'branch', 'crag', 'plate', 'lump', 'cups', 'soft', 'feather', 'starfish'];
class Slab {
  constructor(scene, mats) {
    const g = new T.BufferGeometry(), I = []; attrs(g, (NX + 1) * (NY + 1));
    for (let r = 0; r < NY; r++) for (let c = 0; c < NX; c++) { const a = r * (NX + 1) + c, b = a + 1, d = a + NX + 1; I.push(a, d, b, b, d, d + 1); }
    g.setIndex(I); g.boundingSphere = new T.Sphere(); this.mesh = new T.Mesh(g, mats.rock); this.mesh.receiveShadow = true; this.mesh.visible = false; scene.add(this.mesh);
    this.list = []; this.cr = 62; this.key = '';
  }
  // src: { key, ox, oz, y0, at(k, y) -> [x, z] for k from 0 to 1, spots(R, n) -> [k, y] pairs, few }
  // Performance: this is a lot of sums, so it is done in small parts over a few pictures (see work() in Seabed). Until it is ready the old piece stays as it is
  *build(src) {
    const top = src.lift ? src.y0 : 1e9, at = (k, y) => { const p = src.at(k, y), o = src.out(k), e = ledge(p[0], y, p[1]) * smooth(0.5, 4, top - y); return [p[0] + o[0] * e, p[1] + o[1] * e]; };
    const { ox, oz, y0 } = src, g = this.mesh.geometry, m = (NX + 1) * (NY + 1) * 3, [P, N, C] = Slab.sheet ||= [0, 1, 2].map(() => new Float32Array(m)), w = NX + 3, X = new Float32Array(w * (NY + 3)), Z = new Float32Array(w * (NY + 3));
    for (let r = 0; r < NY + 3; r++) { for (let k = 0; k < w; k++) { const f = (k - 1) / NX, y = src.lift ? lerp(src.lift(f), y0 - H, (r - 1) / NY) : y0 - ((r - 1) / NY) * H, [x, z] = at(f, src.lift && r < 2 ? src.liftY : y); X[r * w + k] = x - ox; Z[r * w + k] = z - oz; } if (r % 3 === 2) yield; }
    let R2 = 0; const st = (2 * H) / NY;
    for (let r = 0, q = 0; r <= NY; r++) { if (r % 3 === 2) yield; for (let k = 0; k <= NX; k++, q += 3) {
      const i = (r + 1) * w + k + 1, ax = X[i + 1] - X[i - 1], az = Z[i + 1] - Z[i - 1], bx = X[i + w] - X[i - w], bz = Z[i + w] - Z[i - w], y = src.lift ? lerp(src.lift(k / NX), y0 - H, r / NY) : y0 - (r / NY) * H;
      v.set(-st * az, bz * ax - bx * az, st * ax).normalize(); P[q] = X[i]; P[q + 1] = y - y0; P[q + 2] = Z[i]; N[q] = v.x; N[q + 1] = v.y; N[q + 2] = v.z; rockColor(tmpC, X[i] + ox, y, Z[i] + oz, v.y); C[q] = tmpC.r; C[q + 1] = tmpC.g; C[q + 2] = tmpC.b; R2 = Math.max(R2, X[i] * X[i] + Z[i] * Z[i]);
    } }
    yield;
    const d = -y0, pal = d < 180 ? [0xd8476a, 0xf09a3e, 0x9a5bd0, 0xf2d34a, 0x3fb3a8, 0xe0603a] : d < 900 ? [0xc96a6a, 0xd9b98a, 0xa890c0, 0xe8e2d0] : [0xcfd3cf, 0xb8b2a4, 0xd8c8b8, 0x9fb0b8];
    const count = { fan: d < 260 ? 130 : d < 2500 ? 16 : 0, sponge: d < 200 ? 110 : d < 1500 ? 10 : 3, whip: d < 400 ? 60 : d < 3500 ? 14 : 3, vase: d < 200 ? 30 : d < 7000 ? 16 : 2, table: d < 60 ? 40 : 0, brain: d < 60 ? 45 : 0, branch: d < 60 ? 70 : 0, crag: d > 5400 ? 210 : 150, plate: d < 60 ? 110 : 0, lump: d < 60 ? 70 : 0, cups: d < 120 ? 80 : 0, soft: d < 200 ? 90 : d < 900 ? 8 : 0, feather: d < 200 ? 50 : 0, starfish: d < 120 ? 24 : d < 3000 ? 6 : 0 };
    const list = []; for (const [n, kind] of KINDS.entries()) { if (n % 3 === 2 || kind === 'crag') yield; for (const [k, y, r1, r2, r3] of src.spots(n, Math.ceil(count[kind] * (src.few || 1)), y0)) {
      const [x, z] = at(k, y), [x2, z2] = at(k + 0.002, y), s = kind === 'crag' ? 0.4 + (d > 5400 ? 2.6 : 1.5) * r1 * r1 * (d > 5400 ? r1 : 1) : (kind === 'fan' ? 1.1 : 0.8) * (0.5 + r1 * 1.2), ax = x2 - x, az = z2 - z, l = Math.hypot(ax, az) || 1;
      v.set(-az / l, kind === 'table' || kind === 'branch' || kind === 'plate' ? 1.1 : kind === 'cups' || kind === 'starfish' || kind === 'lump' ? 0.12 : 0.45, ax / l); const nx = v.x, nz = v.z; v.normalize(); Q.setFromUnitVectors(UP, v); Q.multiply(Q2.setFromAxisAngle(UP, kind === 'fan' ? Math.atan2(nx, nz) + (r2 - 0.5) * 1.2 : r2 * TAU));
      if (kind === 'crag') { // a block of rock that sticks out of the wall
        const px = x - (nx / Math.hypot(nx, nz)) * 0.42 * s, pz = z - (nz / Math.hypot(nx, nz)) * 0.42 * s; E.set((r2 - 0.5) * 1.1, r3 * TAU, (r1 - 0.5) * 1.3); M.compose(v.set(px, y, pz), Q.setFromEuler(E), S.set(s, s * (0.7 + 0.5 * r2), s)); list.push({ k: CRAGS[Math.floor(r3 * 3.99)], x: px, y, z: pz, big: s * 1.1, m: Float32Array.from(M.elements), c: rockColor(new T.Color(), px, y, pz, 0.1).multiplyScalar(0.8 + 0.35 * r2) }); continue; }
      const px = x - nx * 0.1, pz = z - nz * 0.1; M.compose(v.set(px, y, pz), Q, S.set(s, s, s)); list.push({ k: kind, x: px, y, z: pz, z0: s, m: Float32Array.from(M.elements), c: col(d < 180 ? pick(PC[kind], r3) : pal[Math.floor(r3 * pal.length)]) });
    } }
    const A = g.attributes; A.position.array.set(P); A.normal.array.set(N); A.color.array.set(C); fresh(g); this.mesh.position.set(ox, y0, oz); g.boundingSphere.center.set(0, -H / 2, 0); g.boundingSphere.radius = Math.hypot(Math.sqrt(R2), H / 2) + 1; this.cx = ox; this.cz = oz; this.cr = Math.min(62, Math.sqrt(R2)); this.list = list; this.key = src.key;
  }
  show(on) { this.mesh.visible = this.on = on; }
}
const wallSrc = (cx, i) => ({ liftY: -9.5, lift: i ? null : (k) => { const x = cx + (k - 0.5) * W; return ground(x, edgeZ(x) - 0.05) + 0.02; }, key: `w${i},${cx}`, ox: cx, oz: 0, y0: -9 - i * H, out: () => [0, 1], at: (k, y) => { const x = cx + (k - 0.5) * W; return [x, wallZ(x, y)]; },
  spots(n, total, y0) { const out = [], per = total / 5; for (let c = Math.floor((cx - 60) / 24); c <= Math.floor((cx + 60) / 24); c++) { const R = rng((c * 7919 + i * 131 + n * 17 + 5) >>> 0), m = Math.floor(per) + (R() < per % 1 ? 1 : 0); for (let q = 0; q < m; q++) out.push([((c + R()) * 24 - cx) / W + 0.5, y0 - R() * H, R(), R(), R()]); } return out; } });
// the other side of the trench, seen from the north: it starts at the edge of the muddy ledge at 6,460 m
const southSrc = (cx, i) => ({ liftY: SHELF - 0.5, lift: i ? null : (k) => { const x = cx - (k - 0.5) * W; return shelfY(x, shelfEdge(x) + 0.05) + 0.02; }, key: `s${i},${cx}`, ox: cx, oz: 120, y0: SHELF - i * H, out: () => [0, -1], at: (k, y) => { const x = cx - (k - 0.5) * W; return [x, southZ(x, y)]; },
  spots(n, total, y0) { return wallSrc(cx, i + 900).spots(n, total, y0).map((o) => [1 - o[0], ...o.slice(1)]); } });
// and the wall that climbs from that ledge to the plain at 3,800 m
const plainSrc = (cx, i) => ({ liftY: PLAIN - 0.5, lift: i ? null : (k) => { const x = cx - (k - 0.5) * W; return plainY(x, plainEdge(x) + 0.05) + 0.02; }, key: `k${i},${cx}`, ox: cx, oz: 450, y0: PLAIN - i * H, out: () => [0, -1], at: (k, y) => { const x = cx - (k - 0.5) * W; return [x, plainZ(x, y)]; }, spots(n, total, y0) { return wallSrc(cx, i + 1700).spots(n, total, y0).map((o) => [1 - o[0], ...o.slice(1)]); } });
const FLATS = { j: { y: SHELF, at: shelfY, edge: shelfEdge, hull: hullD, seed: 57, soft: 1.5 }, k: { y: PLAIN, at: plainY, edge: plainEdge, hull: wreckD, seed: 91, soft: 3.2 } }; // the two muddy levels above the trench
const ring = (seed) => function (n, total, y0) { const R = rng((seed * 977 + n * 31 + Math.round(-y0)) >>> 0), out = []; for (let q = 0; q < total; q++) out.push([R(), y0 - R() * H, R(), R(), R()]); return out; };
const pinSrc = (p, i) => ({ key: `p${p.key},${i}`, ox: p.x, oz: p.z, y0: p.top - i * H, few: 0.7, out: (k) => [Math.cos(k * TAU), -Math.sin(k * TAU)], at: (k, y) => { const a = -k * TAU, r = pinR(p, a, y); return [p.x + Math.cos(a) * r, p.z + Math.sin(a) * r]; }, spots: ring(p.seed + 3) });
const holeSrc = (i) => ({ liftY: -13, lift: i ? null : (k) => { const a = k * TAU, R = holeR(a, -13) + 0.15; return ground(HOLE.x + Math.cos(a) * R, HOLE.z + Math.sin(a) * R) + 0.02; }, key: `h${i}`, ox: HOLE.x, oz: HOLE.z, y0: -12.2 - i * H, few: 0.6, out: (k) => [-Math.cos(k * TAU), -Math.sin(k * TAU)], at: (k, y) => { const a = k * TAU, r = holeR(a, y); return [HOLE.x + Math.cos(a) * r, HOLE.z + Math.sin(a) * r]; }, spots: ring(77) });

// the flat top of a tower, or the bottom of the blue hole
class Cap {
  constructor(scene, mats) { const g = new T.BufferGeometry(), I = []; this.a = 64; this.r = 16; attrs(g, (this.a + 1) * (this.r + 1)); for (let j = 0; j < this.r; j++) for (let i = 0; i < this.a; i++) { const q = j * (this.a + 1) + i, d = q + this.a + 1; I.push(q, q + 1, d, q + 1, d + 1, d); } g.setIndex(I); g.boundingSphere = new T.Sphere(); this.mesh = new T.Mesh(g, mats.rock); this.mesh.receiveShadow = true; this.mesh.visible = false; scene.add(this.mesh); this.key = ''; }
  build(key, cx, cz, y0, rim, top) {
    this.key = key; const g = this.mesh.geometry, P = g.attributes.position, C = g.attributes.color; let q = 0, big = 0;
    for (let j = 0; j <= this.r; j++) for (let i = 0; i <= this.a; i++, q++) { const f = (j / this.r) ** 0.8, a = (i / this.a) * TAU, R = rim(a) * f, x = cx + Math.cos(a) * R, z = cz + Math.sin(a) * R, y = lerp(top(x, z), y0, smooth(0.8, 1, f)); big = Math.max(big, R); P.setXYZ(q, x - cx, y - y0, z - cz); rockColor(tmpC, x, y, z, 0.9 - 0.4 * smooth(0.75, 1, f)); C.setXYZ(q, tmpC.r, tmpC.g, tmpC.b); }
    g.computeVertexNormals(); fresh(g); this.mesh.position.set(cx, y0, cz); g.boundingSphere.radius = big + 4;
  }
}

/* ---------- the shallow bed and the deepest floor, in square tiles ---------- */
const SZ = 48, sandC = col(0xe6d8b0), palC = [col(0x9c7a68), col(0x6d8a5c), col(0xb07a8a), col(0x86795f)], grassC = col(0x7f8a58), weedC = col(0x8c7a4c), deepC = col(0xb7a07a);
class Tile {
  constructor(scene, mats, N = 24) { this.N = N; const g = new T.BufferGeometry(); attrs(g, (N + 1) * (N + 1)); g.setIndex(new T.BufferAttribute(new Uint16Array(N * N * 6), 1)); g.boundingSphere = new T.Sphere(); this.mesh = new T.Mesh(g, mats.rock); this.mesh.receiveShadow = true; this.mesh.visible = false; scene.add(this.mesh); this.key = ''; this.list = []; this.empty = true; }
  *build(layer, i, j) { // in small parts too. It is not shown before it is ready
    const N = this.N, done = `${layer}${i},${j}`; this.key = ''; this.i = i; this.j = j; this.list = []; const g = this.mesh.geometry, P = g.attributes.position, Nn = g.attributes.normal, C = g.attributes.color, ray = g.attributes.ray.array, x0 = i * SZ, z0 = j * SZ, c = SZ / N, w = N + 3, hY = new Float32Array(w * w), reef = layer === 'r', shelf = FLATS[layer], fY = reef ? 0 : shelf ? shelf.y : -FLOOR - 2.2, at = shelf ? shelf.at : bottomY;
    const hx0 = HOLE.x, hz0 = HOLE.z, nearHole = reef && Math.abs(x0 + SZ / 2 - hx0) < 70 && Math.abs(z0 + SZ / 2 - hz0) < 70, rimY = (a) => { const R = holeR(a, -13) + 0.15; return ground(hx0 + Math.cos(a) * R, hz0 + Math.sin(a) * R); };
    if ((reef && z0 > edgeZ(x0 + SZ / 2) + 40) || (shelf && z0 + SZ < shelf.edge(x0 + SZ / 2) - 40)) { this.empty = true; this.mesh.visible = false; this.key = done; return; } this.empty = false;
    for (let r = 0; r < w; r++) { for (let k = 0; k < w; k++) { const x = x0 + (k - 1) * c, z = z0 + (r - 1) * c; hY[r * w + k] = reef ? ground(x, z) : at(x, z) - fY; } if (r % 8 === 7) yield; }
    const cut = this.cut = new Uint8Array((N + 1) * (N + 1)), bed = this.bed ||= new Float32Array((N + 1) * (N + 1)), rocky = this.rocky ||= new Float32Array((N + 1) * (N + 1)); let lo = 1e9, hi = -1e9, some = false;
    for (let r = 0, q = 0; r <= N; r++) { if (r % 4 === 3) yield; for (let k = 0; k <= N; k++, q++) {
      const s = (r + 1) * w + k + 1; let x = x0 + k * c, z = z0 + r * c, y = hY[s]; v.set(-(hY[s + 1] - hY[s - 1]) / (2 * c), 1, -(hY[s + w] - hY[s - w]) / (2 * c));
      if (reef) { // points past an edge are pulled back onto it, and what lies fully past it is left out
        const e = edgeZ(x); if (z > e) { if (z - c < Math.max(e, edgeZ(x - c), edgeZ(x + c))) { y = ground(x, e - 0.05) - 0.03; z = e + 0.38; v.set(0, 0.9, 0.45); } else cut[q] = 1; }
        if (nearHole) { const h = Math.hypot(x - hx0, z - hz0), a = Math.atan2(z - hz0, x - hx0), R = holeR(a, -13); if (h < R) { if (h > R - c * 1.6) { x = hx0 + Math.cos(a) * R; z = hz0 + Math.sin(a) * R; y = rimY(a); v.set(-Math.cos(a) * 0.5, 0.9, -Math.sin(a) * 0.5); } else cut[q] = 1; } }
      }
      if (shelf) { const e = shelf.edge(x); if (z < e) { if (z + c > Math.min(e, shelf.edge(x - c), shelf.edge(x + c))) { y = shelf.at(x, e + 0.05, e) - fY - 0.03; z = e - 0.38; v.set(0, 0.9, -0.45); } else cut[q] = 1; } }
      v.normalize(); P.setXYZ(q, x - x0, y, z - z0); Nn.setXYZ(q, v.x, v.y, v.z); if (!cut[q]) { lo = Math.min(lo, y); hi = Math.max(hi, y); some = true; }
      if (reef) { const b = biome(x, z), n = noise(x * 0.13, z * 0.13, 6), p = Math.floor((noise(x * 0.4, z * 0.4, 9) * 0.5 + 0.5) * 3.99); tmpC.copy(sandC).multiplyScalar(0.92 + 0.12 * noise(x * 0.35, z * 0.35, 2)).lerp(palC[p], cut[q] ? 1 : clamp(b.coral * 1.15) * smooth(0.36, -0.12, n)).lerp(grassC, b.grass * 0.6).lerp(weedC, b.weed * 0.55); if (y > -1.5) tmpC.copy(sandC); if (v.y < 0.75) tmpC.lerp(rockC[0], 0.7); } else tmpC.copy(deepC).multiplyScalar(0.75 + 0.35 * noise(x * 0.3, z * 0.3, 4)); if (shelf) { const h = shelf.hull(x, z); if (h < 14) tmpC.multiplyScalar(1 - 0.62 * Math.exp(-Math.max(0, h - 0.4) / shelf.soft)); } /* less light reaches the mud beside the wreck */
      let bare = 0; if (!reef && !cut[q]) { bare = shelf ? smooth(5, 0.5, z - shelf.edge(x) + 2.5 * noise(x * 0.3, z * 0.3, 8)) * 0.8 : smooth(0.5, 3.5, scree(x, z) + 1.6 * noise(x * 0.24, z * 0.24, 8)) * (0.45 + 0.5 * smooth(-0.2, 0.3, noise(x * 0.5, z * 0.5, 12))); if (v.y < 0.8) bare = Math.max(bare, smooth(0.8, 0.6, v.y) * 0.6); if (bare > 0) tmpC.lerp(rockColor(rockT, x, y + fY, z, 0.2), bare * 0.85); } if (reef && !cut[q]) { const b = biome(x, z).coral; bare = clamp(Math.max(smooth(7, 1, edgeZ(x) - z + 2.5 * noise(x * 0.3, z * 0.3, 8)), smooth(0.05, 0.4, noise(x * 0.11, z * 0.11, 12) + 0.35 * noise(x * 0.4, z * 0.4, 3)) * smooth(0.25, 0.7, b))); if (bare > 0) tmpC.lerp(rockColor(rockT, x, y, z, 0.2), bare * 0.85); } rocky[q] = bare; ray[q] = bare > 0 ? bare : -1; bed[q] = y + fY; if (x !== x0 + k * c || z !== z0 + r * c) cut[q] ||= 2; // bare reef rock, without sand on it
      C.setXYZ(q, tmpC.r, tmpC.g, tmpC.b);
    } }
    g.attributes.ray.needsUpdate = true; if (!some) { this.empty = true; this.mesh.visible = false; this.key = done; return; } yield;
    const I = g.index.array; for (let r = 0, q = 0; r < N; r++) for (let k = 0; k < N; k++) { const a = r * (N + 1) + k, b = a + 1, d = a + N + 1, e = d + 1, t1 = cut[a] === 1 || cut[b] === 1 || cut[d] === 1, t2 = cut[b] === 1 || cut[e] === 1 || cut[d] === 1; I[q++] = a; I[q++] = t1 ? a : d; I[q++] = t1 ? a : b; I[q++] = b; I[q++] = t2 ? b : d; I[q++] = t2 ? b : e; } g.index.needsUpdate = true;
    fresh(g); this.mesh.position.set(x0, fY, z0); g.boundingSphere.center.set(SZ / 2, (lo + hi) / 2, SZ / 2); g.boundingSphere.radius = Math.hypot(SZ * 0.71, (hi - lo) / 2) + 1;
    if (reef) { yield* this.grow(x0, z0); this.list = this.list.filter((o) => o.k !== 'grass' && !Tile.jeep?.covers(o.x, o.z, 0.9)); /* plants.js grows the seagrass now; the corals stay where they were */ } else this.pebbles(x0, z0, shelf); this.key = done;
  }
  put(k, x, y, z, s, c, R, lean = 0.3) { E.set((R() - 0.5) * lean, R() * TAU, (R() - 0.5) * lean); M.compose(v.set(x, y, z), Q.setFromEuler(E), S.set(s, s, s)); this.list.push({ k, x, y, z, z0: s, m: Float32Array.from(M.elements), c: col(c) }); }
  boulder(x, y, z, s, R) { E.set((R() - 0.5) * 0.9, R() * TAU, (R() - 0.5) * 0.9); const p = R(); M.compose(v.set(x, y + 0.12 * s, z), Q.setFromEuler(E), S.set(s, s * (0.75 + 0.5 * R()), s)); this.list.push({ k: CRAGS[Math.floor(p * 3.99)], x, y: y + 0.12 * s, z, big: s * 1.05, m: Float32Array.from(M.elements), c: rockColor(new T.Color(), x, y, z, 0.15).multiplyScalar(0.85 + 0.35 * R()) }); }
  pebbles(x0, z0, shelf) { // loose rock: a few stones on the open mud, and many blocks at the foot of the walls
    const R = rng((this.i * 7349 + this.j * 9151 + (shelf ? shelf.seed : 3)) >>> 0), at = shelf ? shelf.at : bottomY, near = (x, z) => (shelf ? 0.55 * smooth(14, 1, z - shelf.edge(x)) : smooth(0.3, 5, scree(x, z)));
    for (let q = 0; q < 150; q++) { const x = x0 + R() * SZ, z = z0 + R() * SZ, u = R(), sz = R(), k = near(x, z); if (u > 0.05 + 0.95 * k || (shelf && (z < shelf.edge(x) + 0.6 || shelf.hull(x, z) < 2))) { R(); continue; } const s = 0.12 + (0.35 + 0.9 * k) * sz ** 2.2 * (1 + 2.6 * k * sz ** 6), y = at(x, z); this.boulder(x, y - 0.12 * s, z, s, R); if (s > 0.7) for (let e = 0; e < 3; e++) { const g = R() * TAU, d = s * (0.8 + R() * 0.8), X = x + Math.cos(g) * d, Z = z + Math.sin(g) * d; this.boulder(X, at(X, Z) - 0.03, Z, 0.08 + R() * 0.22, R); } }
  }
  *grow(x0, z0) {
    const R = rng((this.i * 7349 + this.j * 9151 + 21) >>> 0);
    for (let x = x0; x < x0 + SZ; x += 0.8 + R() * 2.2) { const z = edgeZ(x) - 0.3 - R() ** 2 * 7; if (z >= z0 && z < z0 + SZ) { const y = ground(x, z); if (y < -3) this.boulder(x, y - 0.1, z, 0.2 + R() ** 2 * 1.1, R); } } // blocks along the edge of the drop-off
    for (let q = 0; q < 860; q++) {
      if (q % 180 === 179) yield; const x = x0 + R() * SZ, z = z0 + R() * SZ, u = R(), sz = R(), pk = R(); if (z > edgeZ(x) - 0.7) continue; const b = biome(x, z);
      const kind = u < b.coral * 0.36 ? 'coral' : u < 0.36 ? null : u < 0.36 + b.grass * 0.62 ? 'grass' : u > 1 - b.weed * 0.2 ? 'weed' : u > 0.98 ? 'stone' : null; if (!kind) continue; const y = ground(x, z); if (y > -3 || y < -60) continue;
      if (kind === 'grass') { for (let i = 0; i < 3; i++) this.put('grass', x + R() * 0.9, y, z + R() * 0.9, 0.75 + sz * 0.8, GR[Math.floor(R() * GR.length)], R, 0.2); continue; }
      if (kind === 'weed') { const top = -y - 1.2; this.put('weed', x, y - 0.1, z, Math.min(top / 5.4, 1 + sz * 1.1), WD[Math.floor(R() * WD.length)], R, 0.16); continue; }
      if (kind === 'stone') { this.boulder(x, y, z, 0.22 + sz ** 3 * 1.7, R); for (let i = 0; i < 3; i++) { const g = R() * TAU, e = 0.7 + sz ** 3 * 2 + R(); const X = x + Math.cos(g) * e, Z = z + Math.sin(g) * e; if (Z < edgeZ(X) - 0.7) this.boulder(X, ground(X, Z), Z, 0.08 + R() * 0.22, R); } continue; }
      let a = 0; for (const [k, w, s0] of MIX) { a += w; if (pk < a) { this.put(k, x, y - 0.05, z, s0 * (0.45 + sz * 1.25), PC[k][Math.floor(R() * PC[k].length)], R); break; } }
    }
    for (let i = 0; i < 9; i++) { const x = x0 + R() * SZ, z = z0 + R() * SZ, r = 0.5 + R() * 1.4, n = Math.round(4 + r * 9), tall = 0.35 + R() * 0.5; if (R() > 0.55 || z > edgeZ(x) - 3) continue; const b = biome(x, z); if (b.coral + b.grass + b.weed > 0.5) continue; for (let q = 0; q < n; q++) { const a = R() * TAU, e = r * Math.sqrt(R()), X = x + Math.cos(a) * e, Z = z + Math.sin(a) * e, y = ground(X, Z); if (y < -3 && y > -45) this.put('grass', X, y, Z, tall * (0.6 + 0.6 * R()), GR[Math.floor(R() * GR.length)], R, 0.25); } } // a small patch of seagrass here and there on open sand
    for (const h of clownHome.inside(x0, z0, SZ)) for (let i = 0; i < 3; i++) { const x = h.x + Math.cos(i * 2.1) * 0.42, z = h.z + Math.sin(i * 2.1) * 0.42; this.put('anemone', x, ground(x, z) - 0.04, z, 1.15 - i * 0.15, PC.anemone[i], R, 0.1); }
  }
}
const MIX = [['branch', 0.29, 0.9], ['table', 0.10, 1.0], ['plate', 0.08, 0.9], ['brain', 0.11, 0.9], ['lump', 0.11, 0.8], ['fan', 0.07, 0.9], ['sponge', 0.07, 0.9], ['anemone', 0.04, 0.9], ['whip', 0.04, 0.8], ['soft', 0.05, 0.8], ['feather', 0.02, 0.9], ['urchin', 0.01, 0.9], ['starfish', 0.01, 0.9]];
// the colours real ones have: browns, olives and dusty blues for hard corals, and stronger colours for sponges, fans and soft corals
const PC = { branch: [0xb98a4e, 0xa87a86, 0x7f93b5, 0xc9b98f, 0x9c8a4a], table: [0x8a8352, 0xa98058, 0x74877c, 0x9a7f6a], brain: [0x9a8a4a, 0x7a8a50, 0xa67c5c], lump: [0xb09a58, 0x8f9a62, 0xb08a70, 0x8a7f96], plate: [0x8f7a58, 0x9a8a66, 0x7a7f66, 0xa07868], fan: [0x9c3f6c, 0xc0643a, 0x6f4a98, 0xb8962f], sponge: [0xd09a30, 0xb8484e, 0x74589c, 0xc87838], cups: [0xe08a2a, 0xd8a83a], soft: [0xc86a86, 0xb05a8c, 0xd99a7a, 0xa8688f], feather: [0x4a463a, 0xc8a030, 0x9c3a34, 0x5f7a3a], urchin: [0x2a2230, 0x352838, 0x5a3a3a], starfish: [0x3a66a8, 0xc05a30, 0xb8862f], anemone: [0xb08fc4, 0xc9b98a, 0x8fb898], whip: [0xc85a3a, 0xd0b84a, 0xb8486a], vase: [0x9a6a58, 0xb09a6a, 0x7a6a8c], stone: [0x9a8f80] }, GR = [0x6d8a4a, 0x7d9556, 0x5d7c48, 0x8f9c5c], WD = [0xffffff, 0xf4e6c0, 0xffe4b4, 0xe6ecc4], pick = (L, u) => L[Math.floor(u * L.length * 0.9999)];
/* ---------- all small growths near you, drawn in one go per kind ---------- */
const CROWD = { branch: [210, 62], table: [130, 70], brain: [130, 62], lump: [120, 62], plate: [90, 66], fan: [130, 60], sponge: [130, 58], cups: [60, 36], soft: [120, 50], feather: [60, 40], urchin: [40, 26], starfish: [30, 24], anemone: [70, 48], whip: [80, 50], vase: [50, 56], stone: [170, 62], crag0: [60, 105], crag1: [60, 105], crag2: [60, 105], crag3: [60, 105], weed: [520, 82] };
const NEAR = lite ? [0, 6, 18] : [5, 15, 32], MOST = lite ? [0, 30, 90, 400] : [20, 60, 140, 400]; // how close (for something 1 m big) the finer versions start, and how many of them there may be
class Crowd {
  constructor(scene, geos, mats) { this.scene = scene; this.mats = mats; this.mesh = {}; this.rocks = []; for (const k in CROWD) if (geos[k]) this.mesh[k] = [this.one([geos[k]], mats.plant, CROWD[k][0])]; const wm = weedMat(), wd = lite ? null : depthMat(wm.userData.u, true); this.mesh.weed = weedShapes().map((g, l) => { const n = [lite ? 0 : 8, lite ? 14 : 34, 130, 420][l]; if (!n) return null; const m = this.one([g], wm, n); if (wd && l < 2) { m.castShadow = true; m.customDepthMaterial = wd; } return m; }); this.wait = 0; this.detail = 1; }
  one([geo], material, max) { const m = new T.InstancedMesh(geo, material, max); m.instanceMatrix.setUsage(T.DynamicDrawUsage); m.setColorAt(0, col(0xffffff)); m.instanceColor.setUsage(T.DynamicDrawUsage); m.count = 0; m.visible = false; m.frustumCulled = false; m.receiveShadow = true; this.scene.add(m); return m; }
  get all() { return Object.values(this.mesh).flat(); }
  upgrade(models) { // the real models take the place of the simple shapes
    this.fine = true; const R = rng(23); for (const k in models) { const max = CROWD[k]?.[0]; if (!max) continue; for (const m of this.mesh[k] || []) { this.scene.remove(m); m.dispose(); } const mt = k.startsWith('crag') ? this.mats.rock : SOFT.has(k) ? this.mats.soft : this.mats.coral;
      this.mesh[k] = models[k].map((g, l) => { const most = Math.min(MOST[l], max); if (!most) return null; g.setAttribute('aPh', new T.InstancedBufferAttribute(Float32Array.from({ length: most }, () => R() * TAU), 1)); const m = this.one([g], mt, most); if (!lite && l < 2) { m.castShadow = true; if (mt === this.mats.soft) m.customDepthMaterial = depthMat(mt.userData.u); } return m; }); } this.wait = 0;
  }
  fill(groups, c, dir) {
    const D = this.detail, q = (lite ? 0.7 : 1) * (0.5 + 0.5 * D), far0 = (lite ? 60 : 108) * (0.5 + 0.5 * D); for (const k in this.mesh) for (const m of this.mesh[k]) if (m) m.count = 0; this.rocks.length = 0; const near = groups.filter((g) => g.list.length).map((g) => [Math.max(0, Math.hypot(g.cx - c.x, g.cz - c.z) - g.cr), g]).filter((a) => a[0] < far0).sort((a, b) => a[0] - b[0]);
    for (const [far, g] of near) for (const o of g.list) {
      let k = o.k; if (!this.mesh[k]) { k = OLD[k]; if (!k) continue; } const L = this.mesh[k], r = CROWD[o.k][1] * q; if (far > r) continue; const dy = o.y - c.y; if (dy > r || dy < -r) continue; const dx = o.x - c.x, dz = o.z - c.z, d2 = dx * dx + dy * dy + dz * dz; if (d2 > r * r) continue; if (o.big && d2 < 900) this.rocks.push(o); if (d2 > 170 && dx * dir.x + dy * dir.y + dz * dir.z < -0.12 * Math.sqrt(d2) - (o.big || 0)) continue;
      const d = Math.sqrt(d2); let l = 0; if (L.length > 1) { const e = d / Math.max(0.5, o.big || o.z0 || 1) / D; l = e < NEAR[0] ? 0 : e < NEAR[1] ? 1 : e < NEAR[2] ? 2 : 3; while (l < 3 && (!L[l] || L[l].count >= L[l].instanceMatrix.count)) l++; } const m = L[l]; if (m.count >= m.instanceMatrix.count) continue;
      const i = m.count++, A = m.instanceMatrix.array, s = smooth(r, r * 0.84, d); for (let j = 0; j < 12; j++) A[i * 16 + j] = o.m[j] * s; for (let j = 12; j < 16; j++) A[i * 16 + j] = o.m[j]; o.c.toArray(m.instanceColor.array, i * 3);
    }
    for (const m of this.all) { if (!m) continue; const n = m.count; m.visible = n > 0; if (n) { m.instanceMatrix.clearUpdateRanges(); m.instanceMatrix.addUpdateRange(0, n * 16); m.instanceMatrix.needsUpdate = true; m.instanceColor.clearUpdateRanges(); m.instanceColor.addUpdateRange(0, n * 3); m.instanceColor.needsUpdate = true; } }
  }
  // big loose rocks are solid too: pushes p out of them
  solid(p, r, out) { let hit = 0; if (this.fine) for (const o of this.rocks) { const R = o.big * 0.72 + r, dx = p.x - o.x, dy = p.y - o.y, dz = p.z - o.z, d2 = dx * dx + dy * dy + dz * dz; if (d2 >= R * R || d2 < 1e-6) continue; const d = Math.sqrt(d2), k = (R - d) / d; out.x += dx * k; out.y += dy * k; out.z += dz * k; hit++; } return hit; }
}

/* ---------- keeps the right pieces built around you ---------- */
export class Seabed {
  constructor(scene) {
    this.scene = scene; this.geos = growths(); this.mats = { rock: mat({ rock: 1 }), plant: mat({ mode: 9, amp: 0.05, freq: 1.1, rooted: true }), coral: mat({ rock: 2, glow: 0 }), soft: mat({ mode: 9, amp: 0.05, freq: 1.1, rock: 3, glow: 0, rooted: true }) };
    const slab = () => new Slab(scene, this.mats); this.wall = Array.from({ length: 5 }, slab); this.south = Array.from({ length: 5 }, slab); this.cols = [0, 1].map(() => ({ src: null, slabs: Array.from({ length: 4 }, slab), cap: new Cap(scene, this.mats), list: [], cx: 0, cz: 0, cr: 0 }));
    this.sets = [Array.from({ length: 25 }, () => new Tile(scene, this.mats)), Array.from({ length: 25 }, () => new Tile(scene, this.mats, lite ? 32 : 48))]; this.tiles = this.sets[0]; /* the reef, and the finer mud of the trench */ this.crowd = new Crowd(scene, this.geos, this.mats); this.places = placeModels(scene, this.mats, this.geos); this.jeep = Tile.jeep = this.places.find((p) => p.real)?.real; this.plants = new Plants(scene, this); this.cx = 0; this.n = 0; this.dir = new T.Vector3(); this.job = null; this.miss = 0;
  }
  // everything here, so the mirror under the waves can leave it out
  get parts() { return this.all ||= [...this.wall.map((s) => s.mesh), ...this.south.map((s) => s.mesh), ...this.cols.flatMap((c) => [c.cap.mesh, ...c.slabs.map((s) => s.mesh)]), ...this.sets.flat().map((t) => t.mesh), ...this.crowd.all.filter(Boolean), ...this.plants.parts, ...this.places.map((p) => p.root)]; }
  upgrade(models) { this.crowd.upgrade(models); this.all = null; }
  // Where the rock really is, as it is drawn: goes from p along n and says how far off the surface p is. Gives null when that piece is not built yet.
  touch(p, n, out) {
    const ray = this.ray ||= new T.Raycaster(), L = this.faces ||= [...this.wall.map((s) => s.mesh), ...this.south.map((s) => s.mesh), ...this.cols.flatMap((c) => [c.cap.mesh, ...c.slabs.map((s) => s.mesh)]), ...this.sets.flat().map((t) => t.mesh)], up = 1.4; ray.ray.origin.copy(p).addScaledVector(n, up); ray.ray.direction.copy(n).negate(); ray.far = 3.4; let best = null;
    for (const m of L) { if (!m.visible) continue; const h = ray.intersectObject(m, false)[0]; if (h && (!best || h.distance < best.distance)) best = h; } if (!best) return null;
    out.copy(best.face.normal); if (out.dot(n) < 0) out.negate(); return up - best.distance;
  }
  // The sea floor right under a place, exactly as it is drawn: { y, nx, nz (how it slopes), bare (1: rock without sand) }, or null where there is none.
  floor(x, z, y, out) {
    const i = Math.floor(x / SZ), j = Math.floor(z / SZ), t = this.tiles[(((i % 5) + 5) % 5) * 5 + (((j % 5) + 5) % 5)], N = t.N, c = SZ / N; let best = null;
    if (t.on && t.i === i && t.j === j) { const u = (x - i * SZ) / c, w = (z - j * SZ) / c, k = Math.min(N - 1, Math.floor(u)), r = Math.min(N - 1, Math.floor(w)), p = u - k, q = w - r, a = r * (N + 1) + k, b = a + 1, d = a + N + 1, e = d + 1, B = t.bed, near = p + q < 1;
      if (!(near ? t.cut[a] || t.cut[b] || t.cut[d] : t.cut[b] || t.cut[e] || t.cut[d])) { const gx = near ? B[b] - B[a] : B[e] - B[d], gz = near ? B[d] - B[a] : B[e] - B[b], h = near ? B[a] + p * gx + q * gz : B[e] - (1 - p) * gx - (1 - q) * gz; if (h < y + 0.6) { out.y = h; out.nx = -gx / c; out.nz = -gz / c; out.bare = near ? t.rocky[a] * (1 - p - q) + t.rocky[b] * p + t.rocky[d] * q : t.rocky[e] * (p + q - 1) + t.rocky[d] * (1 - p) + t.rocky[b] * (1 - q); best = out; } } }
    if (!best && y < -80 && y > -160) { const dx = x - HOLE.x, dz = z - HOLE.z, R = Math.hypot(dx, dz), f = (x, z) => HOLE.bottom + 1.2 * noise(x * 0.1, z * 0.1, 2); if (R < 32 && R < holeR(Math.atan2(dz, dx), y) - 0.8) { const h = f(x, z); if (h < y + 0.6) { out.y = h; out.nx = (h - f(x + 0.5, z)) * 2; out.nz = (h - f(x, z + 0.5)) * 2; out.bare = 0; return out; } } }
    for (const q of this.cols) { const a = q.src?.pin; if (!a || a.isle || !q.cap.mesh.visible || (best && best.y > a.top)) continue; const R = Math.hypot(x - a.x, z - a.z); if (R > a.r * 0.62 || a.top > y + 2) continue; const h = pinTop(a, x, z); if (h > y + 0.6) continue; out.y = h; out.nx = (h - pinTop(a, x + 0.5, z)) * 2; out.nz = (h - pinTop(a, x, z + 0.5)) * 2; out.bare = 0.3; best = out; }
    return best;
  }
  // colour, slope and kind of the shallow bed at a place, as it is drawn
  tint(x, z, o) {
    const i = Math.floor(x / SZ), j = Math.floor(z / SZ), t = this.tiles[(((i % 5) + 5) % 5) * 5 + (((j % 5) + 5) % 5)]; if (!t.on || t.i !== i || t.j !== j || t.key[0] !== 'r') return false;
    const N = t.N, c = SZ / N, u = (x - i * SZ) / c, w = (z - j * SZ) / c, k = Math.min(N - 1, Math.floor(u)), r = Math.min(N - 1, Math.floor(w)), p = u - k, q = w - r, a = r * (N + 1) + k, L = p + q < 1 ? [[a, 1 - p - q], [a + 1, p], [a + N + 1, q]] : [[a + N + 2, p + q - 1], [a + N + 1, 1 - p], [a + 1, 1 - q]], G = t.mesh.geometry.attributes, f = (A, e, d) => L.reduce((s, [n, m]) => s + A.array[n * d + e] * m, 0);
    o.r = f(G.color, 0, 3); o.g = f(G.color, 1, 3); o.b = f(G.color, 2, 3); o.nx = f(G.normal, 0, 3); o.ny = f(G.normal, 1, 3); o.nz = f(G.normal, 2, 3); o.ray = f(G.ray, 0, 1); return true;
  }
  // the corals and blocks around a place, as round shapes a fish can swim around or hide in
  heads(x, z, R) {
    const out = [], box = this.boxes ||= new Map(), size = (k) => { const m = this.crowd.mesh[k]?.find(Boolean) || this.crowd.mesh[OLD[k]]?.find(Boolean); if (!m) return null; let b = box.get(m.geometry); if (!b) { m.geometry.computeBoundingBox(); const q = m.geometry.boundingBox; box.set(m.geometry, b = [Math.max(q.max.x - q.min.x, q.max.z - q.min.z) / 2, q.max.y]); } return b; };
    const i = Math.floor(x / SZ), j = Math.floor(z / SZ), own = this.tiles[(((i % 5) + 5) % 5) * 5 + (((j % 5) + 5) % 5)]; if (!own.on || own.i !== i || own.j !== j) return null; // not built yet
    for (const t of this.jeep?.ready ? [...this.tiles, this.jeep] : this.tiles) { if (!t.on || Math.hypot(t.cx - x, t.cz - z) > t.cr + R) continue; for (const o of t.list) { if (o.k === 'weed' || o.k === 'whip' || o.k === 'fan' || o.k === 'starfish' || o.k === 'urchin' || Math.hypot(o.x - x, o.z - z) > R) continue; const big = o.big || 0, b = big ? [0.85, 0.7] : size(o.k); if (!b) continue; const s = big || o.z0; if (b[0] * s < 0.14) continue; out.push({ k: big ? 'crag' : o.k, x: o.x, y: o.y, z: o.z, r: b[0] * s, h: Math.max(0.1, b[1] * s) }); } }
    return out;
  }
  // is there a coral or a block of rock at this place already?
  taken(p, r) { for (const q of [...this.tiles.filter((t) => t.on), ...this.wall.filter((s) => s.on), ...this.south.filter((s) => s.on), ...this.cols.filter((c) => c.src).flatMap((c) => [c, ...c.slabs.filter((s) => s.on)])]) { if (q.cr && Math.hypot(q.cx - p.x, q.cz - p.z) > q.cr + 4) continue; for (const o of q.list || []) { if (o.k === 'grass') continue; const w = (o.big ?? o.z0 * 0.45) + r, dx = o.x - p.x, dz = o.z - p.z, dy = o.y - p.y; if (dx * dx + dy * dy + dz * dz < w * w) return true; } } return false; }
  // Performance: new pieces of rock are made one at a time and in small parts, with a few milliseconds for it in each picture, so that swimming on never stops the game. make: a generator function, done: what to do when it is ready. rush: all of it right now
  work(make, done) {
    if (this.now9) { if (this.job) this.carry(Infinity); this.job = { it: make(), done }; this.worked = true; return this.carry(Infinity); } if (this.job || performance.now() > this.until) { this.miss++; return false; }
    this.worked = true; this.job = { it: make(), done }; return this.carry(this.until);
  }
  carry(until) { const j = this.job; for (;;) { if (j.it.next().done) { this.job = null; j.done?.(); return true; } if (performance.now() > until) return false; } }
  update(c, cam, dt, t, under, rush = false) {
    const dry = !under; if (dry) c = this.start ||= new T.Vector3(2, -4, -3); // on the boat: get the reef below ready
    const d = -c.y, work = (a, b) => this.work(a, b), once = (fn) => function* () { fn(); }; this.now9 = rush; this.until = performance.now() + (this.hurry ? 24 : this.urgent ? 8 : this.miss > 9 ? 4 : 2.5); this.miss = 0; this.worked = !!this.job; if (this.job && !rush) this.carry(this.until);
    // the drop-off
    if (Math.abs(c.x - this.cx) > 27) this.cx = Math.round(c.x / 26) * 26; const i0 = Math.floor(Math.max(0, d - 9) / H), wallOn = c.z < 175;
    for (const k of [0, 1, -1, 2, 3]) { const i = i0 + k, s = this.wall[((i % 5) + 5) % 5]; if (i < 0) continue; const key = `w${i},${this.cx}`; if (wallOn && s.key !== key) work(() => s.build(wallSrc(this.cx, i)), () => { s.i = i; }); }
    for (const s of this.wall) s.show(wallOn && s.i !== undefined && Math.abs(s.i - i0) < 4);
    // the south wall of the trench
    if (c.z > 300 && d > -PLAIN - 160 && d < -SHELF + 60) { const j0 = Math.max(0, Math.floor((d + PLAIN) / H)); for (const k of [0, 1, -1, 2, 3]) { const i = j0 + k, s = this.south[((i % 5) + 5) % 5]; if (i < 0) continue; const key = `k${i},${this.cx}`; if (s.key !== key) work(() => s.build(plainSrc(this.cx, i)), () => { s.i = i; }); } for (const s of this.south) s.show(s.key[0] === 'k' && Math.abs(s.i - j0) < 4); }
    else if (d > -SHELF - 160) { const j0 = Math.max(0, Math.floor((d + SHELF) / H)), on = c.z > -60; for (const k of [0, 1, -1, 2, 3]) { const i = j0 + k, s = this.south[((i % 5) + 5) % 5]; if (i < 0) continue; const key = `s${i},${this.cx}`; if (on && s.key !== key) work(() => s.build(southSrc(this.cx, i)), () => { s.i = i; }); } for (const s of this.south) s.show(on && s.key[0] === 's' && Math.abs(s.i - j0) < 4); } else for (const s of this.south) if (s.on) s.show(false);
    // rock towers and the blue hole
    const want = []; if (Math.hypot(c.x - HOLE.x, c.z - HOLE.z) < 170 && d < 190) want.push({ key: 'h', y: -12.2, n: 2, src: holeSrc, hole: true }); else for (const p of pinsNear(c.x, c.z, 185)) if (c.y < p.top + 140 && want.length < 2) want.push({ key: p.key, y: p.top, n: 1e4, src: (i) => pinSrc(p, i), pin: p });
    for (const q of this.cols) if (q.src && !want.some((a) => a.key === q.src.key)) { q.src = null; q.list = []; }
    for (const a of want) if (!this.cols.some((q) => q.src?.key === a.key)) { const q = this.cols.find((q) => !q.src); if (q) { q.src = a; for (const s of q.slabs) { s.key = ''; s.i = undefined; } q.cap.key = ''; } }
    for (const q of this.cols) {
      const a = q.src; if (!a) { for (const s of q.slabs) s.show(false); q.cap.mesh.visible = false; continue; }
      const j0 = Math.floor((a.y - c.y) / H); for (const k of [0, 1, -1, 2]) { const i = j0 + k; if (i < 0 || i >= a.n) continue; const s = q.slabs[i % 4], src = a.src(i); if (s.key !== src.key) work(() => s.build(src), () => { if (q.src === a) s.i = i; }); } for (const s of q.slabs) s.show(s.i !== undefined && Math.abs(s.i - j0) < 3);
      const capY = a.hole ? HOLE.bottom : a.y, near = Math.abs(c.y - capY) < 150; if (near && q.cap.key !== a.key) work(once(() => { if (q.src === a) this.cap(q, a); })); q.cap.mesh.visible = near && q.cap.key === a.key;
    }
    // tiles
    const layer = d < 165 && c.z < edgeZ(c.x) + 150 ? 'r' : d > FLOOR - 170 ? 'f' : Math.abs(d + SHELF) < 165 && c.z > shelfEdge(c.x) - 150 ? 'j' : Math.abs(d + PLAIN) < 165 && c.z > plainEdge(c.x) - 150 ? 'k' : '', I = Math.floor(c.x / SZ), J = Math.floor(c.z / SZ);
    if (layer) { const set = this.sets[layer === 'r' ? 0 : 1]; if (set !== this.tiles) { for (const t of this.tiles) { t.on = false; t.mesh.visible = false; } this.tiles = set; } }
    for (const t of this.tiles) t.on = false; if (layer) for (const [a, b] of ORDER) { const i = I + a, j = J + b, t = this.tiles[(((i % 5) + 5) % 5) * 5 + (((j % 5) + 5) % 5)], key = `${layer}${i},${j}`; if (t.key !== key && !work(() => t.build(layer, i, j), () => { t.cx = (i + 0.5) * SZ; t.cz = (j + 0.5) * SZ; t.cr = SZ * 0.71; })) continue; t.on = !t.empty; }
    for (const t of this.tiles) t.mesh.visible = t.on; { const t = this.tiles[(((I % 5) + 5) % 5) * 5 + (((J % 5) + 5) % 5)]; this.urgent = (layer && t.key !== `${layer}${I},${J}`) || (wallOn && this.wall[i0 % 5].key !== `w${i0},${this.cx}`); } // the piece right here is missing: more haste
    // growths
    if (rush || --this.crowd.wait <= 0) { this.crowd.wait = 6; cam.getWorldDirection(this.dir); this.crowd.fill([...this.tiles.filter((t) => t.on), ...this.wall.filter((s) => s.on), ...this.south.filter((s) => s.on), ...this.cols.filter((q) => q.src).flatMap((q) => [q, ...q.slabs.filter((s) => s.on)]), ...(this.jeep?.ready ? [this.jeep] : [])], c, this.dir); }
    this.plants.update(c, cam, dt, rush, !dry); if (dry) this.plants.hide();
    this.busy = this.worked || this.miss > 0; for (const p of this.places) p.update(c, dt, t); if (this.jeep?.ready && !this.jeep.sand) this.jeep.bury((x, z, o) => this.tint(x, z, o));
    if (dry) { for (const p of this.places) if (p.shallow && !p.ready() && work(once(() => p.prepare()))) break; for (const o of this.parts) o.visible = false; }
  }
  cap(q, a) {
    q.list = []; if (a.hole) { q.cap.build(a.key, HOLE.x, HOLE.z, HOLE.bottom, (g) => holeR(g, HOLE.bottom) + 0.5, (x, z) => HOLE.bottom + 1.2 * noise(x * 0.1, z * 0.1, 2)); return; }
    const p = a.pin; q.cap.build(a.key, p.x, p.z, p.top, (g) => pinR(p, g, p.top), (x, z) => pinTop(p, x, z)); q.cx = p.x; q.cz = p.z; q.cr = p.r; if (p.isle) return;
    const R = rng(p.seed + 9), put = Tile.prototype.put, n = p.top > -70 ? Math.min(150, p.r * p.r * 0.32) : 12; for (let i = 0; i < n; i++) { const g = R() * TAU, r = p.r * 0.68 * Math.sqrt(R()), x = p.x + Math.cos(g) * r, z = p.z + Math.sin(g) * r, y = pinTop(p, x, z) - 0.05; if (p.top < -70 || R() < 0.12) { Tile.prototype.boulder.call(q, x, y, z, 0.2 + R() ** 3 * 1.5, R); continue; } const pk = R(), sz = R(); let s = 0; for (const [k, w, s0] of MIX) { s += w; if (pk < s) { put.call(q, k, x, y, z, s0 * (0.45 + sz * 1.25), PC[k][Math.floor(R() * PC[k].length)], R); break; } } }
  }
}
const ORDER = []; for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) ORDER.push([a, b]); ORDER.sort((p, q) => Math.hypot(...p) - Math.hypot(...q));
