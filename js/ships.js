// The wreck of USS Johnston on the muddy ledge at 6,460 m: loaded while you go down, solid for you and for every animal, with her wreckage around her and the life that settled on her.
import { T, U, mat, Build, tube, loft, ball, xf, col, clamp, lerp, smooth, rng, noise, lite, TAU } from './geo.js';
import { reader } from './models.js';
import { JOHN, SHELF, shelfY, hullD, hulks } from './terrain.js';
import { current } from './physics.js';
import { fallsIn, wrecks } from './homes.js';
import { solids } from './places.js';

export const JOHNSTON = { name: 'USS Johnston', note: 'A US Navy destroyer, sunk on 25 October 1944 in the battle off Samar, Philippines. 186 of her crew of 327 died. The wreck was found at 6,460 m.' };
const V3 = T.Vector3, a = new V3(), b = new V3(), n = new V3(), q = new T.Quaternion(), q2 = new T.Quaternion(), UP = new V3(0, 1, 0), M = new T.Matrix4(), S = new V3(), E = new T.Euler(), b4 = new T.Matrix4(), STEP = 1 / 60;

/* ---------- a map of what is solid ---------- */
export class Steel { // distances to the nearest steel on a grid, measured when the model was made
  constructor(data, { dim, at, cell, step }, matrix) { this.d = data; [this.nx, this.ny, this.nz] = dim; this.at = at; this.c = cell; this.step = step; const e = matrix.clone().invert().elements; this.m = e; a.setFromMatrixPosition(matrix); this.y = a.y; a.set(at[0] + dim[0] * cell / 2, 0, at[2] + dim[2] * cell / 2).applyMatrix4(matrix); this.x = a.x; this.z = a.z; this.R = Math.hypot(dim[0], dim[2]) * cell / 2; }
  near(x, y, z) {
    const far = Math.hypot(x - this.x, z - this.z) - this.R; if (far > 0) return far + 3; const m = this.m, X = (m[0] * x + m[4] * y + m[8] * z + m[12] - this.at[0]) / this.c, Y = (m[1] * x + m[5] * y + m[9] * z + m[13] - this.at[1]) / this.c, Z = (m[2] * x + m[6] * y + m[10] * z + m[14] - this.at[2]) / this.c;
    const u = clamp(X, 0, this.nx - 1.001), v = clamp(Y, 0, this.ny - 1.001), w = clamp(Z, 0, this.nz - 1.001), out = Math.hypot(X - u, Y - v, Z - w) * this.c, i = Math.floor(u), j = Math.floor(v), k = Math.floor(w), fu = u - i, fv = v - j, fw = w - k, D = this.d, nx = this.nx, p = i + nx * (j + this.ny * k), r = nx * this.ny;
    const l = (s) => { const c0 = D[s] + (D[s + 1] - D[s]) * fu, c1 = D[s + nx] + (D[s + nx + 1] - D[s + nx]) * fu; return c0 + (c1 - c0) * fv; }; const e = l(p); return (e + (l(p + r) - e) * fw) * this.step + out;
  }
}

/* ---------- the model, unpacked ---------- */
export function unpack(mesh) { // the file keeps everything in small whole numbers; here it becomes metres again
  mesh.updateMatrix(); const g = mesh.geometry, P = g.attributes.position, C = g.attributes.color, k = P.count, pos = new Float32Array(k * 3), c = new Uint8Array(k * 3), ray = new Float32Array(k), glow = new Uint8Array(k), o = new T.BufferGeometry();
  for (let i = 0; i < k; i++) { a.fromBufferAttribute(P, i).applyMatrix4(mesh.matrix).toArray(pos, i * 3); c[i * 3] = Math.round(C.getX(i) * 255); c[i * 3 + 1] = Math.round(C.getY(i) * 255); c[i * 3 + 2] = Math.round(C.getW(i) * 255); ray[i] = Math.round(C.getZ(i) * 15); }
  const N = g.attributes.normal, no = new Int8Array(k * 4); for (let i = 0; i < k; i++) { no[i * 4] = Math.round(N.getX(i) * 127); no[i * 4 + 1] = Math.round(N.getY(i) * 127); no[i * 4 + 2] = Math.round(N.getZ(i) * 127); }
  o.setAttribute('position', new T.BufferAttribute(pos, 3)); o.setAttribute('normal', new T.InterleavedBufferAttribute(new T.InterleavedBuffer(no, 4), 3, 0, true)); o.setAttribute('color', new T.BufferAttribute(c, 3, true)); o.setAttribute('ray', new T.BufferAttribute(ray, 1)); o.setAttribute('glow', new T.BufferAttribute(glow, 1, true)); o.setIndex(g.index); o.computeBoundingSphere(); o.computeBoundingBox(); return o;
}

/* ---------- what lives on her ---------- */
export const LIFE = {
  anemone() { const B = new Build(), R = rng(5); B.add(loft([[0, 0.030, 0.030], [0.02, 0.018, 0.018], [0.12, 0.014, 0.014], [0.17, 0.024, 0.024], [0.185, 0.030, 0.030], [0.178, 0.010, 0.010]], { seg: 9, rings: 10 }), (x, y, z) => col(z < 0.13 ? 0x8d7a60 : 0xe9dccb).multiplyScalar(0.75 + 0.3 * R()), { m: xf({ r: [-Math.PI / 2, 0, 0] }) }); for (let i = 0; i < 26; i++) { const t = (i / 26) * TAU + R() * 0.1, k = i % 2 ? 1 : 0.72, L = 0.10 * (0.8 + 0.4 * R()), x = Math.cos(t), z = Math.sin(t); B.add(tube([[x * 0.022 * k, 0.18, z * 0.022 * k], [x * (0.03 + L * 0.35), 0.20 + L * 0.35, z * (0.03 + L * 0.35)], [x * (0.03 + L * 0.8), 0.20 + L * 0.42, z * (0.03 + L * 0.8)], [x * (0.03 + L), 0.19 + L * 0.2, z * (0.03 + L)]], 0.0036, 0.0012, { seg: 3, rings: 5 }), 0xf6ece2); } return B; }, // Galatheanthemum lives in a tube of its own making, as deep as 10,000 m
  crinoid() { const B = new Build(), R = rng(9); B.add(tube([[0, 0, 0], [0.012, 0.12, 0.004], [-0.006, 0.25, 0.01], [0.01, 0.37, 0]], 0.0042, 0.0034, { seg: 5, rings: 16 }), (x, y) => col(0xcdb98c).multiplyScalar(0.7 + 0.35 * Math.abs(Math.sin(y * 160)))); B.add(ball(0.013, 10, 8), 0xb79a62, { m: xf({ p: [0.01, 0.376, 0] }) }); for (let i = 0; i < 10; i++) { const t = (i / 10) * TAU + 0.1 * R(), L = 0.13 + 0.03 * R(), x = Math.cos(t), z = Math.sin(t), P = (s) => [0.01 + x * L * (0.25 * s + 0.62 * s * s), 0.38 + L * (0.95 * s - 0.55 * s * s), z * L * (0.25 * s + 0.62 * s * s)]; B.add(tube([0, 0.33, 0.66, 1].map(P), 0.0028, 0.0010, { seg: 3, rings: 6 }), 0xd9b873); for (let j = 1; j < 11; j++) { const s = j / 11, p = P(s), l = 0.022 * Math.sin(Math.PI * (0.2 + 0.75 * s)); for (const e of [-1, 1]) B.add(tube([p, [p[0] - z * e * l + x * l * 0.4, p[1] + l * 0.35, p[2] + x * e * l + z * l * 0.4]], 0.0010, 0.0005, { seg: 3, rings: 1 }), 0xe6cf95); } } return B; }, // Bathycrinus, a sea lily
  sponge() { const B = new Build(); B.add(tube([[0, 0, 0], [0.006, 0.1, 0], [0, 0.2, 0.006]], 0.008, 0.006, { seg: 7, rings: 10 }), 0xcfc8b8); B.add(loft([[0.19, 0.008, 0.008], [0.205, 0.045, 0.045], [0.225, 0.075, 0.07], [0.235, 0.083, 0.078], [0.231, 0.07, 0.066], [0.216, 0.02, 0.02]], { seg: 16, rings: 10 }), (x, y, z) => col(0xe6e0d2).multiplyScalar(0.78 + 0.25 * noise(x * 60, y * 60, z * 60)), { m: xf({ r: [-Math.PI / 2, 0, 0] }) }); return B; }, // Caulophacus, a glass sponge on a stalk
};

// key and file: her name. place: where, which way, and how far behind the bow that is. y: how deep that spot is. keel: how high the mud stands there, from the keel
const HERS = { key: 'johnston', place: JOHN, y: SHELF + 1.2, keel: 3.89, pitch: 0.0153, roll: 0.03, from: 4700, call: [6250, 6800, 45], see: 170, off: 300, low: 4.6, seed: 6460, life: LIFE, want: [{ anemone: 90, crinoid: 26, sponge: 16 }, { anemone: 210, crinoid: 64, sponge: 34 }], ground: shelfY };
export class Johnston {
  constructor(o, hers = HERS) { Object.assign(this, o); this.S = hers; const { place: J } = hers; this.G = new T.Group(); this.G.visible = false; this.G.rotation.order = 'YXZ'; o.scene.add(this.G); this.left = 0; this.bits = []; const p = (this.at = new V3(J.x, hers.y, J.z)); this.G.rotation.set(hers.pitch, J.yaw, hers.roll); this.G.updateMatrix(); a.set(0, hers.keel, J.mid).applyQuaternion(this.G.quaternion); this.G.position.copy(p).sub(a); this.G.updateMatrixWorld(true); }
  load() {
    if (this.loading) return this.loading;
    return (this.loading = reader().loadAsync(`models/${this.S.key}${this.touch ? '-lite' : ''}.glb`).then(async (g) => { const { solid } = g.scene.userData; const raw = await g.parser.getDependency('bufferView', solid.view); this.steel = new Steel(new Int8Array(raw), solid, this.G.matrixWorld); await this.build(g.scene); hulks.push(this.steel); this.ready = true; }).catch((e) => { this.failed = true; console.info('The wreck stays away:', e?.message || e); }));
  }
  async build(root) {
    const m = (this.mat = mat({ rock: 5, glow: this.S.warm || 0 /* how orange her rust is */ })), part = {}; for (const o of [...root.children]) part[o.name] = unpack(o); const keep = (o) => { o.castShadow = o.receiveShadow = !this.touch; return o; };
    this.hull = []; for (const k in part) if (/^w\d$/.test(k)) { const o = keep(new T.Mesh(part[k], m)); this.G.add(o); this.hull.push(o); }
    await new Promise((r) => setTimeout(r)); this.field(part, m, keep); await new Promise((r) => setTimeout(r)); this.settle(); this.G.visible = true; const w = this.warm?.(); this.G.visible = false; return w;
  }
  // her wreckage, lying on the mud: most of it near the place where she broke
  field(part, m, keep) {
    const R = rng(557), c = Math.cos(JOHN.yaw), s = Math.sin(JOHN.yaw), world = (u, v) => [JOHN.x + c * u + s * (v - JOHN.mid), JOHN.z - s * u + c * (v - JOHN.mid)], put = [], from = this.G.matrixWorld.clone().invert();
    const KINDS = [['slab', 3, 2.9, 0.25], ['cowl', 1, 2.4, 0.3], ['lattice', 2, 2.4, 0.08], ['heap', 4, 1.6, 0.06], ['float_', 2, 1.4, 0.07], ['plate2', 5, 1.8, 0.1], ['plate0', 8, 1.4, 0.06], ['plate1', 9, 0.9, 0.05], ['beam0', 7, 1.5, 0.05], ['gun20', 2, 1.3, 0.12], ['locker', 3, 0.7, 0.1], ['hatch', 3, 0.8, 0.05], ['charge', 3, 0.5, 0.08], ['vent', 2, 0.6, 0.06]];
    for (const [k, many, size, sink] of KINDS) { if (!part[k]) continue; const list = [];
      for (let i = 0, tries = 0; i < many && tries < 400; tries++) { const back = R() < 0.62; let u, v; if (back) { const A = R() * TAU, d = 3 + 17 * Math.sqrt(R()); u = Math.cos(A) * d; v = 76 + Math.sin(A) * d * 1.15; } else { v = R() * 78; u = (R() < 0.5 ? -1 : 1) * (6 + size + 11 * R() ** 1.8); } const [x, z] = world(u, v), y = shelfY(x, z); if (fallsIn(x, z, size + 2.4, 'j').length || this.steel.near(x, y + 0.6, z) < size * 0.95 + 0.3 || hullD(x, z) < size * 0.6 || put.some((p) => Math.hypot(p[0] - x, p[1] - z) < (p[2] + size) * 0.72)) continue; put.push([x, z, size]); list.push([x, y - sink * (0.4 + R()), z, R() * TAU, (R() - 0.5) * 0.16, (R() - 0.5) * 0.16]); i++; if (size > 1.35 && k !== 'plate0' && k !== 'plate2') { const A = list[list.length - 1][3], l = size * 0.72; solids.push([x - Math.cos(A) * l, y + 0.15, z + Math.sin(A) * l, x + Math.cos(A) * l, y + 0.15, z - Math.sin(A) * l, k === 'slab' || k === 'cowl' ? 1.3 : 0.55]); } }
      if (!list.length) continue; const o = keep(new T.InstancedMesh(part[k], m, list.length)); list.forEach(([x, y, z, A, t, r], i) => { this.lie(x, z, A, n); q2.setFromEuler(E.set(t, 0, r)); q.multiply(q2); M.compose(a.set(x, y, z), q, S.setScalar(0.9 + 0.25 * R())); o.setMatrixAt(i, M.premultiply(from)); }); o.computeBoundingSphere(); this.G.add(o); }
    // light things that the water can still move: brass powder cases and thin sheets
    const loose = [['case', 9, 0.075, 0.9], ['plate3', this.touch ? 3 : 6, 0.10, 1.7]]; this.bitMesh = {};
    for (const [k, many, r, drag] of loose) { if (!part[k]) continue; const o = keep(new T.InstancedMesh(part[k], m, many)); o.frustumCulled = false; this.G.add(o); this.bitMesh[k] = o; for (let i = 0; i < many; i++) { let x, z, t = 0; do { const A = R() * TAU, d = 2 + 13 * Math.sqrt(R()), w = k === 'case' && i < 6 ? world(-9.5 + 2.6 * R(), 20 + 4 * R()) : world(Math.cos(A) * d, 77 + Math.sin(A) * d); [x, z] = w; } while (this.steel.near(x, shelfY(x, z) + 0.4, z) < 0.6 && ++t < 60); const p = new V3(x, shelfY(x, z), z); this.bits.push({ k, i, r, drag, p, p0: p.clone(), v: new V3(), yaw: R() * TAU, yaw0: 0, wy: 0, roll: k === 'case' ? R() * TAU : 0, tip: 0, tip0: 0, wt: 0, still: 1 }); } }
    this.inv = from; for (const o of this.bits) this.show(o, 1);
  }
  lie(x, z, yaw, out) { const e = 0.5; out.set(shelfY(x - e, z) - shelfY(x + e, z), 2 * e, shelfY(x, z - e) - shelfY(x, z + e)).normalize(); q.setFromUnitVectors(UP, out).multiply(q2.setFromAxisAngle(UP, yaw)); return q; } // flat on the mud
  show(o, k) { a.lerpVectors(o.p0, o.p, k); this.lie(a.x, a.z, lerp(o.yaw0, o.yaw, k), n); if (o.k === 'case') q.multiply(q2.setFromAxisAngle(b.set(0, 0, 1), o.roll)); else q.multiply(q2.setFromAxisAngle(b.set(1, 0, 0), lerp(o.tip0, o.tip, k))); if (o.k === 'case') { b.set(0, 0.075, 0).applyQuaternion(q); a.y += 0.066; a.sub(b); } M.compose(a, q, S.setScalar(1)); this.bitMesh[o.k].setMatrixAt(o.i, M.premultiply(this.inv)); this.bitMesh[o.k].instanceMatrix.needsUpdate = true; }
  // sea lilies, anemones and sponges sit on her high edges, where the current brings food
  settle() {
    const R = rng(this.S.seed), want = this.S.want[this.touch ? 0 : 1], LIFE = this.S.life, spots = [], C = new V3(), D = new V3();
    for (const o of this.hull) { const g = o.geometry, I = g.index.array, P = g.attributes.position, N = g.attributes.normal, L = g.attributes.color, K = g.attributes.ray, T3 = I.length / 3; for (let i = 0; i < 2600; i++) { const t = Math.floor(R() * T3) * 3, A = I[t], B = I[t + 1], F = I[t + 2], kd = K.getX(A); if (kd === 7 || kd === 9 || L.getX(A) < 0.42) continue; a.fromBufferAttribute(P, A); C.fromBufferAttribute(P, B); D.fromBufferAttribute(P, F); const ar = C.clone().sub(a).cross(b.subVectors(D, a)).length() / 2; if (ar < 0.004 || R() > ar / 0.09 + 0.12) continue; n.fromBufferAttribute(N, A).normalize(); if (n.y < -0.25) continue; let u = R(), v = R(); if (u + v > 1) { u = 1 - u; v = 1 - v; } const p = a.clone().addScaledVector(C.sub(a), u).addScaledVector(D.sub(a), v); if (p.y < this.S.low) continue; spots.push([p, n.clone(), n.y]); } }
    if (this.S.mix) for (let i = spots.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [spots[i], spots[j]] = [spots[j], spots[i]]; }
    this.shelves(spots.filter((s) => s[2] > 0.82).slice(this.S.wide ? -4000 : -900)); let at = 0; const mt = mat({ mode: 9, amp: 0.09, freq: 0.55, rooted: true, glow: 0.12 });
    for (const k in want) { const geo = LIFE[k]().geo(); const list = []; while (list.length < want[k] && at < spots.length) { const s = spots[at++]; if (k !== 'anemone' && s[2] < 0.2) continue; const crowd = k === 'anemone' && R() < 0.35 ? 2 + Math.floor(R() * 3) : 1; for (let j = 0; j < crowd; j++) { b.set(R() - 0.5, R() - 0.5, R() - 0.5).multiplyScalar(j ? 0.32 : 0); b.addScaledVector(s[1], -b.dot(s[1])); list.push([s[0].clone().add(b), s[1]]); } }
      const o = new T.InstancedMesh(geo, mt, list.length); o.geometry.setAttribute('aPh', new T.InstancedBufferAttribute(new Float32Array(list.length), 1)); o.geometry.setAttribute('aSw', new T.InstancedBufferAttribute(new Float32Array(list.length * 4).fill(1), 4)); list.forEach(([p, nn], i) => { b.copy(nn).lerp(UP, k === 'anemone' ? 0.45 : 0.85).normalize(); q.setFromUnitVectors(UP, b).multiply(q2.setFromAxisAngle(UP, R() * TAU)); const s = (k === 'crinoid' ? 0.8 : 0.7) + 0.8 * R(); o.setMatrixAt(i, M.compose(p, q, S.set(s, s * (0.85 + 0.4 * R()), s))); }); o.computeBoundingSphere(); o.receiveShadow = !this.touch; this.G.add(o); (this.grown ||= []).push(o); if (this.S.mix) { o.frustumCulled = false; o.userData.every = o.instanceMatrix.array.slice(); } }
  }
  // on a very big wreck only what grows near you is drawn
  thin(p, reach) { a.copy(p).applyMatrix4(b4.copy(this.G.matrixWorld).invert()); const R2 = reach * reach; for (const o of this.grown) { const E = o.userData.every, A = o.instanceMatrix.array; let k = 0; for (let i = 0; i < E.length; i += 16) { const x = E[i + 12] - a.x, y = E[i + 13] - a.y, z = E[i + 14] - a.z; if (x * x + y * y + z * z > R2) continue; for (let j = 0; j < 16; j++) A[k + j] = E[i + j]; k += 16; } o.count = k / 16; o.visible = k > 0; o.instanceMatrix.clearUpdateRanges(); o.instanceMatrix.addUpdateRange(0, k); o.instanceMatrix.needsUpdate = true; } }
  // flat places in groups, for the small animals that walk about on her
  shelves(L) {
    const sets = [], W = L.map(([p, m]) => ({ p: p.clone().applyMatrix4(this.G.matrixWorld), n: m.clone().transformDirection(this.G.matrixWorld), r: 0.16 })).filter((o) => o.n.y > 0.8 && this.steel.near(o.p.x, o.p.y + 0.45, o.p.z) > 0.3);
    while (W.length && sets.length < (this.S.sets || 5)) { const s = W.splice(Math.floor(W.length * 0.37), 1)[0]; if (sets.some((o) => Math.hypot(o.x - s.p.x, o.z - s.p.z) < (this.S.gap || 11))) continue; const near = W.filter((o) => o.p.distanceTo(s.p) < (this.S.wide || 2.6) && Math.abs(o.p.y - s.p.y) < 1).slice(0, 14); if (near.length > (this.S.least || 4)) sets.push({ x: s.p.x, y: s.p.y, z: s.p.z, perches: [s, ...near] }); } if (sets.length) wrecks.push({ key: this.S.key, layer: this.S.layer || 'j', sets });
  }
  nigh() { return true; }
  // d: your depth. me: { p, v, r }
  update(dt, t, d, on, me) {
    if (!on) { this.G.visible = false; return; } if (d > this.S.from && !this.loading && this.nigh(me)) this.load(); if (!this.ready) return;
    const far = Math.hypot(me.p.x - this.at.x, me.p.z - this.at.z), h = Math.abs(me.p.y - this.at.y); this.G.visible = far < this.S.see && h < 110; if (far > this.S.off || h > 240) return;
    const near = this.steel.near(me.p.x, me.p.y, me.p.z); this.close = near; if (!this.S.mix) for (const o of this.grown) o.visible = near < (this.touch ? 26 : 42); else if ((this.wait = (this.wait || 0) - dt) <= 0) { this.wait = 0.35; this.thin(me.p, this.touch ? 22 : 34); } const [c0, c1, c2] = this.S.call; if (d > c0 && d < c1 && near > c2 && !this.heard) { this.heard = true; this.hint?.(Math.atan2(me.p.x - this.at.x, me.p.z - this.at.z)); } if (near < 22 && !this.met) { this.met = true; this.meet?.(); }
    if (far < 60 && h < 30) this.push(dt, t, me);
  }
  // the water you push along moves the light things: they slide, roll and tip, and mud comes up behind them
  push(dt, t, me) {
    this.left = Math.min(this.left + dt, 0.12); while (this.left >= STEP) { this.left -= STEP; for (const o of this.bits) { o.p0.copy(o.p); o.yaw0 = o.yaw; o.tip0 = o.tip; b.subVectors(o.p, me.p); const l = b.length(), reach = me.r * 2.4 + 1.2, sp = me.v.length(); let k = l < reach ? smooth(reach, me.r * 0.7, l) : 0;
      if (!k && o.still > 0.5) continue; current(o.p, t, a).multiplyScalar(0.25); a.addScaledVector(me.v, k * 0.55).addScaledVector(b, (k * Math.min(sp, 5) * 0.35) / (l || 1)); // how the water moves here
      n.subVectors(a, o.v); const g = n.length(), f = o.drag * g; o.v.x += n.x * f * STEP * 3; o.v.z += n.z * f * STEP * 3; o.v.y += (n.y * f * 3 - 4.6) * STEP; const floor = shelfY(o.p.x + o.v.x * STEP, o.p.z + o.v.z * STEP); o.p.addScaledVector(o.v, STEP); const low = o.p.y <= floor + 0.004;
      if (low) { o.p.y = floor; if (o.v.y < 0) { if (o.v.y < -0.5) this.sand?.()?.kick(o.p.x, o.p.y, o.p.z, o.v.x * 0.3, o.v.z * 0.3, 0.35, 0.2); o.v.y *= -0.12; } const grip = Math.exp(-STEP * (o.k === 'case' ? 2.2 : 7)); o.v.x *= grip; o.v.z *= grip; if (Math.hypot(o.v.x, o.v.z) > 0.35 && Math.random() < 0.08) this.sand?.()?.kick(o.p.x, o.p.y, o.p.z, o.v.x * 0.4, o.v.z * 0.4, 0.22, 0.16); }
      const s = this.steel.near(o.p.x, o.p.y + 0.3, o.p.z); if (s < 0.25) { o.p.x = o.p0.x; o.p.z = o.p0.z; o.v.x *= -0.3; o.v.z *= -0.3; }
      const go = Math.hypot(o.v.x, o.v.z); if (o.k === 'case') { const along = Math.sin(o.yaw) * o.v.x + Math.cos(o.yaw) * o.v.z, side = Math.cos(o.yaw) * o.v.x - Math.sin(o.yaw) * o.v.z; o.roll -= (side / o.r) * STEP; o.wy += along * side * 1.4 * STEP; } else { o.wt += (-o.tip * 14 - o.wt * 3.2 + (low ? 0 : go * 2.2)) * STEP; o.tip += o.wt * STEP; o.wy += (noise(o.i * 9, t * 0.6) * go * 2) * STEP; } o.wy *= Math.exp(-STEP * 2.6); o.yaw += o.wy * STEP; o.still = low && go < 0.02 && Math.abs(o.wt) < 0.02 ? o.still + STEP : 0; } }
    for (const o of this.bits) if (o.still < 1) this.show(o, this.left / STEP); else if (o.still < 2 && o.still >= 1) { this.show(o, 1); o.still = 2; }
  }
}
