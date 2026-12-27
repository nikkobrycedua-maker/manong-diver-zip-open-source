// Things that push back: floating objects, bumps against animals, rock and the boat, currents and buoyancy.
import { T, Build, col, clamp, lerp, smooth, noise, ball, tube, xf } from './geo.js';
import { waveH } from './water.js';
import { rock, slope, ground, edgeZ } from './terrain.js';
import { solids } from './places.js';
import { DECK, GATE } from './boat.js';

const G = 9.8, STEP = 1 / 120, UP = new T.Vector3(0, 1, 0), dq = new T.Quaternion(), v = new T.Vector3(), n = new T.Vector3(), q = new T.Quaternion(), I = new T.Matrix4();

// The current: slow, wide swirls that get weaker with depth, plus surge from the waves near the surface.
export function current(p, t, out) {
  const d = Math.max(0, -p.y), k = lerp(1, 0.25, smooth(60, 900, d)), s = Math.exp(-d / 9);
  return out.set((0.17 * Math.sin(t * 0.05 + d * 0.02 + p.z * 0.03) + 0.06) * k + 0.34 * s * Math.sin(t * 0.95 + p.x * 0.23), 0.12 * s * Math.cos(t * 0.95 + p.x * 0.23), 0.12 * Math.cos(t * 0.037 + d * 0.015 + p.x * 0.02) * k);
}
// A wetsuit and lungs full of air float you up near the surface. Deeper, the water squeezes them and you slowly sink.
export const buoyancy = (d, t) => lerp(0.13, -0.17, smooth(1, 45, d)) + 0.05 * Math.sin(t * 1.35);

/* ---------- loose things that roll on deck and float in the sea ---------- */
function coconut() { const b = new Build(); b.add(ball(1, 26, 18), (x, y, z) => col(0x5b3d22).multiplyScalar(0.75 + 0.45 * noise(x * 5, y * 22, z * 5) + 0.2 * noise(x * 19, y * 4, z * 19)), { m: xf({ s: [0.94, 1.08, 0.94] }) }); for (let i = 0; i < 3; i++) b.add(ball(0.12, 8, 6), 0x20140b, { m: xf({ p: [Math.cos(i * 2.1) * 0.28, 1.0, Math.sin(i * 2.1) * 0.28], s: [1, 0.4, 1] }) }); return b.done(); }
function buoy(c) { const b = new Build(); b.add(ball(1, 34, 24), (x, y) => (Math.abs(y) < 0.16 ? col(0xf4f0e2) : col(c).multiplyScalar(0.92 + 0.1 * noise(x * 9, y * 9, 3)))); b.add(new T.TorusGeometry(1.0, 0.045, 10, 44), 0x24333b, { m: xf({ r: [Math.PI / 2, 0, 0] }) }); for (const s of [-1, 1]) b.add(new T.TorusGeometry(0.17, 0.05, 8, 20), 0x24333b, { m: xf({ p: [0, s * 1.08, 0] }) }); b.add(tube([[0, 1.2, 0], [0.3, 1.24, 0.1], [0.55, 1.02, 0.2]], 0.035, 0.03, { seg: 7 }), 0xd9c9a0); return b.done(); }
const KIT = [[coconut, 0.115, 0.62, 2.6, -0.75], [coconut, 0.105, 0.6, 3.1, -0.4], [coconut, 0.12, 0.64, -4.6, 0.3], [() => buoy(0xe8641c), 0.19, 0.16, 3.9, 0.15], [() => buoy(0xd63a2c), 0.15, 0.16, -3.4, -0.9]];

export class Loose {
  constructor(scene, ship) {
    this.ship = ship; this.left = 0; this.list = KIT.map(([make, r, dens, x, z]) => { const o = new T.Group(), m = make(); m.scale.setScalar(r); o.add(m); m.traverse((c) => { if (c.isMesh) c.castShadow = c.receiveShadow = true; c.frustumCulled = false; }); scene.add(o); return { o, r, dens, home: [x, z], p: new T.Vector3(x, DECK + r + 0.02, z), q: new T.Quaternion(), p0: new T.Vector3(x, DECK + r + 0.02, z), q0: new T.Quaternion(), v: new T.Vector3(), w: new T.Vector3(), quiet: 0 }; });
  }
  reset() { for (const b of this.list) { b.p.set(b.home[0], DECK + b.r + 0.03 + this.ship.position.y, b.home[1]); b.v.set(0, 0, 0); b.w.set(0, 0, 0); b.p0.copy(b.p); } }
  update(dt, t, me, hear) { // me: where you are, how big, how fast
    // Physics runs in fixed steps, so it behaves the same on a slow phone and a fast screen; drawing blends the last two steps.
    const h = STEP; this.left += Math.min(dt, 0.1); I.copy(this.ship.matrixWorld).invert(); q.setFromRotationMatrix(this.ship.matrixWorld);
    while (this.left >= STEP) { this.left -= STEP; for (const b of this.list) { b.p0.copy(b.p); b.q0.copy(b.q); this.move(b, h, t, me, hear); } this.touch(hear); }
    const a = this.left / STEP; for (const b of this.list) { b.o.position.lerpVectors(b.p0, b.p, a); b.o.quaternion.slerpQuaternions(b.q0, b.q, a); }
  }
  move(b, h, t, me, hear) {
      const sea = waveH(b.p.x, b.p.z, t), under = clamp((sea - (b.p.y - b.r)) / (2 * b.r)); // how much of it is in the water
      b.v.y -= G * h;
      if (under > 0) { b.v.y += (G / b.dens) * under * h * 0.98; current(b.p, t, v); const e = 0.35; v.x -= ((waveH(b.p.x + e, b.p.z, t) - waveH(b.p.x - e, b.p.z, t)) / (2 * e)) * 1.1; v.z -= ((waveH(b.p.x, b.p.z + e, t) - waveH(b.p.x, b.p.z - e, t)) / (2 * e)) * 1.1; v.x -= b.p.x > 16 ? 0.4 : b.p.x < -16 ? -0.4 : 0; v.z += b.p.z < -11 ? 0.4 : b.p.z > 14 ? -0.4 : 0; const k = 1 - Math.exp(-h * under * 2.6), ky = 1 - Math.exp(-h * under * 5.5); b.v.x += (v.x - b.v.x) * k; b.v.z += (v.z - b.v.z) * k; b.v.y += (v.y - b.v.y) * ky; b.w.multiplyScalar(1 - k * 0.6); }
      b.p.addScaledVector(b.v, h);
      // the deck, tilted however the boat is tilted right now
      v.copy(b.p).applyMatrix4(I); const inside = v.x > -5.95 && v.x < 5.6 && Math.abs(v.z) < 1.62;
      if (inside && v.y < DECK + b.r && v.y > DECK - 0.35) {
        n.set(0, 1, 0).applyQuaternion(q); const vn = b.v.dot(n); v.y = DECK + b.r; b.p.copy(v).applyMatrix4(this.ship.matrixWorld);
        if (vn < 0) { b.v.addScaledVector(n, -(1 + (vn < -0.7 ? 0.38 : 0)) * vn); if (vn < -0.9 && b.quiet <= 0) { hear(clamp(-vn / 5)); b.quiet = 0.12; } }
        const f = Math.exp(-h * 0.42); b.v.x *= f; b.v.z *= f; b.w.set(b.v.z / b.r, 0, -b.v.x / b.r); // it rolls
        const wall = (ax, lim, s) => { if ((v[ax] - lim) * s > 0) { v[ax] = lim; b.p.copy(v).applyMatrix4(this.ship.matrixWorld); if (b.v[ax] * s > 0) { if (Math.abs(b.v[ax]) > 0.5 && b.quiet <= 0) { hear(0.15); b.quiet = 0.12; } b.v[ax] *= -0.45; } } };
        wall('x', 5.5 - b.r, 1); wall('x', -5.8 + b.r, -1); wall('z', 1.5 - b.r, 1); if (Math.abs(v.x - GATE.x) > 0.6) wall('z', -1.5 + b.r, -1); // only the gap in the rail lets things fall out
      }
      // the reef and the rock wall
      if (b.p.y < -3) { const g = b.p.z < edgeZ(b.p.x) ? ground(b.p.x, b.p.z) + b.r : -1e9; if (b.p.y < g) { b.p.y = g; b.v.y = Math.abs(b.v.y) * 0.3; } }
      // you
      if (me) { const flat = me.deck; v.set(b.p.x - me.p.x, flat ? 0 : b.p.y - me.p.y, b.p.z - me.p.z); const d = v.length() || 1e-3, R = me.r + b.r; if (d < R && (!flat || Math.abs(b.p.y - (me.p.y - 1.5)) < 0.8)) { v.multiplyScalar(1 / d); b.p.addScaledVector(v, R - d); const rel = b.v.dot(v) - me.v.dot(v); if (rel < 0) { b.v.addScaledVector(v, -rel * 1.35); if (flat) b.v.y += 0.5 * Math.min(1.5, -rel); if (rel < -0.6 && b.quiet <= 0) { hear(0.3); b.quiet = 0.15; } } } }
      b.quiet -= h; const wl = b.w.length(); if (wl > 1e-4) { dq.setFromAxisAngle(v.copy(b.w).multiplyScalar(1 / wl), wl * h); b.q.premultiply(dq).normalize(); }
      if (under > 0.05 && under < 1) { n.set(0, 1, 0).applyQuaternion(b.q); v.crossVectors(n, UP); b.w.addScaledVector(v, h * 7 * under); } // floats settle right way up
  }
  touch(hear) {
    for (let i = 0; i < this.list.length; i++) for (let j = i + 1; j < this.list.length; j++) { const a = this.list[i], b = this.list[j]; v.subVectors(b.p, a.p); const d = v.length() || 1e-3, R = a.r + b.r; if (d < R) { v.multiplyScalar(1 / d); a.p.addScaledVector(v, (d - R) / 2); b.p.addScaledVector(v, (R - d) / 2); const rel = b.v.dot(v) - a.v.dot(v); if (rel < 0) { a.v.addScaledVector(v, rel * 0.8); b.v.addScaledVector(v, -rel * 0.8); hear(0.2); } } }
  }
}

/* ---------- planks and wreckage that float ---------- */
// The same gravity, current and fixed steps as for the loose things above, now for long and flat shapes: the water lifts every corner on its own, so a plank rocks, turns and dips the way the waves push it.
const l = new T.Vector3(), f = new T.Vector3(), tq = new T.Vector3(), lq = new T.Quaternion(), CORNERS = [[-0.78, -0.78], [0.78, -0.78], [0.78, 0.78], [-0.78, 0.78]];
export class Floats {
  constructor(list) { // o: what you see. half: half its size. dens: 1 is as heavy as water. x, z: where it belongs. load: something that stands on it
    this.left = 0; this.list = list.map((k) => { const [x, y, z] = k.half, m = 8 * x * y * z * 1000 * k.dens, p = new T.Vector3(k.x, 0, k.z), a = new T.Quaternion().setFromAxisAngle(UP, k.yaw || 0); return { ...k, m, vol: 8 * x * y * z * 1000, I: [(m / 3) * (y * y + z * z), (m / 3) * (x * x + z * z), (m / 3) * (x * x + y * y)], p, q: a, p0: p.clone(), q0: a.clone(), v: new T.Vector3(), w: new T.Vector3(), under: 0 }; });
  }
  update(dt, t) { this.left += Math.min(dt, 0.1); while (this.left >= STEP) { this.left -= STEP; for (const b of this.list) { b.p0.copy(b.p); b.q0.copy(b.q); this.move(b, STEP, t - this.left); } } const a = this.left / STEP; for (const b of this.list) { b.o.position.lerpVectors(b.p0, b.p, a); b.o.quaternion.slerpQuaternions(b.q0, b.q, a); } }
  move(b, h, t) {
    const [hx, hy, hz] = b.half, loads = [b.load, b.hand], M = b.m + (b.load?.m || 0) + (b.hand?.m || 0); /* hand: somebody holds on to it */ lq.copy(b.q).invert(); tq.set(0, 0, 0); b.v.y -= G * h; n.set(0, 1, 0).applyQuaternion(b.q); const thick = hy * Math.abs(n.y) + 0.35 * Math.min(hx, hz) * (1 - Math.abs(n.y)); let all = 0;
    for (const [x, z] of CORNERS) { l.set(x * hx, 0, z * hz).applyQuaternion(b.q); const u = clamp((waveH(b.p.x + l.x, b.p.z + l.z, t) - (b.p.y + l.y - thick)) / (2 * thick)); all += u / 4; const F = u * G * b.vol * 0.25; b.v.y += (F / M) * h; tq.x -= l.z * F; tq.z += l.x * F; }
    for (const L of loads) if (L?.m) { l.set(L.x, L.y, L.z).applyQuaternion(b.q); tq.x += l.z * L.m * G; tq.z -= l.x * L.m * G; }
    b.under = all; if (all > 0) { // the water takes it along
      current(b.p, t, v); const e = 0.5, H = waveH(b.p.x, b.p.z, t); v.x = v.x * 0.5 - ((waveH(b.p.x + e, b.p.z, t) - H) / e) * 0.9; v.z = v.z * 0.5 - ((waveH(b.p.x, b.p.z + e, t) - H) / e) * 0.9; v.y = (H - waveH(b.p.x, b.p.z, t - 0.05)) / 0.05; const dx = b.x - b.p.x, dz = b.z - b.p.z, d = Math.hypot(dx, dz); if (d > b.keep) { const k = Math.min(0.5, (d - b.keep) * 0.12) / d; v.x += dx * k; v.z += dz * k; }
      const k = 1 - Math.exp(-h * all * 1.6), ky = 1 - Math.exp(-h * all * 5); b.v.x += (v.x - b.v.x) * k; b.v.z += (v.z - b.v.z) * k; b.v.y += (v.y - b.v.y) * ky; }
    tq.applyQuaternion(lq); f.copy(b.w).applyQuaternion(lq); f.x += (tq.x / b.I[0]) * h; f.y += (tq.y / b.I[1]) * h; f.z += (tq.z / b.I[2]) * h; const da = Math.exp(-h * (0.2 + all * 4.5)); f.x *= da; f.y *= Math.exp(-h * all * 1.2); f.z *= da; b.w.copy(f).applyQuaternion(b.q); b.w.y += 0.02 * Math.sin(t * 0.13 + b.x) * h; if (b.spin) b.w.y += b.spin * h;
    b.p.addScaledVector(b.v, h); const wl = b.w.length(); if (wl > 1e-5) { dq.setFromAxisAngle(v.copy(b.w).multiplyScalar(1 / wl), wl * h); b.q.premultiply(dq).normalize(); }
  }
}

// How far a point is from solid rock, roughly, in metres. Below zero is inside it.
export const solid = rock;

/* ---------- you against the boat, the reef and the wall ---------- */
// Pushes you out of whatever you swam into and returns how hard you hit it, in metres per second.
export function collide(p, vel, r, floorDepth) {
  let hit = 0; const push = (nx, ny, nz, depth) => { p.x += nx * depth; p.y += ny * depth; p.z += nz * depth; const k = vel.x * nx + vel.y * ny + vel.z * nz; if (k < 0) { hit = Math.max(hit, -k); const b = -k * 1.22; vel.x += nx * b; vel.y += ny * b; vel.z += nz * b; } };
  if (p.y > -2.4 - r && Math.abs(p.x) < 10.4) { // the hull is a long half-round shape, and each outrigger float is a pole
    const w = 0.84 * Math.max(0, 1 - Math.abs((p.x - 0.3) / 9.9) ** 3.2) ** 0.7, k = 0.74 * Math.max(0, 1 - Math.abs((p.x - 0.2) / 9.6) ** 4); if (w > 0.05) { const ex = w + r, ey = k + r, e = Math.hypot(p.z / ex, Math.min(0, p.y) / ey); if (e < 1) { n.set(0, Math.min(-0.05, p.y) / (ey * ey), p.z / (ex * ex)).normalize(); push(0, n.y, n.z, (1 - e) * Math.min(ex, ey)); } }
    if (Math.abs(p.x) < 7.8) for (const s of [-1, 1]) { const dz = p.z - s * 5.43, dy = p.y - 0.1, d = Math.hypot(dz, dy), R = 0.2 + r; if (d < R && d > 1e-3) push(0, dy / d, dz / d, R - d); }
  }
  const gap = 0.75 + r; if (rock(p.x, p.y, p.z) < gap + 0.4) { const d = slope(p.x, p.y, p.z, n); if (d < gap) push(n.x, n.y, n.z, Math.min(d < 0 ? 1.6 : 0.45, gap - d)); }
  for (const s of solids) { // the shipwreck, vents and bones: thick rods you bump into
    const ax = s[3] - s[0], ay = s[4] - s[1], az = s[5] - s[2], k = clamp(((p.x - s[0]) * ax + (p.y - s[1]) * ay + (p.z - s[2]) * az) / (ax * ax + ay * ay + az * az || 1)), R = s[6] + r * 0.7; n.set(p.x - s[0] - ax * k, p.y - s[1] - ay * k, p.z - s[2] - az * k); const d = n.length(); if (d < R && d > 1e-3) { n.multiplyScalar(1 / d); push(n.x, n.y, n.z, Math.min(0.4, R - d)); }
  }
  if (p.y < -floorDepth) { const k = Math.min(0, vel.y); p.y = -floorDepth; hit = Math.max(hit, -k); vel.y = -k * 0.15; }
  return hit;
}

/* ---------- you against an animal ---------- */
// Small animals dart away and drift back. Big ones shove you aside. k is the animal, s its length in metres.
export function bump(k, s, long, me, dt) {
  k.o ||= new T.Vector3(); k.ov ||= new T.Vector3(); const small = s < 2.2;
  v.subVectors(me.p, k.p); let r = s * 0.3; if (long) { const a = clamp(v.dot(k.f), -0.42 * s, 0.42 * s); v.addScaledVector(k.f, -a); r = s * 0.1; } const d = v.length() || 1e-3, R = r + me.r; v.multiplyScalar(1 / d); let hit = 0;
  if (small) { const near = R + 0.9, go = me.v.length(); if (d < near && go > 0.7) k.ov.addScaledVector(v, -(1 - d / near) * Math.min(4, go) * 9 * dt); if (d < R) { k.o.addScaledVector(v, -(R - d)); k.ov.addScaledVector(v, -0.8); if (s > 0.3) hit = 0.12; } }
  else if (d < R) { const share = clamp(s / 6, 0.4, 1); me.p.addScaledVector(v, (R - d) * share); k.o.addScaledVector(v, -(R - d) * (1 - share)); const c = me.v.dot(v); if (c < 0.6) { hit = 0.6 - c; me.v.addScaledVector(v, (0.6 - c) * 1.1); k.ov.addScaledVector(v, -0.5 / Math.max(1, s * 0.4)); } }
  k.ov.addScaledVector(k.o, -1.1 * dt).multiplyScalar(Math.exp(-dt * 1.5)); k.o.addScaledVector(k.ov, dt); return hit;
}

