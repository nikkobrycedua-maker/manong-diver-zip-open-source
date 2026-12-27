// The cuddle in the submarine. You kneel down at Sam's blanket, lift him up and hold him in your arms, and you see it from outside, over your shoulder.
// It is one movement with twelve moments: 1 you kneel and reach out, 2 your hands go under him, 3 his chest leaves the floor, 4 you scoop him up, 5 you bring him close, 6 your arms close around him,
// 7 a hug, 8 your cheek on his head, 9 he pushes his face into your neck, 10 you stroke his head and his back, 11 his eyes close and he purrs, 12 he lies there, warm and heavy.
// Then you lay him down on his blanket. How hands, paws and weight work is in hold.js.
import { T, lerp, clamp, smooth } from './geo.js';
import { Hold, HELD, Soft, V, Qn, Y, rad, wrap, damp, ease } from './hold.js';

const a = V(), b = V(), c = V(), d = V(), q = Qn(), q2 = Qn(), M = new T.Matrix4();
const HIPS = 0.36; // when you kneel, your hips are this far ahead of the place where you stood
// how far your chest stands out in front, in metres. Every row is 3 cm lower than the one before it, from 1.44 down. Every column is 3 cm further out from the middle
const FRONT = [[0.086, 0.083, 0.072, 0.071, 0.053], [0.100, 0.098, 0.095, 0.090, 0.078], [0.114, 0.114, 0.111, 0.109, 0.102], [0.125, 0.125, 0.122, 0.115, 0.107], [0.129, 0.129, 0.124, 0.118, 0.106], [0.134, 0.134, 0.133, 0.117, 0.098], [0.134, 0.134, 0.133, 0.115, 0.085], [0.132, 0.131, 0.120, 0.105, 0.085]];

export class Cuddle extends Hold {
  // bed: his blanket. floor: how high the floor is. way: finds a way around the furniture
  constructor(sam, home, { bed, floor, way }) {
    super(sam); this.home = home; this.floor = floor; this.way1 = way; this.thin = 0.024; // no vest here: he lies closer to your chest than at sea
    this.bed0 = { x: bed.x + 0.05, z: bed.z - 0.01, yaw: 0.10 }; const l = 0.76; this.spot = { x: this.bed0.x + Math.sin(0.10) * l, z: this.bed0.z + Math.cos(0.10) * l, yaw: Math.PI + 0.10 }; this.mix = 0;
  }
  get cab() { return this.s.o.cab().S; }
  get outside() { return this.on || this.mix > 0.03; } // you are seen from outside

  start(sub) {
    this.room = sub; this.on = true; this.ready(); this.wait = 0; this.frame = 0; this.after9 = ''; this.ending = false; this.there = false; this.eyes = 1; this.press = 0; this.look9 = V(); this.lookW = V(); this.gaze = { p: this.lookW, k: 50, part: 0.9, roll: 0, w: 0 };
    this.S = { kneel: new Soft(0, 3.6), sit: new Soft(0.40, 2.6), bend: new Soft(0, 3.2), twist: new Soft(0, 2.4), lean: new Soft(0, 2.4), nod: new Soft(0, 3), cheek: new Soft(0, 2.6), gaze: new Soft(0, 3) };
    const C = { az: new Soft(34, 1.6), dist: new Soft(1.75, 1.6), up: new Soft(0.55, 1.6), x: new Soft(0, 1.6), y: new Soft(-0.12, 1.6), z: new Soft(0.5, 1.6) }; this.cam = { S: C, oa: new Soft(0, 7), oe: new Soft(0, 7), idle: 9, L: new Soft(1.6, 4), mine: V(), his: V(), fresh: true, back: false, m: this.mix }; this.run = this.story(); const { a: A } = this.s; A.free3 = (p) => this.loose(p, this.dt || 0.016);
  }

  /* ---------- the twelve moments ---------- */
  *story() {
    const { s, S, home: H } = this, A = s.a, mark = (n) => { this.frame = n; };
    H.say('He trots to his blanket'); this.go(); yield* H.travel(this.bed0.x, this.bed0.z, this.bed0.yaw, 0.52, 'proud'); A.stop(); A.pose(HELD.watch, 0.6); this.eyes = 1; yield () => this.there; yield 0.1;
    // F01: down on your knees, both hands held out. He looks at you
    mark(1); H.say('You kneel down and reach out to him'); S.gaze.go(1); S.kneel.go(1); S.bend.go(0.50); S.sit.go(0.62); this.shot(74, 1.50, 0.42, [0, 0.00, 0.48]); A.tail.amp = 6; yield 0.62; this.goto('R', this.offer, 0.95).goto('L', this.offer, 1.05); yield 0.35; A.meow(0.4, 0.6); this.sound('mew', 0.4); yield 0.55;
    // F02: under his chest and under his belly
    mark(2); H.say('Your hands go under him'); S.bend.go(1.02, 4.4); S.sit.go(1, 4); this.goto('R', this.under, 0.80).goto('L', this.under, 0.90); A.pose(HELD.lean, 0.70); this.shot(82, 1.34, 0.36, [0, 0.03, 0.48]); yield 0.95;
    // F03: his chest comes up first, and his paws rest on your wrists
    mark(3); H.say('You lift him up'); A.pose(HELD.rise, 0.60); this.hold4(this.wrists, 6); yield 0.42; this.take(H.G); H.held = true; this.goto('R', this.ribs, 0.70).goto('L', this.ribs, 0.70); this.carry(this.low, 0.95); A.pose(HELD.hang, 0.70); S.bend.go(0.46, 3.2); S.sit.go(0.70, 2.6); this.shot(90, 1.24, 0.30, [0, 0.03, 0.46]); yield 0.62;
    // F04: up from the floor and into your arms
    mark(4); this.carry(this.scoop, 1.0); S.bend.go(0.12); S.sit.go(0.45); yield 0.28; this.goto('R', this.seat, 0.80); this.hold4(this.harness, 5); this.hold4(this.sleeve, 3.2, 'B'); this.shot(100, 1.15, 0.22, [0, 0.0, 0.46]); yield 0.52;
    // F05: close to your chest
    mark(5); H.say('He holds on to you'); this.carry(this.near2, 0.90); A.pose(HELD.close, 0.65); yield 0.16; this.goto('L', this.behind, 0.85); S.bend.go(0.02); S.sit.go(0.62); this.shot(108, 1.10, 0.16, [0, -0.05, 0.46]); yield 0.62;
    // F06: both arms around him, and you look down at him
    mark(6); H.say('Your arms close around him'); this.carry(this.arms, 1.05); A.pose(HELD.hug, 0.90); this.hold4(this.rest4, 4.5); S.nod.go(0.08); S.twist.go(-0.16); A.purrTo = 0.5; H.joy = 0.6; this.shot(122, 1.06, 0.13, [0, -0.05, 0.44]); yield 1.0;
    // F07: a warm, safe hug
    mark(7); H.say('A big hug'); this.goto('L', this.nape, 1.0); S.sit.go(0.85); S.lean.go(0.03); this.eyes = 2; A.purrTo = 0.8; A.blink(0.5); this.shot(132, 1.02, 0.11, [0, -0.04, 0.44]); yield 1.35;
    // F08: your cheek on his head
    mark(8); H.say('Your cheek rests on his head'); this.carry(this.cheekP, 1.15); S.cheek.go(1); A.pose(HELD.cheek, 0.95); this.eyes = 0; A.purrTo = 1; H.joy = 0.9; this.shot(136, 0.96, 0.09, [0, -0.02, 0.46]); yield 0.7; A.blink(1.0); yield 1.0;
    // F09: he pushes his face into your neck
    mark(9); H.say('He pushes his face into your neck'); this.carry(this.neck, 1.2); A.pose(HELD.nuzzle, 1.05); this.hold4(this.shoulder, 4); S.cheek.go(0.8); this.shot(134, 0.92, 0.09, [0, -0.02, 0.46]); yield 0.7; this.sound('trill', 0.35); yield 1.15;
    // F10: you stroke him, from his head down his back
    mark(10); H.say('You stroke his head and his back'); A.pose(HELD.stroked, 1.0); this.carry(this.lap, 1.1); S.cheek.go(0.10); S.nod.go(0.02); S.lean.go(-0.05); this.st = this.t; this.goto('L', this.stroke, 0.75); this.shot(130, 0.96, 0.12, [0, -0.05, 0.46]); for (let i = 0; i < 3; i++) { yield 0.9; this.sound('fur', 0.16); if (i === 1) A.blink(1.3); yield STROKE - 0.9; }
    // F11: his eyes close, and he purrs
    mark(11); H.say('His eyes close, and he purrs'); this.goto('L', this.nape, 1.1); S.lean.go(0); S.nod.go(0.06); A.pose(HELD.doze, 1.9); A.breath.rate = 0.32; A.breath.deep = 1.25; H.joy = 1; Object.assign(A.tail, { amp: 1.5, rate: 0.4, tip: 3 }); this.shot(132, 0.92, 0.10, [0, -0.03, 0.46]); yield 2.4;
    // F12: he lies against your shoulder, warm and heavy
    mark(12); H.say('He is warm and heavy in your arms'); this.carry(this.deep, 1.6); A.pose(HELD.deep, 1.7); S.cheek.go(0.7); S.lean.go(0.05, 1.5); this.shot(134, 0.86, 0.09, [0, -0.01, 0.46]); yield 3.0; A.blink(2.0); yield 3.2; yield* this.down();
  }
  // a short rest, and then slowly down onto his blanket
  *down() {
    const { s, S, home: H } = this, A = s.a, { C } = this; this.ending = true; this.frame = 13;
    if (s.held) {
      H.say('You lay him down on his blanket'); A.purrTo = 0.45; this.eyes = 0; S.cheek.go(0); S.nod.go(0.05); S.twist.go(0); S.lean.go(0); this.hold4(null, 3); this.hold4(null, 4, 'B'); A.pose(HELD.lower, 1.1); this.carry(this.near2, 1.2); this.goto('L', this.ribs, 1.0); S.sit.go(0.35); this.shot(104, 1.18, 0.26, [0, -0.08, 0.48]); yield 0.75;
      S.bend.go(1.0, 2.7); S.sit.go(1, 2.6); this.goto('R', this.ribs, 1.0); this.carry(this.low, 1.2); this.shot(82, 1.30, 0.36, [0, -0.10, 0.50]); yield 0.8; this.carry(this.ground, 1.35); A.pose('lie', 1.35); yield 1.5; yield () => C.P.o.length() < 0.0008 && C.R.o.length() < 0.004; this.give(); H.held = false; this.sound('step', 0.2); yield 0.25;
    } else if (this.frame) H.say('');
    this.goto('R', null, 0.8).goto('L', null, 0.8); S.gaze.go(0, 2); S.bend.go(0.45, 3.2); yield 0.35; S.kneel.go(0, 3.2); S.bend.go(0); S.sit.go(0.3); A.look(null); this.homeward(); yield 0.9; yield () => S.kneel.x < 0.02 && this.mix < 0.02; this.finish();
  }
  // E, Stop, or another thing to do: he is always laid down softly first. next: what you want to do then
  leave(next = '') { this.after9 = next; if (!this.on || this.ending) return; this.ending = true; if (this.frame < 1) { this.cab.way.length = 0; this.home.a.stop(); } this.run = this.down(); this.wait = 0; }
  finish() { const { home: H } = this, next = this.after9, down = this.frame === 13 && this.took > 0; this.close(); H.after9(next, down); }
  close() { this.on = false; this.mix = 0; this.run = null; const { s } = this; s.a.free3 = (p) => this.home.free(p); s.a.look(null); s.a.o.feet = null; if (s.held) { this.take0(); } }
  take0() { const { s, home: H } = this, A = s.a; s.held = H.held = false; s.box.position.set(0, this.floor, 0); s.box.quaternion.identity(); A.purrTo = 0; A.snap('lie', this.bed0.x, this.bed0.z, this.bed0.yaw); } // when everything ends at once

  /* ---------- places ---------- */
  // you walk to his bed
  go() { const C = this.cab, t = this.spot, L = this.way1({ x: C.x, z: C.z }, t, this.bed0); C.way = L.map((p) => V(p.x, 0, p.z)); C.way[C.way.length - 1].set(t.x, 0, t.z); C.stuck = 0; C.after = null; }
  low(o, r) { this.you(0, 0.40, HIPS + 0.42, o); return r.setFromAxisAngle(Y, this.yaw); } // up from the floor, in front of you
  ground(o, r) { r.setFromAxisAngle(Y, this.bed0.yaw); return o.copy(this.s.cat.wp[this.s.ID.chest]).applyQuaternion(r).add(d.set(this.bed0.x, this.floor, this.bed0.z)) && r; }
  lap(o, r) { this.chest(0.112, 1.316 + this.sway(), 0.215 - this.thin, o); return this.facing(-78, 6, r); }
  deep(o, r) { this.chest(0.134, 1.352 + this.sway(1.4), 0.188 - this.thin, o); return this.facing(-56, 16, r, 4); }
  // open, palms up, one on each side of him, in front of his nose
  offer(o, g) { this.bone('chest', o.p); this.way(g * 0.120, 0.085 + 0.006 * Math.sin(this.t * 3 + g), -0.215, a); o.p.add(a); this.way(-g * 0.26, -0.20, 0.95, o.f); this.way(-g * 0.42, 0.88, 0.16, o.n); this.way(g * 0.8, -0.7, -0.2, o.pole); o.curl = 0.22; o.spread = 0.40; this.palm(o, 0.082, 0.010); }
  // he sits on your hand, and your fingers close around him
  seat(o, g) { this.bone('hips', o.p); this.chestD(-0.014, -0.066, 0.006, a); o.p.add(a); this.chestD(0.86, 0.14, 0.24, o.f); this.chestD(0.08, 0.96, -0.16, o.n); this.chestD(-0.85, -0.62, -0.10, o.pole); o.curl = 0.66; o.spread = 0.14; this.palm(o, 0.074, 0.020); void g; }
  // a paw flat on your chest. x to your left, y from the floor. fx fy: where the toes point
  skin(x, y, fx, fy, o, h = 32) { const u = Math.min(3.999, Math.abs(x) / 0.03), v = clamp((1.44 - y) / 0.03, 0, 6.999), i = u | 0, j = v | 0, f = u - i, g = v - j, A = FRONT[j], B = FRONT[j + 1], up = lerp(A[i], A[i + 1], f), low = lerp(B[i], B[i + 1], f); this.chestD(-Math.sign(x) * (lerp(A[i + 1], B[i + 1], g) - lerp(A[i], B[i], g)) / 0.03, (low - up) / 0.03, 1, o.n).normalize(); this.chestD(fx, fy, 0, o.f); o.flat = 1; o.h = h; return this.chest(x, y, lerp(up, low, g), o); }
  harness(k, o) { return k === 'L' ? this.skin(-0.074, 1.372, -0.15, 1, o) : this.skin(0.026, 1.396, 0.1, 1, o); }
  rest4(k, o) { return k === 'L' ? this.skin(-0.040, 1.322, -0.86, 0.5, o) : this.skin(-0.024, 1.366, -0.7, 0.7, o); }
  shoulder(k, o) { return k === 'L' ? this.skin(-0.058, 1.372, -0.65, 0.75, o) : this.skin(-0.060, 1.414, -0.5, 0.85, o); }
  sleeve(k, o) { // his hind paws stand on your right arm, which carries him
    const { P, H } = this.body9, l = k === 'L', p = (n, w) => w.copy(P[n]).applyMatrix4(H.matrixWorld).applyMatrix4(this.RI); p('foreR', a); p('handR', b); this.chestD(0, 1, 0, c); d.subVectors(b, a); const len = d.length(); d.divideScalar(len); c.addScaledVector(d, -c.dot(d)).normalize(); o.f.crossVectors(d, c); if (o.f.dot(this.chestD(0, 0, 1, o.n)) < 0) o.f.negate(); o.n.copy(c).multiplyScalar(l ? 0.80 : 0.97).addScaledVector(o.f, l ? 0.60 : -0.24); o.copy(a).addScaledVector(d, len * (l ? 0.74 : 0.84)).addScaledVector(o.n, 0.040); o.f.copy(d).negate(); o.flat = 1; o.h = 26; return o; }
  // a place on his fur. u: 0 on his forehead .. 1 low on his back. n: which way the fur looks there
  fur(u, o, n) { const L = FUR, x = clamp(u) * (L.length - 1), i = Math.min(L.length - 2, Math.floor(x)), f = x - i, at = (k, p, w) => { const [name, r, z] = L[k]; this.along(name, 0, 1, 0, w); this.bone(name, p).addScaledVector(w, r); if (z) p.addScaledVector(this.along(name, 0, 0, 1, c), z); }; at(i, o, n); at(i + 1, a, b); o.lerp(a, f); n.lerp(b, f).normalize(); }
  stroke(o) { // down with the hair, and back through the air
    const u = ((this.t - this.st) / STROKE) % 1, go = u < 0.66, k = go ? smooth(0, 0.66, u) : 1 - smooth(0.66, 1, u), up = go ? 0 : 0.045 * Math.sin((Math.PI * (u - 0.66)) / 0.34); const w = 0.13 + 0.67 * k; this.fur(w - 0.08, o.f, o.n); this.fur(w + 0.08, o.p, o.n); o.f.sub(o.p).normalize().add(this.chestD(-0.10, 0.10, 0.34, o.p)); this.fur(w, d, o.n); o.p.copy(d).addScaledVector(o.n, up); o.n.negate(); this.chestD(0.92, -0.35, 0.10, o.pole); o.curl = go ? 0.30 : 0.18; o.spread = 0.16; this.palm(o, 0.074, 0.018); }
  give() { // his weight goes back to the floor
    const { s } = this, A = s.a; s.held = false; this.C = null; this.place = null; s.box.position.set(0, this.floor, 0); s.box.quaternion.identity(); A.at.set(this.bed0.x, 0, this.bed0.z); A.yaw = this.bed0.yaw; A.plant(); s.cat.root.updateWorldMatrix(true, false); }

  /* ---------- one moment ---------- */
  // called by cabin.js just before your body gets its place
  guide(dt) {
    if (!this.on) return; const { s, S, cab: C } = this, A = s.a; this.dt = dt; this.t += dt; this.tell(dt); if (!this.on) return; for (const k in S) S[k].step(dt);
    // the last steps, and then you face him
    const t = this.spot; if (!this.there && this.ending) { C.vx *= 1 - damp(8, dt); C.vz *= 1 - damp(8, dt); } else if (!this.there) { const l = Math.hypot(C.x - t.x, C.z - t.z); if (!C.way.length) { C.x = lerp(C.x, t.x, damp(6, dt)); C.z = lerp(C.z, t.z, damp(6, dt)); C.vx *= 1 - damp(8, dt); C.vz *= 1 - damp(8, dt); C.look += wrap(t.yaw - C.look) * damp(5, dt); C.yaw += wrap(t.yaw - C.yaw) * damp(4.5, dt); } if ((l < 0.05 && Math.abs(wrap(C.yaw - t.yaw)) < 0.12) || this.t > 9) this.there = true; } else if (!this.cam.back) { C.vx = C.vz = 0; C.x = lerp(C.x, t.x, damp(6, dt)); C.z = lerp(C.z, t.z, damp(6, dt)); C.look += wrap(t.yaw - C.look) * damp(5, dt); C.yaw += wrap(t.yaw - C.yaw) * damp(5, dt); C.pitch = lerp(C.pitch, -0.5, damp(3, dt)); }
    this.yaw = C.yaw + Math.PI; this.at.set(C.x - Math.sin(C.yaw) * 0.179, this.floor, C.z - Math.cos(C.yaw) * 0.179); this.look();
    // where he looks
    if (this.eyes === 1) { this.chest(0, 1.62, 0.10, b); s.box.worldToLocal(b.applyMatrix4(this.room.matrixWorld)); A.look(b, s.held ? 0.8 : 1); } else if (this.eyes === 2) { s.o.cam.getWorldPosition(b); s.box.worldToLocal(b); A.look(b, 0.7); } else A.look(null); A.rub = 0; A.step(dt); this.look(); this.carryStep(dt);
    // where you look: at him, and cheek to cheek past him
    this.bone('head', a); if (S.cheek.x > 0.001) a.lerp(this.chest(-0.30, 1.33, 0.62, b), S.cheek.x); if (!this.look9.lengthSq()) this.look9.copy(a); this.look9.lerp(a, damp(8, dt)); this.lookW.copy(this.look9).applyMatrix4(this.room.matrixWorld); this.gaze.w = S.gaze.x; this.gaze.roll = 0.34 * S.cheek.x; this.film(dt);
  }
  // what your body does more than standing: for human.js
  pose() { if (!this.on) return null; const { S } = this; return { kneel: { k: S.kneel.x, sit: S.sit.x }, trunk: [S.bend.x, S.twist.x, S.lean.x + 0.006 * Math.sin(this.t * 0.8), S.bend.x * 0.45], gaze: S.gaze.x > 0.002 ? this.gaze : null, nod: S.nod.x * S.gaze.x }; }
  sound(n, v) { this.s.sound(n, { v }); }

  /* ---------- the picture: over your shoulder, and slowly round to where both faces are seen ---------- */
  shot(az, dist, up, at, w = 1.7) { const C = this.cam.S; C.az.go(az, w); C.dist.go(dist, w); C.up.go(up, w); C.x.go(at[0], w); C.y.go(at[1], w); C.z.go(at[2], w); }
  homeward() { this.cam.back = true; const { cab: C, bed0: B } = this; C.look = C.yaw + wrap(Math.atan2(B.x - C.x, B.z - C.z) - C.yaw); C.pitch = -0.85; }
  orbit(dx, dy) { const c1 = this.cam; c1.oa.to = clamp(c1.oa.to - dx / rad, -80, 80); c1.oe.to = clamp(c1.oe.to + (dy / rad) * 0.8, -14, 40); c1.idle = 0; c1.oa.w = c1.oe.w = 7; } // your mouse still turns the picture
  film(dt) {
    const c1 = this.cam; for (const k in c1.S) c1.S[k].step(dt); c1.idle += dt; if (c1.idle > 1.8) { c1.oa.w = c1.oe.w = 1.3; c1.oa.to = c1.oe.to = 0; } c1.oa.step(dt); c1.oe.step(dt); this.chest(0, 1.42, 0.05, a); this.bone('chest', b); if (c1.fresh) { c1.fresh = false; c1.mine.copy(a); c1.his.copy(b); } c1.mine.lerp(a, damp(4, dt)); c1.his.lerp(b, damp(3.2, dt));
    c1.m = clamp(c1.m + (c1.back ? -dt / 1.25 : dt / 1.0)); this.mix = ease(c1.m); }
  view(cam) { // cam stands where you see from in the cabin. From there it glides out, and in the end back again
    if (!this.on || this.mix < 0.0005 || this.cam.fresh) return; const c1 = this.cam, { S } = c1, dt = this.dt, tall = clamp(1.15 / cam.aspect, 1, 1.6), az = (S.az.x + c1.oa.x) * rad + this.spot.yaw + Math.PI, /* he turns while he walks, but the picture does not turn with him */ el = Math.atan2(S.up.x - S.y.x, S.dist.x) + c1.oe.x * rad, D = S.dist.x * lerp(1, tall, 0.8), at = c.lerpVectors(c1.mine, c1.his, S.z.x); at.y += S.y.x; a.set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el));
    let L = D; const { clear } = this.s.o.cab(); for (let w = 0.3; w <= D + 0.2; w += 0.08) if (!clear(b.copy(at).addScaledVector(a, w))) { L = Math.max(0.45, w - 0.22); break; } c1.L.go(L, L < c1.L.x ? 6 : 2.2); b.copy(at).addScaledVector(a, c1.L.step(dt)); M.lookAt(b, at, Y); q.setFromRotationMatrix(M).premultiply(this.room.getWorldQuaternion(q2)); b.applyMatrix4(this.room.matrixWorld); cam.position.lerp(b, this.mix); cam.quaternion.slerp(q, this.mix); }
}
const STROKE = 1.55, FUR = [['head', 0.044, 0.014], ['neck2', 0.044, 0], ['neck1', 0.050, 0], ['chest', 0.062, 0], ['sp3', 0.062, 0], ['sp2', 0.062, 0], ['sp1', 0.064, 0]]; // one stroke in seconds, and how thick he is from his head to his hips
