// Unsinkable Sam himself: a black and white ship's cat with bones, a coat of separate hairs, whiskers, claws, and eyes that look at you.
// His body comes from catbody.js. Here it gets its fur, and a skeleton that can take any pose. What he does is in sam.js, and how he moves in catmoves.js.
// Everything is in metres: x is his left, y is up, and z is the way he looks. (0, 0, 0) lies on the floor, right under his belly.
import { T, lerp, clamp, smooth, rng, TAU } from './geo.js';
import { MANY, SIZE, HEAD, EYE, BALL, SCALE, OPEN, BONES, BODY } from './catbody.js';

const V3 = T.Vector3, Q4 = T.Quaternion, V = (x = 0, y = 0, z = 0) => new V3(x, y, z), UP = V(0, 1, 0), X = V(1, 0, 0), Z = V(0, 0, 1), rad = Math.PI / 180;
export const ID = Object.fromEntries(BONES.map((b, i) => [b[0], i])), AT = BONES.map((b) => V(...b[2])), DAD = BONES.map((b) => (b[1] ? ID[b[1]] : -1)), OFF = BONES.map((b, i) => (DAD[i] < 0 ? AT[i].clone() : AT[i].clone().sub(AT[DAD[i]])));
const hp = (x, y, z) => V(HEAD[0] + x * SCALE, HEAD[1] + y * SCALE, HEAD[2] + z * SCALE); // a place on his head, in centimetres from where it turns

/* ---------- the body, unpacked ---------- */
function open() {
  const [n, f] = MANY, s = atob(BODY), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); let at = 0; const part = (A, k) => { const a = new A(u.buffer.slice(at, at + k * A.BYTES_PER_ELEMENT)); at += k * A.BYTES_PER_ELEMENT; return a; };
  const p16 = part(Int16Array, n * 3), tri = part(Uint16Array, f * 3), nor = part(Int8Array, n * 3), way = part(Int8Array, n * 3), bi = part(Uint8Array, n * 4), bw = part(Uint8Array, n * 4), ex = part(Uint8Array, n * 4), pos = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) pos[i] = (p16[i] / 32767) * SIZE;
  return { n, f, pos, tri, nor, way, bi, bw, ex };
}

// a list of points and triangles that grows: the body, and then his ears, teeth, tongue and claws
class Skin {
  constructor() { this.p = []; this.n = []; this.c = []; this.i = []; this.bi = []; this.bw = []; this.s = []; }
  get many() { return this.p.length / 3; }
  add(geo, bone, colour, { slide = null, m = null } = {}) { // one part that hangs on one bone
    const g = m ? geo.clone().applyMatrix4(m) : geo, P = g.attributes.position, N = g.attributes.normal, k = this.many, c = new T.Color(); for (let i = 0; i < P.count; i++) { this.p.push(P.getX(i), P.getY(i), P.getZ(i)); this.n.push(N.getX(i), N.getY(i), N.getZ(i)); (typeof colour === 'function' ? c.copy(colour(P.getX(i), P.getY(i), P.getZ(i), i)) : c.set(colour)); this.c.push(c.r, c.g, c.b); this.bi.push(bone, 0, 0, 0); this.bw.push(255, 0, 0, 0); this.s.push(...(slide || [0, 0, 0])); }
    const I = g.index ? g.index.array : [...Array(P.count).keys()]; for (const i of I) this.i.push(k + i); return this;
  }
}

/* ---------- his ears ---------- */
// u: -1 at the edge near the middle of his head .. 1 at the outer edge, v: 0 at the root .. 1 at the tip
const EAR = { root: hp(2.45, 2.75, 1.15), tip: hp(3.95, 6.95, 0.75), wide: 2.15 * SCALE, deep: 1.35 * SCALE };
const earSide = V(0.80, -0.36, -0.42).normalize(), earBack = V(-0.42, 0.10, -0.9).normalize(); // from the inner to the outer edge, and away from the opening
function earAt(u, v, side, out, back = 0) {
  const w = EAR.wide * ((1 - v) ** 0.62 * (1 + 0.42 * v)) * (u > 0 ? 0.66 + 0.60 * Math.sin(Math.PI * Math.min(1, v * 1.02 + 0.06)) : 1), d = EAR.deep * (1 - 0.85 * v) * (1 - u * u) + back; out.lerpVectors(EAR.root, EAR.tip, v).addScaledVector(earSide, u * w).addScaledVector(earBack, d - 0.006 * v * v); out.z += 0.004 * Math.sin(v * 2.2); out.x *= side; return out;
}
function ear(side) { // two sheets: the furry back, and the skin of the inside
  const NU = 12, NV = 11, p = [], id = [], a = V(), kind = []; for (const back of [0.0011, 0]) for (let j = 0; j <= NV; j++) for (let i = 0; i <= NU; i++) { earAt((i / NU) * 2 - 1, j / NV, side, a, back * (1 - Math.abs((i / NU) * 2 - 1) ** 6)); p.push(a.x, a.y, a.z); kind.push(back ? 1 : 0); }
  const W = NU + 1, H = NV + 1; for (let s = 0; s < 2; s++) for (let j = 0; j < NV; j++) for (let i = 0; i < NU; i++) { const q = s * W * H + j * W + i, L = [q, q + 1, q + W, q + 1, q + W + 1, q + W]; if ((s === 0) !== (side > 0)) for (let k = 0; k < 6; k += 3) id.push(L[k], L[k + 1], L[k + 2]); else for (let k = 0; k < 6; k += 3) id.push(L[k], L[k + 2], L[k + 1]); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setIndex(id); g.computeVertexNormals(); g.userData.kind = kind; return g;
}

/* ---------- colours ---------- */
const BLACK = new T.Color(0x0e0e12), BLACK2 = new T.Color(0x1f1d23), WHITE = new T.Color(0xe9e2d8), WHITE2 = new T.Color(0xfffaf2), PINK = new T.Color(0xc9786f), MOUTH = new T.Color(0x8e3b3c), PADS = new T.Color(0xb98580), INEAR = new T.Color(0x8a5852), tone = new T.Color();

/* ---------- one skin and one coat for every Sam ---------- */
let made = null;
export function build(lite) {
  if (made) return made; const B = open(), R = rng(1941), S = new Skin(), { n, f, pos, tri, nor, way, bi, bw, ex } = B;
  for (let i = 0; i < n; i++) {
    const w = (ex[i * 4] / 255) * 4 - 2, kind = Math.round(ex[i * 4 + 1] / 60), ao = ex[i * 4 + 2] / 255, k = smooth(-0.12, 0.12, w); tone.copy(BLACK).lerp(WHITE, k * 0.94); if (kind === 1) tone.copy(PINK); else if (kind === 2) tone.copy(MOUTH); else if (kind === 3) tone.copy(PADS); tone.multiplyScalar(lerp(0.45, 1, ao) * lerp(1, 0.86, k));
    S.p.push(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]); S.n.push(nor[i * 3] / 127, nor[i * 3 + 1] / 127, nor[i * 3 + 2] / 127); S.c.push(tone.r, tone.g, tone.b); S.s.push(0, 0, 0); for (let k2 = 0; k2 < 4; k2++) { S.bi.push(bi[i * 4 + k2]); S.bw.push(bw[i * 4 + k2]); }
  }
  for (const i of tri) S.i.push(i);
  const ears = [1, -1].map((s) => { const g = ear(s), K = g.userData.kind, from = S.many; S.add(g, ID.head, (x, y, z, i) => { const v = clamp((y - EAR.root.y) / (EAR.tip.y - EAR.root.y)); return K[i] ? BLACK : tone.copy(INEAR).multiplyScalar(lerp(0.42, 0.95, smooth(0, 0.6, v))); }); for (let i = from; i < S.many; i++) S.bi[i * 4] = 100 + (s > 0 ? 0 : 1); return { g, K }; });
  // teeth, tongue, claws
  const tooth = (x, y, z, l, r, up) => new T.ConeGeometry(r, l, 7, 2).applyMatrix4(new T.Matrix4().compose(hp(x, y, z), new Q4().setFromAxisAngle(X, up ? 0.12 : Math.PI - 0.12), V(1, 1, 1))), jq = new Q4().setFromAxisAngle(X, OPEN * rad), jo = V(...BONES[ID.jaw][2]), hang = (g) => g.translate(-jo.x, -jo.y, -jo.z).applyQuaternion(jq).translate(jo.x, jo.y, jo.z);
  for (const s of [1, -1]) { S.add(tooth(s * 0.62, -1.72, 5.95, 0.0088, 0.0014, false), ID.head, 0xf3ead6); S.add(hang(tooth(s * 0.5, -1.62, 5.75, 0.0072, 0.0013, true)), ID.jaw, 0xf3ead6); for (let i = 0; i < 3; i++) S.add(new T.SphereGeometry(0.0008, 5, 4).translate(...hp(s * (0.11 + 0.2 * i), -1.52, 6.42 - 0.05 * i)), ID.head, 0xf3ead6); }
  S.add(hang(new T.SphereGeometry(1, 14, 10).applyMatrix4(new T.Matrix4().compose(hp(0, -1.72, 4.4), new Q4().setFromAxisAngle(X, 0.06), V(0.0095, 0.0030, 0.0215)))), ID.jaw, (x, y, z) => tone.set(0xc4625f).multiplyScalar(lerp(0.4, 1, smooth(HEAD[2] + 0.02, HEAD[2] + 0.06, z))));
  for (const [b, x0, z0, k] of [['toes', 0.0315, 0.110, 1.12], ['btoe', 0.034, -0.127, 1.06]]) for (const s of [1, -1]) [[-1.12, 1.15], [-0.4, 1.75], [0.4, 1.75], [1.12, 1.15]].forEach(([dx, dz]) => { // a claw is a thin hook that slides out of the toe
    const c = new T.CatmullRomCurve3([V(0, 0.0095, 0), V(0, 0.0100, 0.0042), V(0, 0.0072, 0.0078), V(0, 0.0036, 0.0092)]), g = new T.TubeGeometry(c, 7, 0.0011, 6), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const u = Math.floor(i / 7) / 7, m = c.getPoint(u); P.setXYZ(i, lerp(m.x, P.getX(i), (1 - u) ** 0.7 * 0.8), lerp(m.y, P.getY(i), (1 - u) ** 0.7), lerp(m.z, P.getZ(i), (1 - u) ** 0.7)); } g.translate(s * (x0 + dx * 0.01 * k), 0, z0 + dz * 0.01 + 0.0045); S.add(g, ID[b + (s > 0 ? 'L' : 'R')], (x, y) => tone.set(0xd9d2c4).multiplyScalar(lerp(1, 0.55, smooth(0.004, 0.0095, y))), { slide: [0, 0.0015, -0.0098] }); });
  const N0 = BONES.length; for (let i = 0; i < S.many; i++) if (S.bi[i * 4] >= 100) S.bi[i * 4] = N0 + (S.bi[i * 4] - 100); // the ears have two bones of their own
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(S.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(S.n, 3)); g.setAttribute('color', new T.Float32BufferAttribute(S.c, 3)); g.setAttribute('aSlide', new T.Float32BufferAttribute(S.s, 3)); g.setAttribute('skinIndex', new T.Uint8BufferAttribute(S.bi, 4)); g.setAttribute('skinWeight', new T.Uint8BufferAttribute(S.bw, 4, true)); g.setIndex(S.i);
  return (made = { skin: g, coat: coat(B, ears, R, lite, N0) });
}

/* ---------- his fur ---------- */
// Every hair is a thin ribbon of three points along its length that always turns its flat side to you. It bends the way real fur lies: from the nose to the tail, and down his legs.
const RING = 3, HAIRS = { full: 84000, lite: 20000 };
const tie = new Map(); function tied(I, K, bi, bw) { // a hair moves exactly like the spot of skin that it grows from
  tie.clear(); for (let q = 0; q < 3; q++) for (let k = 0; k < 4; k++) { const j = I[q] * 4 + k, w = bw[j] * K[q]; if (w > 0) tie.set(bi[j], (tie.get(bi[j]) || 0) + w); }
  const L = [...tie].sort((p, r) => r[1] - p[1]).slice(0, 4), s = L.reduce((v, q) => v + q[1], 0), B = [0, 0, 0, 0], W = [0, 0, 0, 0]; let left = 255; L.forEach(([b, w], k) => { B[k] = b; W[k] = Math.round((w / s) * 255); left -= W[k]; }); W[0] += left; return [B, W];
}
function coat({ f, pos, tri, nor, way, bi, bw, ex }, ears, R, lite, N0) {
  const many = lite ? HAIRS.lite : HAIRS.full, thick = lite ? 1.7 : 1, list = [], area = new Float32Array(f); let sum = 0; const a = V(), b = V(), c = V(), d = V(), e = V();
  for (let i = 0; i < f; i++) { const [i0, i1, i2] = [tri[i * 3], tri[i * 3 + 1], tri[i * 3 + 2]]; a.fromArray(pos, i0 * 3); b.fromArray(pos, i1 * 3).sub(a); c.fromArray(pos, i2 * 3).sub(a); const L = (ex[i0 * 4 + 3] + ex[i1 * 4 + 3] + ex[i2 * 4 + 3]) / 765 * 0.03; sum += L > 0.0008 ? (b.cross(c).length() / 2) * (0.0135 / Math.max(L, 0.0030)) ** 1.15 : 0; area[i] = sum; } // short fur needs more hairs
  const put = (p, nn, w, L, white, B4, W4, o = {}) => list.push({ p: p.clone(), n: nn.clone(), w: w.clone(), L, white, B4, W4, ...o });
  const pick = (r) => { let lo = 0, hi = f - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (area[m] < r) lo = m + 1; else hi = m; } return lo; };
  for (let q = 0; q < many; q++) {
    const i = pick(((q + R()) / many) * sum), I = [tri[i * 3], tri[i * 3 + 1], tri[i * 3 + 2]]; let u = R(), v = R(); if (u + v > 1) { u = 1 - u; v = 1 - v; } const K = [1 - u - v, u, v], mix = (A, s, k, o = 1) => (K[0] * A[I[0] * s + k] + K[1] * A[I[1] * s + k] + K[2] * A[I[2] * s + k]) * o;
    const L = mix(ex, 4, 3) / 255 * 0.03; if (L < 0.0006) continue; a.set(mix(pos, 3, 0), mix(pos, 3, 1), mix(pos, 3, 2)); b.set(mix(nor, 3, 0), mix(nor, 3, 1), mix(nor, 3, 2)).normalize(); c.set(mix(way, 3, 0), mix(way, 3, 1), mix(way, 3, 2)); if (c.lengthSq() < 1) c.set(0, 0, -1); c.normalize(); const [B4, W4] = tied(I, K, bi, bw);
    put(a, b, c, L * (0.7 + 0.6 * R()), (mix(ex, 4, 0) / 255) * 4 - 2, B4, W4, { ao: mix(ex, 4, 2) / 255 });
  }
  // the ears: short hairs on the back, and long pale ones that start at the inner edge and lie across the opening
  ears.forEach(({ g }, s) => { const side = s ? -1 : 1, W4 = [255, 0, 0, 0], B4 = [N0 + s, 0, 0, 0], P1 = V(), P2 = V(), P3 = V(); const many2 = lite ? 420 : 1300; for (let q = 0; q < many2; q++) { const u = R() * 1.96 - 0.98, v = R() ** 1.25 * 0.97; earAt(u, v, side, P1, 0.0011); earAt(u, Math.min(1, v + 0.05), side, P2, 0.0011); earAt(Math.min(1, u + 0.05), v, side, P3, 0.0011); c.copy(P2).sub(P1); b.copy(P3).sub(P1); d.crossVectors(b, c).normalize(); if (d.z > 0) d.negate(); put(P1, d, c.normalize(), 0.0042 * (0.7 + 0.6 * R()), -2, B4, W4, { ao: 0.9 }); }
    for (let q = 0; q < (lite ? 40 : 130); q++) { const out = R() < 0.28, v = 0.02 + R() ** 1.3 * (out ? 0.45 : 0.62), u = out ? 0.86 : -0.93 + 0.14 * R(); earAt(u, v, side, P1, 0); earAt(u + (out ? -0.4 : 0.55), Math.min(1, v + 0.30 + 0.2 * R()), side, P2, 0); c.copy(P2).sub(P1).normalize(); d.set(side * 0.35, 0.1, 0.93).normalize(); c.addScaledVector(d, 0.28 + 0.25 * R()).normalize(); put(P1, d, c, (0.017 + 0.014 * R()) * (1 - 0.35 * v), 0.4, B4, W4, { ao: 0.72, flat: 0.45, thin: 0.6, grey: 0.62 }); } });
  const whisk = (p, nn, w, L, B4, W4) => { for (let k = 0; k < 4; k++) put(p, nn, w, L, 2, B4, W4, { long: 1, ao: 1, part: k }); }; // four pieces, one after the other, so that it can bend
  // his whiskers, on the pads beside his nose and over his eyes
  for (const s of [1, -1]) { const B4 = [ID.head, 0, 0, 0], W4 = [255, 0, 0, 0]; for (let r = 0; r < 4; r++) for (let q = 0; q < 4 - (r === 0 || r === 3 ? 1 : 0); q++) { a.copy(hp(s * (1.35 + 0.23 * q), -0.78 - 0.27 * r - 0.04 * q, 6.62 - 0.36 * q)); d.set(s * 0.9, 0.25, 0.35).normalize(); c.set(s, 0.26 - 0.20 * r + 0.06 * (R() - 0.5), 0.30 - 0.23 * q + 0.1 * (R() - 0.5)).normalize(); whisk(a, d, c, (0.050 + 0.024 * Math.sin(1 + q)) * (0.88 + 0.2 * R()), B4, W4); }
    for (let q = 0; q < 4; q++) { a.copy(hp(s * (1.2 + 0.32 * q), 2.42 + 0.08 * q, 4.95 - 0.28 * q)); d.set(s * 0.2, 0.6, 0.75).normalize(); c.set(s * (0.25 + 0.2 * q), 1, 0.42 - 0.1 * q).normalize(); whisk(a, d, c, 0.028 + 0.012 * R(), B4, W4); } }
  // mixed, so that the first half of the list is a thinner coat for when he is far away; the whiskers come first
  for (let i = list.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [list[i], list[j]] = [list[j], list[i]]; } list.sort((p, q) => (q.long || 0) - (p.long || 0));
  const H = list.length, M = H * RING * 2, P = new Float32Array(M * 3), N = new Int8Array(M * 4), D = new Int8Array(M * 4), Cl = new Uint8Array(M * 4), We = new Float32Array(M * 3), BI = new Uint8Array(M * 4), BW = new Uint8Array(M * 4), id = new Uint32Array(H * (RING - 1) * 6), G = new Map(); let at = 0, it = 0;
  const cell = (p, m) => { const s2 = 0.0125, key = `${Math.round(p.x / s2)},${Math.round(p.y / s2)},${Math.round(p.z / s2)},${m}`; if (!G.has(key)) G.set(key, { s: V(), k: 0 }); return G.get(key); };
  for (const o of list) if (!o.long) { o.cl = cell(o.p, o.n.x > 0.3 ? 1 : o.n.x < -0.3 ? 2 : o.n.y > 0 ? 3 : 4); }
  const shape = (o) => { const flat = o.flat ?? 0.30, r1 = (R() - 0.5) * (o.long ? 0 : 0.55), t = d.crossVectors(o.n, o.w).normalize(); e.copy(o.w).addScaledVector(t, r1).normalize(); o.pt = []; for (let k = 0; k < RING; k++) { const u = o.long ? (o.part + k / (RING - 1)) / 4 : k / (RING - 1), q = o.p.clone(); if (o.long) q.addScaledVector(e, o.L * u).addScaledVector(UP, -o.L * 0.26 * u * u); else q.addScaledVector(e, o.L * u * 0.96).addScaledVector(o.n, o.L * flat * (u * 1.35 - u * u * 0.62) - 0.0006); o.pt.push(q); } o.dir = e.clone(); };
  for (const o of list) { shape(o); if (o.cl) { o.cl.s.add(o.pt[RING - 1]); o.cl.k++; } }
  for (const o of list) { const h0 = at / 3 / (RING * 2); void h0; const base = at, white = o.white + (R() - 0.5) * 0.36 > 0, vary = R(); if (o.cl) o.tip = c.copy(o.cl.s).divideScalar(o.cl.k).clone(); for (let k = 0; k < RING; k++) { const u = k / (RING - 1), q = o.pt[k]; if (k < RING - 1) d.copy(o.pt[k + 1]).sub(q).normalize(); else d.copy(q).sub(o.pt[k - 1]).normalize();
      tone.copy(white ? WHITE : BLACK).lerp(white ? WHITE2 : BLACK2, vary * (0.35 + 0.65 * u)); if (o.grey) tone.multiplyScalar(o.grey); if (o.long) tone.set(0xe2ddd3); else tone.multiplyScalar(lerp(white ? 0.72 : 0.45, 1, smooth(0, 0.75, u)) * lerp(0.4, 1, o.ao)); tone.convertLinearToSRGB(); // stored as they look, so that dark colours keep their steps
      a.set(0, 0, 0); if (o.cl) { a.copy(o.tip).sub(q).multiplyScalar(0.78 * u ** 1.2); a.addScaledVector(o.n, -o.L * 0.17 * u); } // where this point goes when he is wet: the tips stick together, and lie closer to his skin
      for (const s of [1, -1]) { const i = at * 3, j = at * 4; P[i] = q.x; P[i + 1] = q.y; P[i + 2] = q.z; We[i] = a.x; We[i + 1] = a.y; We[i + 2] = a.z; N[j] = o.n.x * 127; N[j + 1] = o.n.y * 127; N[j + 2] = o.n.z * 127; N[j + 3] = (vary - 0.5) * 254; D[j] = d.x * 127; D[j + 1] = d.y * 127; D[j + 2] = d.z * 127; const w = (o.long ? 0.26 : 0.38 * (o.thin || lerp(0.48, 1, smooth(0.003, 0.013, o.L))) * thick) * (o.long ? 1 - 0.85 * (o.part + u) / 4 : u < 0.4 ? 1 : lerp(1, 0.08, (u - 0.4) / 0.6)); D[j + 3] = s * clamp(w, 0, 1.2) * 105; Cl[j] = tone.r * 255; Cl[j + 1] = tone.g * 255; Cl[j + 2] = tone.b * 255; Cl[j + 3] = o.long ? 255 : 0; BI.set(o.B4, j); BW.set(o.W4, j); at++; } }
    for (let k = 0; k < RING - 1; k++) { const q = base + k * 2; id[it++] = q; id[it++] = q + 1; id[it++] = q + 2; id[it++] = q + 1; id[it++] = q + 3; id[it++] = q + 2; } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('normal', new T.BufferAttribute(N, 4, true)); g.setAttribute('aDir', new T.BufferAttribute(D, 4, true)); g.setAttribute('aHue', new T.BufferAttribute(Cl, 4, true)); g.setAttribute('aWet', new T.BufferAttribute(We, 3)); g.setAttribute('skinIndex', new T.BufferAttribute(BI, 4)); g.setAttribute('skinWeight', new T.BufferAttribute(BW, 4, true)); g.setIndex(new T.BufferAttribute(id, 1)); g.userData.hairs = H; return g;
}

/* ---------- surfaces ---------- */
// SOFT: his sides go out and in when he breathes, and where he lies on the floor his body is pressed flat
const SOFT = '\nuniform float uBreath, uFloor; void breathe(inout vec3 p, vec3 n){ p += n * uBreath * smoothstep(-.17, -.04, position.z) * smoothstep(.12, .03, position.z) * smoothstep(.10, .15, position.y); }';
// air: a function that changes a shader so that fog stays out of the cabin (see sub.js)
function surfaces(u, air) {
  const skin = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, side: T.DoubleSide }), hair = new T.MeshStandardMaterial({ roughness: 0.62, side: T.DoubleSide });
  skin.onBeforeCompile = (s) => { Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aSlide; uniform float uClaw;' + SOFT).replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed += aSlide * (1. - uClaw); breathe(transformed, normal);').replace('#include <skinning_vertex>', '#include <skinning_vertex>\ntransformed.y = max(transformed.y, uFloor + .0008);'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uSoak;').replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n float pinkish = smoothstep(.05, .2, vColor.r - vColor.b); roughnessFactor = mix(mix(roughnessFactor, mix(.92, .5, smoothstep(.02, .3, vColor.g)), uSoak), .42, pinkish); diffuseColor.rgb *= mix(1. - .35 * uSoak, 1., pinkish); diffuseColor.rgb = min(diffuseColor.rgb * (1. + 1.5 * smoothstep(.10, .30, vColor.g) * (1. - pinkish) * (1. - uSoak)), vec3(max(.74, diffuseColor.r), max(.71, diffuseColor.g), max(.66, diffuseColor.b))); /* under dry white hair no dark skin shows */'); air?.(s); }; skin.customProgramCacheKey = () => `cat-skin${air ? 1 : 0}`;
  hair.onBeforeCompile = (s) => { Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aDir, aHue; attribute vec3 aWet; uniform float uSoak, uPx, uFull, uWind, uT; varying vec3 vHue; varying float vLong, vGlint; varying vec3 vAlong;' + SOFT)
      .replace('#include <begin_vertex>', 'vec3 transformed = position + aWet * uSoak; vHue = pow(aHue.rgb, vec3(2.2)); vLong = aHue.a; vGlint = normal.x * 7.1 + position.z * 900.; breathe(transformed, normal);')
      .replace('#include <skinning_vertex>', `#include <skinning_vertex>
        transformed.y = max(transformed.y, uFloor + .0012);
        vec3 along = aDir.xyz;
        #ifdef USE_SKINNING
          along = (skinMatrix * vec4(along, 0.)).xyz;
        #endif`)
      .replace('#include <project_vertex>', `#include <project_vertex>
        vec3 av = normalize((modelViewMatrix * vec4(along, 0.)).xyz), sv = cross(av, normalize(mvPosition.xyz)); float sl = length(sv); sv /= max(sl, .02); vAlong = av;
        float wide = abs(aDir.w) * .00121 * mix(1., 1.55, uSoak * (1. - aHue.a)) * uFull, least = -mvPosition.z / uPx * .5 * step(.02, abs(aDir.w)); // never thinner than about one dot on the screen
        mvPosition.xyz += sv * sign(aDir.w) * max(wide, aHue.a > .5 ? min(least, .00065) : least); gl_Position = projectionMatrix * mvPosition;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uSoak; varying vec3 vHue; varying float vLong, vGlint; varying vec3 vAlong;').replace('#include <color_fragment>', 'diffuseColor.rgb = vHue * mix(1., .62, uSoak * (1. - vLong));')
      .replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(vNormal); { vec3 al = normalize(vAlong); normal = normalize(normal - al * dot(normal, al) * .55 + al * (fract(sin(vGlint) * 43.7) - .5) * mix(.5, .16, step(.3, vHue.g))); } vec3 nonPerturbedNormal = normal;').replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(roughness, .30, uSoak * (1. - vLong));');
    air?.(s); }; hair.customProgramCacheKey = () => `cat-hair${air ? 1 : 0}`;
  return { skin, hair };
}
// his eye: a green iris with fine threads, a slit that opens in the dark, and a wet shine
function eyeMat(u, air) {
  const m = new T.MeshPhysicalMaterial({ roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 1.3 });
  m.onBeforeCompile = (s) => { Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vE;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvE = normalize(position);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vE; uniform float uPupil; float eh(float n){ return fract(sin(n) * 43758.5453); } float en(float x, float p){ float i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); return mix(eh(mod(i, p)), eh(mod(i + 1., p)), f); }`).replace('#include <color_fragment>', `
      { vec2 e = vE.xy; float r = length(e), a = atan(e.y, e.x) / 6.28318 + .5, k = r / .80; float th = en(a * 90., 90.) * .55 + en(a * 41. + 7., 41.) * .45;
        vec3 inner = vec3(.30, .36, .075), outer = vec3(.36, .39, .085), c = mix(inner, outer, smoothstep(.25, .8, k)); c *= .62 + .75 * th * smoothstep(.2, .5, k); c = mix(c, vec3(.20, .30, .06), smoothstep(.55, .30, k) * .45); c *= 1. - .82 * smoothstep(.84, 1.0, k);
        c = mix(c, vec3(.035, .025, .02), smoothstep(.98, 1.04, k)); // the dark rim, and beyond it hardly any white
        float w = mix(.045, .56, uPupil), h2 = mix(.60, .62, uPupil), sl = length(vec2(e.x / w, e.y / h2)); float slit = mix(abs(e.x) / w + pow(abs(e.y) / h2, 2.), sl, smoothstep(.15, .6, uPupil)); float aa = fwidth(slit) + .03; c = mix(vec3(.004), c, smoothstep(1. - aa, 1. + aa, slit)); if (vE.z < 0.) c = vec3(.03, .02, .02); diffuseColor.rgb = c * (1. - .35 * smoothstep(.1, .75, e.y)); }`); air?.(s); }; m.customProgramCacheKey = () => `cat-eye${air ? 1 : 0}`; return m;
}
// one eyelid: a slice of a ball around the eye. Both slices end in the corners of the eye, and turn around the line between them
function lid(up) { const g = new T.BufferGeometry(), p = [], id = [], NA = 16, NB = 6; for (let j = 0; j <= NB; j++) for (let i = 0; i <= NA; i++) { const a = (i / NA) * Math.PI, b = ((up ? 1 : -1) * (j / NB) * 108) * rad, r = BALL * (1.045 + 0.03 * Math.sin(a) * (j === 0 ? 0.6 : 1)); p.push(Math.cos(a) * r, Math.sin(a) * Math.sin(b) * r, Math.sin(a) * Math.cos(b) * r); } for (let j = 0; j < NB; j++) for (let i = 0; i < NA; i++) { const q = j * (NA + 1) + i; id.push(q, q + 1, q + NA + 1, q + 1, q + NA + 2, q + NA + 1); } g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setIndex(id); g.computeVertexNormals(); return g; }

/* ---------- the cat ---------- */
export class Cat {
  // px: how many dots one radian of the picture is wide (U.px). air: see surfaces
  constructor({ lite = false, px = { value: 900 }, air = null } = {}) {
    const g = build(lite); this.u = { uSoak: { value: 0 }, uClaw: { value: 0 }, uPupil: { value: 0.35 }, uPx: px, uFull: { value: 1 }, uWind: { value: 0 }, uT: { value: 0 }, uBreath: { value: 0 }, uFloor: { value: 0 } }; this.lite = lite;
    this.root = new T.Group(); this.root.name = 'Sam'; this.bones = BONES.map(() => new T.Bone()); const E = [1, -1].map((s) => { const b = new T.Bone(); b.position.copy(EAR.root).sub(AT[ID.head]); b.position.x *= s; return b; }); this.ears = E; BONES.forEach((_, i) => { this.bones[i].name = BONES[i][0]; this.bones[i].position.copy(OFF[i]); if (DAD[i] >= 0) this.bones[DAD[i]].add(this.bones[i]); }); E.forEach((b) => this.bones[ID.head].add(b)); this.root.add(this.bones[0]); this.root.updateMatrixWorld(true);
    this.ball = new T.Sphere(V(0, 0.2, 0), 0.85); const m = (this.mats = surfaces(this.u, air)), all = [...this.bones, ...E], sk = new T.Skeleton(all, all.map((b) => b.matrixWorld.clone().invert())), hang = (geo, mt) => { const o = new T.SkinnedMesh(geo, mt); o.boundingSphere = this.ball; /* so that he is only drawn when he can be in the picture */ o.bind(sk, new T.Matrix4()); this.root.add(o); return o; };
    this.skin = hang(g.skin, m.skin); this.skin.castShadow = this.skin.receiveShadow = true; this.fur = hang(g.coat, m.hair); this.fur.receiveShadow = true; this.hairs = g.coat.userData.hairs;
    // the eyes
    const lidM = new T.MeshStandardMaterial({ color: 0x0c0b0d, roughness: 0.75, side: T.DoubleSide }); if (air) { lidM.onBeforeCompile = air; lidM.customProgramCacheKey = () => 'cat-lid'; } this.mats.eye = eyeMat(this.u, air); this.mats.lid = lidM; const ball = new T.SphereGeometry(BALL, 30, 22); this.eyes = [1, -1].map((s) => { const G = new T.Group(), b = new T.Mesh(ball, this.mats.eye), up = new T.Mesh(lid(true), lidM), low = new T.Mesh(lid(false), lidM), L = new T.Group(); G.position.set(s * EYE[0], EYE[1], EYE[2]).sub(AT[ID.head]); L.rotation.set(-0.02, s * 0.30, s * 0.20, 'YXZ'); L.add(up, low); G.add(b, L); this.bones[ID.head].add(G); return { G, b, up, low, L, s }; });
    this.collar(); this.wq = BONES.map(() => new Q4()); this.wp = AT.map((p) => p.clone()); this.jaw = 0; this.open = [1, 1]; this.setJaw(0); this.lids(0.8, 0.8);
  }
  // a thin brown collar with a round tag, for when he belongs to your submarine. It lies on his skin: a ring of points on his neck carries it, so it moves and stretches with him
  collar() {
    const N = 32, M = 8, C = V(0, 0.2545, 0.1385), ax = V(0, Math.sin(0.86), Math.cos(0.86)), up = V(0, Math.cos(0.86), -Math.sin(0.86)), P = this.skin.geometry.attributes.position, p = V(), best = Array.from({ length: N }, () => [1e9, 0]);
    for (let i = 0; i < P.count; i++) { p.fromBufferAttribute(P, i).sub(C); const h = p.dot(ax); if (Math.abs(h) > 0.012) continue; const x = p.x, y = p.dot(up), r = Math.hypot(x, y); if (r > 0.075 || r < 0.02) continue; const a = (Math.atan2(y, x) / (Math.PI * 2)) * N; for (let k = Math.floor(a) - 1; k <= Math.ceil(a) + 1; k++) { const e = best[(k + 2 * N) % N], d = ((a - k) * 0.2 * r) ** 2 + h * h; if (d < e[0]) { e[0] = d; e[1] = i; } } }
    const m = new T.MeshStandardMaterial({ color: 0x5a3d24, roughness: 0.55 }), gold = new T.MeshStandardMaterial({ color: 0xc9a04e, roughness: 0.38, metalness: 0.45 }), g = new T.BufferGeometry(), id = []; g.setAttribute('position', new T.BufferAttribute(new Float32Array(N * M * 3), 3)); for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const q = i * M + j, r = i * M + ((j + 1) % M), n = (i + 1) % N; id.push(q, n * M + j, r, r, n * M + j, n * M + ((j + 1) % M)); } g.setIndex(id);
    const o = new T.Mesh(g, m); o.castShadow = true; o.frustumCulled = false; this.ring = { N, M, at: best.map((e) => e[1]), p: best.map(() => V()), q: best.map(() => V()), g }; const G = (this.band = new T.Group()), ring = new T.Mesh(new T.TorusGeometry(0.0035, 0.0006, 6, 16), gold), tag = new T.Mesh(new T.CylinderGeometry(0.0078, 0.0078, 0.0013, 26).rotateX(Math.PI / 2), gold); this.tag = new T.Group(); ring.position.y = -0.002; tag.position.y = -0.0125; this.tag.add(ring, tag); G.add(o, this.tag); for (const q of [m, gold]) this.mats[q === m ? 'band' : 'gold'] = q; G.visible = false; this.root.add(G); this.fit();
  }
  fit() { // the collar goes where his neck is now
    const { N, M, at, p, q, g } = this.ring, A = g.attributes.position, c = c9.set(0, 0, 0), n = n9.set(0, 0, 0); for (let i = 0; i < N; i++) { p[i].fromBufferAttribute(this.skin.geometry.attributes.position, at[i]); this.skin.applyBoneTransform(at[i], p[i]); }
    for (let w = 0; w < 3; w++) { for (let i = 0; i < N; i++) q[i].copy(p[i]).multiplyScalar(2).add(p[(i + 1) % N]).add(p[(i + N - 1) % N]).multiplyScalar(0.25); for (let i = 0; i < N; i++) p[i].copy(q[i]); } for (const v of p) c.addScaledVector(v, 1 / N); for (let i = 0; i < N; i++) n.add(a9.subVectors(p[i], c).cross(b9.subVectors(p[(i + 1) % N], c))); n.normalize();
    for (let i = 0; i < N; i++) { a9.subVectors(p[i], c); a9.addScaledVector(n, -a9.dot(n)).normalize(); for (let j = 0; j < M; j++) { const f = (j / M) * Math.PI * 2, out = 0.0050 + 0.0019 * Math.cos(f), al = 0.0046 * Math.sin(f); A.setXYZ(i * M + j, p[i].x + a9.x * out + n.x * al, p[i].y + a9.y * out + n.y * al, p[i].z + a9.z * out + n.z * al); } } A.needsUpdate = true; g.computeVertexNormals();
    const k = Math.round(N * 0.75), t = this.tag; a9.subVectors(p[k], c).normalize(); t.position.copy(p[k]).addScaledVector(a9, 0.0085); /* the tag hangs down and lies against his chest */ a9.y = Math.max(-0.35, Math.min(0.35, a9.y)); if (a9.x * a9.x + a9.z * a9.z < 0.02) a9.z += 0.3; a9.normalize(); b9.set(0, 1, 0).cross(a9).normalize(); n.crossVectors(a9, b9); t.quaternion.setFromRotationMatrix(m9.makeBasis(b9, n, a9));
  }
  setJaw(k) { this.jaw = k; } // 0 closed .. 1 wide open
  lids(l, r) { this.open[0] = l; this.open[1] = r; for (const e of this.eyes) { const o = e.s > 0 ? l : r; e.up.rotation.x = -lerp(-0.20, 0.80, clamp(o, 0, 1.25)); e.low.rotation.x = lerp(0.18, 0.62, clamp(o, 0, 1.15)); } } // 0 shut, 1 open, more: wide with fear
  look(x, y) { for (const e of this.eyes) e.b.rotation.set(-clamp(y, -0.35, 0.35), clamp(x, -0.5, 0.5) + e.s * 0.10, 0, 'YXZ'); }
  // turns one bone to q, as seen from the cat, and remembers where that puts it
  turn(i, q) { const p = DAD[i], w = this.wq[i].copy(q); if (p < 0) { this.bones[i].quaternion.copy(q); return; } this.bones[i].quaternion.copy(this.wq[p]).invert().multiply(w); this.wp[i].copy(OFF[i]).applyQuaternion(this.wq[p]).add(this.wp[p]); }
  joint(i, out) { const p = DAD[i]; return out.copy(OFF[i]).applyQuaternion(this.wq[p]).add(this.wp[p]); } // where a bone begins, before it is turned itself
  base(p, q) { this.wp[0].copy(p); this.wq[0].copy(q); this.bones[0].position.copy(p); this.bones[0].quaternion.copy(q); }
  // far away he has fewer and wider hairs
  tune(dist) { this.ball.center.copy(this.wp[ID.chest]); this.fur.visible = dist < 28; const k = this.lite ? 1 : clamp(1.35 - dist / 4.5, 0.16, 1), n = Math.floor(this.hairs * k); this.fur.geometry.setDrawRange(0, n * (RING - 1) * 6); this.u.uFull.value = Math.min(1.9, 1 / Math.sqrt(k)); }
  dispose() { this.root.removeFromParent(); }
}
const a9 = V(), b9 = V(), c9 = V(), n9 = V(), m9 = new T.Matrix4();
export { EAR };
