// The submarine as a machine: its weight and the water around it, its thrusters, its battery, its air, its lights and its sonar.
// Nothing here moves the submarine by itself. Forces change its speed and its turning, and main.js moves it with that speed and lets rock stop it.
import { T, lerp, clamp } from './geo.js';

// Everything you may want to tune. Metres, kilograms, newtons, seconds, radians.
export const CONFIG = {
  long: 1, // how easily a knock turns it. A long hull needs much more to turn it over
  mass: 61000, added: { ahead: 1.06, side: 1.55, up: 1.45, turn: 1.35 }, // added: the water that has to move along with the hull makes it behave as if it were heavier
  water: 1026, volume: 59.45, gravity: 9.81, ballast: 0.012, // volume: what it pushes aside. That weighs just as much as the submarine, so it floats where it is; ballast: how much heavier or lighter the tanks can make it
  drag: { ahead: [0.060, 0.0040], side: [0.34, 0.060], up: [0.12, 0.0042] }, // how the water holds it back, for every kilogram: [grows with the speed, grows with the square of the speed]
  thrust: { ahead: [6.8, 15.5], side: [7.6, 10], up: [6.2, 15.5], brake: 0.55 }, // how hard the thrusters can push, for every kilogram: [normal, at full power]. brake: how much of that they use to slow down by themselves
  governor: { go: 1.15, stop: 0.52 }, spool: 0.24, // how eagerly it goes for the speed you ask for, and how slowly the motors follow
  turn: { yaw: [13, 7.2, 3.6, 1.5], pitch: [6.5, 4.8, 1.3], roll: [5.2, 2.5, 1.2] }, // for every axis: how hard it steers to where you look, how the water slows the turning, the strongest push, and the fastest turn
  tilt: { climb: 0.44, look: 0.10, most: 0.24, squat: 0.006, bank: 0.020, lean: 0.17 }, // how far the nose follows a climb, and how far it leans into a turn
  sway: [0.007, 0.010, 0.012], sub: 1 / 90, // the slow rocking when it lies still, and the longest step of the calculation
  battery: { rest: 0.10, cabin: 0.10, lights: 0.55, sonar: 0.35, thrusters: 2.6, boost: 3.4, cell: 0.95, boat: 28, low: 20, save: 6 }, // percent for every minute. cell: the fuel cell on board gives this much back; boat: charging beside the boat; low: warn; save: go easy
  sonar: { ranges: [75, 150, 300], every: 3, sweep: 1.9, fade: 3.6, rays: 48 }, // metres; a pulse every so many seconds; how long the ring takes to the edge; how long a dot stays
};

const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), damp = (k, dt) => 1 - Math.exp(-k * dt);
const F = V(), S = V(), U = V(), D = V(), q = new T.Quaternion(), e = new T.Euler(0, 0, 0, 'YXZ'), AX = ['ahead', 'side', 'up'];

export class Helm {
  constructor(say) { this.say = say; this.c = CONFIG; this.th = { ahead: 0, side: 0, up: 0, turn: 0 }; this.acc = { f: 0, s: 0, u: 0 }; this.want = V(); this.q = new T.Quaternion(); this.rate = { yaw: 0, pitch: 0, roll: 0 }; this.pods = [0, 0]; this.sonar = { on: true, i: 1, t: 0, n: 0, blips: [], rock: new Float32Array(CONFIG.sonar.rays), rockT: new Float32Array(CONFIG.sonar.rays).fill(-99), hit: new Uint8Array(CONFIG.sonar.rays), done: new Set(), ring: 0 }; this.reset(0); }
  // a fresh start: full battery, clean air, lying still
  reset(yaw = 0) { this.yaw = yaw; this.pitch = this.roll = 0; this.rate.yaw = this.rate.pitch = this.rate.roll = 0; for (const k in this.th) this.th[k] = 0; this.acc.f = this.acc.s = this.acc.u = 0; this.battery = 100; this.oxygen = 100; this.lights = 0; this.load = 0; this.hold = null; this.told = 0; this.t = 0; this.saving = false; this.lookWas = yaw; this.look = 0; this.pods[0] = this.pods[1] = 0; this.q.setFromEuler(e.set(0, yaw + Math.PI, 0)); this.clear(); }
  // it lies like this group (the waiting submarine), so nothing jumps when he takes over
  adopt(quat, yaw) { e.setFromQuaternion(quat, 'YXZ'); this.pitch = -e.x; this.roll = -e.z; this.yaw = yaw; this.lookWas = yaw; this.look = 0; this.rate.yaw = this.rate.pitch = this.rate.roll = 0; this.q.copy(quat); this.hold = null; for (const k in this.th) this.th[k] = 0; }
  get power() { return this.saving ? 0.45 : 1; } // what the motors may use

  /* ---------- forces ---------- */
  // vel: how it moves (this is what changes). go: which way and how fast the pilot wants to go, in metres a second. look: { yaw, pitch } where he looks. depth: metres down. fast: full power
  drive(dt, vel, go, { yaw, pitch, y, fast = false, steer = true }) {
    if (dt <= 0) return; const c = this.c, n = Math.max(1, Math.ceil(dt / c.sub)), h = dt / n, f1 = fast && !this.saving ? 1 : 0, m = c.mass; this.t += dt; this.look = lerp(this.look, clamp(wrap(yaw - this.lookWas) / dt, -4, 4), damp(14, dt)); this.lookWas = yaw;
    const still = go.lengthSq() < 0.01; if (Math.abs(go.y) > 0.05 || Math.abs(vel.y) > 0.5) this.hold = null; else if (this.hold === null) this.hold = y; // no key for up or down: it keeps this depth
    let x0 = vel.x, y0 = vel.y, z0 = vel.z;
    for (let i = 0; i < n; i++) {
      this.spin(h, yaw, pitch, vel, steer); q.copy(this.q); F.set(0, 0, 1).applyQuaternion(q); S.set(-1, 0, 0).applyQuaternion(q); U.set(0, 1, 0).applyQuaternion(q); let fx = 0, fy = 0, fz = 0;
      // the thrusters: along the hull, sideways and up. A governor gives each one just enough power for the speed he asks for, the motors follow a moment later, and none can push harder than it is able to
      for (let k = 0; k < 3; k++) {
        const a = k === 0 ? F : k === 1 ? S : U, id = AX[k], v = vel.dot(a), want = go.dot(a), M = m * c.added[id], [c1, c2] = c.drag[id], drag = M * (c1 * v + c2 * v * Math.abs(v)), brake = Math.abs(want) < 0.05 || want * v < 0, most = M * lerp(c.thrust[id][0], c.thrust[id][1], f1) * this.power * (Math.abs(want) < 0.05 ? c.thrust.brake : 1);
        const ask = clamp(M * (Math.abs(want) < 0.05 && brake ? c.governor.stop : c.governor.go) * (want - v) + drag, -most, most), full = m * c.added[id] * c.thrust[id][1]; this.th[id] = lerp(this.th[id], ask / full, damp(1 / c.spool, h)); const push = (this.th[id] * full - drag) / M; fx += a.x * push; fy += a.y * push; fz += a.z * push;
      }
      { // weight and buoyancy. The tanks take in or press out a little water, to help it down or up and to keep its depth
        const help = clamp(this.hold !== null ? (this.hold - y) * 0.5 - vel.y * 0.8 : go.y * 0.4, -1, 1), up = c.water * c.volume * c.gravity * (1 + c.ballast * help), down = m * c.gravity; fy += (up - down) / (m * c.added.up); }
      vel.x += fx * h; vel.y += fy * h; vel.z += fz * h;
    }
    x0 = (vel.x - x0) / dt; y0 = (vel.y - y0) / dt; z0 = (vel.z - z0) / dt; const w = damp(8, dt); D.set(x0, y0, z0); this.acc.f = lerp(this.acc.f, D.dot(F), w); this.acc.s = lerp(this.acc.s, D.dot(S), w); this.acc.u = lerp(this.acc.u, D.dot(U), w); void still;
    const t = this.th, all = clamp(Math.abs(t.ahead) + 0.35 * Math.abs(t.side) + 0.45 * Math.abs(t.up) + 0.12 * Math.abs(t.turn)); this.load = lerp(this.load, all, damp(5, dt)); // how hard all the motors work together
    this.pods[0] = lerp(this.pods[0], clamp(t.ahead * 0.8 - t.turn * 0.55 + Math.abs(t.up) * 0.7 + Math.abs(t.side) * 0.4, -1, 1), damp(7, dt)); this.pods[1] = lerp(this.pods[1], clamp(t.ahead * 0.8 + t.turn * 0.55 + Math.abs(t.up) * 0.7 + Math.abs(t.side) * 0.4, -1, 1), damp(7, dt)); // the left and the right side thruster
  }
  // turning: torques from the thrusters and fins, the water that slows it, and the weight low in the hull that brings it upright
  spin(h, yaw, pitch, vel, steer) {
    const c = this.c, r = this.rate, sp = vel.length(), A = c.added.turn, soft = this.power; let k = c.turn.yaw, err = steer ? wrap(yaw - this.yaw) : 0; F.set(-Math.sin(this.yaw), 0, -Math.cos(this.yaw)); const along = vel.dot(F);
    { const a = clamp(k[0] * err - k[1] * (r.yaw - (steer ? this.look * 0.62 : 0)), -k[2] * soft, k[2] * soft); this.th.turn = lerp(this.th.turn, a / k[2], damp(9, h)); r.yaw = clamp(r.yaw + (a / A) * 1.35 * h, -k[3], k[3]); this.yaw = wrap(this.yaw + r.yaw * h); }
    k = c.turn.pitch; { const climb = sp > 0.3 ? Math.asin(clamp(vel.y / sp, -1, 1)) * clamp(sp / 5) * (along < -0.5 ? -0.4 : 1) : 0, to = clamp(climb * c.tilt.climb + (steer ? pitch * c.tilt.look : 0), -c.tilt.most, c.tilt.most) + this.acc.f * c.tilt.squat + c.sway[0] * Math.sin(this.t * 0.53), a = clamp(k[0] * (to - this.pitch) - k[1] * r.pitch, -k[2], k[2]); r.pitch += a * h; this.pitch += r.pitch * h; }
    k = c.turn.roll; { const to = clamp(r.yaw * clamp(along, -4, 11) * c.tilt.bank - this.acc.s * 0.008, -c.tilt.lean, c.tilt.lean) + c.sway[1] * Math.sin(this.t * 0.71 + 1) + c.sway[2] * 0.5 * Math.sin(this.t * 0.31), a = clamp(k[0] * (to - this.roll) - k[1] * r.roll, -k[2], k[2]); r.roll += a * h; this.roll += r.roll * h; }
    this.q.setFromEuler(e.set(-this.pitch, this.yaw + Math.PI, -this.roll));
  }
  // a bump: it shakes the hull. n: the way the rock pushes, hit: how hard
  knock(n, hit) { const s = clamp(hit / 9); F.set(-Math.sin(this.yaw), 0, -Math.cos(this.yaw)); S.set(Math.cos(this.yaw), 0, -Math.sin(this.yaw)); this.rate.pitch += n.y * 0.22 * s; this.rate.roll += -n.dot(S) * 0.30 * s; this.rate.yaw += n.dot(S) * 0.18 * s; this.hold = null; }

  /* ---------- battery, air and lights ---------- */
  // lamp: are the lights on; boat: 0..1 how close the boat is; busy: is someone at the controls
  run(dt, { lamp = false, boat = 0, fast = false } = {}) {
    const b = this.c.battery; this.lights = lamp ? Math.min(1, this.lights + dt / 0.55) : Math.max(0, this.lights - dt / 0.8);
    this.use = b.rest + b.cabin + b.lights * this.lights + (this.sonar.on ? b.sonar : 0) + this.load * (b.thrusters + (fast ? b.boost : 0)); this.give = b.cell + b.boat * boat; const was = this.battery; this.battery = clamp(was + ((this.give - this.use) * dt) / 60, 1, 100);
    if (this.saving) this.saving = this.battery < b.save + 4; else if (this.battery < b.save) { this.saving = true; this.say?.('Battery almost empty. The motors go easy now. Lie still for a while to charge'); } if (this.told === 0 && this.battery < b.low) { this.told = 1; this.say?.(`Battery low, ${Math.round(this.battery)}%. Go slowly, or lie still to charge`); } if (this.battery > b.low + 8) this.told = 0;
    this.oxygen = clamp(this.oxygen + ((this.battery > b.save ? 1.2 : -0.9) * dt) / 60 - (0.42 * dt) / 60, 40, 100); // the life support makes new oxygen as long as there is power for it
  }

  /* ---------- sonar ---------- */
  get range() { return this.c.sonar.ranges[this.sonar.i]; }
  clear() { const s = this.sonar; s.blips.length = 0; s.rockT.fill(-99); s.t = 0; s.ring = 0; s.done.clear(); s.hit.fill(0); }
  // one step further: 75, 150 and 300 metres, and then off
  shift(way = 1, stay = false) { const s = this.sonar, n = this.c.sonar.ranges.length; let i = s.on ? s.i : n; i = stay ? clamp(i + way, 0, n - 1) : (i + way + n + 1) % (n + 1); s.on = i < n; if (s.on) s.i = i; this.clear(); return s.on ? this.range : 0; }
  // P: where you are; list(fn): calls fn(id, x, y, z, kind) for everything that could be out there; solid(x, y, z): how far from there to rock. ping(): a new pulse leaves
  scan(dt, now, p, list, solid, ping) {
    const s = this.sonar, c = this.c.sonar; for (let i = s.blips.length - 1; i >= 0; i--) if (now - s.blips[i].t > c.fade) s.blips.splice(i, 1); if (!s.on) { s.ring = 0; return; } s.t += dt * (this.saving ? 0.6 : 1); if (s.t >= c.every) { s.t %= c.every; s.n++; s.done.clear(); s.hit.fill(0); s.ring = 0; ping?.(s.n); }
    const R = this.range, a = s.ring, b = (s.ring = Math.min(1, s.t / c.sweep) * R); if (b <= a) return; // the ring went from a to b in this picture: only what lies between them answers
    list((id, x, y, z, kind) => { if (s.done.has(id)) return; const dx = x - p.x, dy = y - p.y, dz = z - p.z, d = Math.hypot(dx, dy, dz); if (d > b || d > R) return; s.done.add(id); const old = s.blips.find((o) => o.id === id), o = old || { id }; o.x = dx; o.y = dy; o.z = dz; o.d = d; o.kind = kind; o.t = now; if (!old && s.blips.length < 48) s.blips.push(o); });
    for (let i = s.n % 2; i < c.rays; i += 2) if (!s.hit[i]) { const w = (i / c.rays) * Math.PI * 2; if (solid(p.x + Math.sin(w) * b, p.y, p.z - Math.cos(w) * b) < 0.6 + b * 0.012) { s.hit[i] = 1; s.rock[i] = b; s.rockT[i] = now; } } // rock at your own depth
  }
}


/* ---------- where the hull can touch rock: [x, y, z, how thick], measured from the submarine ---------- */
export const BUMPS = [[0, -0.05, 0.25, 1.75], [1.55, -1.0, 1.75, 0.50], [-1.55, -1.0, 1.75, 0.50], [0, -0.1, -2.4, 1.95], [2.0, -1.05, -3.5, 0.65], [-2.0, -1.05, -3.5, 0.65], [0, 1.45, -3.75, 0.80], [0, -0.1, -5.0, 1.75], [0, -0.09, -7.0, 1.12]];
let worst = 0; const push9 = V(), w0 = V(), w1 = V(), arm = V(), still0 = V(), out0 = V(), sum = V();
// Pushes the hull out of rock. p: the pilot's place in the world, which moves; eye: that place measured from the submarine; vel: its speed; touch(p, vel, r): pushes one ball out of rock. Gives back how hard it hit
Helm.prototype.against = function (dt, p, eye, vel, touch) {
  let hit = 0, n = 0; worst = 0; sum.set(0, 0, 0); const soft = Math.min(1, dt * 14);
  for (const [x, y, z, r] of BUMPS) { arm.set(x, y, z).sub(eye).applyQuaternion(this.q); w0.copy(p).add(arm); w1.copy(w0); touch(w1, still0.set(0, 0, 0), r); out0.subVectors(w1, w0); const d = out0.length(); if (d < 1e-4) continue; n++; out0.divideScalar(d); if (d > sum.length()) sum.copy(out0).multiplyScalar(d); const into = -vel.dot(out0); if (into > 0) { if (into > worst) { worst = into; push9.copy(out0); } hit = Math.max(hit, into); vel.addScaledVector(out0, into * 1.04); } /* it slides along the rock, it does not bounce */ const f = Math.min(1.2, d * 3 + Math.max(0, into) * 0.25) * dt * 60 * 0.012 * CONFIG.long; F.crossVectors(arm, out0); this.rate.yaw += F.y * f * 0.05; S.set(Math.cos(this.yaw), 0, -Math.sin(this.yaw)); this.rate.pitch += F.dot(S) * f * 0.05; }
  if (n) { p.addScaledVector(sum, soft); this.hold = null; } if (hit > 0.8) this.knock(push9, hit); return hit;
};
