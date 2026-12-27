// What makes Sam look alive. He gets a goal, such as "sit" or "go there", and this file finds the way from what he does now to what he should do:
// his body glides from pose to pose on soft springs, his paws are really put down on the floor and stay there until they take the next step,
// and he breathes, blinks, looks around, turns his ears and swings his tail all the time.
import { T, lerp, clamp, smooth, rng, TAU } from './geo.js';
import { ID } from './cat.js';
import { POSES, AT_, N, LEGS, solve } from './catmoves.js';

const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), rad = Math.PI / 180, wrap = (a) => ((a + Math.PI * 3) % TAU) - Math.PI, K = AT_, R = rng(19411118);
const PX = LEGS.map((k) => K[`${k}x`]), PY = LEGS.map((k) => K[`${k}y`]), PZ = LEGS.map((k) => K[`${k}z`]);
// when each paw leaves the floor in a walk (left hind, left front, right hind, right front) and in a trot (two and two, crosswise). In the order of LEGS: FL FR BL BR
const WALK = [0.75, 0.25, 0, 0.5], TROT = [0.5, 0, 0, 0.5], PAIR = [1, 0, 3, 2], HEADY = [K.hdy, K.hdp, K.hdr, K.jaw, K.eyes, K.ear, K.eary];
const QUICK = new Float32Array(N).fill(1); for (const i of HEADY) QUICK[i] = 1.5; for (const k of ['tb', 'tc', 'ty', 'tw']) QUICK[K[k]] = 0.8;
const noise = (t, s) => Math.sin(t * 1.0 + s) * 0.5 + Math.sin(t * 2.3 + s * 1.7) * 0.3 + Math.sin(t * 4.1 + s * 2.9) * 0.2;

export class Alive {
  constructor(cat, start = 'sit') {
    this.cat = cat; this.at = V(); this.yaw = 0; this.goal = POSES[start]; this.now = Float32Array.from(this.goal); this.vel = new Float32Array(N); this.p = new Float32Array(N); this.w = 7; this.t = R() * 50; this.hop = 0;
    this.speed = 0; this.want = 0; this.phase = 0; this.go = 0; this.path = null; this.turnTo = null; this.rate = 0; this.paws = LEGS.map(() => ({ x: 0, z: 0, u: 1, dur: 0.2, fx: 0, fz: 0, up: 0, y: 0, swing: false })); this.plant();
    this.eye = null; this.eyeW = 0; this.hy = 0; this.hp = 0; this.vy = 0; this.vp = 0; this.glance = [0, 0]; this.nextLook = 1; this.shiver = 0; this.shakeT = 9; this.purr = 0; this.purrTo = 0; this.breath = { rate: 0.42, deep: 1, ph: 0 }; this.blinkT = 9; this.blinkLen = 0.22; this.nextBlink = 2; this.twitch = [9, 9]; this.nextTwitch = 1.5; this.earTo = [0, 0]; this.earNow = [0, 0];
    this.tail = { amp: 4, rate: 1.1, tip: 6, ph: 0, flick: 9, nextFlick: 3 }; this.tailWay = 0; this.jawT = 9; this.jawLen = 1; this.jawBig = 0; this.lean = [0, 0]; this.leanV = [0, 0]; this.level = new T.Quaternion(); this.rubT = 0; this.nod = 0; this.o = { tail: Array.from({ length: 8 }, () => [0, 0]), ears: [0, 0], eyes: [0, 0], wink: 1, head: null };
  }
  /* ---------- what he can be told ---------- */
  pose(k, time = 0.9) { this.goal = typeof k === 'string' ? POSES[k] : k; this.w = 5.2 / time; return this; }
  // straight into a pose, without a way in between. Only for moments when nobody can see him
  snap(k, x = this.at.x, z = this.at.z, yaw = this.yaw) { this.pose(k); this.now.set(this.goal); this.vel.fill(0); this.at.set(x, 0, z); this.yaw = yaw; this.path = null; this.turnTo = null; this.speed = this.want = 0; this.go = 0; this.hop = 0; this.plant(); return this; }
  plant() { this.paws.forEach((w, k) => { const [x, z] = this.home(k); w.x = x; w.z = z; w.u = 1; w.y = 0; w.up = this.air(k) ? 1 : 0; w.swing = false; }); }
  walk(points, speed = 0.42) { this.path = points.map((p) => V(p.x, 0, p.z)); this.want = speed; this.turnTo = null; return this; }
  stop() { this.path = null; this.want = 0; this.turnTo = null; }
  face(yaw) { this.turnTo = yaw; }
  look(p, w = 1) { this.eye = p; this.eyeTo = p ? w : 0; } // p: a point in his own room, or null
  meow(len = 0.8, big = 1) { this.jawT = 0; this.jawLen = len; this.jawBig = big; }
  shake() { this.shakeT = 0; }
  blink(len = 0.22) { this.blinkT = 0; this.blinkLen = len; }
  get walking() { return !!this.path; }
  get calm() { return !this.path && this.go < 0.05 && this.still > 0.15; }

  /* ---------- places ---------- */
  home(k, at = this.at, yaw = this.yaw) { const x = this.goal[PX[k]] * 0.01, z = this.goal[PZ[k]] * 0.01, c = Math.cos(yaw), s = Math.sin(yaw); return [at.x + x * c + z * s, at.z - x * s + z * c]; }
  local(x, z) { const dx = x - this.at.x, dz = z - this.at.z, c = Math.cos(this.yaw), s = Math.sin(this.yaw); return [dx * c - dz * s, dx * s + dz * c]; }
  out(x, y, z, to = V()) { const c = Math.cos(this.yaw), s = Math.sin(this.yaw); return to.set(this.at.x + x * c + z * s, y + this.hop, this.at.z - x * s + z * c); }
  air(k) { return this.goal[PY[k]] > 0.5 || this.goal[K.free] > 0.5; }
  head(to = V()) { const w = this.cat.wp[ID.head]; return this.out(w.x, w.y, w.z, to); }

  // where his mouth is, in the world, and which way it points
  mouth(to = V(), way = V()) { const q = this.cat.wq[ID.head], m = this.cat.root.matrixWorld; way.set(0, -0.12, 1).applyQuaternion(q); to.copy(this.cat.wp[ID.head]).addScaledVector(way, 0.062).applyMatrix4(m); way.transformDirection(m); return to; }

  /* ---------- one moment ---------- */
  step(dt) {
    dt = Math.min(dt, 0.05); this.t += dt; const { now, vel, goal, p, cat, t } = this, walkP = POSES.walk;
    this.move(dt);
    // the springs: every number of his pose is pulled to its goal, and never jumps. While he walks he holds himself like a walking cat
    const g = Math.min(1, this.go * 1.6), up = goal === POSES.stand || goal === POSES.proud || goal === POSES.walk; this.still = (this.still || 0) + dt; let most = 0;
    // Each spring is worked out exactly, not in small steps: so it is just as calm on a slow computer, and a quick pose can never make the numbers run away
    for (let i = 0; i < N; i++) { const w = this.w * QUICK[i], to = up && goal !== POSES.proud ? lerp(goal[i], walkP[i], g) : goal[i], s = now[i] - to, k = Math.exp(-w * dt), n = vel[i] + w * s; now[i] = to + (s + n * dt) * k; vel[i] = (vel[i] - n * w * dt) * k; if (!Number.isFinite(now[i] + vel[i])) { now[i] = goal[i]; vel[i] = 0; } most = Math.max(most, Math.abs(vel[i])); }
    if (most > 6 || this.go > 0.05) this.still = 0;
    p.set(now); this.step4(dt); this.extras(dt); const u = cat.u; cat.root.position.set(this.at.x, this.hop, this.at.z); cat.root.rotation.set(0, this.yaw, 0); u.uFloor.value = -this.hop; u.uT.value = t; solve(cat, p, this.o);
  }

  // where he goes: along his path, turning like a cat turns, and slower in the bends
  move(dt) {
    let yawTo = this.turnTo, v = 0; const at = this.at;
    if (this.path) {
      while (this.path.length > 1 && Math.hypot(this.path[0].x - at.x, this.path[0].z - at.z) < 0.14) this.path.shift(); const to = this.path[0], dx = to.x - at.x, dz = to.z - at.z, d = Math.hypot(dx, dz), last = this.path.length === 1;
      if (last && d < 0.03 + this.speed * 0.05) { this.path = null; yawTo = null; this.turnTo = null; } else { yawTo = Math.atan2(dx, dz); const off = Math.abs(wrap(yawTo - this.yaw)); v = this.want * clamp(1.25 - off * 0.95, 0.0, 1) * (last ? clamp(d / 0.22, 0.28, 1) : 1); if (off > 1.2) v = 0; }
    }
    if (this.push) { v = this.push; }
    this.speed += clamp(v - this.speed, -dt * 2.6, dt * 1.5); if (yawTo !== null && yawTo !== undefined) { const e = wrap(yawTo - this.yaw), fast = this.path ? 3.0 + this.speed * 1.2 : 2.3; this.rate += clamp(clamp(e * 5, -fast, fast) - this.rate, -dt * 14, dt * 14); if (!this.path && Math.abs(e) < 0.02 && Math.abs(this.rate) < 0.1) { this.turnTo = null; this.rate = 0; } } else this.rate *= Math.exp(-dt * 9);
    this.yaw = wrap(this.yaw + this.rate * dt); at.x += Math.sin(this.yaw) * this.speed * dt; at.z += Math.cos(this.yaw) * this.speed * dt; this.go += (clamp((this.speed - 0.02) / 0.22, 0, 1) - this.go) * (1 - Math.exp(-dt * 7));
  }

  // his four paws. When he walks they follow the rhythm of a cat's walk; when he stands they only step if he needs it
  step4(dt) {
    const { paws, p, now } = this, moving = this.speed > 0.05, trot = smooth(0.75, 1.2, this.speed), f = 0.72 + 1.12 * this.speed, sw = lerp(0.36, 0.45, trot); if (moving) this.phase = (this.phase + f * dt) % 1; const c = Math.cos(this.yaw), s = Math.sin(this.yaw);
    const busy = paws.filter((w) => w.swing).length; let many = busy;
    LEGS.forEach((_, k) => {
      const w = paws[k], air = this.air(k); w.up += clamp((air ? 1 : 0) - w.up, -dt * 4.5, dt * 5); if (air || w.up > 0.5) { const lx = now[PX[k]] * 0.01, lz = now[PZ[k]] * 0.01; w.x = this.at.x + lx * c + lz * s; w.z = this.at.z - lx * s + lz * c; w.swing = false; w.y = 0; return; }
      if (moving) {
        const q = (this.phase + lerp(WALK[k], TROT[k], trot)) % 1; if (q < sw) {
          if (!w.beat) { w.beat = true; w.swing = true; w.fx = w.x; w.fz = w.z; w.u0 = q / sw; } const u = clamp((q / sw - w.u0) / Math.max(0.2, 1 - w.u0)), left = ((sw - q) / f), yaw = this.yaw + this.rate * left, go = this.speed * (left + ((1 - sw) / f) * 0.5), a = { x: this.at.x + Math.sin(yaw) * go, z: this.at.z + Math.cos(yaw) * go }, [hx, hz] = this.home(k, a, yaw + this.rate * 0.1), e = smooth(0, 1, u); w.x = lerp(w.fx, hx, e); w.z = lerp(w.fz, hz, e); w.y = Math.sin(Math.PI * u ** 0.85) * (0.022 + 0.018 * trot + (k < 2 ? 0.006 : 0)); w.u = u;
        } else { if (w.swing) { w.swing = false; w.y = 0; this.onstep?.(k, this.speed); } w.beat = false; w.u = 1; w.y = 0; }
        return;
      }
      w.beat = false;
      if (w.swing) { if (w.u >= 1) { w.u = 0; w.fx = w.x; w.fz = w.z; } w.u = Math.min(1, w.u + dt / w.dur); const [hx, hz] = this.home(k), e = smooth(0, 1, w.u); w.x = lerp(w.fx, hx, e); w.z = lerp(w.fz, hz, e); w.y = Math.sin(Math.PI * w.u) * w.lift; if (w.u >= 1) { w.swing = false; w.y = 0; this.onstep?.(k, 0.1); } } else {
        const [hx, hz] = this.home(k), d = Math.hypot(hx - w.x, hz - w.z), tol = Math.abs(this.rate) > 0.15 ? 0.035 : 0.009; if (d > tol && (many < 2 || d > 0.12) && !paws[PAIR[k]].swing) { w.swing = true; many++; w.u = 0; w.fx = w.x; w.fz = w.z; w.dur = clamp(0.13 + d * 1.1, 0.14, 0.28); w.lift = clamp(0.006 + d * 0.16, 0.008, 0.03); }
      }
    });
    paws.forEach((w, k) => { const [x, z] = this.local(w.x, w.z), a = smooth(0, 1, w.up); p[PX[k]] = lerp(x * 100, now[PX[k]], a); p[PZ[k]] = lerp(z * 100, now[PZ[k]], a); p[PY[k]] = Math.max(0, now[PY[k]] * a) + w.y * 100; const h = K[`${LEGS[k]}h`], tt = K[`${LEGS[k]}t`]; if (w.swing) { const u = w.u, a2 = Math.sin(Math.PI * clamp(u)) * clamp(w.y / 0.012); p[h] += (k < 2 ? 34 : 22) * a2 * (u < 0.55 ? -1 : -0.3); p[tt] += (k < 2 ? 38 : 26) * a2 * (u < 0.6 ? 1 : 0.2); } else if (moving && a < 0.1) { const back = clamp((-(p[PZ[k]] - this.goal[PZ[k]]) - 4) / 9); p[h] -= back * (k < 2 ? 26 : 24); } }); // just before a paw leaves the floor its heel comes up
  }

  extras(dt) {
    const { p, t, o, cat } = this, u = cat.u, add = (k, v) => { p[K[k]] += v; }, walk = this.go, ph = this.phase * TAU;
    // walking: his back sways, his hips roll, his head stays quiet
    if (walk > 0.01) { add('y', walk * (0.30 * Math.cos(ph * 2 + 0.6) - 0.35)); add('x', walk * 0.45 * Math.sin(ph + 0.5)); add('hr', walk * 2.6 * Math.sin(ph + 0.4)); add('hw', walk * 3.2 * Math.sin(ph)); add('sy', walk * -7 * Math.sin(ph)); add('p2', walk * 0.9 * Math.sin(ph * 2)); add('n1', walk * -1.3 * Math.sin(ph * 2 + 0.9)); }
    if (Math.abs(this.rate) > 0.05) { add('sy', clamp(this.rate * 9, -24, 24)); add('ny', clamp(this.rate * 6, -16, 16)); add('hdy', clamp(this.rate * 14, -34, 34)); }
    // breath
    const b = this.breath; b.ph += dt * b.rate * TAU; const air = Math.sin(b.ph) * 0.5 + 0.5, pu = (this.purr += (this.purrTo - this.purr) * (1 - Math.exp(-dt * 2.2))); u.uBreath.value = (air ** 1.4) * 0.0021 * b.deep + pu * 0.00022 * Math.sin(t * TAU * 23); add('p3', air * 0.5 * b.deep); add('n1', -air * 0.7 * b.deep); if (pu > 0.02) add('hdp', pu * 0.10 * Math.sin(t * TAU * 21));
    // small shifts of his weight
    const quiet = (1 - walk) * (this.goal[K.eyes] < 0.1 ? 0.15 : 1); add('x', noise(t * 0.5, 1) * 0.22 * quiet); add('hr', noise(t * 0.45, 4) * 0.7 * quiet); add('hdr', noise(t * 0.6, 9) * 2.2 * quiet); add('hdy', noise(t * 0.4, 3) * 2.6 * quiet);
    // cold: short, uneven waves of trembling run through him
    if (this.shiver > 0.01) { const s = this.shiver * (0.45 + 0.55 * smooth(-0.3, 0.5, noise(t * 1.3, 2))), j = (f, a) => Math.sin(t * TAU * f + a) * s; add('x', j(9.7, 0) * 0.055); add('y', j(11.3, 1) * 0.035 - s * 0.25); add('hr', j(10.4, 2) * 0.75); add('p3', j(9.1, 3) * 0.7); add('sy', j(8.7, 5) * 1.0); add('hdr', j(10.9, 1.5) * 1.1); add('hdy', j(9.3, 4) * 0.7); add('jaw', Math.max(0, j(12, 0)) * 0.035); }
    // a wet cat shakes himself: it starts at his head and runs to his tail
    this.shakeT += dt; const sh = this.shakeT; let sk = 0; if (sh < 1.35) { sk = smooth(0, 0.16, sh) * (1 - smooth(0.85, 1.35, sh)); const s = (d) => Math.sin((sh - d) * TAU * 5.4) * smooth(d, d + 0.2, sh) * (1 - smooth(0.85 + d, 1.35, sh)); add('hdr', s(0) * 38); add('hdy', s(0.02) * 10); add('st', s(0.06) * 34); add('hr', -s(0.12) * 11); add('ny', s(0.03) * 9); add('eyes', -0.7 * sk); add('tw', s(0.2) * 7); o.shake = s(0); } else o.shake = 0;
    // he rubs his cheek and his side along something
    this.rubW = lerp(this.rubW || 0, this.rub || 0, 1 - Math.exp(-3.2 * dt)); if (this.rubW > 0.004) { this.rubT += dt; const r = this.rubW, q = Math.sin(this.rubT * TAU * 0.42); add('hdr', r * (18 * q + 10)); add('hdy', r * 20 * Math.cos(this.rubT * TAU * 0.42)); add('hdp', r * 14 * Math.abs(q)); add('x', r * 1.3 * q); add('sy', r * 13 * Math.cos(this.rubT * TAU * 0.42 - 0.5)); add('hr', r * -4 * q); }
    // the head: it follows what he looks at, his eyes go first
    this.eyeW += ((this.eyeTo || 0) - this.eyeW) * (1 - Math.exp(-dt * 5)); let ty = 0, tp = 0; if (this.eye && this.eyeW > 0.01) { const [x, z] = this.local(this.eye.x, this.eye.z), h = cat.wp[ID.head], dy = this.eye.y - this.hop - h.y - 0.02, dz = z - h.z, dx = x - h.x; ty = clamp(wrap(Math.atan2(dx, dz)) / rad, -92, 92); if (dz < 0 && Math.abs(ty) > 85) ty = clamp(ty, -80, 80); tp = clamp(Math.atan2(dy, Math.hypot(dx, dz)) / rad, -58, 36); }
    else { this.nextLook -= dt; if (this.nextLook < 0) { this.nextLook = 0.9 + R() * 3.4; const lively = this.goal[K.eyes] < 0.35 ? 0 : 1; this.glance = [(R() - 0.5) * 84 * (this.curious ?? 1) * lively, (R() - 0.45) * 22 * lively]; } ty = this.glance[0] * (1 - walk * 0.75); tp = this.glance[1] * (1 - walk * 0.8); }
    const base = this.eye ? this.eyeW : 0, wy = 8.5, kw = Math.exp(-wy * dt), glide = (x, v, to) => { const s = x - to, n = v + wy * s; return [to + (s + n * dt) * kw, (v - n * wy * dt) * kw]; }; if (!Number.isFinite(ty + tp)) ty = tp = 0; [this.hy, this.vy] = glide(this.hy, this.vy, ty); [this.hp, this.vp] = glide(this.hp, this.vp, tp); if (!Number.isFinite(this.hy + this.vy + this.hp + this.vp)) this.hy = this.vy = this.hp = this.vp = 0;
    p[K.hdy] = lerp(p[K.hdy], p[K.hdy] * 0.25, base) + this.hy; p[K.hdp] = lerp(p[K.hdp], 0, base) + this.hp; add('n1', clamp(this.hp * 0.16, -7, 9)); o.eyes[0] = clamp((ty - this.hy) * rad * 1.5, -0.42, 0.42); o.eyes[1] = clamp((tp - this.hp) * rad * 1.4, -0.3, 0.3);
    // his jaw, when he meows: open wide in the middle, and his head goes up a little
    this.jawT += dt; if (this.jawT < this.jawLen) { const q = this.jawT / this.jawLen, m = smooth(0, 0.22, q) * (1 - smooth(0.52, 1, q)) * this.jawBig; add('jaw', m); add('hdp', m * 9); add('n1', m * 4); add('eyes', -m * 0.22); add('ear', m * 6); }
    // blinking
    this.nextBlink -= dt; if (this.nextBlink < 0) { this.nextBlink = 1.8 + R() * 5; this.blink(R() < 0.2 ? 0.75 : 0.2); } this.blinkT += dt; const bq = this.blinkT / this.blinkLen; o.wink = bq < 1 ? 1 - Math.sin(Math.PI * clamp(bq)) ** 0.7 : 1;
    // ears
    this.nextTwitch -= dt; if (this.nextTwitch < 0) { this.nextTwitch = 0.8 + R() * 4.5; this.twitch[R() < 0.5 ? 0 : 1] = 0; if (R() < 0.5) this.earTo = [(R() - 0.25) * 26, (R() - 0.25) * 26]; else this.earTo = [0, 0]; } for (const i of [0, 1]) { this.twitch[i] += dt; const q = this.twitch[i]; this.earNow[i] += (this.earTo[i] - this.earNow[i]) * (1 - Math.exp(-dt * 12)); o.ears[i] = this.earNow[i] + (q < 0.22 ? Math.sin((q / 0.22) * Math.PI * 2) * 22 : 0) + o.shake * (i ? -1 : 1) * 55; }
    // tail: a slow wave runs down to the tip, and now and then the tip flicks. When he turns it comes after him
    const T1 = this.tail; T1.ph += dt * T1.rate * TAU; T1.flick += dt; T1.nextFlick -= dt; if (T1.nextFlick < 0) { T1.nextFlick = 2 + R() * 6; T1.flick = 0; T1.way = R() < 0.5 ? 1 : -1; } this.tailWay += (clamp(-this.rate * 16, -34, 34) - this.tailWay) * (1 - Math.exp(-dt * 4)); const fl = T1.flick < 0.7 ? Math.sin((T1.flick / 0.7) * Math.PI) : 0; for (let k = 0; k < 8; k++) { const w = Math.sin(T1.ph - k * 0.62), a = T1.amp * (0.25 + k * 0.22); o.tail[k][0] = Math.sin(T1.ph * 0.7 - k * 0.55 + 1) * a * 0.35 + (k > 4 ? fl * T1.tip * (k - 4) * 1.2 : 0) + (this.quiver || 0) * Math.sin(t * TAU * 9 - k * 0.5) * 2.2; o.tail[k][1] = w * a + this.tailWay * (0.4 + k * 0.16) + (k > 4 ? fl * (T1.way || 1) * T1.tip * (k - 4) : 0) + walk * Math.sin(ph - k * 0.4) * 5 + o.shake * k * 5; }
    // balance: when the floor tilts or the submarine turns, he leans against it
    const L = this.lean, W = this.leanV, to = this.force || [0, 0]; for (let i = 0; i < 2; i++) { W[i] += ((to[i] - L[i]) * 60 - W[i] * 11) * dt; L[i] += W[i] * dt; } add('x', clamp(L[0] * 2.6, -2.4, 2.4)); add('hr', clamp(L[0] * 8, -9, 9)); add('z', clamp(L[1] * 2.2, -2, 2)); add('hp', clamp(-L[1] * 6, -7, 7)); add('hdr', clamp(-L[0] * 8, -9, 9));
    if (this.free3) this.free3(p, K, dt);
  }
}
