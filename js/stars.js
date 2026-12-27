// Brittle stars: a small disc and five long arms made of many joints. They do not creep on tube feet like other starfish: they row.
// One arm points the way, the two beside it push together against the ground, and the last two are dragged along. To turn, another arm takes the lead and the disc does not turn at all.
import { T, detail, Build, col, lerp, clamp, smooth, TAU, noise, xf, sheet, tube, ball, cone, lite } from './geo.js';
import { V, fine } from './fish.js';
import { ground, plainY } from './terrain.js';
import { Swarm } from './hadal.js';
import { Life } from './life.js';

const V3 = T.Vector3, a = new V3(), b = new V3(), c = new V3(), n = new V3(), q = new T.Quaternion(), M = new T.Matrix4(), X = new V3(), Z = new V3(), UP = new V3(0, 1, 0), F = {}, rnd = (p, r) => p + (r - p) * Math.random();
const R0 = 0.036, Y0 = 0.017, ARM = 0.455, FIFTH = TAU / 5; // where an arm starts, how high, and how long it is. From tip to tip a star is 1 wide

/* ---------- the numbers of all arms, in one small picture that the shader reads ---------- */
const ROWS = 256, sheetA = new Float32Array(ROWS * 11 * 4), pic = new T.DataTexture(sheetA, 11, ROWS, T.RGBAFormat, T.FloatType), spare = Array.from({ length: ROWS - 1 }, (_, i) => ROWS - 2 - i); pic.needsUpdate = true;
{ const A = [[0.1, 0.5, -1.6, 2.2], [-0.16, -0.7, 1.7, 1.4], [0.12, 0.9, -0.6, -2.6], [-0.05, -0.5, -1.3, 2.4], [0.2, -0.8, 1.9, -1.2]]; A.forEach((r, i) => { sheetA.set(r, ((ROWS - 1) * 11 + i * 2) * 4); sheetA.set([-0.1, 0.3, 0, i === 1 ? 0.9 : 0], ((ROWS - 1) * 11 + i * 2 + 1) * 4); }); sheetA.set([1, 1, 1, 1], ((ROWS - 1) * 11 + 10) * 4); } // the last row: one that sits still, for its picture

/* ---------- the shape ---------- */
// plates: how many joints an arm shows. spine: how long the spines are, stand: how far they stand out. thick: half the width of an arm at the disc
export function brittle(o = {}) {
  const { skin = 0xb79a86, pale = 0xe6d6c4, dark = 0x6a4a3c, thick = 0.0118, plates = 30, spine = 0.013, stand = 0.34, rows = 3, band = 5, disc = 0.052, lobes = 0.1, grain = 0, tips = null } = o, B = new Build(); B.legged = true; const S = V(skin), P = V(pale), D = V(dark), Tp = V(tips ?? pale), near = detail.q === 1;
  // the disc: five soft corners, a rosette of plates on top, and a pair of broad plates where every arm begins
  const petal = (x, z) => { const an = Math.atan2(x, z), r = Math.hypot(x, z) / disc, k = Math.round(an / FIFTH), d = an - k * FIFTH; return [r, Math.abs(d), k]; };
  const top = (s, t) => { const an = s * TAU, d = Math.abs(((an / FIFTH + 100.5) % 1) - 0.5) * FIFTH, R = disc * (1 - lobes * Math.cos(d * 5) * 0.6 + lobes * 0.3), r = Math.sin(Math.min(1, t / 0.7) * Math.PI / 2), low = t > 0.7 ? (t - 0.7) / 0.3 : 0, y = 0.012 + 0.017 * (1 - r ** 2.6) ** 0.55, w = R * (low ? 1 - 0.55 * low ** 2 : r); return [Math.sin(an) * w, low ? 0.012 - 0.008 * Math.sin(low * Math.PI / 2) : y + (near ? 0.0008 * noise(Math.sin(an) * w * 260, Math.cos(an) * w * 260) : 0), Math.cos(an) * w]; };
  B.add(sheet(top, fine(60, 36, 15), fine(26, 16, 6), [0, 0.008, 0]), (x, y, z) => { const [r, d] = petal(x, z), shieldP = Math.exp(-(((r - 0.72) / 0.2) ** 2)) * smooth(0.36, 0.2, d) * smooth(0.02, 0.07, d), rose = 0.5 + 0.5 * Math.cos(d * 10 + r * 9), C = S.clone().lerp(P, 0.55 * shieldP + 0.3 * smooth(0.4, 0.1, r) * rose); C.lerp(D, 0.5 * smooth(0.05, 0.0, Math.abs(r - 0.4 - 0.05 * Math.cos(d * 10))) + 0.3 * smooth(0.03, 0, d) * smooth(0.4, 0.8, r) + 0.18 * noise(x * 90, z * 90)); if (grain) C.multiplyScalar(0.84 + grain * noise(x * 420, z * 420)); return C.multiplyScalar(0.8 + 0.24 * noise(x * 160 + 4, z * 160)); });
  if (near) for (let i = 0; i < 5; i++) for (const s of [-1, 1]) { const an = i * FIFTH + s * 0.2, r = disc * 0.74; B.add(ball(1, 10, 7), P.clone().lerp(S, 0.45), { m: xf({ p: [Math.sin(an) * r, 0.0215, Math.cos(an) * r], r: [0.45, an, 0], s: [disc * 0.15, 0.0042, disc * 0.24] }) }); }
  // an arm: a row of plates like the bones of a tail, each a little smaller than the one before, with spines on both sides
  const w = (l) => thick * (1 - l) ** 0.62 * (0.35 + 0.65 * smooth(1.02, 0.4, l)) + 0.0011, bulge = (l) => { const u = (l * plates) % 1; return near ? 0.88 + 0.16 * Math.sin(Math.PI * u ** 0.8) : 1; }, rings = fine(plates * 2 + 2, plates + 2, 12), seg = fine(9, 7, 4);
  const limb = (s, t) => { const l = t, r = w(l) * bulge(l), an = s * TAU, C = Math.cos(an), Sn = Math.sin(an); return [C * r * 1.08, Sn * r * (Sn > 0 ? 0.86 : 0.66), l * ARM]; };
  const paint = (x, y, z) => { const l = clamp(z / ARM), u = l * plates, f = u % 1, k = Math.floor(u), C = S.clone().lerp(P, 0.22 + 0.3 * smooth(0.35, 0.9, f)); if (band) C.lerp(D, 0.62 * smooth(0.45, 0.1, Math.abs(((k + 0.5) / band % 1) - 0.5) * 2 - 0.25)); C.lerp(D, 0.55 * smooth(0.14, 0, Math.min(f, 1 - f))).multiplyScalar(0.84 + 0.22 * noise(x * 210, y * 210, z * 120)); return y < -0.002 ? C.lerp(P, 0.45) : C; };
  const g = sheet(limb, seg, rings, [0, 0, ARM / 2]), thorns = [];
  if (near && detail.fin > 0) for (let i = 1; i < plates - 2; i += detail.fin > 1 && !lite ? 1 : 2) { const l = (i + 0.72) / plates, r = w(l), L = spine * (0.55 + 0.6 * Math.sin(Math.PI * clamp(0.15 + l * 0.75))); for (const s of [-1, 1]) for (let k = 0; k < rows; k++) { const h = rows > 1 ? lerp(-0.45, 0.75, k / (rows - 1)) : 0.1, e = stand * (0.8 + 0.4 * Math.abs(noise(i * 3.1, k * 5.3, s))), d = new V3(s * Math.cos(h) * e, Math.sin(h) * e + 0.03, 1 - e * 0.75).normalize(); thorns.push(new T.Matrix4().compose(new V3(s * r * 1.02 * Math.cos(h), r * 0.8 * Math.sin(h), l * ARM), new T.Quaternion().setFromUnitVectors(UP, d), new V3(1, L * (1 + 0.25 * noise(i, k, s)), 1))); } }
  const thorn = new T.ConeGeometry(spine * 0.085 + 0.0005, 1, 3, 1, true).translate(0, 0.5, 0);
  for (let i = 0; i < 5; i++) { const jt = [[R0, ARM, Y0], i, [0, 0, 0], 1]; B.add(g, paint, { jt }); for (const m of thorns) B.add(thorn, (x, y, z, nx, ny) => Tp.clone().lerp(S, 0.4).multiplyScalar(0.92), { m, jt }); }
  return B.done({ mode: 0, skin: 4, legs: true, arms: pic, sss: 0.35 });
}

/* ---------- how it moves ---------- */
// where a point at l (0 to 1) along an arm is, seen from the star, with the same sums as in the shader
function reach(A, o, i, l, out) {
  const az = i * FIFTH; let yaw = az + A[o], up = A[o + 4]; out.set(Math.sin(az) * R0, Y0, Math.cos(az) * R0); const N = 12, st = (l * ARM) / N;
  for (let j = 0; j < N; j++) { const e = ((j + 0.5) / N) * l, d = 1 - e, f = l / N, y = (A[o + 1] * d * d + A[o + 2] * 2 * e * d + A[o + 3] * e * e) * f, p = (A[o + 5] * d * d + A[o + 6] * 2 * e * d + A[o + 7] * e * e) * f; yaw += y / 2; up += p / 2; out.x += Math.sin(yaw) * Math.cos(up) * st; out.y += Math.sin(up) * st; out.z += Math.cos(yaw) * Math.cos(up) * st; yaw += y / 2; up += p / 2; }
  return out;
}
const turnTo = (d) => Math.atan2(Math.sin(d), Math.cos(d));
const GRIP = 0.66, DRAG = 0.82; // which part of a pushing arm holds the ground, and which part of a dragged arm trails over it

// sp.star: { on: 'reef' or 'plain', R how far it goes, sizes [smallest, biggest], tints, still: how many just sit }
export class Crawl {
  constructor(pod) {
    this.pod = pod; const C = (this.c = pod.sp.star), h = pod.home; this.look = Math.floor(Math.random() * 5); let i = 0;
    for (const k of pod.kids) {
      k.free = true; k.row = spare.length ? spare.pop() : ROWS - 1; k.s = lerp(C.sizes[0], C.sizes[1], ((k.ph * 0.159 + 0.37 * i) % 1 + 1) % 1); const tint = V(C.tints[(i * 7 + Math.floor(k.ph * 5)) % C.tints.length]); i++;
      Object.assign(k, { A: new Float32Array(40), G: new Float32Array(40), hold: [null, null, null, null, null], n: new V3(0, 1, 0), q: new T.Quaternion(), yaw: Math.random() * TAU, lead: Math.floor(Math.random() * 5), back: false, u: Math.random(), mode: 'rest', T: rnd(0, 14), life: Math.random() * 90, act: 0, want: new V3(), v: 0, calm: 0, quick: 0, hide: 0, lazy: Math.random() < C.still, feel: -1, lift: 0, slot: null, e: new Float32Array(10) });
      sheetA.set([tint.r, tint.g, tint.b, 1], (k.row * 11 + 10) * 4);
      if (h.perches) { const P = h.perches[Math.floor(k.i * 1.7 + Math.random() * 2) % h.perches.length]; k.wp = P; const t = Math.random() * TAU, r = P.r * 0.6 * Math.sqrt(Math.random()); a.set(Math.cos(t), 0, Math.sin(t)).addScaledVector(P.n, -a.dot(P.n)); k.p.copy(P.p).addScaledVector(a, r); k.n.copy(P.n); k.R = P.r * 0.7; k.c = P.p; }
      else { const t = k.a, r = (pod.sp.spread || 2) * k.r; k.p.set(h.x + Math.cos(t) * r, h.y, h.z + Math.sin(t) * r); k.c = new V3(h.x, h.y, h.z); k.R = C.R; this.lay(k, true); }
      k.want.copy(k.p); this.rest(k, 1); k.A.set(k.G);
    }
    this.up();
  }
  free() { for (const k of this.pod.kids) if (k.row < ROWS - 1) spare.push(k.row); }
  high(x, z) { return this.c.on === 'plain' ? plainY(x, z) : ground(x, z); }
  // the ground as it is drawn, right under a place. Before that piece of ground is built, the height from our sums has to do
  under(x, y, z) { const f = this.pod.dist < 40 && Life.bed?.floor(x, z, y + 0.4, F); return f ? f.y : this.high(x, z); }
  lay(k, first) {
    if (k.wp) { const d = a.subVectors(k.p, k.wp.p).dot(k.wp.n); k.p.addScaledVector(k.wp.n, -d); return; }
    const e = 0.05, { x, y, z } = k.p, h = this.under(x, y, z); n.set(this.under(x - e, h, z) - this.under(x + e, h, z), 2 * e, this.under(x, h, z - e) - this.under(x, h, z + e)).normalize(); k.p.y = h; if (first) k.n.copy(n); else k.n.lerp(n, 0.12).normalize();
  }
  // resting arms lie in slow bends. Each one follows its own time, and only stirs now and then
  rest(k, hard) {
    const G = k.G, t = k.life; for (let i = 0; i < 5; i++) { const o = i * 8, f = i * 2.4 + k.ph, tuck = k.hide * smooth(0.2, 0.8, Math.abs(turnTo(k.yaw + i * FIFTH - (k.out || 0))) / 3); G[o] = 0.3 * Math.sin(t * 0.21 + f * 3.1); G[o + 1] = 1.5 * Math.sin(t * 0.17 + f * 1.9) + tuck * 1.5; G[o + 2] = 3.2 * Math.sin(t * 0.13 + f * 4.3) + tuck * 3.4; G[o + 3] = 5.2 * Math.sin(t * 0.11 + f * 2.7) + tuck * 5; this.flat(k, i, 0); if (k.feel === i) { G[o + 5] += 0.5 * k.lift; G[o + 6] += 1.5 * k.lift; G[o + 7] += (0.9 + 1.3 * Math.sin(t * 0.9)) * k.lift; G[o + 2] += 0.9 * Math.sin(t * 0.55) * k.lift; G[o + 3] += 1.4 * Math.sin(t * 0.72 + 1) * k.lift; } } return hard;
  }
  // flat on the ground, following its bumps. e holds how much higher the ground is under the middle and under the tip of each arm
  flat(k, i, lift) { const o = i * 8, e1 = k.e[i * 2], e2 = k.e[i * 2 + 1], d = 0.052085 * ARM; k.G[o + 4] = -0.105 + 0.34 * lift + clamp((e1 * 0.16667 - e2 * 0.03125) / d, -0.6, 0.6); k.G[o + 5] = 0.315 - 1.1 * lift; k.G[o + 6] = clamp((0.5 * e2 - e1) / d, -2.6, 2.6) - 0.5 * lift; k.G[o + 7] = 0.5 * lift; }
  probe(k, i, s) { if (k.wp) return; for (const [j, l] of [0.5, 1].entries()) { reach(k.A, i * 8, i, l, a); a.y = 0; a.multiplyScalar(s).applyQuaternion(k.q).add(k.p); k.e[i * 2 + j] = clamp((this.under(a.x, a.y, a.z) - a.y) * k.n.y / s, -0.09, 0.09); } }
  // bends an arm in one even curve so that the point at l lies at p (seen from the star). side: which way the curve goes
  bend(k, i, p, l, side) { const az = i * FIFTH, dx = p.x - Math.sin(az) * R0, dz = p.z - Math.cos(az) * R0, d = Math.hypot(dx, dz), w = clamp(1 - d / (l * ARM * 0.995), 0, 0.72), h = Math.sqrt(10 - Math.sqrt(100 - 120 * w)), o = i * 8, K = (2 * h * side) / l; k.G[o] = clamp(turnTo(Math.atan2(dx, dz) - az) - h * side, -1.5, 1.5); k.G[o + 1] = k.G[o + 2] = k.G[o + 3] = K; }
  local(k, p, s, out) { return out.subVectors(p, k.p).applyQuaternion(q.copy(k.q).invert()).divideScalar(s); }
  world(k, p, s) { return p.multiplyScalar(s).applyQuaternion(k.q).add(k.p); }
  // which arm goes first. Sometimes the star goes the other way round, with one arm trailing and the two in front pushing
  steer(k, first) { const z = Math.atan2(a.subVectors(k.want, k.p).dot(X), a.dot(Z)); let best = 0, bd = 9; for (let i = 0; i < 5; i++) for (const back of [false, true]) { const d = Math.abs(turnTo(i * FIFTH + (back ? Math.PI : 0) - z)) + (back ? 0.22 : 0) - (!first && i === k.lead && back === k.back ? 0.3 : 0); if (d < bd) { bd = d; best = i; k.back2 = back; } } if (best !== k.lead || k.back2 !== k.back) { k.lead = best; k.back = k.back2; k.hold.fill(null); } }
  update(dt, t, you) {
    const pod = this.pod, C = this.c, D = Math.min(dt, 0.1), LG = pod.lg.array, far = pod.dist > 20; if (!(this.look-- > 0)) this.look = 4;
    for (const k of pod.kids) {
      const s = pod.size * k.s; k.T -= D; k.calm = Math.max(0, k.calm - D); k.quick = Math.max(0, k.quick - D);
      M.lookAt(b.set(Math.sin(k.yaw), 0, Math.cos(k.yaw)).addScaledVector(k.n, -b.dot(k.n)).normalize(), a.set(0, 0, 0), k.n); k.q.setFromRotationMatrix(M); X.set(1, 0, 0).applyQuaternion(k.q); Z.set(0, 0, 1).applyQuaternion(k.q);
      // somebody comes close: it hurries away, or under the coral when there is one
      if ((k.i + this.look) % 3 === 0 && !far && !k.calm) for (const e of Swarm.danger) { const l = k.p.distanceTo(e.p); if (l < e.r + 0.5 + s + Math.min(1.2, (e.sp || 0) * 0.5) && !(k.hide && k.mode !== 'row')) { k.calm = rnd(2.5, 5); k.quick = rnd(3, 6); if (!this.shelter(k, s)) k.want.copy(k.p).addScaledVector(a.subVectors(k.p, e.p).setY(0).normalize(), 0.5 + 2 * s); k.mode = 'row'; k.T = 7; this.steer(k, true); } }
      if (k.T < 0) { const r = Math.random(); k.feel = -1;
        if (k.mode === 'row' || k.lazy || r < 0.42) { k.mode = 'rest'; k.T = k.lazy ? rnd(20, 60) : rnd(7, 26); k.hold.fill(null); if (Math.random() < 0.55) k.feel = Math.floor(Math.random() * 5); }
        else { k.mode = 'row'; k.T = rnd(7, 18); k.hidden = false; if (!(C.on === 'reef' && !k.wp && Math.random() < 0.6 && this.shelter(k, s))) { const h = Math.random() * TAU, d = k.R * Math.sqrt(Math.random()); k.want.set(k.c.x + Math.cos(h) * d, k.c.y, k.c.z + Math.sin(h) * d); } this.steer(k, true); } }
      k.act += ((k.mode === 'row' ? 1 : k.feel >= 0 ? 0.9 : k.lazy ? 0.04 : 0.28 + 0.24 * Math.sin(t * 0.13 + k.ph * 7)) - k.act) * Math.min(1, D * 0.8); k.life += D * k.act * (k.quick ? 1.6 : 1); k.lift += ((k.mode === 'rest' && k.feel >= 0 ? 1 : 0) - k.lift) * Math.min(1, D * 0.7);
      k.hide += ((k.hidden && k.mode === 'rest' ? 1 : 0) - k.hide) * Math.min(1, D * 0.6); let rate = 1.6;
      if (k.mode === 'row' && !far) {
        rate = 7; const T1 = k.quick ? 1.15 : 2.1, u0 = k.u; k.u = (k.u + D / T1) % 1; const u = k.u, push = 0.56, new1 = u < u0, L = k.lead, dir = L * FIFTH + (k.back ? Math.PI : 0), row = k.back ? [(L + 2) % 5, (L + 3) % 5] : [(L + 4) % 5, (L + 1) % 5]; // the two that push: left and right of the way it goes
        if (new1) { this.steer(k); if (k.want.distanceTo(k.p) < 0.35 * s) { if (k.near) { k.hidden = true; k.near = null; } k.T = Math.min(k.T, 0); } else if (!k.near && Life.bed && !k.wp) { a.copy(X).multiplyScalar(Math.sin(dir)).addScaledVector(Z, Math.cos(dir)).multiplyScalar(0.4 * s).add(k.p); if (Life.bed.taken(a, 0.03)) { const h = Math.random() * TAU; k.want.set(k.p.x + Math.cos(h) * 0.6, k.p.y, k.p.z + Math.sin(h) * 0.6); this.steer(k, true); } } }
        const pw = u < push ? Math.sin((Math.PI * u) / push) : 0, v = (0.19 * s * pw) / (T1 * 0.356); k.p.addScaledVector(X, Math.sin(dir) * v * D).addScaledVector(Z, Math.cos(dir) * v * D); k.yaw += 0.05 * D * Math.sin(t * 0.3 + k.ph) * pw; this.lay(k);
        for (let i = 0; i < 5; i++) { const o = i * 8, w = row.indexOf(i), G = k.G;
          if (w >= 0) { const sd = w ? 1 : -1; // pushing: the outer half holds the ground while the disc is pulled past it, then the arm swings forward through the water
            if (u < push) { if (!k.hold[i] || new1) k.hold[i] = this.world(k, reach(k.A, o, i, GRIP, a).setY(0), s).clone(); this.bend(k, i, this.local(k, k.hold[i], s, b), GRIP, sd); G[o + 3] += sd * 1.2; this.flat(k, i, 0); rate = 14; }
            else { k.hold[i] = null; const e = (u - push) / (1 - push), up = Math.sin(Math.PI * e), front = dir + sd * lerp(k.back ? 1.35 : 1.75, k.back ? 0.3 : 0.55, smooth(0, 0.9, e)); G[o] = clamp(turnTo(front - i * FIFTH), -1.3, 1.3); G[o + 1] = sd * lerp(0.9, 0.2, e); G[o + 2] = sd * lerp(2.4, 1.0, e); G[o + 3] = sd * lerp(2.2, 1.4, e); this.flat(k, i, 0.75 * up); rate = 9; } }
          else if (i === L && !k.back) { const f = k.life; G[o] = 0.16 * Math.sin(f * 0.9 + k.ph); G[o + 1] = 0.45 * Math.sin(f * 1.1); G[o + 2] = 1.3 * Math.sin(f * 0.83 + 1); G[o + 3] = 1.9 * Math.sin(f * 1.31 + 2); this.flat(k, i, 0); G[o + 6] += 0.35; G[o + 7] += 0.6 + 0.6 * Math.sin(f * 1.7); } // the leader feels its way
          else { if (!k.hold[i]) k.hold[i] = this.world(k, reach(k.A, o, i, DRAG, a).setY(0), s).clone(); const p = this.local(k, k.hold[i], s, b), az = i * FIFTH, x0 = Math.sin(az) * R0, z0 = Math.cos(az) * R0; p.y = 0; let dx = p.x - x0, dz = p.z - z0, d = Math.hypot(dx, dz) || 1e-4, m = clamp(d, DRAG * ARM * 0.5, DRAG * ARM * 0.965), an = az + clamp(turnTo(Math.atan2(dx, dz) - az), -0.95, 0.95); p.x = x0 + Math.sin(an) * m; p.z = z0 + Math.cos(an) * m; k.hold[i].copy(this.world(k, c.copy(p), s)); this.bend(k, i, p, DRAG, i % 2 ? 1 : -1); G[o + 3] += 0.9 * Math.sin(k.life * 1.2 + i * 2); this.flat(k, i, 0); } } // dragged like a rope
      } else { if (this.look === k.i % 5) this.lay(k); if (!far || this.look === 0) this.rest(k); }
      if (!far) this.probe(k, (this.look + k.i) % 5, s); const e = 1 - Math.exp(-D * rate), A = k.A, G = k.G; if (!far) for (let i = 0; i < 40; i++) A[i] += (G[i] - A[i]) * e;
      const r = k.row * 44; if (!far) for (let i = 0; i < 5; i++) { for (let j = 0; j < 8; j++) sheetA[r + i * 8 + j] = A[i * 8 + j]; }
      LG[k.i * 4] = k.row; const sink = 0.012 * k.hide * s; pod.pose(k, a.copy(k.p).addScaledVector(k.n, -sink), k.q, s, [0, 0, 0, 0]); k.p.addScaledVector(k.n, sink); k.f.copy(Z);
    }
    pod.lg.needsUpdate = true; if (!far) this.up();
  }
  up() { pic.needsUpdate = true; }
  // the foot of a coral or a block of rock, half under it
  shelter(k, s) { if (this.c.on !== 'reef' || k.wp || !Life.bed) return false; const L = Life.bed.heads(k.p.x, k.p.z, 2.4); if (!L?.length) return false; let best = null, bd = 9; for (const o of L) { const d = Math.hypot(o.x - k.p.x, o.z - k.p.z) - o.r + 0.4 * Math.random(); if (o.r > 0.16 && d < bd) { bd = d; best = o; } } if (!best) return false; const h = Math.atan2(k.p.x - best.x, k.p.z - best.z); k.near = best; k.out = h; k.want.set(best.x + Math.sin(h) * best.r * 0.8, k.p.y, best.z + Math.cos(h) * best.r * 0.8); return true; }
}
