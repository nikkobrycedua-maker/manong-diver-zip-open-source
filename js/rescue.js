// How Unsinkable Sam is rescued, seen from outside. One quick, flowing movement through nine moments, about six and a half seconds:
// 1 you come up beside him and hold out both hands, 2 they go under his chest and his belly, 3 he leaves the wood, 4 you scoop him up out of the water, 5 you bring him close and his paws
// find your harness, 6 your arms close around him, 7 you hold him, 8 your cheek rests on his head, 9 he pushes his face into your neck.
// Nothing here is a film. Every hand, every paw and the picture follow live targets (js/hold.js), while the water, the planks and the cat move by themselves.
import { T, U, lerp, clamp, smooth, lite } from './geo.js';
import { waveH } from './water.js';
import { RAFT } from './raft.js';
import { Hold, HELD, Soft, V, Qn, rad, wrap, damp, ease } from './hold.js';

const a = V(), b = V(), c = V(), d = V(), e = V(), q = Qn();

export class Rescue extends Hold {
  constructor(sam) { super(sam); this.float = null; }

  /* ---------- it begins ---------- */
  start(from = 'sea') {
    const { s } = this, { o } = s, P = o.P, r = s.sea.p; this.ready(); this.on = true; this.wait = 0; this.frame = 0; this.S = { up: new Soft(0.20, 5), far: new Soft(0.24, 3), stand: new Soft(0.35, 5), tilt: new Soft(0, 3), roll: new Soft(0, 3), bend: new Soft(0, 5), twist: new Soft(0, 4), lean: new Soft(0, 3), turn: new Soft(0, 3), nod: new Soft(0, 4), cheek: new Soft(0, 4) };
    this.vy = 0; this.go = 1; this.press = this.weight = this.white = this.wk = this.drops = this.eyes = this.gone = 0; this.gazeP = V().copy(r); this.was = V().copy(P.pos); this.speed = V(); s.far = 1;
    // the long side of the planks that lies nearest to you. If both are as good, the one with the burning ship behind it
    const R = s.sea.raft, ship = s.sea.ship; R.updateMatrixWorld(true); a.set(P.pos.x - r.x, 0, P.pos.z - r.z).normalize(); let best = -9; for (const z of [1, -1]) { b.set(0, 0, z).transformDirection(R.matrixWorld).setY(0).normalize(); let v = b.dot(a); if (ship) { const yaw = Math.atan2(b.x, b.z) + 70 * rad; c.set(-Math.sin(yaw), 0, -Math.cos(yaw)); d.set(ship.position.x - r.x, 0, ship.position.z - r.z).normalize(); v += 0.35 * c.dot(d); } if (v > best) { best = v; this.sz = z; } }
    if (from === 'sub' || !this.free(P.pos, r)) { this.beside(P.pos, r); P.yaw = Math.atan2(P.pos.x - r.x, P.pos.z - r.z); this.cut = true; } else this.cut = false; if (from === 'sub') P.vel.set(0, 0, 0); P.vel.y = 0; P.pitch = 0; this.base = P.yaw; this.edge(0, 0.24, a); this.gone = Math.hypot(P.pos.x - a.x, P.pos.z - a.z); this.yaw = P.yaw; this.at.copy(P.pos);
    if (from === 'sub') { P.pos.y = waveH(P.pos.x, P.pos.z, U.time.value) + 0.16; this.sprays(P.pos, 0.6); } else { this.S.up.set(clamp(P.pos.y - waveH(P.pos.x, P.pos.z, U.time.value), -2.5, 0.4)); this.S.stand.set(0.1); }
    this.float = s.float = { w: 0.12, stand: 0.35, tilt: 0, roll: 0, pose: { trunk: [0, 0, 0], gaze: { p: this.gazeP, k: 60, part: 0.9, roll: 0 }, nod: 0, tread: 1 } }; this.film(); this.run = this.story(); o.seen();
  }
  // is there nothing in the way between you and him?
  free(p, r) { const { hull } = this.s.o; for (let k = 0; k < 14; k++) { e.copy(p).lerp(r, k / 14).y = r.y - 0.3; if (hull(e) < 0.5) return false; } return Math.hypot(p.x - r.x, p.z - r.z) < 6.5; }
  // where you come up when you leave the submarine: close to the planks, with nothing in the way
  beside(p, r) {
    const { hull } = this.s.o, t = U.time.value; let best = 1e9; const x0 = p.x, z0 = p.z; for (let i = 0; i < 220; i++) { const l = 1.7 + 0.25 * Math.floor(i / 44), f = (i % 44) * 0.1428; d.set(r.x + Math.cos(f) * l, 0, r.z + Math.sin(f) * l); d.y = waveH(d.x, d.z, t) - 0.3; const h = hull(d); let v = 0.35 * Math.hypot(d.x - x0, d.z - z0) + 0.8 * (l - 1.7) + 9 * Math.max(0, 1.1 - h); this.sideW(b); v += 0.9 * (1 - ((d.x - r.x) * b.x + (d.z - r.z) * b.z) / l); for (let k = 1; k < 10; k++) { e.copy(d).lerp(r, k / 10).y = d.y; v += 4 * Math.max(0, 0.9 - hull(e)); } if (v < best) { best = v; p.copy(d); } }
  }
  // from which side the picture shows both of you, with no hull and no rock in between: 1 your right side, -1 your left side
  clear() { const { o } = this.s, r = this.s.sea.p; let best = 1e9, to = 1; this.sideW(c); const y0 = Math.atan2(c.x, c.z); for (const s of [1, -1]) { let v = s < 0 ? 0.6 : 0; for (const az of [40, 70, 100, 130, 150]) { const f = y0 + s * az * rad; for (let k = 0.6; k <= 2.2; k += 0.4) { b.set(r.x + c.x * 0.6 + Math.sin(f) * k, r.y + 0.6, r.z + c.z * 0.6 + Math.cos(f) * k); if (o.hull(b) < 0.4 || o.rock(b.x, b.y, b.z) < 0.4) v += 1; } } if (v < best) { best = v; to = s; } } return to; }
  stop() { if (!this.on) return; this.on = false; const B = this.s.sea.body; if (B) B.hand = null; this.s.o.unseen(); }

  // you turn towards the picture. Sam lies on your left arm and looks to your right, so from your left side you turn further, and his face is seen from both sides
  turn(deg) { this.S.turn.go(this.side > 0 ? -deg : deg * 1.62, this.side > 0 ? 2.6 : 3.0); }

  /* ---------- the nine moments ---------- */
  *story() {
    const { s, S } = this, A = s.a, mark = (n) => { this.frame = n; };
    // F01: beside the planks, treading water, both hands held out. He turns to you
    mark(1); s.cw.stop = true; A.pose(HELD.watch, 0.45); A.shiver = 0.9; A.curious = 0; this.eyes = 1; this.goto('R', this.offer, 1.10).goto('L', this.offer, 1.30); S.up.go(0.52); S.stand.go(1); S.bend.go(0.10); A.walk([this.near(0.17)], 0.55); this.shot(40, 1.44, 0.48, [0.04, -0.27, 0.58], 4); s.sound('mew', { v: 0.5 }); A.meow(0.45, 0.6);
    yield () => !A.walking || this.t > 0.7; A.stop(); A.face(this.toward()); yield () => this.gone < 0.42 || this.t > 2.2; yield 0.18;
    // F02: under his chest and under his belly
    mark(2); this.goto('R', this.under, 0.50).goto('L', this.under, 0.58); S.bend.go(0.27); S.up.go(0.47); A.pose(HELD.lean, 0.40); A.shiver = 0.5; this.press = 1; this.shot(54, 1.24, 0.34, [0.02, -0.28, 0.60], 2.6); yield 0.52;
    // F03: his chest comes up first, and his paws hold on to your wrists
    mark(3); this.weight = 1; A.pose(HELD.rise, 0.34); this.hold4(this.wrists, 9); S.up.go(0.58); S.bend.go(0.12); yield 0.24; this.take(s.o.scene); this.goto('R', this.ribs, 0.45).goto('L', this.ribs, 0.45); this.carry(this.high, 0.62); A.pose(HELD.hang, 0.45); s.sound('drip', { v: 0.6 }); this.splash(0.7); this.press = 0; this.shot(66, 1.16, 0.25, [0.0, -0.27, 0.60], 2.6); yield 0.40;
    // F04: up out of the water, and toward you
    mark(4); this.carry(this.scoop, 0.70); S.up.go(0.70, 6); S.bend.go(-0.05); S.tilt.go(-0.04); S.far.go(0.62); this.turn(26); this.splash(1.1); s.sound('wave', { v: 0.35 }); yield 0.16; this.goto('R', this.seat, 0.52); this.hold4(this.harness, 6); this.shot(71, 1.10, 0.18, [0.0, -0.26, 0.55], 2.6); yield 0.34;
    // F05: close to your chest. His paws find your harness
    mark(5); this.carry(this.near2, 0.60); A.pose(HELD.close, 0.42); yield 0.10; this.goto('L', this.behind, 0.60); S.tilt.go(0); S.bend.go(0.02); this.turn(56); A.shiver = 0.25; this.shot(74, 1.05, 0.14, [0.0, -0.25, 0.55], 2.6); yield 0.40;
    // F06: both arms around him, and you look down at him
    mark(6); this.carry(this.arms, 0.75); A.pose(HELD.hug, 0.60); this.hold4(this.rest4, 6); S.nod.go(0.10); S.up.go(0.64, 3); this.turn(82); A.purrTo = 0.5; this.shot(74, 0.98, 0.11, [0.0, -0.24, 0.55], 2.4); yield 0.62;
    // F07: a warm, safe hug
    mark(7); this.goto('L', this.nape, 0.80); S.bend.go(0.07, 3); S.lean.go(0.03); this.eyes = 2; A.shiver = 0.08; A.purrTo = 0.8; A.blink(0.4); this.shot(72, 0.92, 0.09, [0.0, -0.22, 0.55], 2.2); yield 0.62;
    // F08: your cheek and your mask against his head
    mark(8); this.carry(this.cheekP, 0.85); S.cheek.go(1); S.nod.go(0.06); A.pose(HELD.cheek, 0.60); this.eyes = 0; A.look(null); A.purrTo = 1; A.shiver = 0; this.shot(70, 0.84, 0.07, [0.0, -0.19, 0.55], 2.2); yield 0.38; A.blink(0.8); yield 0.44;
    // F09: he pushes his face into your neck
    mark(9); this.carry(this.neck, 0.90); A.pose(HELD.nuzzle, 0.75); this.hold4(this.shoulder, 5); S.nod.go(0.05); S.cheek.go(0.85); this.shot(66, 0.79, 0.07, [0.0, -0.17, 0.55], 2); yield 0.55; s.sound('trill', { v: 0.3 }); yield 0.65;
    // a last quiet moment, and everything turns white
    yield 0.45; this.white = 1; yield () => this.wk >= 1; s.w = 1; this.stop(); s.arrive();
  }

  /* ---------- one moment ---------- */
  // called before the picture is put together: the water, the planks, the cat and you
  guide(dt) {
    const { s, S } = this, { sea, o } = s, A = s.a, P = o.P, t = U.time.value; this.t += dt; sea.update(dt, t, true, P.pos); s.fed = true; s.t0 = t; sea.raft.updateMatrixWorld(true);
    if (!this.tell(dt)) return;
    for (const k in S) S[k].step(dt); const p = P.pos;
    // to the planks with strong kicks. The water takes some of the speed, and then he stays beside them
    this.edge(0, S.far.x, a); const dx = a.x - p.x, dz = a.z - p.z, l = Math.hypot(dx, dz), v = Math.min(4.4, l * 3.4), k = damp(l > 0.8 ? 5 : 8, dt); this.gone = l; s.far = clamp(l); P.vel.x = lerp(P.vel.x, (dx / (l || 1)) * v, k); P.vel.z = lerp(P.vel.z, (dz / (l || 1)) * v, k); P.vel.y = 0; p.x += P.vel.x * dt; p.z += P.vel.z * dt;
    // the water carries him: he rides on the wave a little late, like everything that floats, and Sam's weight pushes him down a little
    const w = waveH(p.x, p.z, t) + S.up.x - (s.held ? 0.02 : 0), n0 = Math.ceil(dt * 120); for (let i = 0, h = dt / n0; i < n0; i++) { this.vy += ((w - p.y) * 90 - this.vy * 13) * h; p.y += this.vy * h; } if (Math.abs(w - p.y) > 0.6) p.y = lerp(p.y, w, damp(6, dt));
    // which way he faces
    this.sideW(b); const near = smooth(2.2, 0.5, l), y0 = Math.atan2(p.x - sea.p.x, p.z - sea.p.z), y1 = Math.atan2(b.x, b.z), want = y0 + wrap(y1 - y0) * near; this.base += wrap(want - this.base) * damp(4.5, dt); P.yaw += wrap(want + S.turn.x * rad - P.yaw) * damp(5, dt); P.pitch = lerp(P.pitch, 0, damp(6, dt)); this.speed.subVectors(p, this.was).divideScalar(Math.max(dt, 1e-3)); this.was.copy(p); this.yaw = P.yaw; this.at.copy(p);
    // his hands and Sam's weight push the planks down. When Sam leaves them, they come up and rock
    const B = sea.body; B.hand ||= { m: 0, x: 0, y: 0.05, z: 0 }; B.hand.z = this.sz * 0.34; B.hand.x = 0; B.hand.m = lerp(B.hand.m, this.press ? 1.8 : 0, damp(5, dt)); B.load.m = lerp(B.load.m, s.held ? 0 : this.weight ? 2.4 : 4.6, damp(s.held ? 12 : 6, dt)); if (!s.held) { B.load.x = A.at.x; B.load.z = A.at.z; }
    // Sam
    if (this.eyes === 1) { b.copy(p).y -= 0.03; s.box.worldToLocal(b); A.look(b.clone(), s.held ? 0.8 : 1); } else if (this.eyes === 2) { o.cam.getWorldPosition(b); s.box.worldToLocal(b); A.look(b.clone(), 0.75); } A.free3 = (r) => this.loose(r, dt); A.rub = 0; A.step(dt); s.cw.t += dt; s.cw.water(dt); this.look(); this.carryStep(dt); if (s.held) this.drip(dt);
    o.purr(A.purr * 0.8, s.held ? this.C.p : sea.p); this.film2(dt); this.face(dt);
  }

  /* ---------- places ---------- */
  sideW(o) { return o.set(0, 0, this.sz).transformDirection(this.s.sea.raft.matrixWorld).setY(0).normalize(); } // from the planks to you
  edge(x, out, o) { this.sideW(b); return o.set(x * this.sz, 0, this.sz * RAFT.z).applyMatrix4(this.s.sea.raft.matrixWorld).addScaledVector(b, out).setY(0); }
  toward() { return Math.atan2(0, this.sz); } // so that he looks at you
  near(z) { return { x: 0.0, z: z * this.sz }; }


  /* ---------- drops, splashes, and the light on the water around him ---------- */
  drip(dt) { const { s } = this, w = s.cat, R = Math.random, much = 120 * (1 - smooth(0.2, 3.4, this.t - this.took)) + 5; this.drops += much * dt; while (this.drops > 1) { this.drops--; const k = ['wristL', 'wristR', 'footL', 'footR', 'btoeL', 'btoeR', 'tail5', 'tail8', 'hips', 'sp2'][Math.floor(R() * 10)]; if (s.ID[k] === undefined) continue; b.copy(w.wp[s.ID[k]]).add(c.set((R() - 0.5) * 0.03, -0.012, (R() - 0.5) * 0.03)).applyMatrix4(w.root.matrixWorld); s.sea.spray.add(b, (R() - 0.5) * 0.12, -0.1 * R(), (R() - 0.5) * 0.12, 0.004 + 0.007 * R() * R(), 1); } }
  sprays(p, big) { const { sea } = this.s, R = Math.random, n = Math.round((lite ? 70 : 230) * big); for (let i = 0; i < n; i++) { const f = R() * 6.283, r = 0.06 + 0.18 * R(), k = 0.2 + 0.7 * R(); a.set(p.x + Math.cos(f) * r, waveH(p.x, p.z, U.time.value) + 0.02, p.z + Math.sin(f) * r); sea.spray.add(a, Math.cos(f) * k, 0.6 + 1.7 * R() * Math.sqrt(big), Math.sin(f) * k, 0.005 + 0.013 * R() ** 2, 1.1); } }
  splash(big) { this.you(0, 0, 0.46, d); this.sprays(d, big); } // between you and the planks
  foam() { const v = Math.hypot(this.s.o.P.vel.x, this.s.o.P.vel.z), sw = 1 - (this.S?.stand.x ?? 1); return { a: lerp(0.24, 0.62, sw), b: 0.22, full: 2.2 + 2 * clamp(v), reach: 0.14 + 0.22 * clamp(v / 2) }; }

  /* ---------- the picture ---------- */
  // az: from behind you (0) round your side to the front (180). dist, up: how far and how high. at: what it looks at: to your right, up from your eyes, and how far from you to him (0 you, 1 him)
  shot(az, dist, up, at, w = 1.3) { const c1 = this.cam.S; c1.az.go(az, w); c1.dist.go(dist, w); c1.up.go(up, w); c1.x.go(at[0], w); c1.y.go(at[1], w); c1.z.go(at[2], w); }
  film() { const c1 = this.s.o.cam; this.side = this.clear(); this.tiltTo = 0.34; this.cam = { S: { az: new Soft(26), dist: new Soft(2.5), up: new Soft(0.7), x: new Soft(0.05), y: new Soft(-0.10), z: new Soft(0.6) }, cut: true, cat: V(), ref: V(), eye: V(), at: V(), oa: new Soft(0, 7), oe: new Soft(0, 7), idle: 9, L: new Soft(2.5, 4), lift: new Soft(0, 5), from: this.cut ? null : { p: c1.getWorldPosition(V()), q: c1.getWorldQuaternion(Qn()), t: 0 } }; }
  // your mouse or your finger still turns the picture. When you let go, it slowly comes back
  orbit(dx, dy) { if (!this.on) return; const c1 = this.cam; c1.oa.to = clamp(c1.oa.to - dx / rad, -70, 85); c1.oe.to = clamp(c1.oe.to + (dy / rad) * 0.8, -16, 42); c1.idle = 0; c1.oa.w = c1.oe.w = 7; }
  film2(dt) { const c1 = this.cam, { P } = this.s.o; for (const k in c1.S) c1.S[k].step(dt); if (c1.cut) { for (const k in c1.S) { c1.S[k].x = c1.S[k].m = { az: 26, dist: 2.4, up: 0.7, x: 0.05, y: -0.10, z: 0.6 }[k]; } this.bone('chest', c1.cat); c1.ref.copy(P.pos).y = waveH(P.pos.x, P.pos.z, U.time.value) + this.S.up.to; } c1.idle += dt; if (c1.idle > 1.6) { c1.oa.w = c1.oe.w = 1.4; c1.oa.to = c1.oe.to = 0; } c1.oa.step(dt); c1.oe.step(dt); const kh = damp(8, dt), kv = damp(lerp(4.5, 2.4, clamp((c1.S.dist.x - 0.8) / 0.6)), dt); c1.ref.x += (P.pos.x - c1.ref.x) * kh; c1.ref.z += (P.pos.z - c1.ref.z) * kh; c1.ref.y += (P.pos.y - c1.ref.y) * kv; this.bone('chest', a); c1.cat.lerp(a, damp(7, dt)); if (this.white) { this.wk = clamp(this.wk + dt / 1.5); this.s.w = smooth(0, 1, this.wk); } } // it does not nod with every wave
  view(cam, dt) {
    if (!this.on) return; const c1 = this.cam, { S } = c1, { o } = this.s, t = U.time.value, tall = clamp(1.25 / cam.aspect, 1, 1.75), slim = clamp((1.25 - cam.aspect) / 0.75), a0 = S.az.x * (1 - 0.5 * slim * smooth(0.5, 2, this.gone)), az = (a0 + c1.oa.x) * rad * this.side + this.base, wide = 0.4 * clamp(this.gone, 0, 3.2) * Math.sin(a0 * rad) ** 2 * (1 - 0.4 * slim), el = Math.atan2(S.up.x - S.y.x, S.dist.x) + c1.oe.x * rad, D = (S.dist.x + wide * 0.9) * lerp(1, tall, 0.7), k = Math.cos(this.base), n = Math.sin(this.base), sx = S.x.x * (1 - slim) * this.side, at = c1.at.set(lerp(c1.ref.x, c1.cat.x, S.z.x) + sx * k, c1.ref.y + S.y.x, lerp(c1.ref.z, c1.cat.z, S.z.x) - sx * n); /* between the two of you. While you are still on your way, the picture is wide enough for both */
    a.set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el));
    let L = D; for (let w = 0.5; w <= D + 0.3; w += 0.25) { b.copy(at).addScaledVector(a, w); if (o.hull(b) < 0.3 || o.rock(b.x, b.y, b.z) < 0.4) { L = Math.max(0.7, w - 0.3); break; } } if (c1.cut) c1.L.set(L); c1.L.go(L, L < c1.L.x ? 7 : 2.2); b.copy(at).addScaledVector(a, c1.L.step(dt)); const low = waveH(b.x, b.z, t) + 0.30, need = Math.max(0, low - b.y); if (c1.cut) c1.lift.set(need); c1.lift.go(need, need > c1.lift.x ? 6 : 1.8); b.y = Math.max(b.y + c1.lift.step(dt), waveH(b.x, b.z, t) + 0.16);
    cam.position.copy(b); cam.up.set(0, 1, 0); cam.lookAt(at); const f = c1.from; if (f) { f.t += dt / 0.75; const u = ease(f.t); cam.position.lerpVectors(f.p, b, u); q.copy(cam.quaternion); cam.quaternion.copy(f.q).slerp(q, u); if (f.t >= 1) c1.from = null; } c1.cut = false; /* from where your eyes were, the picture glides out behind you */
  }
  // his face and his back: where he looks, and how he bends
  face(dt) {
    const { s, S, float: F } = this; F.w = 0.12; F.stand = S.stand.x; F.tilt = S.tilt.x + 0.02 * Math.sin(this.t * 1.1); F.roll = S.roll.x + 0.014 * Math.sin(this.t * 0.9 + 1); F.pose.trunk[0] = S.bend.x; F.pose.trunk[1] = S.twist.x; F.pose.trunk[2] = S.lean.x + 0.010 * Math.sin(this.t * 0.8); F.pose.nod = S.nod.x; s.head(a); if (S.cheek.x > 0.001) { this.chest(-0.30, 1.33, 0.62, b); a.lerp(b, S.cheek.x); } this.gazeP.lerp(a, damp(this.t < 0.5 ? 14 : 9, dt)); F.pose.gaze.roll = this.tiltTo * S.cheek.x; /* cheek to cheek he looks past him */
  }
}
void T;
