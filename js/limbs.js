// What moves outside the Leviathan-V: two heavy arms with claws, the two sampling baskets under the bow, and the bay of the small diving robot.
// Everything is measured from the submarine, in metres: x to the pilot's left, y up, z to the front. The right arm is the left one in a mirror.
import { T, lerp, clamp, smooth, rng, noise } from './geo.js';

const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), Q = () => new T.Quaternion(), UP = V(0, 1, 0), damp = (k, dt) => 1 - Math.exp(-k * dt);
// the joints while it rests: shoulder, elbow, wrist, and where the hand points. As in ext.py, which makes the model
const S0 = V(1.72, -1.28, -0.35), E0 = V(2.30, -1.52, 1.05), W0 = V(1.52, -1.30, 2.55), H0 = V(-0.24, 0.08, 0.55).normalize(), D1 = E0.clone().sub(S0), D2 = W0.clone().sub(E0), L1 = D1.length(), L2 = D2.length(), FAR = L1 + L2 - 0.03, GRIP = 0.77; // GRIP: from the wrist to the middle of the claw
const basis = (() => { const m = new T.Matrix4(), x = V(), z = V(); return (out, d, n) => { x.copy(d).normalize(); z.crossVectors(x, n).normalize(); return out.setFromRotationMatrix(m.makeBasis(x, n, z)); }; })();
const N0 = V().crossVectors(D1, D2).normalize(), B1 = basis(Q(), D1, N0).invert(), B2 = basis(Q(), D2, N0).invert(), OUTWARD = (() => { const u = W0.clone().sub(S0).normalize(); return D1.clone().addScaledVector(u, -D1.dot(u)).normalize(); })();
const OPEN = 0.58, REST = 0.06, HOLD = -0.07, SHUT = -0.22, BEND = 1.62; // how far the claw stands open, in radians. BEND: how far the wrist can bend
const TRAY = V(0.72, -2.15, -0.55), OUT = 1.62, OVER = V(1.10, -0.97, 1.80), DOWN = V(-0.22, -0.86, -0.46).normalize(), BAY = V(2.02, -1.80, -5.35), GATE = V(2.02, -1.455, -4.455), ROV = V(2.02, -1.92, -5.35);
const a = V(), b = V(), c = V(), d = V(), u = V(), n = V(), q1 = Q(), q2 = Q(), q3 = Q();

/* ---------- one arm ---------- */
class Arm {
  constructor(part, side) {
    const g = (at, ...k) => { const o = new T.Group(); o.position.copy(at); for (const x of k) o.add(x); return o; }, copy = (k) => part.getObjectByName(k).clone();
    this.side = side; this.root = new T.Group(); this.root.scale.x = side; this.hand = g(D2, copy('a2')); this.fore = g(D1, copy('a1'), this.hand); this.upper = g(S0, copy('a0'), this.fore); this.root.add(this.upper); this.fingers = [];
    const turn = Q().setFromUnitVectors(UP, H0); for (let i = 0; i < 3; i++) { const o = g(V(), copy('fin')), h = new T.Group(); h.quaternion.copy(turn).multiply(q1.setFromAxisAngle(UP, ((120 * i + 30) * Math.PI) / 180)); h.position.set(0, 0.34, 0.14).applyQuaternion(h.quaternion).addScaledVector(H0, 0.05); h.add(o); this.hand.add(h); this.fingers.push(o); }
    this.tray = g(TRAY, copy('tray')); this.root.add(this.tray); this.w = W0.clone(); this.v = V(); this.h = H0.clone(); this.open = REST; this.goal = W0.clone(); this.aim = H0.clone(); this.want = REST; this.slide = 0; this.stones = []; this.held = null; this.pose();
  }
  // moves the wrist, the hand and the fingers a little towards where they should be, as fast as heavy motors can
  move(dt, most = 1.25) {
    a.subVectors(this.goal, this.w).multiplyScalar(2.6); const l = a.length(); if (l > most) a.multiplyScalar(most / l); this.v.lerp(a, damp(6, dt)); this.w.addScaledVector(this.v, dt);
    a.copy(this.w).sub(S0); const r = a.length(); if (r > FAR || r < 1.05) this.w.copy(S0).addScaledVector(a, clamp(r, 1.05, FAR) / r); // no further than it can reach
    q1.setFromUnitVectors(this.h, this.aim); const w = 2 * Math.acos(Math.min(1, Math.abs(q1.w))); if (w > 1e-4) this.h.applyQuaternion(q2.identity().slerp(q1, Math.min(1, (Math.min(1.5, w * 3) * dt) / w))).normalize(); this.open += clamp(this.want - this.open, -1.5 * dt, 1.5 * dt); this.pose();
  }
  pose() {
    u.subVectors(this.w, S0); const l = clamp(u.length(), 1.0, FAR); u.normalize(); const x = (L1 * L1 - L2 * L2 + l * l) / (2 * l), y = Math.sqrt(Math.max(0, L1 * L1 - x * x)); c.copy(OUTWARD).addScaledVector(u, -OUTWARD.dot(u)).normalize(); // the elbow stays on the outside
    a.copy(u).multiplyScalar(x).addScaledVector(c, y); b.copy(u).multiplyScalar(l).sub(a); n.crossVectors(a, b).normalize(); basis(q1, a, n).multiply(B1); basis(q2, b, n).multiply(B2); this.upper.quaternion.copy(q1); this.fore.quaternion.copy(q3.copy(q1).invert()).multiply(q2);
    d.copy(H0).applyQuaternion(q2); const k = Math.acos(clamp(d.dot(this.h), -1, 1)); q3.setFromUnitVectors(d, this.h); if (k > BEND) q3.copy(q1.identity().slerp(q3, BEND / k)); q3.multiply(q2); this.hand.quaternion.copy(q2.invert()).multiply(q3); for (const f of this.fingers) f.rotation.x = this.open;
    this.tray.position.z = TRAY.z + OUT * smooth(0, 1, this.slide);
  }
  // the lamp of the scanner, in the middle of the claw
  lamp(out) { this.hand.updateWorldMatrix(true, false); return out.copy(H0).multiplyScalar(0.535).applyMatrix4(this.hand.matrixWorld); }
  near(k) { return this.w.distanceTo(this.goal) < k && this.h.dot(this.aim) > 0.985; }
}

/* ---------- the arms, the baskets and the bay together ---------- */
let rocks = null; // pale limestone from the reef, dark rock from the deep
function stone(deep, i) {
  rocks ||= [0xb9ab8c, 0x3d3a3c].map((h, k) => [0, 1, 2].map((s) => { const g = new T.IcosahedronGeometry(0.165, 3), p = g.attributes.position, C = new Float32Array(p.count * 3), base = new T.Color(h), e = new T.Color(); for (let j = 0; j < p.count; j++) { a.fromBufferAttribute(p, j); const m = 1 + 0.34 * noise(a.x * 9 + s * 7, a.y * 9, a.z * 9 + k * 5) + 0.10 * noise(a.x * 30, a.y * 30 + s, a.z * 30); a.multiplyScalar(m); a.y *= 0.82; p.setXYZ(j, a.x, a.y, a.z); e.copy(base).multiplyScalar(0.55 + 0.5 * m + 0.25 * noise(a.x * 40, a.y * 40, a.z * 40)); C.set([e.r, e.g, e.b], j * 3); } g.setAttribute('color', new T.BufferAttribute(C, 3)); g.computeVertexNormals(); return g; }));
  return rocks[deep ? 1 : 0][i % 3];
}
export class Limbs {
  constructor(part) {
    this.group = new T.Group(); this.group.name = 'limbs'; this.arms = [new Arm(part, 1), new Arm(part, -1)]; for (const m of this.arms) this.group.add(m.root); this.dull = part.userData.dull; const put = (k, at) => { const o = new T.Group(); o.add(part.getObjectByName(k).clone()); o.position.copy(at); this.group.add(o); return o; };
    this.bay = put('bay', BAY); this.gate = put('gate', GATE); this.rov = put('rov', ROV); this.line = new T.Mesh(new T.CylinderGeometry(0.011, 0.011, 1, 6), this.dull); this.line.visible = false; this.group.add(this.line); if (!this.line.geometry.attributes.color) { const N = this.line.geometry.attributes.position.count; this.line.geometry.setAttribute('color', new T.BufferAttribute(new Float32Array(N * 3).fill(0.55), 3)); }
    this.k = 0; this.to = 0; this.room = 1; this.look = 0; this.job = null; this.lag = V(); this.count = 0; this.R = rng(5); this.seen = V();
  }
  /* o: vel (how fast the submarine goes, in the world), aim (the animal in the scanner, in the world, or null), solid(p), depth, say(text), snd, dust(p), fresh: may the arms work now? */
  update(dt, t, o) {
    const G = this.group; G.updateWorldMatrix(true, false); q3.setFromRotationMatrix(M.extractRotation(G.matrixWorld)).invert(); a.copy(o.vel).applyQuaternion(q3); const v = a.length(); this.lag.lerp(b.set(clamp(a.x * 0.03, -0.12, 0.12), clamp(a.y * 0.03, -0.12, 0.12), clamp(a.z * 0.012, -0.05, 0.18)), damp(1.6, dt));
    if (this.job) this.work(dt, o, v); this.arms.forEach((m, i) => {
      const mine = this.job?.arm === m; if (!mine) { // at rest: they give a little in the water, and are drawn in when it goes fast
        const s = m.side, f = smooth(9, 16, v); m.goal.copy(W0); m.goal.x -= this.lag.x * s - 0.02 * Math.sin(t * 0.5 + i * 2) + 0.14 * f; m.goal.y -= this.lag.y - 0.025 * Math.sin(t * 0.37 + i) - 0.06 * f; m.goal.z -= this.lag.z + 0.30 * f; m.aim.copy(H0); m.want = this.job?.both ? this.job.arm.want : REST + 0.05 * Math.sin(t * 0.31 + i * 1.7); m.slide = Math.max(0, m.slide - dt / 1.8);
        if (i && o.aim) { G.worldToLocal(c.copy(o.aim)); c.x *= s; c.sub(m.w).normalize(); const k = Math.acos(clamp(c.dot(H0), -1, 1)); q1.setFromUnitVectors(H0, c); m.aim.copy(H0).applyQuaternion(q2.identity().slerp(q1, k > 0.75 ? 0.75 / k : 1)); m.want = 0.34; } // the scanner looks at the animal
      }
      m.move(dt); for (const r of m.stones) if (r.fall > 0) this.sink(r, dt);
    });
    this.robot(dt, t, o, v);
  }
  // Where can this arm take hold of the rock or the sea floor? It feels in every direction in front of the bow
  feel(m, solid) {
    const G = this.group, w = (p, out) => { out.copy(p); out.x *= m.side; return G.localToWorld(out); }, at = (p) => solid(w(p, d)); let best = null, bk = 1e9;
    for (let i = 0; i < 12; i++) for (let j = -2; j <= 2; j++) {
      const el = -1.50 + i * 0.17, az = j * 0.20 - 0.12; a.set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)); let r = 1.5, s = 1; for (let k = 0; k < 22 && r < FAR + GRIP - 0.01; k++) { s = at(b.copy(S0).addScaledVector(a, r)); if (s < 0.04) break; r += Math.max(0.07, s * 0.7); } if (s >= 0.04 || r < 1.75 || b.z < 0.9) continue;
      const cost = Math.abs(r - 3.1) + Math.abs(az) * 0.8 + Math.abs(b.z - 2.5) * 0.35; if (cost > bk) continue; const hit = b.clone(), e = 0.12, f = at(hit); n.set(at(c.copy(hit).setX(hit.x + e)) - f, at(c.copy(hit).setY(hit.y + e)) - f, at(c.copy(hit).setZ(hit.z + e)) - f); if (n.lengthSq() < 1e-8) n.set(0, 1, 0); n.normalize(); const h = a.clone().multiplyScalar(0.55).addScaledVector(n, -0.75).normalize();
      c.copy(hit).addScaledVector(h, -GRIP); if (c.distanceTo(S0) > FAR || at(c) < 0.22) continue; bk = cost; best = { hit, h };
    }
    return best;
  }
  // Takes a piece of rock with one of the claws and lays it in the basket
  sample(o) {
    if (this.job) return; const [l, r] = this.arms, order = l.stones.length <= r.stones.length ? [l, r] : [r, l]; for (const m of order) { const f = this.feel(m, o.solid); if (!f) continue; const hit = this.world(m, f.hit.clone()), to = this.world(m, f.h.clone().add(f.hit)).sub(hit).normalize(); this.job = { arm: m, step: 'go', t: 0, hit, to, lost: 0 }; this.frame(o, m.side); o.snd.wheel(); o.say(o.hint || 'The arm reaches for a rock sample'); return; }
    this.job = { arm: l, step: 'show', t: 0, both: true }; o.snd.tick(); o.say('No rock within reach of the arms. Bring the bow closer to the sea floor or a rock');
  }
  world(m, p) { p.x *= m.side; return this.group.localToWorld(p); }
  work(dt, o, v) {
    const j = this.job, m = j.arm, step = (s) => { j.step = s; j.t = 0; }; j.t += dt; if (j.hit) { this.group.worldToLocal(a.copy(j.hit)); a.x *= m.side; this.group.worldToLocal(b.copy(j.hit).add(j.to)); b.x *= m.side; b.sub(a).normalize(); }
    const reach = (k) => { m.goal.copy(a).addScaledVector(b, -k); m.aim.copy(b); j.lost = m.goal.distanceTo(S0) > FAR + 0.12 || m.goal.z < 0.3 ? j.lost + dt : 0; if (j.lost > 0.5 || j.t > 9) { step('back'); o.say('Out of reach. Hold the submarine still'); } };
    if (j.step === 'show') { m.goal.copy(W0); m.aim.copy(H0); m.want = j.t < 0.7 || (j.t > 1.2 && j.t < 1.8) ? OPEN : SHUT; if (!j.a && j.t > 1.1) { j.a = 1; o.snd.tick(); } if (j.t > 2.5) this.job = null; return; }
    if (['go', 'down', 'grip', 'lift', 'bring', 'drop'].includes(j.step)) m.slide = Math.min(1, m.slide + dt / 2.4);
    if (j.step === 'go') { reach(GRIP + 0.55); m.want = OPEN; if (j.step === 'go' && m.near(0.14)) step('down'); }
    else if (j.step === 'down') { reach(GRIP - 0.05); if (j.step === 'down' && (m.near(0.07) || j.t > 3)) { step('grip'); o.snd.tick(); } }
    else if (j.step === 'grip') { reach(GRIP - 0.05); m.want = HOLD; if (!j.held && m.open < 0.12) { j.held = this.stone(m, o.depth); o.dust(j.hit); o.snd.thump(0.35, 'metal'); } if (j.held && j.t > 0.85) step('lift'); }
    else if (j.step === 'lift') { reach(GRIP + 0.75); j.lost = 0; m.want = HOLD; if (j.t > 0.9) { step('bring'); o.snd.wheel(); } }
    else if (j.step === 'bring') { m.goal.copy(OVER); m.aim.copy(DOWN); m.want = HOLD; if (m.near(0.10) && m.slide >= 1 || j.t > 7) { step('drop'); o.snd.tick(); } }
    else if (j.step === 'drop') { m.want = OPEN; if (j.held && j.t > 0.22) { this.release(m, j.held); j.held = null; this.count++; o.say(`Rock sample from ${Math.max(1, Math.round(o.depth))} m in the basket. You have ${this.count}`); } if (j.t > 1.7) { step('back'); o.snd.wheel(); } }
    else if (j.step === 'back') { if (j.held) { j.held.removeFromParent(); j.held = null; } m.goal.copy(W0); m.aim.copy(H0); m.want = REST; m.slide = Math.max(0, m.slide - dt / 2.4); if ((m.near(0.12) && m.slide <= 0) || j.t > 5) this.job = null; }
  }
  stone(m, depth) { const s = new T.Mesh(stone(depth > 200, this.count + (depth | 0)), this.dull); s.castShadow = s.receiveShadow = true; s.position.copy(H0).multiplyScalar(GRIP + 0.02); s.rotation.set(this.R() * 6, this.R() * 6, 0); m.hand.add(s); return s; }
  release(m, s) { m.tray.attach(s); let i = m.stones.length; if (i >= 6) { const old = m.stones.shift(); old.mesh.removeFromParent(); m.stones.push({}); i = old.i; m.stones.pop(); } m.stones.push({ mesh: s, i, fall: 3, v: 0, x: -0.28 + 0.28 * (i % 3), z: i < 3 ? 0.25 : -0.12 }); }
  sink(r, dt) { const p = r.mesh.position; r.fall -= dt; r.v = Math.min(0.95, r.v + dt * 2.2); p.y = Math.max(-0.03, p.y - r.v * dt); const k = damp(p.y < 0.15 ? 5 : 1, dt); p.x += (r.x - p.x) * k; p.z += (r.z - p.z) * k; }
  // the bay of the diving robot comes down and opens, and the robot swims out on its line. The other way round to close
  flip(o) {
    if (this.to) { this.to = 0; this.frame(o, 0); o.snd.wheel(); o.say('The robot swims back and the bay closes'); return; }
    this.group.localToWorld(a.set(BAY.x, BAY.y - 0.9, BAY.z)); if (o.solid(a) < 0.35) { o.say('Too close to the rock to open the drone bay'); return; } this.to = 1; this.frame(o, 0); o.snd.wheel(); o.say(o.hint2 || 'The drone bay opens');
  }
  robot(dt, t, o, v) {
    if (this.to && v > 7) { this.to = 0; o.snd.wheel(); o.say('Too fast: the robot swims back and the bay closes'); }
    const was = this.k; this.k = clamp(this.k + (this.to ? dt : -dt) / 6, 0, 1); if (was === this.k && !this.k) { this.rov.position.copy(ROV); this.rov.rotation.set(0, 0, 0); this.line.visible = false; return; } if (was < 0.32 && this.k >= 0.32) o.snd.hatch(); if (was > 0.30 && this.k <= 0.30) o.snd.hatchShut();
    const s = smooth(0, 0.30, this.k), g = smooth(0.28, 0.55, this.k), f = smooth(0.52, 1, this.k); this.bay.position.y = BAY.y - 0.32 * s; this.gate.position.y = GATE.y - 0.32 * s; this.gate.rotation.x = -1.72 * g;
    if (f > 0 && (this.look -= dt) < 0) { this.look = 0.25; let far = 1; for (const k of [1, 0.75, 0.5]) { this.group.localToWorld(a.set(ROV.x + 0.45, ROV.y - 0.45, ROV.z + 2.7 * k)); far = k; if (o.solid(a) > 0.55) break; far = k - 0.25; } this.free = far; } this.room = lerp(this.room, this.free ?? 1, damp(1.5, dt));
    const w = f * this.room, p = this.rov.position; p.set(ROV.x + 0.45 * w * w + 0.06 * f * Math.sin(t * 0.7), ROV.y - 0.32 * s - 0.16 * w + 0.07 * f * Math.sin(t * 0.9 + 1), ROV.z + 2.7 * w + 0.05 * f * Math.sin(t * 0.53)); p.addScaledVector(this.lag, -1.4 * f); this.rov.rotation.set(0.10 * f * Math.sin(t * 0.6) + 0.12 * f, f * f * (0.35 * Math.sin(t * 0.33) + 0.12), 0.05 * f * Math.sin(t * 0.8));
    this.line.visible = f > 0.02; if (this.line.visible) { a.set(BAY.x, BAY.y - 0.32 * s + 0.24, BAY.z + 0.2); b.set(0, 0.1, -0.44).applyEuler(this.rov.rotation).add(p); c.subVectors(b, a); const l = c.length(); this.line.position.addVectors(a, b).multiplyScalar(0.5); this.line.scale.y = l; this.line.quaternion.setFromUnitVectors(UP, c.divideScalar(l || 1)); }
  }
  // Seen from outside, the camera comes closer while an arm or the bay moves, and goes back when that is done or when you drive on. o.drive: you do
  frame(o, s) { // the first good place for the camera, with no rock in the way
    this.shot = null; const at = s ? V(s * 1.1, -1.5, 1.9) : V(2.2, -1.9, -4.0), eyes = s ? [[4.9, 0.5, 5.7], [5.8, 0.9, 6.4], [6.6, 1.8, 3.2], [6.0, 3.2, 0.6], [3.0, 3.6, 5.5]] : [[5.2, -1.2, -1.3], [6.6, -0.9, -0.6], [7.4, 0.4, -3.5], [6.5, -1.0, -8.0]]; this.group.updateWorldMatrix(true, false);
    for (const [x, y, z] of eyes) { const e = V((s || 1) * x, y, z); if ([1, 0.8, 0.6, 0.4].every((k) => o.solid(this.group.localToWorld(a.copy(at).lerp(e, k))) > 0.45 * k + 0.1) && this.group.localToWorld(a.copy(e)).y < -0.7) { this.shot = { eye: e, at, light: s ? V(s * 3.4, 0.5, 4.4) : V(4.6, -0.6, -2.6), k: 0, left: s ? 0 : 7.5, off: false }; return; } }
  }
  view(dt, cam, o) {
    const f = this.shot; if (!f) return 0; f.left -= dt; if (o.drive) f.off = true; f.k = clamp(f.k + ((f.left > 0 || this.job) && !f.off ? dt : -dt) / 1.4, 0, 1); const s = smooth(0, 1, f.k); if (f.k <= 0 && (f.off || f.left < 0 && !this.job)) { this.shot = null; return 0; }
    this.group.updateWorldMatrix(true, false); this.group.localToWorld(a.copy(f.eye)); this.group.localToWorld(b.copy(f.at)); q1.setFromRotationMatrix(M.lookAt(a, b, UP)); cam.position.lerp(a, s); cam.quaternion.slerp(q1, s); return s;
  }
  // a small model of them, for the bar of items
  piece(id) { const g = new T.Group(), m = this.arms[0]; if (id === 'bay') { g.add(this.rov.children[0].clone()); return g; } const h = m.fore.clone(); h.position.set(0, 0, 0); h.quaternion.identity(); h.traverse((o) => { if (o.parent?.parent?.parent === h && o.parent.quaternion.w !== 1) o.rotation.x = 0.3; }); g.add(h); g.rotation.y = 0.5; const q = new T.Group(); q.add(g); return q; }
  // back to how it was, for a new dive
  calm() { this.shot = null; if (this.job?.held) this.job.held.removeFromParent(); this.job = null; this.to = this.k = 0; for (const m of this.arms) { m.w.copy(W0); m.v.set(0, 0, 0); m.h.copy(H0); m.open = REST; m.slide = 0; m.pose(); } this.bay.position.copy(BAY); this.gate.position.copy(GATE); this.gate.rotation.x = 0; this.rov.position.copy(ROV); this.rov.rotation.set(0, 0, 0); this.line.visible = false; }
}
const M = new T.Matrix4();
