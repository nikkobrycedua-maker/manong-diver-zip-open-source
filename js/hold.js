// How the diver holds Sam. The rescue at sea (rescue.js) and the cuddle in the submarine (cuddle.js) both use this.
// Every hand and every paw has a live target: his ribs, his back, the harness on your chest. When a target changes, the hand keeps the speed that it had and flows to the new place,
// so one movement grows out of the one before it and nothing ever stops, starts or jumps by itself.
import { T, lerp, clamp, smooth } from './geo.js';
import { AT, ID } from './cat.js';
import { pose, AT_ as K } from './catmoves.js';

export const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), Qn = () => new T.Quaternion(), rad = Math.PI / 180, wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), damp = (k, dt) => 1 - Math.exp(-k * dt), Y = V(0, 1, 0), ease = (t) => { t = clamp(t); return t * t * t * (t * (t * 6 - 15) + 10); };
const a = V(), b = V(), c = V(), d = V(), e = V(), q = Qn(), q2 = Qn(), q3 = Qn(), M = new T.Matrix4(), M2 = new T.Matrix4(), ONE = V(1, 1, 1), SIDE = { R: 1, L: -1 };

/* ---------- soft numbers ---------- */
// it goes to where it is told, starts slowly and stops slowly, and never overshoots. The same at 30 and at 120 pictures a second
export class Soft { constructor(x = 0, w = 3) { this.x = this.m = this.to = x; this.v = 0; this.w = w; } set(x) { this.x = this.m = this.to = x; this.v = 0; return this; } go(x, w) { this.to = x; if (w) this.w = w; return this; }
  step(dt) { const w = this.w; this.m += (this.to - this.m) * damp(w * 1.6, dt); const s = this.x - this.m, k = Math.exp(-w * dt), n = this.v + w * s; this.x = this.m + (s + n * dt) * k; this.v = (this.v - n * w * dt) * k; return this.x; } }

// What is left of the old place. It melts away to nothing: the place, the speed and the push all go on without a break. len: after this time it is as good as gone
class Rest { constructor() { this.o = V(); this.v = V(); this.a = V(); }
  clear() { this.o.set(0, 0, 0); this.v.set(0, 0, 0); this.a.set(0, 0, 0); }
  step(dt, w) { const { o, v, a: A } = this, E = Math.exp(-w * dt); for (const k of ['x', 'y', 'z']) { const c0 = o[k], c1 = v[k] + w * c0, c2 = (A[k] + 2 * w * v[k] + w * w * c0) / 2, P = c0 + (c1 + c2 * dt) * dt, P1 = c1 + 2 * c2 * dt, P2 = 2 * c2; o[k] = P * E; v[k] = (P1 - w * P) * E; A[k] = (P2 - 2 * w * P1 + w * w * P) * E; } } }
const log3 = (r, o) => { const s = r.w < 0 ? -1 : 1, l = Math.hypot(r.x, r.y, r.z), f = l < 1e-7 ? 2 : (2 * Math.atan2(l, Math.abs(r.w))) / l; return o.set(r.x, r.y, r.z).multiplyScalar(f * s); }, exp3 = (v, o) => { const l = v.length(); return l < 1e-7 ? o.identity() : o.setFromAxisAngle(e.copy(v).divideScalar(l), l); };
// A place and a turn that follow a target. swap() is called when the target becomes another one
class Glide {
  constructor() { this.p = V(); this.q = Qn(); this.tp = V(); this.tq = Qn(); this.P = new Rest(); this.R = new Rest(); this.len = 1; this.was = V(); this.wasN = V(); this.fresh = true; }
  start(p, r) { this.p.copy(p); this.q.copy(r); this.tp.copy(p); this.tq.copy(r); this.P.clear(); this.R.clear(); this.fresh = false; }
  // from the old target (tp tq) to a new one, which stood at n0 one picture ago and stands at n1 now
  swap(n0, n1, r1, dt) { const { P, R } = this; P.o.add(this.tp).sub(n0); if (dt > 0) P.v.add(a.subVectors(this.tp, this.was).sub(n1).add(n0).divideScalar(dt).clampLength(0, 3)); q.copy(this.q).multiply(q2.copy(r1).invert()); log3(q, R.o); this.tp.copy(n0); this.tq.copy(r1); }
  step(p, r, dt) { const w = 7.6 / this.len; this.was.copy(this.tp); this.tp.copy(p); this.tq.copy(r); this.P.step(dt, w); this.R.step(dt, w); this.p.copy(p).add(this.P.o); this.q.copy(exp3(this.R.o, q)).multiply(r); }
}
class Hand { // out: what his body gets. p f n: the wrist, the way the fingers point, and the way the palm looks
  constructor(s) { const o = () => ({ p: V(), f: V(), n: V(), pole: V(), curl: 0.3, spread: 0.1 }); this.s = s; this.g = SIDE[s]; this.out = { ...o(), aim: null, wrist: false, under: null, touch: null, close: false, lock: false, since: 0, w: 0 }; this.world = { ...o(), aim: null, wrist: false, under: null, touch: null, close: false, lock: false, since: 0, w: 0 }; this.B = o(); this.N = o(); this.fn = this.next = null; this.G = new Glide(); this.w = new Soft(0, 5); this.pole = V(); this.curl = 0.3; this.spread = 0.1; this.len = 1; }
}
const turnOf = (f, n, o) => { c.copy(f).normalize(); d.copy(n).addScaledVector(c, -n.dot(c)).normalize(); e.crossVectors(c, d); return o.setFromRotationMatrix(M.makeBasis(c, d, e)); };

/* ---------- Sam in your hands ---------- */
const arm = (k, o) => { const r = {}; for (const s of ['L', 'R']) for (const n in o) r[`${k}${s}${n}`] = (n === 'x' || n === 'w' ? (s === 'L' ? 1 : -1) : 1) * o[n]; return r; }, KNEES = { BLx: 4.4, BLy: 11.6, BLz: -6.6, BLh: 44, BRx: -4.4, BRy: 12.4, BRz: -8.4, BRh: 44 }, DANGLE = { BLx: 4.2, BLy: 5.4, BLz: -18.6, BLh: -6, BLt: 26, BRx: -3.8, BRy: 7.8, BRz: -22.0, BRh: -14, BRt: 32 };
export const HELD = {
  watch: pose({ n1: -8, n2: -6, hdp: 6, eyes: 1.0, ear: 4, eary: 8, tb: -26, tc: 8, ty: 10, tw: 2 }), // he stands and looks at you
  lean: pose({ y: 20.8, z: -12.4, hp: -3, p1: -1, p2: 1, p3: 2, p4: 2, n1: -8, n2: -4, hdp: 2, eyes: 1.0, ear: -2, eary: 4, tb: 14, tc: 9, ty: 8, tw: 3, ...arm('F', { z: 14.0, x: 3.2 }) }), // toward your hands
  rise: pose({ y: 21.4, z: -13.4, hp: 22, p1: 1, p2: 1, p3: 1, p4: 1, n1: -22, n2: -16, hdp: 6, eyes: 1.05, ear: 4, eary: 7, tb: -40, tc: 5, ty: 8, tw: 3, free: 0, FLx: 4.0, FLy: 9.0, FLz: 14.5, FLh: 10, FLt: 24, FRx: -4.0, FRy: 8.0, FRz: 14.0, FRh: 10, FRt: 24 }), // his chest comes up first, his hind paws still stand
  hang: pose({ hp: 72, p1: -3, p2: -4, p3: -4, p4: -2, n1: -32, n2: -24, hdp: 4, free: 1, tb: -78, tc: 4, ty: 12, tw: 5, eyes: 1.05, ear: 5, eary: 8, FLx: 4.8, FLy: 11.0, FLz: 14.0, FLh: 20, FLt: 24, FRx: -4.6, FRy: 9.8, FRz: 13.0, FRh: 18, FRt: 24, ...DANGLE }), // his whole weight in your hands, all four legs loose
  close: pose({ hp: 76, p1: -5, p2: -6, p3: -6, p4: -4, n1: -30, n2: -22, hdp: 8, free: 1, tb: -74, tc: 5, ty: -14, tw: -6, eyes: 1.0, ear: 3, eary: 5, FLx: 4.6, FLy: 14.0, FLz: 12.0, FLh: 40, FLt: 10, FRx: -4.4, FRy: 13.0, FRz: 12.0, FRh: 40, FRt: 10, ...DANGLE, BLz: -14.0, BLy: 7.4, BRz: -16.5, BRy: 9.0 }), // his paws on your harness
  hug: pose({ hp: 78, p1: -7, p2: -7, p3: -6, p4: -4, n1: -28, n2: -22, hdp: 8, free: 1, tb: -66, tc: 6, ty: -26, tw: -7, eyes: 0.85, ear: 2, eary: 4, FLx: 4.0, FLy: 13.0, FLz: 11.0, FLh: 46, FLt: 10, FRx: -3.8, FRy: 12.4, FRz: 11.0, FRh: 46, FRt: 10, ...KNEES }),
  cheek: pose({ hp: 78, p1: -7, p2: -7, p3: -6, p4: -4, sy: -4, n1: -26, n2: -20, hdp: 14, hdr: -10, free: 1, tb: -64, tc: 6, ty: -28, tw: -7, eyes: 0.42, ear: 7, eary: 6, FLx: 4.0, FLy: 13.0, FLz: 11.0, FLh: 48, FLt: 10, FRx: -3.8, FRy: 12.4, FRz: 11.0, FRh: 48, FRt: 10, ...KNEES }),
  stroked: pose({ hp: 78, p1: -7, p2: -7, p3: -6, p4: -4, sy: -4, n1: -26, n2: -18, hdp: 8, hdr: -6, free: 1, tb: -64, tc: 6, ty: -26, tw: -8, eyes: 0.50, ear: 7, eary: 3, FLx: 4.0, FLy: 13.0, FLz: 11.0, FLh: 46, FLt: 10, FRx: -3.8, FRy: 12.4, FRz: 11.0, FRh: 46, FRt: 10, ...KNEES }), // your hand goes over his head
  doze: pose({ hp: 79, p1: -8, p2: -8, p3: -6, p4: -4, sy: -6, n1: -20, n2: -14, hdp: 18, hdr: -12, free: 1, tb: -62, tc: 6, ty: -30, tw: -8, eyes: 0.03, ear: 10, eary: 4, FLx: 4.0, FLy: 13.4, FLz: 11.0, FLh: 48, FLt: 9, FRx: -3.8, FRy: 12.8, FRz: 11.0, FRh: 48, FRt: 9, ...KNEES }),
  deep: pose({ hp: 80, p1: -9, p2: -8, p3: -5, p4: -3, sy: -9, n1: -15, n2: -10, hdp: 24, hdy: 4, hdr: -20, free: 1, tb: -60, tc: 6, ty: -32, tw: -8, eyes: 0.0, ear: 12, eary: 4, FLx: 4.0, FLy: 15.4, FLz: 11.0, FLh: 50, FLt: 8, FRx: -3.8, FRy: 14.0, FRz: 11.0, FRh: 50, FRt: 8, ...KNEES }),
  lower: pose({ hp: 52, p1: -4, p2: -4, p3: -3, p4: -2, n1: -24, n2: -18, hdp: 4, free: 1, tb: -60, tc: 5, ty: -10, tw: -4, eyes: 0.70, ear: 4, eary: 4, FLx: 4.6, FLy: 9.0, FLz: 14.0, FLh: 24, FLt: 20, FRx: -4.4, FRy: 8.4, FRz: 13.4, FRh: 24, FRt: 20, ...DANGLE, BLz: -13.0, BRz: -15.0 }), // on his way down again
  nuzzle: pose({ hp: 80, p1: -8, p2: -7, p3: -5, p4: -2, sy: -8, n1: -14, n2: -8, hdp: 26, hdy: 6, hdr: -18, free: 1, tb: -62, tc: 6, ty: -30, tw: -7, eyes: 0.10, ear: 10, eary: 5, FLx: 4.0, FLy: 16.0, FLz: 11.0, FLh: 50, FLt: 8, FRx: -3.8, FRy: 14.4, FRz: 11.0, FRh: 50, FRt: 8, ...KNEES }),
};

export class Hold {
  // sam: the cat and everything around him. room: the submarine, when both are inside it. Then every place is counted in the submarine, and moves with it
  constructor(sam) { this.s = sam; this.on = false; this.frame = 0; this.t = 0; this.room = null; this.at = V(); this.yaw = 0; this.thin = 0; } // thin: how much closer he lies when you wear no vest
  ready() { this.t = 0; this.H = { L: new Hand('L'), R: new Hand('R') }; this.CM = new T.Matrix4(); this.CMq = Qn(); this.RI = new T.Matrix4(); this.CR = new T.Matrix4(); this.CI = new T.Matrix4(); this.C = null; this.place = null; const four = () => ({ fn: null, next: null, t: 1, len: 1, w: new Soft(0, 6), at: { L: foot9(), R: foot9() }, to: { L: foot9(), R: foot9() } }); this.four = { F: four(), B: four() }; this.took = 0; this.kick = 0; }
  get body9() { return this.s.o.crew().U; }

  // goes on with the story: one yield after the other, a time in seconds or something to wait for
  tell(dt) { this.wait = typeof this.wait === 'function' ? (this.wait() ? 0 : this.wait) : this.wait - dt; let guard = 0; while (this.on && typeof this.wait !== 'function' && this.wait <= 0 && guard++ < 8) { const r = this.run, n = r.next(); if (this.run !== r) { this.wait = 0; continue; } if (n.done) return false; this.wait = typeof n.value === 'function' ? n.value : this.wait + n.value; if (typeof this.wait === 'function' && this.wait()) this.wait = 0; } return this.on; }
  // on top of his pose: his loose legs swing when he is lifted, and his front paws hold on
  loose(p, dt) { if (this.s.held) { const u = this.t - this.took, w = Math.exp(-u * 1.5) * smooth(0, 0.15, u); p[K.BLz] += 3.0 * w * Math.sin(u * 8.5); p[K.BRz] += 3.2 * w * Math.sin(u * 8.5 + 2.4); p[K.BLy] += 2.4 * w * Math.sin(u * 7.1 + 1); p[K.BRy] += 2.4 * w * Math.sin(u * 7.1 + 3.2); p[K.tb] += 9 * w * Math.sin(u * 5.2); p[K.ty] += 14 * w * Math.sin(u * 4.4 + 0.6); } this.paws(p, dt); }
  after() { if (!this.on) return; this.look(); this.lay(); } // now that your body is drawn, he sits exactly on it

  /* ---------- places. at, yaw: where you are and which way you look ---------- */
  you(r, u, f, o) { const k = Math.cos(this.yaw), n = Math.sin(this.yaw); return o.set(this.at.x + r * k - f * n, this.at.y + u, this.at.z - r * n - f * k); } // to your right, up, ahead of you
  way(r, u, f, o) { const k = Math.cos(this.yaw), n = Math.sin(this.yaw); return o.set(r * k - f * n, u, -r * n - f * k); }
  chest(x, y, z, o) { return o.set(x, y, z).applyMatrix4(this.CM); } // a place on your chest, in metres as you stand upright: x to your left, y from the floor, z ahead
  chestD(x, y, z, o) { return o.set(x, y, z).applyQuaternion(this.CMq); }
  bone(n, o) { const { s } = this; return o.copy(s.cat.wp[s.ID[n]]).applyMatrix4(this.CR); }
  along(n, x, y, z, o) { const { s } = this; return o.set(x, y, z).applyQuaternion(s.cat.wq[s.ID[n]]).transformDirection(this.CR); } // a direction that belongs to one of his bones
  inBox(p, o) { return o.copy(p).applyMatrix4(this.CI); } // the same place, as he counts it
  look() { // where your chest and where he is. Your bones are those of the last picture, on the place of this one
    const u = this.body9, H = u.H, { room, s } = this; H.updateWorldMatrix(true, false); M2.compose(u.P.chest, u.W.chest, ONE); this.CM.multiplyMatrices(H.matrixWorld, M2).multiply(M.makeTranslation(-u.rest.chest.x, -u.rest.chest.y, -u.rest.chest.z)); s.cat.root.updateWorldMatrix(true, false); this.CR.copy(s.cat.root.matrixWorld);
    if (room) { this.RI.copy(room.matrixWorld).invert(); this.CM.premultiply(this.RI); this.CR.premultiply(this.RI); } this.CI.copy(this.CR).invert(); this.CM.decompose(a, this.CMq, b);
  }

  /* ---------- what a hand does. Each gives the palm (o.p becomes the wrist), the fingers o.f, the palm's way o.n and the elbow o.pole. g: 1 right, -1 left ---------- */
  palm(o, f = 0.082, n = 0.030) { o.f.normalize(); o.n.addScaledVector(o.f, -o.n.dot(o.f)).normalize(); o.p.addScaledVector(o.n, -n).addScaledVector(o.f, -f); }
  offer(o, g) { // open, palms up, one on each side of him, a little lower than his chest
    this.bone('chest', o.p); this.way(g * 0.115, -0.085 + 0.006 * Math.sin(this.t * 3 + g), -0.215, a); o.p.add(a); this.way(-g * 0.30, 0.10, 0.95, o.f); this.way(-g * 0.42, 0.90, 0.05, o.n); this.way(g * 0.8, -0.7, -0.2, o.pole); o.curl = 0.20; o.spread = 0.40; this.palm(o, 0.082, 0.010); }
  under(o, g) { // under his chest and under his belly
    const r = g > 0; this.bone(r ? 'chest' : 'sp2', o.p); this.way(g * (r ? 0.046 : 0.050), r ? -0.050 : -0.052, r ? 0.020 : -0.028, a); o.p.add(a); this.way(-g * 0.34, 0.06, 0.92, o.f); this.way(-g * 0.62, 0.78, 0.04, o.n); this.way(g * 0.8, -0.7, -0.2, o.pole); o.curl = 0.44; o.spread = 0.22; this.palm(o, 0.070, 0.016); }
  ribs(o, g) { // round his ribs, the thumbs in front, the fingers on his back
    this.bone('chest', o.p); this.way(g * 0.060, g > 0 ? -0.022 : -0.050, 0.012, a); o.p.add(a); this.way(-g * 0.30, 0.16, 0.92, o.f); this.way(-g * 0.92, 0.32, -0.04, o.n); this.way(g * 0.8, -0.75, -0.2, o.pole); o.curl = 0.44; o.spread = 0.20; this.palm(o, 0.066, 0.016); }
  seat(o, g) { // under him: he sits on your hand and your forearm
    this.bone('hips', o.p); this.chestD(g * 0.026, -0.066, 0.004, a); o.p.add(a); this.chestD(g * 0.84, 0.10, 0.30, o.f); this.chestD(g * 0.10, 0.96, -0.20, o.n); this.chestD(-g * 0.85, -0.62, -0.10, o.pole); o.curl = 0.42; o.spread = 0.22; this.palm(o, 0.074, 0.020); }
  behind(o, g, bone = 'sp3', up = 0.012) { // flat on his back
    this.along(bone, 0, 1, 0, b); this.bone(bone, o.p); o.p.addScaledVector(b, 0.060); this.chestD(0, 1, 0, a); o.p.addScaledVector(a, up); o.n.copy(b).negate(); o.f.crossVectors(b, a).normalize().multiplyScalar(-g * 0.80).addScaledVector(a, 0.50); this.chestD(-g * 0.92, -0.42, 0.12, o.pole); o.curl = 0.38; o.spread = 0.20; this.palm(o, 0.074, 0.014); }
  nape(o, g) { this.behind(o, g, 'chest', -0.012); } // a little higher, at his shoulders

  // tells a hand where to go next. It keeps the speed it has. len: how long it takes
  goto(n, fn, len = 0.8) { const h = this.H[n]; h.next = fn; h.nlen = len; h.nw = false; if (!h.fn && fn) { h.w.go(1, 4.6 / len); } if (!fn) h.w.go(0, 4.6 / len); return this; }
  // both hands, for the body that is about to be drawn
  hands(reach, dt) {
    if (!this.on) return; this.look(); this.lay(); this.look2();
    for (const n of ['L', 'R']) { const h = this.H[n], { out: o, B, G, N } = h; h.w.step(dt); q3.setFromAxisAngle(Y, this.yaw);
      if (h.next) { h.next.call(this, N, h.g); if (!h.fn) { h.fn = h.next; h.next = null; turnOf(N.f, N.n, q3); G.start(N.p, q3); h.pole.copy(N.pole); h.curl = N.curl; h.spread = N.spread; } else if (!h.nw) { h.nw = true; (h.np ||= V()).copy(N.p); } else { turnOf(N.f, N.n, q3); G.swap(h.np, N.p, q3, dt); h.dp = (h.dp || V()).copy(h.pole).sub(N.pole); h.dc = h.curl - N.curl; h.ds = h.spread - N.spread; h.dt = 0; G.len = h.len = h.nlen; h.fn = h.next; h.next = null; } }
      if (!h.fn || h.w.x < 0.002) { if (h.w.to === 0) h.fn = null; continue; } h.fn.call(this, B, h.g); turnOf(B.f, B.n, q3); G.step(B.p, q3, dt); h.dt = Math.min(1, (h.dt ?? 1) + dt / (h.len || 1)); const k = 1 - ease(h.dt); h.pole.copy(B.pole); if (h.dp) h.pole.addScaledVector(h.dp, k); h.curl = B.curl + (h.dc || 0) * k; h.spread = B.spread + (h.ds || 0) * k;
      o.p.copy(G.p); o.f.set(1, 0, 0).applyQuaternion(G.q); o.n.set(0, 1, 0).applyQuaternion(G.q); o.pole.copy(h.pole); o.curl = h.curl; o.spread = h.spread; o.w = h.w.x; let r = o; if (this.room) { r = h.world; const m = this.room.matrixWorld; r.p.copy(o.p).applyMatrix4(m); r.f.copy(o.f).transformDirection(m); r.n.copy(o.n).transformDirection(m); r.pole.copy(o.pole).transformDirection(m); r.curl = o.curl; r.spread = o.spread; r.w = o.w; } r.under = reach[n] && reach[n] !== r ? reach[n].under || reach[n] : null; reach[n] = r; }
  }

  /* ---------- Sam in your arms ---------- */
  // his weight goes from the ground into your hands. home: what carries him from now on
  take(home) {
    const { s } = this, { a: A, cat, box } = s; this.look(); this.CR.decompose(a, q, b); if (box.parent !== home) home.add(box); box.position.copy(a); box.quaternion.copy(q); for (const w of A.paws) { const [x, z] = A.local(w.x, w.z); w.x = x; w.z = z; w.swing = false; } A.stop(); A.at.set(0, 0, 0); A.yaw = 0; A.rate = 0; cat.root.position.set(0, 0, 0); cat.root.rotation.set(0, 0, 0); s.held = true; this.took = this.t; cat.root.updateWorldMatrix(true, false); this.look(); const C = (this.C = new Glide()); this.bone('chest', a); C.start(a, q); C.fresh = true; }
  // the next place for his chest: fn(o, r) gives the place and the turn
  carry(fn, len) { this.nextPlace = fn; this.placeLen = len; this.pw = false; }
  carryStep(dt) { // once in every picture
    const { C } = this; if (!C) return; if (this.nextPlace) { this.nextPlace.call(this, b, q3); this.nb ||= V(); if (!this.pw) { this.pw = true; this.nb.copy(b); if (!this.place) { this.place = this.nextPlace; this.nextPlace = null; C.P.clear(); C.P.o.copy(C.p).sub(b); q.copy(C.q).multiply(q2.copy(q3).invert()); C.R.clear(); log3(q, C.R.o); C.tp.copy(b); C.tq.copy(q3); C.was.copy(b); C.len = this.placeLen; } } else { C.swap(this.nb, b.clone(), q3.clone(), dt); C.len = this.placeLen; this.place = this.nextPlace; this.nextPlace = null; } }
    if (this.place) { this.place.call(this, b, q3); C.step(b, q3.clone(), dt); } }
  lay() { // puts him there
    const { s, C } = this; if (!s.held || !C) return; const { box, cat } = s; if (this.place) { this.place.call(this, b, q3); C.p.copy(b).add(C.P.o); C.q.copy(exp3(C.R.o, q)).multiply(q3); } box.quaternion.copy(C.q); a.copy(cat.wp[s.ID.chest]).applyQuaternion(C.q); box.position.copy(C.p).sub(a); box.updateMatrixWorld(true); }
  look2() { const { s } = this; this.CR.copy(s.cat.root.matrixWorld); if (this.room) this.CR.premultiply(this.RI); this.CI.copy(this.CR).invert(); }

  // turn: 0 he looks at you, -90 he lies sideways at the left side of your chest and looks to your right. tip: his head leans the way his belly looks
  facing(turn, tip, r, roll = 0) { return r.copy(this.CMq).multiply(q.setFromAxisAngle(Y, Math.PI - turn * rad)).multiply(q.setFromAxisAngle(X1, tip * rad)).multiply(q.setFromAxisAngle(Z1, roll * rad)); }
  sway(k = 1) { return 0.004 * k * Math.sin(this.t * 1.5); } // you breathe, and he moves with it
  high(o, r) { this.you(-0.01, -0.235, 0.470, o); return r.setFromAxisAngle(Y, this.yaw); } // up from the ground, in front of you
  scoop(o, r) { this.chest(0.020, 1.365, 0.410 - this.thin, o); return this.facing(-6, 4, r); }
  near2(o, r) { this.chest(0.045, 1.325, 0.285 - this.thin, o); return this.facing(-34, 6, r); }
  arms(o, r) { this.chest(0.098, 1.305 + this.sway(), 0.218 - this.thin, o); return this.facing(-84, 4, r); }
  cheekP(o, r) { this.chest(0.132, 1.386 + this.sway(), 0.190 - this.thin, o); return this.facing(-90, 3, r); }
  neck(o, r) { this.chest(0.138, 1.366 + this.sway(), 0.186 - this.thin, o); return this.facing(-50, 13, r); }

  /* ---------- his paws hold on to something ---------- */
  // fn(k, o): a place for his left and for his right paw. It can also say how the paw lies there: o.n points away from the thing it lies on, o.f is where the toes point, o.h how far the heel is up.
  // null: they are loose. set: F his front paws, B his hind paws
  hold4(fn, w = 6, set = 'F') { const g = this.four[set]; if (fn) { g.next = fn; g.nlen = 5 / w; g.w.go(1, w); } else g.w.go(0, w); }
  wrists(k, o) { const h = this.H[k === 'L' ? 'R' : 'L'].out; return o.copy(h.p).addScaledVector(h.f, -0.030).addScaledVector(h.n, 0.010).addScaledVector(Y, 0.040); } // his left paw lies on your right wrist
  harness(k, o) { return k === 'L' ? this.chest(-0.075, 1.385, 0.150 - this.thin, o) : this.chest(0.030, 1.400, 0.138 - this.thin, o); }
  rest4(k, o) { return k === 'L' ? this.chest(-0.022, 1.318, 0.226 - this.thin, o) : this.chest(-0.030, 1.350, 0.172 - this.thin, o); }
  shoulder(k, o) { return k === 'L' ? this.chest(-0.052, 1.372, 0.196 - this.thin, o) : this.chest(-0.066, 1.418, 0.140 - this.thin, o); }
  paws(p, dt) { // called while his pose is worked out
    const { cat, a: A } = this.s, feet = (A.o.feet ||= {}); for (const set in this.four) {
      const g = this.four[set], w = g.w.step(dt), root = ID[set === 'F' ? 'chest' : 'hips'], swap = g.next; if (!w && !swap) continue; if (swap) { g.t = 0; g.len = g.nlen; } g.t = Math.min(1, g.t + dt / g.len); const k = 1 - ease(g.t);
      for (const s of ['L', 'R']) {
        const o = g.to[s], t = g.at[s]; o.flat = 0; (swap || g.fn).call(this, s, o); if (o.flat) turnOf(o.f, o.n, o.q); else o.q.copy(t.q); // turnOf: x where the toes point, y away from what he lies on
        if (swap) { if (g.fn) { t.off.copy(t).sub(o); t.oq.copy(t.q).multiply(q.copy(o.q).invert()); t.of = t.flat - o.flat; } else { t.off.set(0, 0, 0); t.oq.identity(); t.of = 0; } }
        t.copy(o).addScaledVector(t.off, k); t.q.identity().slerp(t.oq, k).multiply(o.q); t.flat = o.flat + t.of * k; t.h = o.h;
        b.copy(t); if (t.flat) b.addScaledVector(d.set(0, 1, 0).applyQuaternion(t.q), 0.011 * t.flat); b.applyMatrix4(this.CI); d.copy(b).sub(cat.wp[root]).applyQuaternion(q.copy(cat.wq[root]).invert()).add(AT[root]); b.lerp(d, p[K.free]); // while he is held, a pose counts his paws from his chest and from his hips
        const n = `${set}${s}`; p[K[`${n}x`]] = lerp(p[K[`${n}x`]], b.x * 100, w); p[K[`${n}y`]] = lerp(p[K[`${n}y`]], b.y * 100 - 1.2, w); p[K[`${n}z`]] = lerp(p[K[`${n}z`]], b.z * 100, w);
        const f = (feet[n] ||= { q: Qn(), h: 0, w: 0 }); f.w = w * t.flat; if (f.w) { this.CI.decompose(d, q, e); f.q.copy(q).multiply(t.q).multiply(TOES); f.h = t.h; }
      }
      if (swap) { g.fn = swap; g.next = null; }
    }
  }
}
export const X1 = V(1), Z1 = V(0, 0, 1); const foot9 = () => Object.assign(V(), { q: Qn(), n: V(0, 1, 0), f: V(1, 0, 0), h: 0, flat: 0, off: V(), oq: Qn(), of: 0 }), TOES = Qn().setFromAxisAngle(Y, Math.PI / 2); // TOES: his paws are drawn with the toes ahead (z)
