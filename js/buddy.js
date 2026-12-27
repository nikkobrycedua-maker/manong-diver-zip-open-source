// A dolphin that comes over to play. It sees you, swims beside you, circles you, spins, looks you in the eye, and then goes on swimming with you until one of you has had enough.
// Nothing here is a fixed film: every moment has a wish (where it wants to be), and the dolphin swims there with a real body that needs time to turn, speed up and slow down.
import { T, clamp, lerp, smooth, TAU } from './geo.js';
import { rock, slope } from './terrain.js';

export const PLAYFUL = new Set(['spotdolphin', 'dolphin', 'bottlenose']);
// For each kind of gear: how close you must come, how wide your body is, how far to the side and ahead it swims with you, how wide it circles, how close its nose comes, and how fast it is willing to go
const FIT = {
  scuba: { see: 9, r: 0.42, back: 1.5, side: 1.4, ahead: 2.7, ring: 2.4, nose: 2.15, gap: 1.2, fast: 7.5, lost: 17 },
  suit: { see: 10, r: 0.75, back: 0.4, side: 1.7, ahead: 2.9, ring: 2.7, nose: 2.4, gap: 1.5, fast: 8.5, lost: 19 },
  sub: { see: 18, r: 2.5, back: 8.6, side: 3.4, ahead: 7.4, ring: 3.0, nose: 5.6, gap: 3.5, fast: 11, lost: 34 },
};
const V = () => new T.Vector3(), UP = V().set(0, 1, 0), a = V(), b = V(), c = V(), n = V(), goal = V(), pace = V(), wish = V(), ctr = V(), q = new T.Quaternion(), S = V(), R = Math.random, pick = (L) => L[Math.floor(R() * L.length)], sway = (t, p) => Math.sin(t + p) * 0.6 + Math.sin(t * 0.43 + p * 2.3) * 0.4;

export class Buddy {
  constructor(on) { this.on = on; this.stage = ''; this.cool = 0; this.p = V(); this.v = V(); this.f = V(); this.w = V(); this.q = new T.Quaternion(); this.fwd = V(); this.side = V(); this.vel = V(); this.blow = V(); }
  get near() { return !!this.stage && this.stage !== 'home'; }

  // Every frame. me: { p, v, yaw, kind, ok, walls }. walls: long round things it must swim around, as [from, to, how thick]
  update(dt, t, life, me) {
    this.cool -= dt; if (!this.stage) { if (this.cool <= 0 && me.ok) this.search(life, me); if (!this.stage) return; }
    const pod = this.pod; if (life.pods.get(pod.home.key) !== pod) { this.stage = ''; return; } // it went with its group
    dt = Math.min(dt, 0.06); const F = this.F = FIT[me.kind]; this.t += dt; this.age += dt;
    // how you move, without the jerks
    a.set(-Math.sin(me.yaw), 0, -Math.cos(me.yaw)); this.fwd.lerp(a, 1 - Math.exp(-dt * 1.6)); if (this.fwd.lengthSq() < 0.02) this.fwd.copy(a); a.copy(this.fwd).normalize(); this.side.set(-a.z, 0, a.x); this.F1 = this.F1 || V(); this.F1.copy(a); this.vel.lerp(me.v, 1 - Math.exp(-dt * 2.2));
    ctr.copy(me.p); ctr.y -= me.kind === 'sub' ? 0.2 : 0.15; const d = this.p.distanceTo(ctr), deep = -me.p.y;
    if (this.stage !== 'home') { this.away = d > F.lost || !me.ok ? (this.away || 0) + dt : 0; if (this.away > 2.5 || deep > pod.sp.r[1] + 14 || (!me.ok && this.away > 0.6)) this.leave(); }
    this[this.stage](dt, t, me, d);
    if (this.stage) { this.swim(dt, t, me, d); this.show(dt, me); }
  }
  search(life, me) {
    const F = FIT[me.kind]; if (me.v.length() > 10) return; let best = null, bd = F.see;
    for (const pod of life.pods.values()) if (PLAYFUL.has(pod.sp.id) && pod.dist < F.see + 1 && pod.w !== undefined) for (const k of pod.kids) { const d = k.p.distanceTo(me.p); if (k.M && d < bd && d > F.gap * 0.7) { bd = d; best = [pod, k]; } }
    if (!best) return; const [pod, k] = best, s = this.s = pod.size * k.s; this.pod = pod; this.k = k; k.free = true; pod.guest = k; this.p.copy(k.p); this.f.copy(k.f); this.v.copy(k.go || k.f).clampLength(0, 3); this.speed = this.v.length(); this.w.set(0, 0, 0); k.M.decompose(a, this.q, S); this.t = 0; this.age = 0; this.round = 0; this.bend = [k.st.w[2], k.st.w[3]]; this.look = 0; this.lean = 0; this.spin = 0; this.spun = 0; this.push = 0; this.away = 0; this.fwd.set(-Math.sin(me.yaw), 0, -Math.cos(me.yaw)); this.vel.copy(me.v);
    this.side.set(-this.fwd.z, 0, this.fwd.x); this.hand = Math.sign(a.subVectors(this.p, me.p).dot(this.side)) || 1; this.seed = R() * 50; this.plan(); this.go('notice'); this.on.meet?.(pod.sp);
  }
  // A new game every time: how long each part takes, which way round, how steep, and in which order
  plan() { const j = () => 0.92 + 0.16 * R(); this.T = { notice: 4 * j(), beside: 4 * j(), play: 6 * j(), friend: 4 * j(), along: 20 + 16 * R() }; this.tilt = (R() - 0.5) * (R() < 0.3 ? 2.0 : 0.8); this.first = pick(['ring', 'cross']); this.twist = pick([-1, 1]) * (R() < 0.25 ? 2 : 1); this.nods = 2 + Math.floor(R() * 2); this.tease = R(); }
  go(stage) { this.stage = stage; this.t = 0; this.part = ''; this.rang = 0; }
  leave() { if (this.stage === 'home') return; this.go('home'); this.cool = 40 + 25 * R(); this.call('whistle'); }
  call(kind) { this.on.call?.(kind, this.p, this.pod.sp.id); this.puff = kind === 'click' ? 0 : 0.5; }
  // says something once in this part, after this many seconds
  at(sec, i, kind) { if (this.t > sec && this.rang === i) { this.rang++; this.call(kind); } }

  /* ---------- the parts of the game ---------- */
  notice(dt, t, me, d) { // it slows down, turns its head to you and has a look, and then swims over in a soft curve
    this.at(0.35, 0, 'whistle'); this.at(2.2, 1, 'click'); const T1 = this.T.notice; this.look = smooth(0, 0.7, this.t);
    if (this.t < 0.95) { this.want(a.subVectors(ctr, this.p).setLength(0.7).addScaledVector(this.f, 0.5), 1.1, 1.2); return; }
    this.beside(dt, t, me, d, 1); if (this.t > T1) { this.t = 0; this.stage = 'beside'; this.rang = 0; }
  }
  beside(dt, t, me, d, coming = 0) { // along with you at your own speed, a little ahead so that you can see each other
    const F = this.F, still = smooth(1.1, 0.45, this.vel.length()), s = this.seed; if (!coming) { this.at(1.1, 0, 'click'); this.look = 0.25 + 0.35 * smooth(0.2, 0.8, sway(t * 0.8, s)); if (this.t > this.T.beside) return this.go('play'); }
    if (still > 0.5 && !coming) return this.idle(t, 1.0);
    goal.copy(ctr).addScaledVector(this.side, this.hand * (F.side + 0.28 * sway(t * 0.7, s))).addScaledVector(this.F1, F.ahead + 0.55 * sway(t * 0.5, s + 2)); goal.y += 0.3 * sway(t * 0.6, s + 4) - 0.1;
    this.reach(this.vel, coming ? 0.9 : 1.15, coming ? 4.2 : 3.2, 1.9);
  }
  idle(t, v) { // you hang still: it swims slow rounds in front of you
    const F = this.F, r = F.ring * 0.72; a.copy(ctr).addScaledVector(this.F1, F.gap + r + 0.7); a.y += 0.35 * sway(t * 0.4, this.seed); this.look = 0.55; this.ring(a, r, 0.25 * sway(t * 0.15, this.seed + 1), v * (0.9 + 0.25 * sway(t * 0.6, this.seed + 3)), 1.7);
  }
  // swims a round about a point. It starts wherever it is now, so the way in is smooth
  ring(mid, r, tilt, v, turn) {
    b.subVectors(this.p, mid); const x = b.dot(this.side), z = b.dot(this.F1), dir = this.dir ||= Math.sign(x * this.f.dot(this.F1) - z * this.f.dot(this.side)) || 1; const ph = Math.atan2(z, x) + dir * clamp(v / r, 0.3, 1.6) * 0.42, C = Math.cos(ph), D = Math.sin(ph);
    goal.copy(mid).addScaledVector(this.side, C * r).addScaledVector(this.F1, D * r); goal.y += Math.sin(tilt) * r * C; v *= 0.45; pace.copy(this.side).multiplyScalar(-D * dir * v).addScaledVector(this.F1, C * dir * v); pace.y -= Math.sin(tilt) * D * dir * v; pace.add(this.vel); this.reach(pace, 1.4, v * 2.2 + 1.4, turn, 1);
  }
  play(dt, t, me) { // round you, across your view with a spin, and back
    const F = this.F, T1 = this.T.play, half = this.first === 'ring' ? 0.56 : 0.46, one = this.t < T1 * half, now = one ? this.first : this.first === 'ring' ? 'cross' : 'ring', u = one ? this.t / (T1 * half) : (this.t / T1 - half) / (1 - half);
    this.at(0.2, 0, 'whistle'); this.at(T1 * 0.55, 1, 'squeak'); this.look = 0.2; if (this.part !== now) { this.part = now; this.dir = 0; this.from = this.a = 0; if (now === 'cross') { this.hand = Math.sign(a.subVectors(this.p, ctr).dot(this.side)) || this.hand; this.spun = 0; } }
    if (now === 'ring') { a.copy(ctr).addScaledVector(this.F1, me.kind === 'sub' ? 8.5 : 0.7); this.ring(a, F.ring * (me.kind === 'sub' ? 0.95 : 1), this.tilt, 3.1 + 0.5 * this.tease, 2.5); }
    else { // from one side to the other in front of you, rolling once around its own length
      const x = lerp(1, -0.75, smooth(0, 0.95, u)) * this.hand; goal.copy(ctr).addScaledVector(this.side, x * (F.ring + 0.4)).addScaledVector(this.F1, F.nose + 0.7 + 0.5 * Math.cos(x * 1.4)); goal.y += 0.45 * Math.sin(u * 3.1) * (this.tilt > 0 ? 1 : -1); pace.copy(this.vel).addScaledVector(this.side, -this.hand * 2.6); this.reach(pace, 1.6, 4.4, 2.6);
      if (u > 0.22 && !this.spun) { this.spun = 1; this.spin = this.twist * TAU; }
    }
    if (this.t > T1) { this.hand = Math.sign(a.subVectors(this.p, ctr).dot(this.side)) || this.hand; this.dir = 0; this.go('friend'); }
  }
  friend(dt, t, me) { // close to you, face to face when you hang still, or shoulder to shoulder when you swim. It nods and leans its head
    const F = this.F, T1 = this.T.friend, still = this.vel.length() < 0.9, k = smooth(0.5, 1.2, this.t) * smooth(T1, T1 - 0.6, this.t), m = this.t - 1; this.at(0.9, 0, 'chatter'); this.at(2.4, 1, 'squeak'); this.at(3.2, 2, 'click');
    this.nod = k * Math.sin(m * TAU * this.nods / 2.6) * (m > 0 && m < 2.6 ? 1 : 0); this.tip = k * 0.32 * sway(t * 1.5, this.seed) * (still ? 1 : 0) - (still ? 0 : k * 0.45 * this.hand); this.look = still ? 0.35 : 0.8;
    if (still) { goal.copy(ctr).addScaledVector(this.F1, F.nose).addScaledVector(this.side, this.hand * 0.3 + 0.12 * sway(t * 0.8, 1)); goal.y += 0.06 * sway(t, 3); this.reach(this.vel, 1.3, lerp(4.2, 1.6, smooth(0.6, 1.8, this.t)), 2.6); a.subVectors(ctr, this.p); const l = this.p.distanceTo(goal); if (l > 1.5) this.face = null; else if (l < 0.8 || this.face) this.face = (this.face || V()).copy(a).normalize(); }
    else { this.face = null; goal.copy(ctr).addScaledVector(this.side, this.hand * (F.gap - 0.05)).addScaledVector(this.F1, F.ahead * 0.75); this.reach(this.vel, 1.5, 4, 2.3); }
    if (this.t > T1) { this.nod = this.tip = 0; this.face = null; this.round++; this.go('along'); }
  }
  along(dt, t, me, d) { // it stays with you. Now and then it changes sides or dips under you, and after a while it wants to play again
    const F = this.F, s = this.seed, still = this.vel.length() < 0.7; this.look = 0.2 + 0.4 * smooth(0.3, 0.9, sway(t * 0.5, s)); this.at(6 + 5 * this.tease, 0, 'whistle'); this.at(15 + 5 * this.tease, 1, 'click'); if (!this.swap || this.age > this.swap) { if (this.swap) this.hand *= -1; this.swap = this.age + 8 + 9 * R(); }
    if (still) this.idle(t, 0.9); else { this.dir = 0; goal.copy(ctr).addScaledVector(this.side, this.hand * (F.side + 0.35 + 0.5 * sway(t * 0.4, s))).addScaledVector(this.F1, F.ahead + 0.9 * sway(t * 0.3, s + 2)); goal.y += 0.6 * sway(t * 0.35, s + 4) - 0.2; if (a.subVectors(this.p, ctr).dot(this.side) * this.hand < 0.6) goal.addScaledVector(this.F1, F.nose * 0.7).y -= 0.7; this.reach(this.vel, 0.85, 2.8, 1.6); }
    if (this.t > this.T.along) { if (this.round >= 3) return this.leave(); if (d < this.F.lost * 0.6) { this.plan(); this.dir = 0; this.hand = Math.sign(a.subVectors(this.p, ctr).dot(this.side)) || 1; this.go('beside'); this.T.beside *= 0.5; } }
  }
  home(dt, t, me, d) { // back to its own group
    const k = this.k, h = k.slot; this.look = 0; this.face = null; this.nod = this.tip = 0; if (!h) return this.want(a.copy(this.f).multiplyScalar(2), 1.4, 1); goal.copy(h); const l = goal.distanceTo(this.p); this.reach(pace.copy(k.hope).multiplyScalar(this.pod.v), 0.5, 4.5, 1.3);
    if (l < 1.6 || (this.t > 12 && d > 55)) { if (l >= 1.6) this.p.copy(h); k.free = false; this.pod.guest = null; k.q = (k.q || V()).copy(this.p); k.go = (k.go || V()).copy(this.v); k.f.copy(this.f); k.o?.set(0, 0, 0); k.ov?.set(0, 0, 0); k.at = null; this.stage = ''; }
  }

  /* ---------- the body ---------- */
  want(v, turn, acc) { wish.copy(v); this.turn = turn; this.acc = acc; }
  reach(v, k, most, turn, tight = 0) { // swim to "goal", which itself moves at v
    wish.subVectors(goal, this.p).multiplyScalar(k); const l = wish.length(); if (l > most) wish.multiplyScalar(most / l); wish.add(v); this.turn = turn; this.acc = 2.6 + 0.8 * tight; }
  swim(dt, t, me, d) {
    const s = this.s, F = this.F, f = this.f; let tight = 0;
    // room: rock, the sea floor, the surface, you, and the submarine. It looks where it will be in a moment
    for (const e of [0.9, 0.35, -0.3]) { a.copy(this.p).addScaledVector(f, s * 0.4 * Math.sign(e)).addScaledVector(this.v, Math.max(0, e)); const need = 0.95 + s * 0.12, r = rock(a.x, a.y, a.z); if (r < need) { slope(a.x, a.y, a.z, n, 0.7); wish.addScaledVector(n, (need - r) * 2.6); tight = Math.max(tight, need - r); } }
    const top = -0.45 - s * 0.12, roof = Math.abs(this.p.x) < 11.5 && Math.abs(this.p.z) < 7.5 ? -2.3 : top; a.copy(this.p).addScaledVector(this.v, 0.6); if (a.y > roof) wish.y -= (a.y - roof) * 3; if (this.p.y > roof) this.p.y += (roof - this.p.y) * (1 - Math.exp(-dt * 3));
    this.room(me.p, a.copy(me.p).addScaledVector(this.F1, -F.back), F.r + s * 0.11 + (this.stage === 'friend' ? 0.12 : 0.32), dt); for (const [A, B, r] of me.walls || []) this.room(A, B, r + s * 0.11 + 0.3, dt);
    // turning: it needs time to start a turn and time to end it
    const v1 = wish.length(), go = this.face && v1 < this.vel.length() + 0.9 ? c.copy(this.face) : v1 > 0.12 ? c.copy(wish).multiplyScalar(1 / v1) : c.copy(f), lim = this.stage === 'play' ? 0.85 : 0.6; if (Math.abs(go.y) > lim) { go.y = lim * Math.sign(go.y); go.normalize(); }
    const co = clamp(f.dot(go), -1, 1), ang = Math.acos(co); n.crossVectors(f, go); if (n.lengthSq() < 1e-5) n.copy(UP).multiplyScalar(this.hand); n.normalize(); if (ang > 2.2) n.lerp(b.set(0, Math.sign(n.y || 1), 0), 0.7).normalize(); // to turn right round it goes sideways, not over its back
    const top2 = this.turn * lerp(1, 0.75, smooth(3, 8, this.speed)); n.multiplyScalar(Math.min(top2, ang * 2.6)); this.w.lerp(n, 1 - Math.exp(-dt * (4 + 3 * tight)));
    const wl = this.w.length(); if (wl > 1e-5) { q.setFromAxisAngle(a.copy(this.w).multiplyScalar(1 / wl), wl * dt); this.q.premultiply(q); }
    f.set(0, 0, 1).applyQuaternion(this.q).normalize();
    // speed: the tail pushes it on, the water slows it down
    const to = Math.min(F.fast, v1) * (this.face ? 1 : lerp(0.5, 1, smooth(-0.3, 0.7, co))), up = to > this.speed, was = this.speed; this.speed += clamp(to - this.speed, -(1.5 + this.speed * 0.5) * dt, this.acc * (1 + 0.25 * this.speed) * dt); this.push = lerp(this.push, up ? clamp((this.speed - was) / dt / 3) : 0, 1 - Math.exp(-dt * 4));
    if (this.face && v1 < this.vel.length() + 0.9) a.copy(wish); else a.copy(f).multiplyScalar(this.speed); this.v.lerp(a, 1 - Math.exp(-dt * 3.6)); this.p.addScaledVector(this.v, dt); { const r = slope(this.p.x, this.p.y, this.p.z, n, 0.6), need = 0.3 + s * 0.1; if (r < need) this.p.addScaledVector(n, (need - r) * (1 - Math.exp(-dt * 8))); }
    // leaning into the turn, the slow way back upright, and the spin
    const across = b.set(1, 0, 0).applyQuaternion(this.q), back = c.set(0, 1, 0).applyQuaternion(this.q), flat = Math.sqrt(Math.max(0, 1 - f.y * f.y)), roll = Math.atan2(across.y, back.y); // how far it is rolled over now
    this.lean = lerp(this.lean, clamp(-this.w.y * (0.25 + this.speed * 0.16), -0.95, 0.95) + (this.tip || 0), 1 - Math.exp(-dt * 3)); let r = 0;
    if (Math.abs(this.spin) > 0.02) { const left = Math.abs(this.spin); this.rolls = lerp(this.rolls || 0, Math.min(5.4, 0.8 + left * 2.4), 1 - Math.exp(-dt * 5)); r = Math.sign(this.spin) * Math.min(left, this.rolls * dt); this.spin -= r; if (Math.abs(this.spin) <= 0.02) this.spin = 0; } else { this.rolls = 0; const e = Math.atan2(Math.sin(this.lean - roll), Math.cos(this.lean - roll)); r = e * (1 - Math.exp(-dt * 2.6)) * smooth(0.12, 0.5, flat); }
    this.q.multiply(q.setFromAxisAngle(a.set(0, 0, 1), r)).normalize();
  }
  room(A, B, need, dt) { // keeps clear of a long round body
    b.subVectors(B, A); const L = b.lengthSq(); for (const e of [0.45, 0]) { a.copy(this.p).addScaledVector(this.v, e).addScaledVector(this.vel, -e); const k = clamp(n.subVectors(a, A).dot(b) / (L || 1)); n.copy(A).addScaledVector(b, k); n.subVectors(a, n); const d = n.length() || 1e-3, r = need - d; if (r > 0) { n.multiplyScalar(1 / d); wish.addScaledVector(n, r * (e ? 2.4 : 3.5)); if (!e) this.p.addScaledVector(n, Math.min(r * (1 - Math.exp(-dt * 5)), dt * 1.1)); } }
  }
  // puts the body in the water: the beat of the tail, the bend of the back, the head that looks at you
  show(dt, me) {
    const k = this.k, pod = this.pod, s = this.s, st = k.st, w = st.go(this.p, this.f, s, pod.v, dt), e = 1 - Math.exp(-dt * 4), slow = Math.max(this.speed, s * 0.5); q.copy(this.q).invert(); a.copy(this.w).applyQuaternion(q); b.subVectors(me.p, this.p).applyQuaternion(q).normalize();
    const ly = clamp(Math.atan2(b.x, Math.max(0.25, b.z)), -1, 1), lz = clamp(b.y, -0.8, 0.8); this.bend[0] += (clamp((a.y * s * 0.9) / slow, -1.2, 1.2) + ly * 0.9 * this.look - this.bend[0]) * e; this.bend[1] += (clamp((-a.x * s * 0.8) / slow, -0.8, 0.8) + lz * 0.4 * this.look - this.bend[1]) * e;
    w[1] *= 1 + 0.45 * this.push; w[2] = clamp(this.bend[0], -1.35, 1.35); w[3] = clamp(this.bend[1] + 0.85 * (this.nod || 0), -1.2, 1.2); pod.pose(k, this.p, this.q, s, w); k.f.copy(this.f); w[1] /= 1 + 0.45 * this.push;
    // a few bubbles: from the blowhole when it calls, and off its fins when it spins
    this.puff = Math.max(0, (this.puff || 0) - dt); this.fizz = (this.fizz || 0) + dt * (this.puff > 0 ? 16 : 0) + dt * (Math.abs(this.spin) > 0.1 ? 34 : this.stage === 'play' ? 5 : 0.35);
    for (; this.fizz > 1; this.fizz--) { const hole = this.puff > 0 || R() < 0.35; if (hole) a.set((R() - 0.5) * 0.012, 0.088, 0.325); else a.set((R() < 0.5 ? -1 : 1) * (0.06 + 0.12 * R()), -0.03 - 0.05 * R(), 0.12 + 0.12 * R()); a.multiplyScalar(s).applyQuaternion(this.q).add(this.p); this.on.bubble?.(a, 0.006 + 0.014 * R() ** 2, this.v); }
  }
}
