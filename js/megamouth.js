// The megamouth shark: a soft, heavy body, a huge rounded head and a mouth as wide as the head itself. It swims slowly through the plankton with its mouth open.
// The skin of the head is one piece. The lower jaw swings down and the snout lifts a little (kinds 130 and 140 of JOINTS in geo.js), the throat swells (150), and the gill covers let the water out (90). Nose toward +z, the body is 1 long.
import { T, detail, Build, lerp, clamp, smooth, TAU, noise, xf, ball, cone, tube, U, FILM, lite } from './geo.js';
import { V, fine, aim, eyeball, flap } from './fish.js';
import { foil, solid } from './swimmers.js';
import { slope } from './terrain.js';
import { current } from './physics.js';

const V3 = T.Vector3, a = new V3(), b = new V3(), n = new V3(), q = new T.Quaternion(), M = new T.Matrix4(), O = new V3(), UP = new V3(0, 1, 0), rnd = (p, r) => p + (r - p) * Math.random(), turnTo = (d) => Math.atan2(Math.sin(d), Math.cos(d));
const JAW = 130, SNOUT = 140, THROAT = 150, GILL = 90;

/* ---------- the shape ---------- */
const ZC = 0.322, HIP = [0, -0.026, ZC - 0.012]; // the corner of the mouth, and where the jaw turns
const curve = (P) => { const L = [...P].sort((p, r) => p[0] - r[0]); return (z) => { if (z <= L[0][0]) return L[0][1]; for (let i = 1; i < L.length; i++) if (z <= L[i][0]) { const p0 = L[Math.max(0, i - 2)], p1 = L[i - 1], p2 = L[i], p3 = L[Math.min(L.length - 1, i + 1)], h = p2[0] - p1[0], t = (z - p1[0]) / h, m1 = ((p2[1] - p0[1]) / (p2[0] - p0[0])) * h, m2 = ((p3[1] - p1[1]) / (p3[0] - p1[0])) * h; return p1[1] * (1 + 2 * t) * (1 - t) ** 2 + m1 * t * (1 - t) ** 2 + p2[1] * t * t * (3 - 2 * t) + m2 * t * t * (t - 1); } return L[L.length - 1][1]; }; };
const front = (z) => clamp((z - 0.395) / 0.105), mouthY = (z) => lerp(-0.026, -0.006, clamp((z - ZC) / (0.5 - ZC)) ** 0.8);
const W0 = curve([[-0.235, 0.0085], [-0.2, 0.0135], [-0.15, 0.024], [-0.08, 0.0425], [0, 0.0605], [0.08, 0.074], [0.16, 0.0835], [0.24, 0.09], [0.32, 0.0945], [0.4, 0.0935], [0.5, 0.0935]]);
const T0 = curve([[-0.235, 0.019], [-0.2, 0.0225], [-0.15, 0.0325], [-0.08, 0.048], [0, 0.0635], [0.08, 0.075], [0.16, 0.0815], [0.24, 0.082], [0.32, 0.077], [0.4, 0.0675], [0.5, 0.06]]);
const B0 = curve([[-0.235, -0.0035], [-0.2, -0.007], [-0.15, -0.0165], [-0.08, -0.035], [0, -0.0565], [0.08, -0.073], [0.16, -0.0855], [0.24, -0.092], [0.32, -0.0915], [0.4, -0.083], [0.5, -0.07]]);
const width = (z) => W0(z) * Math.sqrt(Math.max(0, 1 - front(z) ** 2.3)), top = (z) => lerp(mouthY(0.5), T0(z), Math.max(0, 1 - front(z) ** 2.5) ** 0.62), low = (z) => lerp(mouthY(0.5), B0(z), Math.max(0, 1 - front(z) ** 2.7) ** 0.6);
const skinAt = (z, an, k = 0) => { const y1 = top(z), y0 = low(z), h = (y1 - y0) / 2, w = width(z), c = Math.cos(an), s = Math.sin(an); return [Math.sign(c) * Math.abs(c) ** 0.92 * (w + k), (y1 + y0) / 2 + s * (h + k), z]; };
const lipA = (z) => Math.asin(clamp((mouthY(z) - (top(z) + low(z)) / 2) / Math.max((top(z) - low(z)) / 2, 1e-4), -0.97, 0.97)); // where on the skin the lips are
const open = (z) => smooth(ZC, ZC + 0.085, z) ** 0.8; // how much of the movement of the jaw a point takes part in

export function megamouth(o = {}) {
  const { back = 0x2e2824, side = 0x4c443d, belly = 0xa19a90 } = o, B = new Build(), near = detail.q === 1; B.legged = true; const K = V(back), G = V(side), W = V(belly), dark = V(0x0f0c0b), out = new T.Color();
  const GZ = [0.262, 0.2435, 0.225, 0.207, 0.1895], slit = (t, i) => GZ[i] - 0.013 * Math.sin(Math.PI * t) - 0.004 * t;
  // loose skin lies in soft folds, most of all around the corner of the mouth, under the throat and in front of the gills
  const folds = (z, y, x) => { const near2 = Math.exp(-(((z - ZC + 0.02) / 0.05) ** 2)) * smooth(0.05, -0.02, y), th = smooth(0.12, 0.2, z) * smooth(0.36, 0.28, z) * smooth(-0.03, -0.075, y); return near2 * Math.sin(z * 210 + y * 60 + 3 * noise(z * 20, y * 20)) + th * Math.sin(x * 260 + 3 * noise(z * 14, x * 30)); };
  const paint = (x, y, z, nx, ny) => { const e = ny + 0.22 * noise(x * 26, y * 20, z * 16) + 0.14 * noise(z * 7, 3, x * 8) + 0.5 * smooth(-0.22, -0.45, z); out.copy(W).lerp(G, smooth(-0.78, -0.32, e)).lerp(K, smooth(-0.3, 0.42, e));
    if (z > ZC && y < mouthY(z) + 0.001) out.lerp(G, 0.65).lerp(K, 0.35 * smooth(0.4, 0.48, z)); // the lower jaw is darker, with a silver sheen and small dark spots
    if (z > 0.3 && y < 0.02) { const s = noise(x * 95 + 3, y * 95, z * 95); out.lerp(dark, 0.6 * smooth(0.6, 0.8, s) * smooth(0.3, 0.38, z)); }
    const m = noise(x * 42, y * 42, z * 30), f = noise(x * 120, y * 120, z * 90); out.multiplyScalar(0.82 + 0.22 * m + 0.14 * f); out.lerp(W, 0.35 * smooth(0.8, 0.95, noise(x * 15 + 5, y * 60, z * 60)) * smooth(-0.2, 0.3, ny)); // pale scratches
    if (near) out.multiplyScalar(1 - 0.16 * clamp(folds(z, y, x))); return out; };
  // a piece of skin: from angle a0(z) to a1(z), between two places along the body. in: how the inside of the mouth differs from the outside
  const patch = (z0, z1, rings, seg, a0, a1, colour, { jt = null, ease = (t) => t, f = skinAt, turn = 1 } = {}) => {
    const p = [], N = [], I = [], F = [], at = (z, s) => f(z, lerp(a0(z), a1(z), s)); for (let i = 0; i <= rings; i++) { const z = lerp(z0, z1, ease(i / rings)); for (let j = 0; j <= seg; j++) { const s = j / seg, P = at(z, s), d = near && f === skinAt ? 0.0011 * folds(z, P[1], P[0]) : 0, za = Math.max(z - 0.0025, -0.235), zb = Math.min(z + 0.0025, 0.4992), S0 = at(za, s), S1 = at(zb, s), A = at(z, s - 0.012), C = at(z, s + 0.012); a.set(C[0] - A[0], C[1] - A[1], C[2] - A[2]); b.set(S1[0] - S0[0], S1[1] - S0[1], S1[2] - S0[2]); n.crossVectors(a, b).multiplyScalar(turn).normalize(); if (n.lengthSq() < 0.5) n.set(0, 0, 1); p.push(P[0] + n.x * d, P[1] + n.y * d, P[2] + n.z * d); N.push(n.x, n.y, n.z); F.push(0); } }
    for (let i = 0; i < rings; i++) for (let j = 0; j < seg; j++) { const k = i * (seg + 1) + j, u = k + seg + 1; turn > 0 ? I.push(k, k + 1, u, k + 1, u + 1, u) : I.push(k, u, k + 1, k + 1, u, u + 1); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('ray', new T.Float32BufferAttribute(F, 1)); g.setIndex(I); B.add(g, colour, { jt }); };
  const swell = (x, y, z) => 1 + Math.exp(-(((z - 0.235) / 0.055) ** 2)) * smooth(0.06, -0.02, y), seam = Math.PI / 2;
  patch(-0.235, ZC, fine(120, 60, 20), fine(72, 40, 14), () => seam, () => seam + TAU, paint, { jt: [[0, 0, 0.235], THROAT, [0, 0, 0], swell] });
  const nose = (t) => Math.sin((t * Math.PI) / 2) ** 0.9, jw = (x, y, z) => 1 + open(z), up = [[HIP[0], HIP[1] + 0.03, HIP[2] - 0.05], SNOUT, [0, 0, 0], jw], dn = [HIP, JAW, [0, 0, 0], jw], end = 0.4996;
  patch(ZC - 0.003, end, fine(54, 30, 10), fine(48, 26, 9), lipA, (z) => Math.PI - lipA(z), paint, { jt: up, ease: nose }); patch(ZC - 0.003, end, fine(54, 30, 10), fine(48, 26, 9), (z) => Math.PI - lipA(z), (z) => TAU + lipA(z), paint, { jt: dn, ease: nose });
  // inside: a silvery roof, a purple-brown tongue and floor, and a dark throat
  const deep = (z) => smooth(0.42, 0.24, z), gumU = (x, y, z) => out.set(0x6a6a70).lerp(V(0x3a262c), 0.4 + 0.4 * noise(x * 40, z * 40)).lerp(V(0x0c0709), 0.92 * deep(z)).clone(), gumD = (x, y, z) => out.set(0x4a2c34).multiplyScalar(0.75 + 0.4 * noise(x * 50, z * 44)).lerp(V(0x0a0608), 0.92 * deep(z)).clone();
  const inner = (sg) => (z, s) => { const zz = Math.max(z, 0.2), w = width(zz) * (0.955 - 0.25 * smooth(0.32, 0.2, z)), y0 = mouthY(Math.max(zz, ZC)), h = (sg > 0 ? top(zz) - y0 : y0 - low(zz)) * (sg > 0 ? 0.72 : 0.7), c = Math.cos(s), v = Math.abs(Math.sin(s)); return [c * w * (1 - 0.2 * Math.exp(-(((z - ZC - 0.012) / 0.035) ** 2)) * Math.min(1, v * 3)), y0 + sg * h * v ** 0.75, z]; };
  patch(0.2, end - 0.003, fine(34, 20, 7), fine(30, 18, 7), () => 0, () => Math.PI, gumU, { jt: up, f: inner(1), turn: -1 }); patch(0.2, end - 0.003, fine(34, 20, 7), fine(30, 18, 7), () => 0, () => Math.PI, gumD, { jt: dn, f: inner(-1), turn: 1 });
  { const g = ball(1, 26, 16), q = g.attributes.position, m = g.attributes.normal, I = g.index.array; for (let i = 0; i < q.count; i++) { const z = ZC - 0.004 + Math.min(0, q.getZ(i)) * 0.12, y1 = top(ZC), y0 = low(ZC); q.setXYZ(i, q.getX(i) * width(ZC) * 0.9, (y1 + y0) / 2 + 0.004 + (q.getY(i) * (y1 - y0)) / 2 * 0.86, z); m.setXYZ(i, -m.getX(i), -m.getY(i), -m.getZ(i)); } for (let i = 0; i < I.length; i += 3) { const a = I[i]; I[i] = I[i + 1]; I[i + 1] = a; } B.add(g, (x, y, z) => out.set(0x1c0f13).lerp(V(0x020102), smooth(0.33, 0.26, z)).clone(), {}); } // the dark way down, hollow
  B.add(ball(1, 24, 14), (x, y, z) => out.set(0x55323c).multiplyScalar(0.7 + 0.4 * noise(x * 60, y * 60, z * 60)).clone(), { m: xf({ p: [0, -0.052, 0.385], s: [0.05, 0.014, 0.072] }), jt: dn });
  // lips: thick and soft, the upper one with the white band that shows when it feeds
  const lipLine = (sg) => { const L = []; for (let i = -14; i <= 14; i++) { const s = Math.abs(i / 14), z = lerp(0.4955, ZC - 0.004, s ** 1.7), w = width(z); L.push([Math.sign(i) * w * (s ? 1 : 0), mouthY(z) + sg * 0.0016, z + (s ? 0 : 0.0025)]); } return L; };
  const soft = (r) => (t) => r * (0.3 + 0.7 * Math.sin(Math.PI * t) ** 0.5); B.add(tube(lipLine(1), 1, 1, { seg: fine(12, 8, 5), rings: fine(110, 60, 22), bulge: soft(0.0062) }), (x, y, z) => out.copy(W).lerp(G, 0.45 + 0.55 * smooth(0.45, 0.39, z)).multiplyScalar(0.72 + 0.3 * noise(x * 80, y * 80, z * 80)).clone(), { jt: up }); B.add(tube(lipLine(-1), 1, 1, { seg: fine(12, 8, 5), rings: fine(110, 60, 22), bulge: soft(0.0068) }), (x, y, z) => out.copy(G).lerp(K, 0.45).multiplyScalar(0.8 + 0.3 * noise(x * 80, y * 80, z * 80)).clone(), { jt: dn });
  // very many, very small teeth
  if (near) for (const sg of [1, -1]) for (let r = 0; r < 2; r++) for (let i = 0; i < fine(30, 16, 0); i++) { const s = (i + 0.5 * r) / 30, z = lerp(0.4925 - r * 0.004, 0.37, s ** 1.5), w = width(z) * 0.93; B.pair(cone(0.00085, 0.0032, 4), 0xe8e2d0, { part: -100, m: aim([w, mouthY(z) + sg * 0.001, z - 0.003], [-0.35, -sg, -0.5], [1, 0, 0]), jt: sg > 0 ? up : dn }); }
  // five gill covers on each side, one behind the other. They flutter when the water leaves
  for (let i = 0; i < 5; i++) { const z1 = (t) => slit(t, i) - 0.0015, z0 = (t) => z1(t) + 0.0175, A = (t) => lerp(0.62, -0.86, t), p = [], idx = [], ns = fine(9, 6, 3), nt = fine(26, 14, 6);
    for (let k = 0; k <= nt; k++) for (let j = 0; j <= ns; j++) { const t = k / nt, s = j / ns, hang = 0.0042 * s ** 2 * Math.sin(Math.PI * clamp(0.04 + t * 0.92)) ** 0.5; p.push(...skinAt(lerp(z0(t), z1(t), s), A(t), 0.0007 + hang)); } for (let k = 0; k < nt; k++) for (let j = 0; j < ns; j++) { const e = k * (ns + 1) + j, u = e + ns + 1; idx.push(e, e + 1, u, e + 1, u + 1, u); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('ray', new T.Float32BufferAttribute(new Float32Array(p.length / 3), 1)); g.setIndex(idx); g.computeVertexNormals(); const Nn = g.attributes.normal; if (Nn.getX(Math.floor(Nn.count / 2)) < 0) { for (let k = 0; k < idx.length; k += 3) [idx[k + 1], idx[k + 2]] = [idx[k + 2], idx[k + 1]]; g.setIndex(idx); g.computeVertexNormals(); }
    const zm = GZ[i] + 0.012; B.pair(g, (x, y, z, nx, ny) => { const c = paint(x, y, z, nx, ny).clone(), d = Math.abs(z - z1(clamp((0.05 - y) / 0.13))); return c.lerp(dark, 0.5 * smooth(0.004, 0.0, d)); }, { jt: [[0.06, 0, zm], GILL, [0, 0, 0], (x, y, z) => 1 + clamp((zm - z) / 0.022)] });
    const line = []; for (let k = 0; k <= 10; k++) line.push(skinAt(slit(k / 10, i) - 0.003, A(k / 10), 0.0002)); B.pair(tube(line, 1, 1, { seg: 5, rings: fine(20, 12, 5), bulge: (t) => 0.0004 + 0.0026 * Math.sin(Math.PI * t) ** 0.6 }), 0x0c0808); }
  // small eyes above the mouth, and the nostrils
  { const z = 0.418, an = 0.36, p = skinAt(z, an, 0.0002); eyeball(B, p, [0.93, 0.2, 0.24], 0.0085, { iris: 0x4a4034, pupil: 0x030303, rim: K.clone().multiplyScalar(0.55), open: 0.66, jt: up }); } B.pair(ball(0.003, 8, 6), 0x0a0707, { m: xf({ p: skinAt(0.478, 0.42, -0.0004), s: [1, 0.55, 1.5], r: [0, 0.5, 0] }), jt: up });
  // fins: dark above, pale below, each with a thin pale edge behind
  const finC = (pale) => (x, y, z, nx, ny) => { out.copy(K).multiplyScalar(0.8 + 0.25 * noise(x * 50, y * 50, z * 50)); if (pale && ny < 0) out.lerp(W, 0.85 * smooth(0, -0.3, ny)); return out.clone(); };
  { const p = skinAt(0.158, -0.62, -0.012), L = 0.182; B.pair(flap(foil([[0.034, -0.012], [0.028, L * 0.3], [0.004, L * 0.72], [-0.026, L]], [[-0.036, -0.012], [-0.022, L * 0.25], [-0.03, L * 0.66], [-0.037, L * 0.985]], { bend: -0.7 }), 0.6), finC(true), { m: aim(p, [0.84, -0.4, -0.36], [0.42, 1, 0.1]) }); }
  { const y = top(0.03) - 0.006; B.add(foil([[0.075, y], [0.045, y + 0.018], [0.012, y + 0.036], [-0.018, y + 0.043]], [[-0.03, y - 0.004], [-0.018, y + 0.014], [-0.022, y + 0.03], [-0.028, y + 0.0425]]), finC()); } { const y = top(-0.12) - 0.003; B.add(foil([[-0.1, y], [-0.118, y + 0.012], [-0.14, y + 0.019]], [[-0.142, y - 0.003], [-0.139, y + 0.007], [-0.147, y + 0.0185]]), finC()); }
  B.pair(foil([[0.026, -0.008], [0.004, 0.03], [-0.022, 0.052]], [[-0.026, -0.008], [-0.026, 0.02], [-0.032, 0.05]]), finC(true), { m: aim([0.028, -0.034, -0.045], [0.62, -0.68, -0.35], [0.7, 0.6, 0]) }); { const y = low(-0.155) + 0.002; B.add(foil([[-0.135, y], [-0.15, y - 0.009], [-0.168, y - 0.014]], [[-0.17, y + 0.002], [-0.168, y - 0.005], [-0.174, y - 0.0135]]), finC()); }
  // the tail: a very long upper lobe with a notch near its tip, and a clear lower lobe
  B.add(foil([[-0.19, 0.012], [-0.27, 0.058], [-0.365, 0.112], [-0.45, 0.152], [-0.499, 0.166]], [[-0.25, -0.008], [-0.325, 0.008], [-0.405, 0.05], [-0.468, 0.098], [-0.502, 0.161]], { thick: 0.09 }), finC()); B.add(foil([[-0.205, 0.0], [-0.24, -0.03], [-0.278, -0.056], [-0.306, -0.066]], [[-0.262, 0.016], [-0.278, -0.008], [-0.297, -0.036], [-0.309, -0.064]], { thick: 0.09 }), finC());
  return B.done({ mode: 1, amp: 0.1, freq: 0, k: 6, skin: 2, legs: true, sss: 0.2 });
}

/* ---------- its food: a cloud of plankton and krill, which streams around the body and into the open mouth ---------- */
class Plankton {
  constructor(root, n, R) {
    this.n = n; this.R = R; this.p = new Float32Array(n * 3); this.v = new Float32Array(n * 3); this.s = new Float32Array(n * 2); for (let i = 0; i < n; i++) { this.s[i * 2] = Math.random() < 0.12 ? rnd(0.02, 0.034) : rnd(0.006, 0.015); this.s[i * 2 + 1] = Math.random(); this.p[i * 3] = 1e6; }
    const g = new T.BufferGeometry(); this.at = new T.BufferAttribute(this.p, 3); this.at.setUsage(T.DynamicDrawUsage); g.setAttribute('position', this.at); g.setAttribute('kind', new T.BufferAttribute(this.s, 2)); const S = Plankton.world || {};
    this.m = new T.Points(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uHdr: U.hdr, uT: U.time, uPx: U.px, uAmb: S.uAmb || { value: 0.3 }, uLamp: S.uLamp || { value: 0 }, uLo: S.uLo || { value: new V3() }, uDir: S.uDir || { value: new V3(0, 0, -1) } },
      vertexShader: `attribute vec2 kind; uniform float uPx, uAmb, uLamp, uT; uniform vec3 uLo, uDir; varying float vA, vS, vP; varying vec3 vC; void main(){ vec4 w = modelMatrix * vec4(position, 1.), m = viewMatrix * w; vec3 k = w.xyz - uLo; float kl = max(length(k), .3), l = smoothstep(.55, .93, dot(k / kl, uDir)) * uLamp; l = min(l * 9. / (1. + kl * .22 + kl * kl * .012), 2.2); float px = kind.x * uPx / max(-m.z, .3); vP = clamp(px, 1.3, 26.); vA = min(1., px / 1.3) * (.35 + .65 * step(.2, l + uAmb)); vS = kind.y * 40.; bool big = kind.x > .017; vC = (big ? vec3(1., .52, .36) : vec3(.92, .86, .72)) * (uAmb * 1.1 + l); gl_PointSize = vP; gl_Position = projectionMatrix * m; }`,
      fragmentShader: `${FILM} uniform float uT; varying float vA, vS, vP; varying vec3 vC; void main(){ vec2 p = (gl_PointCoord - .5) * 2.; float t = vS + uT * .5, c = cos(t), s = sin(t); p = mat2(c, s, -s, c) * p; float r = length(p * vec2(1., 2.7) + vec2(0., .45 * (p.x * p.x))); if (vP > 7.) r += .22 * sin(p.x * 22. + uT * 9.) * step(p.y, 0.); float k = smoothstep(1., .55, r); if (k * vA < .02) discard; gl_FragColor = vec4(shine(vC), k * vA); }` })); // little shrimps, curved, with beating legs under them
    this.m.frustumCulled = false; this.m.renderOrder = 4; root.add(this.m); this.root = root;
  }
  free() { this.root.remove(this.m); this.m.geometry.dispose(); this.m.material.dispose(); }
  // c: the middle of the cloud, seen from the group. m: the mouth, f: where it points, g: how wide it is open, s: how long the shark is
  update(D, t, k, s, g, drift) {
    const { p, v, n: N, R } = this, f = k.f, mx = k.p.x - this.root.position.x + f.x * s * 0.46, my = k.p.y - this.root.position.y + f.y * s * 0.46 - 0.02 * s, mz = k.p.z - this.root.position.z + f.z * s * 0.46, wide = 0.085 * s, go = k.v;
    for (let i = 0, j = 0; i < N; i++, j += 3) {
      let dx = p[j] - mx, dy = p[j + 1] - my, dz = p[j + 2] - mz, l = Math.hypot(dx, dy, dz), al = dx * f.x + dy * f.y + dz * f.z; const id = this.s[i * 2 + 1];
      if (l > R + 1 || al < -s * 1.1) { const u = Math.random() * TAU, h = Math.random() * 2 - 1, r = p[j] > 1e5 ? R * Math.cbrt(Math.random()) : R * rnd(0.75, 1), w = Math.sqrt(1 - h * h); dx = Math.cos(u) * w * r + f.x * R * 0.25; dy = h * r * 0.6; dz = Math.sin(u) * w * r + f.z * R * 0.25; if (dx * f.x + dz * f.z < 0 && p[j] < 1e5) { dx -= 2 * (dx * f.x + dz * f.z) * f.x; dz -= 2 * (dx * f.x + dz * f.z) * f.z; } p[j] = mx + dx; p[j + 1] = my + dy; p[j + 2] = mz + dz; v[j] = v[j + 1] = v[j + 2] = 0; continue; }
      const sx = dx - f.x * al, sy = dy - f.y * al, sz = dz - f.z * al, r = Math.hypot(sx, sy, sz) || 1e-4; let ax = 0.05 * Math.sin(t * 0.7 + id * 60), ay = 0.05 * Math.sin(t * 0.9 + id * 90) + 0.02, az = 0.05 * Math.cos(t * 0.6 + id * 75);
      if (g > 0.25 && al > -0.03 * s && al < 0.36 * s && r < wide * (1.25 + al / s)) { const w = g * smooth(0.36 * s, 0, al); ax += (-sx / r) * 0.6 * w * Math.min(1, r / wide) - f.x * 0.9 * w; ay += (-sy / r) * 0.6 * w - f.y * 0.9 * w; az += (-sz / r) * 0.6 * w - f.z * 0.9 * w; if (al < 0.02 * s && r < wide * 0.95) { p[j] = 5e5; continue; } } // into the mouth
      else if (al < 0.02 * s && al > -0.95 * s) { const bw = s * 0.1 * Math.sin(Math.PI * clamp((al + 0.98 * s) / (1.02 * s))) ** 0.6 + 0.04; if (r < bw * 1.7) { const w = clamp((bw * 1.7 - r) / bw); ax += (sx / r) * w * 1.5 + f.x * go * 0.7 * w; ay += (sy / r) * w * 1.5; az += (sz / r) * w * 1.5 + f.z * go * 0.7 * w; if (r < bw) { const e = (bw - r) / r; p[j] += sx * e; p[j + 1] += sy * e; p[j + 2] += sz * e; } } } // around the body, and along with it
      const e = 1 - Math.exp(-D * 4); v[j] += (ax - v[j]) * e; v[j + 1] += (ay - v[j + 1]) * e; v[j + 2] += (az - v[j + 2]) * e; p[j] += (v[j] + drift.x) * D; p[j + 1] += v[j + 1] * D; p[j + 2] += (v[j + 2] + drift.z) * D;
    }
    this.at.needsUpdate = true;
  }
}
export const plankton = (U0) => { Plankton.world = U0; }, planktonSample = (root) => new Plankton(root, 4, 1).m; // the sample gets its surface compiled behind the loading screen

/* ---------- how it lives ---------- */
// Slow sweeps of the tail, wide turns, and every now and then a long mouthful. It takes no notice of a diver, and only bends its way around someone who is in front of it.
export class Graze {
  constructor(pod) {
    this.pod = pod; const h = pod.home, k = pod.kids[0], R = (this.R = pod.R), an = Math.random() * TAU; k.free = true; k.s = 1; this.c = new V3(h.x, h.y, h.z); Object.assign(k, { at: new V3(h.x + Math.cos(an) * R * 0.5, h.y, h.z + Math.sin(an) * R * 0.5), yaw: rnd(0, TAU), pitch: 0, om: 0, v: 0.42, q: new T.Quaternion(), sw: rnd(0, 6), amp: 0.8, mouth: 0.1, T: rnd(3, 9), mode: 'feed', want: new V3(), gill: 0, push: new V3() }); this.pick(k); this.n = 0; this.food = new Plankton(pod.root, lite ? 170 : 460, 6.5);
  }
  free() { this.food.free(); }
  pick(k) { const an = Math.atan2(k.at.x - this.c.x, k.at.z - this.c.z) + rnd(0.9, 2) * (this.dir ||= Math.random() < 0.5 ? 1 : -1), r = this.R * rnd(0.45, 0.95); if (Math.random() < 0.12) this.dir *= -1; k.want.set(this.c.x + Math.sin(an) * r, this.c.y + rnd(-1.8, 1.8), this.c.z + Math.cos(an) * r); }
  update(dt, t, you) {
    const pod = this.pod, D = Math.min(dt, 0.1), k = pod.kids[0], s = pod.size, far = pod.dist > 60; if ((k.T -= D) < 0) { if (k.mode === 'feed') { k.mode = 'gulp'; k.T = 3.4; } else if (k.mode === 'gulp') { k.mode = 'cruise'; k.T = rnd(5, 13); } else { k.mode = 'feed'; k.T = rnd(12, 24); } }
    a.subVectors(k.want, k.at); if (Math.hypot(a.x, a.z) < s * 0.7) { this.pick(k); a.subVectors(k.want, k.at); }
    // rock ahead, or a diver: it leans away early
    if (!(this.n-- > 0)) { this.n = 6; k.push.set(0, 0, 0); for (const e of [0.4, 1.1]) { n.copy(k.at).addScaledVector(k.f, s * e); const d = slope(n.x, n.y, n.z, b, 1), need = 2.4 + s * 0.35; if (d < need) k.push.addScaledVector(b.normalize(), (need - d) / need); } b.subVectors(k.at, you); const l = b.length(); if (l < s * 1.15) k.push.addScaledVector(b.normalize(), 0.8 * (1 - l / (s * 1.15))); }
    a.normalize().addScaledVector(k.push, 1.7); const face = Math.atan2(a.x, a.z), wT = clamp(turnTo(face - k.yaw) * 0.32, -0.15, 0.15); k.om += (wT - k.om) * (1 - Math.exp(-D * 0.55)); k.yaw += k.om * D;
    const pT = clamp(Math.atan2(a.y, Math.hypot(a.x, a.z)) * 0.5, -0.2, 0.2); k.pitch += (pT - k.pitch) * (1 - Math.exp(-D * 0.35)); const vT = k.mode === 'feed' ? 0.46 : k.mode === 'gulp' ? 0.3 : 0.56, beat = 0.17 * (0.7 + 0.6 * (vT / 0.5)); k.sw = (k.sw + D * TAU * beat) % 6283.18;
    k.v += clamp(vT - k.v, -0.09 * D, 0.06 * D); const go = k.v * (1 + 0.07 * Math.sin(k.sw * 2)); // each sweep of the tail pushes a little
    k.f.set(Math.sin(k.yaw) * Math.cos(k.pitch), Math.sin(k.pitch), Math.cos(k.yaw) * Math.cos(k.pitch)); current(k.at, t, b); k.at.addScaledVector(k.f, go * D); k.at.x += b.x * 0.1 * D; k.at.z += b.z * 0.1 * D;
    const mT = k.mode === 'feed' ? 0.93 + 0.07 * Math.sin(t * 0.8) : k.mode === 'gulp' ? 0.02 : 0.12 + 0.05 * Math.sin(t * 0.5); k.mouth += (mT - k.mouth) * (1 - Math.exp(-D * (k.mode === 'gulp' ? 1.5 : 0.75))); k.amp += ((k.mode === 'gulp' ? 0.7 : 1) - k.amp) * (1 - Math.exp(-D * 0.6)); k.gill += ((k.mode === 'gulp' && k.T < 2.8 ? 1 : k.mode === 'feed' ? 0.35 : 0.1) - k.gill) * (1 - Math.exp(-D * 1.6));
    M.lookAt(k.f, O, UP); k.q.setFromRotationMatrix(M).multiply(q.setFromAxisAngle(b.set(0, 0, 1), -k.om * 1.3)); const LG = pod.lg.array; LG[0] = k.gill; LG[1] = 0; LG[2] = k.mouth; LG[3] = 0; pod.lg.needsUpdate = true; pod.pose(k, k.at, k.q, s, [k.sw, k.amp, clamp(k.om * 3.2, -0.5, 0.5), -k.pitch * 0.2]);
    if (!far) { k.p.copy(k.at); this.food.update(D, t, k, s, k.mouth, current(k.at, t, b)); }
  }
}
