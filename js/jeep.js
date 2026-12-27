// The sunken jeepney of the design sheet: DIVISORIA - SEABED // REEF ROUTE. Made in Blender by the scripts in model-source/jeepm.
// She stands half sunk in the sand on her wheels. You can look in through the windows and swim in at the back.
import { T, wet, col, clamp, smooth, noise, TAU } from './geo.js';
import { PLACES, ground } from './terrain.js';
import { reader } from './models.js';
import { ON, SAND, STONES, WEED } from './jeepreef.js';

const V3 = T.Vector3, UP = new V3(0, 1, 0), a = new V3(), b = new V3(), c = new V3(), Q = new T.Quaternion(), Q2 = new T.Quaternion(), M = new T.Matrix4(), S = new V3();
const YAW = -0.4, SINK = 0.13, X0 = -4.1, X1 = 4.3, Z0 = -2.9, Z1 = 2.9; // how deep the tyres are in, and the patch of sand around her
const WHEELS = [[1, 0, 0, 0, 0, 0, 1, 0, 0, -1, 0, 0, -1.3, 0.4, 0.8, 1], [1, 0, 0, 0, 0, 0, -1, 0, 0, 1, 0, 0, -1.3, 0.4, -0.8, 1], [0.9339, 0.2571, 0.2484, 0, -0.2571, 0, 0.9664, 0, 0.2484, -0.9664, 0.0661, 0, 2.12, 0.4, 0.8, 1], [0.9339, -0.2571, 0.2484, 0, 0.2571, 0, -0.9664, 0, 0.2484, 0.9664, 0.0661, 0, 2.12, 0.4, -0.8, 1], [0.9991, -0.0299, 0.0285, 0, 0.0299, 0.0499, -0.9983, 0, 0.0285, 0.9983, 0.0508, 0, 1.36, 1.02, -0.985, 1]];

// the sea bed as it is drawn: flat pieces between points two metres apart
const drawn = (x, z) => { const s = 2, i = Math.floor(x / s), j = Math.floor(z / s), p = x / s - i, q = z / s - j, f = (m, n) => ground((i + m) * s, (j + n) * s); if (p + q < 1) { const o = f(0, 0); return o + p * (f(1, 0) - o) + q * (f(0, 1) - o); } const o = f(1, 1); return o + (1 - p) * (f(0, 1) - o) + (1 - q) * (f(1, 0) - o); };
// sand that the current has piled up against her tyres, behind her and under her floor
const pile = (x, z) => { let h = 0; for (const [wx, wz] of [[-1.3, 0.8], [-1.3, -0.8], [2.12, 0.8], [2.12, -0.8]]) { const dx = x - wx, dz = z - wz, d = Math.hypot(dx / 0.62, dz / 0.40); h += 0.17 * Math.exp(-(d ** 2.4)) + 0.07 * Math.exp(-(((dx + 0.25) / 0.9) ** 2) - ((dz - 0.75) / 0.6) ** 2) - 0.035 * Math.exp(-(((d - 1.75) / 0.42) ** 2)); } h += 0.07 * Math.exp(-(((x - 0.2) / 2.5) ** 6) - ((z - 0.1) / 0.75) ** 4); return h * (1 + 0.28 * noise(x * 2.1, z * 2.1, 5)) + 0.012 * noise(x * 3.3, z * 3.3, 9); };

/* ---------- where she stands ---------- */
export function stand(p) { // her place on the slope: all four tyres on the ground
  const q = new T.Matrix4().makeRotationY(YAW), at = (x, z) => { a.set(x, 0, z).applyMatrix4(q); return new V3(p.x + a.x, drawn(p.x + a.x, p.z + a.z), p.z + a.z); }, [r, l, R, L] = [at(-1.3, 0.8), at(-1.3, -0.8), at(2.12, 0.8), at(2.12, -0.8)];
  const f = R.clone().add(L).sub(r).sub(l).normalize(), s = r.clone().add(R).sub(l).sub(L), u = s.clone().cross(f).normalize(); s.crossVectors(f, u).normalize(); const o = r.clone().add(l).add(R).add(L).multiplyScalar(0.25).addScaledVector(f, -0.41).addScaledVector(u, -SINK); return new T.Matrix4().makeBasis(f, u, s).setPosition(o);
}

// Fish that live here, each at a depth where it is really found: damselfish in a coral inside, a cloud of anthias over the roof, and a few that pick at the corals
let nests = null;
export function jeepHomes() {
  if (nests) return nests; const p = PLACES.find((q) => q.id === 'jeepney'), m = stand(p), put = (id, x, y, z, more) => { a.set(x, y, z).applyMatrix4(m); nests[id] = { x: a.x, y: a.y, z: a.z, key: `${id}|jeepney`, on: 'reef', ...more }; }; nests = {};
  put('humbug', -1.05, 0.62, 0.05, { fix: true, room: true }); put('anthias', 0.62, 2.07, 0.3, { fix: true }); put('auriga', -1.6, 1.2, 1.6); put('mooridol', 1.6, 1.4, 1.8); put('moonwrasse', -2.4, 0.9, -1.8); return nests;
}

/* ---------- what you can't swim through ---------- */
const rod = (x, y, z, X, Y, Z, r) => [x, y, z, X, Y, Z, r];
const BODY = [
  ...[-0.8, -0.4, 0, 0.4, 0.8].map((z) => rod(-2.75, 1.99 + 0.05 * (1 - Math.abs(z)), z, 1.25, 1.99 + 0.05 * (1 - Math.abs(z)), z, 0.07)), // the roof
  ...[-0.5, -0.17, 0.17, 0.5].map((z) => rod(-2.6, 0.54, z, 1.2, 0.54, z, 0.09)), // the floor
  ...[-0.92, 0.92].flatMap((z) => [rod(-2.7, 0.62, z, 0.35, 0.62, z, 0.08), rod(-2.7, 0.92, z, 0.35, 0.92, z, 0.08), rod(-2.7, 1.24, z, 0.35, 1.24, z, 0.08), rod(-2.6, 1.6, z * 0.97, 0.38, 1.6, z * 0.97, 0.05), rod(-2.62, 0.7, z * 0.9, -2.62, 1.9, z * 0.9, 0.09), rod(-0.77, 1.2, z, -0.77, 1.9, z, 0.04), rod(0.3, 0.7, z, 0.3, 1.9, z, 0.09), rod(1.28, 0.7, z * 0.93, 1.2, 1.9, z * 0.9, 0.06), rod(-0.3, 0.55, z * 1.02, 1.3, 0.55, z * 1.02, 0.09)]), // sides, posts and steps
  ...[-0.66, 0.66].flatMap((z) => [rod(-2.4, 0.95, z, 0.0, 0.95, z, 0.11), rod(0.74, 0.92, z * 0.64, 0.46, 1.35, z * 0.64, 0.17)]), // benches and front seats
  rod(1.4, 1.0, -0.4, 2.4, 0.95, -0.35, 0.33), rod(1.4, 1.0, 0.4, 2.4, 0.95, 0.35, 0.33), rod(1.32, 1.35, -0.7, 1.32, 1.35, 0.7, 0.1), rod(1.36, 1.6, -0.7, 1.30, 1.6, 0.7, 0.05), rod(2.95, 0.55, -0.8, 2.95, 0.55, 0.8, 0.14), // hood, windscreen, bumper
  ...[-0.84, 0.84].flatMap((z) => [rod(1.6, 0.62, z, 2.6, 0.62, z, 0.36), rod(-1.7, 0.5, z, -0.9, 0.5, z, 0.36)]), rod(1.36, 1.02, -1.0, 1.36, 1.03, -1.0, 0.4), // wheels, and the spare one
];

/* ---------- surfaces ---------- */
const PLAIN = { rubber: [0x4a4a46, 0.92], dark: [0x2c3030, 0.9], mirror: [0x9fb4b6, 0.25, 0.7], red: [0x8f2a20, 0.45], amber: [0xb8621c, 0.4], pale: [0xb8bab0, 0.8] };
function surface(m, make) { // old paint and rust under water: matt, and it takes part in the play of light
  const p = PLAIN[m.name], r = p && !m.map ? new T.MeshStandardMaterial({ color: p[0], roughness: p[1], metalness: p[2] || 0 }) : m.clone(); r.name = m.name; r.vertexColors = true; if (r.map) { r.map.anisotropy = 8; r.normalScale?.set(1.1, 1.1); } r.envMapIntensity = 0.7; if (m.name === 'seat') r.side = T.DoubleSide; return make(r);
}

/* ---------- the patch of sand ---------- */
function patch(at, sand, tint, fine) { // the same sand as the sea bed, but finer, with drifts against the tyres
  const e = fine ? 0.09 : 0.15, nx = Math.round((X1 - X0) / e), nz = Math.round((Z1 - Z0) / e), n = (nx + 1) * (nz + 1), P = new Float32Array(n * 3), N = new Float32Array(n * 3), C = new Float32Array(n * 3), ray = new Float32Array(n), dim = new Float32Array(n), I = [], yaw = new T.Matrix4().makeRotationY(YAW), o = {}, H = (x, z) => { const u = Math.min(x - X0, X1 - x, z - Z0, Z1 - z); return (pile(x, z) + 0.004) * smooth(0, 0.7, u) - 0.03 * smooth(0.25, 0, u); };
  for (let j = 0, i = 0; j <= nz; j++) for (let k = 0; k <= nx; k++, i++) { const x = X0 + k * e, z = Z0 + j * e; a.set(x, 0, z).applyMatrix4(yaw); const X = at.x + a.x, Z = at.z + a.z; tint(X, Z, o); P[i * 3] = a.x; P[i * 3 + 1] = drawn(X, Z) + H(x, z) - at.y; P[i * 3 + 2] = a.z; b.set((H(x - e, z) - H(x + e, z)) / (2 * e), 0, (H(x, z - e) - H(x, z + e)) / (2 * e)).applyMatrix4(yaw); b.x += o.nx; b.y = o.ny; b.z += o.nz; b.normalize().toArray(N, i * 3); const dark = 1 - 0.5 * smooth(0.35, -0.5, Math.max(Math.abs(x - 0.1) - 2.4, Math.abs(z) - 0.8)); C[i * 3] = o.r; C[i * 3 + 1] = o.g; C[i * 3 + 2] = o.b; dim[i] = dark - 1; ray[i] = o.ray; }
  for (let j = 0; j < nz; j++) for (let k = 0; k < nx; k++) { const q = j * (nx + 1) + k; I.push(q, q + nx + 1, q + 1, q + 1, q + nx + 1, q + nx + 2); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('normal', new T.BufferAttribute(N, 3)); g.setAttribute('color', new T.BufferAttribute(C, 3)); g.setAttribute('glow', new T.BufferAttribute(dim, 1)); g.setAttribute('ray', new T.BufferAttribute(ray, 1)); g.setIndex(I); g.computeBoundingSphere(); const m = new T.Mesh(g, sand); m.receiveShadow = true; m.position.copy(at); return m;
}
function drift(sand, fine) { // and what the waves have washed in through the back
  const e = fine ? 0.07 : 0.12, x0 = -2.72, x1 = 0.5, z0 = -0.86, z1 = 0.86, nx = Math.round((x1 - x0) / e), nz = Math.round((z1 - z0) / e), P = [], C = [], D = [], I = [], H = (x, z) => 0.636 + 0.10 * smooth(-0.35, 0.6, noise(x * 1.1 + 3, z * 1.6, 2) + 0.35 * noise(x * 4, z * 4, 3)) + 0.17 * smooth(0.25, 0.85, Math.abs(z)) * (0.6 + 0.5 * noise(x * 1.4, z, 7)) * smooth(0.5, 0, x) + 0.05 * smooth(-1.6, -2.6, x), base = col(0xcdbf98);
  for (let j = 0; j <= nz; j++) for (let k = 0; k <= nx; k++) { const x = x0 + k * e, z = z0 + j * e, d = 0.30 + 0.2 * smooth(-1.6, -2.7, x) + 0.10 * noise(x * 3, z * 3, 4) - 0.12 * smooth(0.35, 0.7, Math.abs(z)); P.push(x, H(x, z), z); C.push(base.r, base.g, base.b); D.push(d - 1); }
  for (let j = 0; j < nz; j++) for (let k = 0; k < nx; k++) { const q = j * (nx + 1) + k; I.push(q, q + nx + 1, q + 1, q + 1, q + nx + 1, q + nx + 2); }
  const g = new T.BufferGeometry(), n = P.length / 3; g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); g.setAttribute('glow', new T.Float32BufferAttribute(D, 1)); g.setAttribute('ray', new T.BufferAttribute(new Float32Array(n).fill(-1), 1)); g.setIndex(I); g.computeVertexNormals(); const m = new T.Mesh(g, sand); m.receiveShadow = true; return m;
}

/* ---------- all of her ---------- */
export class Jeepney {
  constructor(root, place, mats, lite) { this.root = root; this.p = place; this.mats = mats; this.lite = lite; this.m = stand(place); this.back = this.m.clone().invert(); this.list = this.grow(); this.cx = place.x; this.cz = place.z; this.cr = 6; this.on = true; if (!this.lite) this.wide = 1; this.rods = BODY.map((s) => { a.set(s[0], s[1], s[2]).applyMatrix4(this.m); b.set(s[3], s[4], s[5]).applyMatrix4(this.m); return [...a.toArray(), ...b.toArray(), s[6]]; }); }
  load() {
    return reader().loadAsync(`models/jeepney${this.lite ? '-lite' : ''}.glb`).then((g) => {
      const G = (this.G = new T.Group()), done = {}, use = (m) => (done[m.name] ||= surface(m, wet)), part = {}; g.scene.traverse((o) => { if (o.isMesh) (part[/^(jeep|glass|wheel)/.exec(o.name)?.[0] || /^(jeep|glass|wheel)/.exec(o.parent.name)?.[0]] ||= []).push(o); });
      G.matrixAutoUpdate = false; M.makeTranslation(-this.root.position.x, -this.root.position.y, -this.root.position.z); G.matrix.multiplyMatrices(M, this.m); const cast = !this.lite, own = (o) => { o.updateWorldMatrix(true, false); return o.matrixWorld.clone(); };
      for (const o of part.jeep) { const n = new T.Mesh(o.geometry, use(o.material)); n.applyMatrix4(own(o)); n.castShadow = n.receiveShadow = cast; G.add(n); }
      const pane = new T.MeshPhysicalMaterial({ color: 0xb8d8d4, transparent: true, opacity: 0.16, roughness: 0.18, metalness: 0, specularIntensity: 0.5, depthWrite: false, side: T.DoubleSide }); for (const o of part.glass) { const n = new T.Mesh(o.geometry, pane); n.applyMatrix4(own(o)); n.renderOrder = 3; G.add(n); }
      for (const o of part.wheel) { const n = new T.InstancedMesh(o.geometry, use(o.material), WHEELS.length), w = own(o); WHEELS.forEach((e, i) => n.setMatrixAt(i, M.fromArray(e).multiply(w))); n.computeBoundingSphere(); n.castShadow = n.receiveShadow = cast; G.add(n); }
      this.inner = drift(this.mats.rock, cast); G.add(this.inner); this.root.add(G); this.ready = true; return this.rods;
    });
  }
  grow() { // the corals of the sheet, in the same list as all others, so they are drawn together and get simpler far away
    const L = [], put = (k, s, tint, m, big) => { m.decompose(a, Q, S); const e = Float32Array.from(m.elements); L.push({ k, x: a.x, y: a.y, z: a.z, ...(big ? { big } : { z0: s }), m: e, c: col(tint) }); }, turn = (q, w) => q.multiply(Q2.setFromAxisAngle(UP, w));
    for (const [k, x, y, z, nx, ny, nz, s, w, tint] of ON) { c.set(nx, ny, nz).normalize(); Q.setFromUnitVectors(UP, c); turn(Q, w); M.compose(b.set(x, y, z), Q, S.set(s, k === 'plate' ? s * 0.6 : s, s)).premultiply(this.m); put(k, s, tint, M); L[L.length - 1].jeep = true; }
    const yaw = new T.Matrix4().makeRotationY(YAW), bed = (x, z) => { a.set(x, 0, z).applyMatrix4(yaw); const X = this.p.x + a.x, Z = this.p.z + a.z; return b.set(X, drawn(X, Z) + pile(x, z), Z); };
    for (const [k, x, z, s, tint, w] of SAND) { bed(x, z).y -= 0.05 * s; M.compose(b, turn(Q.identity(), w), S.set(s, s, s)); put(k, s, tint, M); }
    STONES.forEach(([x, z, s], i) => { bed(x, z).y += 0.1 * s; Q.setFromEuler(new T.Euler(i, i * 2.3, i * 0.7)); const g = s * 2.2; M.compose(b, Q, S.set(g, g * 0.8, g)); put('crag' + (i % 4), 0, 0x8a8272, M, g * 1.05); }); return L;
  }
  // the ground around her is only made when the sea bed there is known
  bury(tint) { if (this.sand || !this.ready || !tint(this.p.x + 4, this.p.z + 3, {}) || !tint(this.p.x - 5, this.p.z - 4, {})) return; this.sand = patch(this.root.position, this.mats.rock, tint, !this.lite); this.sand.position.set(0, 0, 0); this.root.add(this.sand); }
  // tufts of weed on the roof, the hood and the benches. The plants of the sea bed draw them with their own
  weeds() { if (!this.ready) return []; return (this.tufts ||= WEED.map(([k, x, y, z, nx, ny, nz, s, w], i) => { c.set(nx, ny, nz).normalize(); Q.setFromUnitVectors(UP, c).multiply(Q2.setFromAxisAngle(UP, w)); M.compose(b.set(x, y, z), Q, S.set(s, s, s)).premultiply(this.m); const e = M.elements, t = 0.75 + 0.35 * ((i * 0.618) % 1); return { k, v: 0, x: e[12], y: e[13], z: e[14], u: 0.05 + 0.3 * ((i * 0.37) % 1), m: Float32Array.from(e), c: [t, t * 0.96, t * 0.8] }; })); }
  // is there metal in the way at this place on the ground?
  covers(x, z, r = 0.4) { a.set(x, this.p.y - 3, z).applyMatrix4(this.back); return a.x > -3.2 - r && a.x < 3.1 + r && Math.abs(a.z) < 1.15 + r || (a.x > -6 && a.x < -3 && Math.abs(a.z) < 1); } // and the way in at the back stays free
  // Fish: those that live inside stay inside, all others swim around her. Adds the way they should turn to av.
  steer(p, s, av, inside) {
    a.copy(p).applyMatrix4(this.back); const e = 0.25 + s * 0.6; b.set(0, 0, 0);
    if (inside) { const w = 0.72 - s * 0.5, lo = 0.75 + s * 0.4, hi = 1.78 - s * 0.4; if (Math.abs(a.z) > w) b.z -= Math.sign(a.z) * (Math.abs(a.z) - w) * 9; if (a.y < lo) b.y += (lo - a.y) * 8; if (a.y > hi) b.y -= (a.y - hi) * 8; if (a.x > 0) b.x -= a.x * 4; if (a.x < -2.3) b.x += (-2.3 - a.x) * 4; }
    else { const low = a.x > 1.35, X = low ? 3.0 : 1.35, top = (low ? 1.3 : 2.08) + e, L = [a.x + 2.85 + e, X + e - a.x, 1.0 + e - Math.abs(a.z), top - a.y]; if (Math.min(...L) <= 0 || a.y < -0.2) return; const i = L.indexOf(Math.min(...L)), k = 1.2 + 5 * L[i]; if (i === 0) b.x -= k; else if (i === 1) b.x += k; else if (i === 2) b.z += Math.sign(a.z) * k; else b.y += k; }
    av.add(b.transformDirection(this.m).multiplyScalar(b.lengthSq() ? 1 : 0));
  }
}
