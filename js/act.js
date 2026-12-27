// What the diver does with his body: standing and walking on deck, the big step into the water, swimming, and walking on the sea floor.
import { T, lerp, clamp, smooth } from './geo.js';
import { DECK, GATE } from './boat.js';
import { figure, cruise, kick, mixed, plunge, stride, hold } from './frames.js';

const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), UP = V(0, 1, 0), damp = (k, dt) => 1 - Math.exp(-k * dt), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), ease = (t) => { t = clamp(t); return t * t * (3 - 2 * t); };

// The surface of a thing as a cloud of points, so the fingers can feel where it is
export function feel(o) {
  if (o.userData.feel) return o.userData.feel; o.updateMatrixWorld(true); const inv = o.matrixWorld.clone().invert(), M = new T.Matrix4(), A = V(), B = V(), C = V(), N = V(), tri = []; let sum = 0;
  o.traverse((q) => { if (!q.isMesh || (!q.visible && q !== o) || !q.geometry.attributes.position) return; M.multiplyMatrices(inv, q.matrixWorld); const P = q.geometry.attributes.position, I = q.geometry.index, n = I ? I.count : P.count; for (let i = 0; i < n; i += 3) { const at = (k, v) => v.fromBufferAttribute(P, I ? I.getX(i + k) : i + k).applyMatrix4(M); at(0, A); at(1, B); at(2, C); N.crossVectors(B.clone().sub(A), C.clone().sub(A)); const s = N.length(); if (s < 1e-12) continue; sum += s; tri.push([sum, A.clone(), B.clone(), C.clone(), N.clone().divideScalar(s)]); } });
  const n = 7000, p = new Float32Array(n * 3), m = new Float32Array(n * 3), cells = new Map(), S = 0.02, key = (x, y, z) => (x + 512) * 1048576 + (y + 512) * 1024 + z + 512; let k = 0;
  for (let i = 0; i < n; i++) { const w = ((i + 0.5) / n) * sum; while (k < tri.length - 1 && tri[k][0] < w) k++; const [, a, b, c, q] = tri[k]; let u = (i * 0.7548776662) % 1, v = (i * 0.5698402910) % 1; if (u + v > 1) { u = 1 - u; v = 1 - v; } A.copy(a).multiplyScalar(1 - u - v).addScaledVector(b, u).addScaledVector(c, v).toArray(p, i * 3); q.toArray(m, i * 3); const id = key(Math.floor(A.x / S), Math.floor(A.y / S), Math.floor(A.z / S)); if (cells.has(id)) cells.get(id).push(i); else cells.set(id, [i]); }
  const dist = (v) => { const X = Math.floor(v.x / S), Y = Math.floor(v.y / S), Z = Math.floor(v.z / S); let best = 0.0016, w = -1; for (let x = X - 1; x <= X + 1; x++) for (let y = Y - 1; y <= Y + 1; y++) for (let z = Z - 1; z <= Z + 1; z++) { const L = cells.get(key(x, y, z)); if (L) for (const i of L) { const a = v.x - p[i * 3], b = v.y - p[i * 3 + 1], c = v.z - p[i * 3 + 2], d = a * a + b * b + c * c; if (d < best) { best = d; w = i; } } } if (w < 0) return 0.04; const s = (v.x - p[w * 3]) * m[w * 3] + (v.y - p[w * 3 + 1]) * m[w * 3 + 1] + (v.z - p[w * 3 + 2]) * m[w * 3 + 2]; return s < 0 ? -Math.sqrt(best) : Math.sqrt(best); };
  return o.userData.feel = { p, m, n, dist };
}

export function actor({ h, cam, ship, P }) {
  const ST5 = { lamp: [0, 0], ...h.userData.kit?.style }; // how this diver moves
  const U = h.userData, W2 = V(), a = V(), b = V(), f = V(), n = V(), m = new T.Matrix4(), rot = { yaw: P.yaw + Math.PI, vy: 0, pitch: 0, vp: 0, roll: 0, vr: 0 }, was = { set: false };
  const hand9 = () => ({ p: V(), f: V(), n: V(), w: 0, curl: 0.3 }), R = { L: hand9(), R: hand9() }, rest9 = { L: hand9(), R: hand9() }; let sign = null, bow = 0, crouch = 0, aimW = 0; const se = new T.Euler();
  const toWorld = (v, o) => o.set(v.x, v.y, v.z).applyMatrix4(U.H.matrixWorld), dirWorld = (x, y, z, o) => o.set(x, y, z).transformDirection(U.H.matrixWorld), G = { L: 1, R: -1 };
  let afoot = false, afloat = false; // he swims: a hand with nothing to do lies where the water and the stroke put it (rest9), and what it does comes on top of that
  // an empty hand, ready to be told what to do
  const bare = (s) => { const r = R[s]; r.aim = r.touch = r.pole = null; r.under = afloat ? rest9[s] : null; r.wrist = r.lock = r.close = false; r.spread = 0; return r; };
  /* ---------- the light, always in his right hand ---------- */
  let aboard = false; const eyes = (o) => (aboard ? o.copy(P.pos).applyMatrix4(ship.matrixWorld) : cam.getWorldPosition(o)); // where he looks from. On deck his place is counted from the boat, and the boat moves on the waves
  let aimV = 0; const raise = (dt, on, w = 9) => { const h = Math.min(dt, 0.05) / 2; for (let i = 0; i < 2; i++) { aimV += (((on ? 1 : 0) - aimW) * w * w - aimV * 2 * w) * h; aimW = clamp(aimW + aimV * h); } if (!on && aimW < 0.0004) aimW = aimV = 0; }; // the light comes up softly and goes down softly
  // his hand with the light. own(s, r): where he holds it. on: how much of it is out. rest: 1 when he stands on deck, seen from outside, and lets it hang beside him. feet: he walks, seen from outside
  let rest = 0; const beam = V(0, 0, -1);
  function torch(look, third, reach, on, own, feet = false) {
    const s = 'R', r = R[s], g = G[s]; cam.getWorldDirection(f); own(s, r.p); r.pole ||= V();
    if (feet && third) { // walking, he lights the ground a few metres ahead of him, unless you look up
      const d = Math.asin(clamp(f.y, -1, 1)), e = Math.max(-1.2, d - 0.32 * smooth(0.30, -0.05, d)), l = Math.hypot(f.x, f.z) || 1, c = Math.cos(e) / l; f.set(f.x * c, Math.sin(e), f.z * c); if (rest > 0.001) f.lerp(dirWorld(0.06, -0.66, 0.75, a), rest).normalize(); dirWorld(-g, 0.12, 0, r.n); dirWorld(g * 0.35, -0.30, -1, r.pole);
    } else { r.n.set(g, 0.12, 0).applyQuaternion(third ? cam.quaternion : look); r.pole.set(-g * 0.75, -0.65, 0.1).applyQuaternion(look); }
    beam.copy(f); (r.aim ||= V()).copy(f); r.w = on; r.curl = 0.95; r.spread = 0; r.touch = null; r.lock = r.close = false; r.wrist = true; r.under = afloat ? rest9[s] : null; reach[s] = r;
  }
  // seen through his own eyes: low in the picture, on the side of that hand
  const mine = (look, t, sp, down = 0) => (s, o) => { const nar = clamp(cam.aspect / 1.15, 0.46, 1), k = clamp(sp / 4); return o.set(-G[s] * (0.235 + 0.006 * Math.sin(t * 1.3)) * nar, -0.235 + 0.008 * Math.sin(t * 1.1) - 0.02 * k - (1 - aimW) * 0.25 - down, -0.47 - 0.02 * k - (1 - nar) * 0.10).applyQuaternion(look).add(eyes(W2)); };
  // on his feet, seen from outside: his arm hangs down and a little forward, and moves with his steps. When he stands still it hangs beside him
  const low = (s, o) => { const S = U.P['uarm' + s]; return toWorld(b.set(S.x + G[s] * lerp(0.045, 0.085, rest), S.y - lerp(0.455 - 0.012 * U.st.tw, 0.520, rest), S.z + lerp(0.235 + 0.050 * U.st.tw, 0.075, rest)), o); };
  /* ---------- swimming ---------- */
  // go: how much he swims (0: he treads water). kick: which kick he is in, 0 to 3 and round again. hz: kicks a second. amp: how far his legs go. rest: seconds of treading
  const SW = { go: 0, on: 0, ov: 0, kick: 0, hz: 0.8, amp: 0, run: 0, rest: 0, w: 0, sp: 0, dv: 0 }, fig = figure(), figA = figure(), figB = figure(), figD = figure(), DV = { t: -1, w: 0, live: 0, still: 0 }, vq = new T.Quaternion(), half = new T.Quaternion().setFromAxisAngle(V(0, 1, 0), Math.PI);
  // His legs do the work and his arms rest: one lies back along his side, the other hangs under his chest. With the light on, the hand at his side brings it low in front of him.
  // Through his own eyes both hands lie low in the picture. When he stops, his arms float up and tread water.
  function strokes(dt, t, look, third, reach, on, sp) {
    const S = U.stroke(SW), nar = clamp(cam.aspect / 1.15, 0.5, 1), K = SW.on, tr = U.st.trail, beat = Math.PI * 2 * SW.kick, cq = U.W.chest; raise(dt, on); if (third) vq.copy(h.quaternion); else vq.copy(look).multiply(half).slerp(h.quaternion, 0.18); eyes(W2); if (third) W2.copy(h.position);
    for (const q of ['L', 'R']) { const g = G[q], l = rest9[q], at = S.at[q], s = U.P['uarm' + q], w = 0.010 * SW.amp * Math.sin(beat * 2 + g) + 0.008 * Math.sin(t * 0.8 + g * 2); reach[q] = l; l.curl = lerp(0.16, q === 'L' ? lerp(0.25, 0.36, aimW) : 0.2, K); l.spread = 0.1; l.pole = null;
      if (third) { l.w = K; const P9 = (l.pole = l.pl ||= V());
        if (q === 'L') { const e = aimW; toWorld(b.set(s.x - lerp(0.085, 0.140, e) + tr.x * 0.10, s.y - lerp(0.195, 0.015, e) + w, s.z + lerp(0.375, 0.315, e)), l.p); dirWorld(-0.16, lerp(-0.06, 0.42, e), 0.9, l.f); dirWorld(lerp(-0.9, -0.45, e), lerp(-0.42, -0.85, e), lerp(-0.1, 0.25, e), l.n); l.pole = null; }
        else { toWorld(b.set(g * 0.085 + tr.x * 0.07, -0.490, -0.012 + w).applyQuaternion(cq).add(s), l.p); b.set(-g * 0.10, -0.97, 0.16).applyQuaternion(cq); dirWorld(b.x, b.y, b.z, l.f); b.set(-g * 0.93, 0.05, 0.30).applyQuaternion(cq); dirWorld(b.x, b.y, b.z, l.n); b.set(g * 0.55, -0.10, -0.85).applyQuaternion(cq); dirWorld(b.x, b.y, b.z, P9); }
        if (ST5.reach) { // she swims with her arms too: one reaches ahead, glides and is pulled back, and then the other
            const x = (t * 0.27 + (q === 'L' ? 0.5 : 0)) % 1, go = smooth(0.02, 0.30, x), k9 = go * (1 - smooth(0.56, 0.86, x)), back = x > 0.56 ? 1 : 0, h = 4 * k9 * (1 - k9), e = K * (1 - aimW) * (DV.t < 0 ? 1 : 1 - DV.live) * clamp(k9 * 5);
            if (e > 0.002) { const y = lerp(-0.40, 0.475, k9), z = lerp(0.10, 0.125, k9) + h * (back ? 0.25 : 0.17); l.p.lerp(toWorld(b.set(s.x + g * (0.055 * (1 - k9) - 0.045 * k9 + 0.10 * h * back), s.y + y, s.z + z), a), e); const c9 = back ? h : h * 0.6; l.f.lerp(dirWorld(-g * 0.12 * k9, lerp(-0.85, 0.99, k9), 0.10 + 0.75 * c9, a), e).normalize(); l.n.lerp(dirWorld(-g * lerp(0.9, 0.15, k9), back ? -0.75 * h : 0, lerp(0.3, 0.98, k9), a), e).normalize(); if (l.pole) P9.lerp(dirWorld(g * 0.9, -0.1, -0.42, a), e); else { l.pole = dirWorld(g * 0.9, -0.1, -0.42, P9); } l.curl = lerp(l.curl, 0.08, e); l.spread = lerp(l.spread, 0.04, e); }
          }
        { const e = 0.72 * (1 - K); if (e > 0.002) { const c = t * 1.15 + g * 0.5; l.w = Math.max(l.w, e); l.p.lerp(toWorld(s, a).add(b.set(g * (0.19 + 0.035 * Math.sin(c)), -0.37 + 0.02 * Math.sin(c * 2), 0.17 + 0.05 * Math.cos(c)).applyAxisAngle(UP, rot.yaw)), e); l.f.lerp(b.set(g * (0.15 + 0.2 * Math.sin(c)), -0.75, 0.62).applyAxisAngle(UP, rot.yaw), e).normalize(); l.n.lerp(b.set(-g * 0.75, -0.35, -0.55).applyAxisAngle(UP, rot.yaw), e).normalize(); } } // hanging still, his hands float low beside him and keep his balance
        { const e = DV.t < 0 ? 0 : DV.live * ease(DV.t / 0.36) * ease((0.92 - DV.t) / 0.46); if (e > 0.002) { l.w = Math.max(l.w, e); l.p.lerp(toWorld(b.set(s.x + g * 0.12, s.y - 0.13, s.z + 0.36), a), e); l.f.lerp(dirWorld(g * 0.1, -0.30, 0.95, a), e).normalize(); l.n.lerp(dirWorld(-g, 0, 0.1, a), e).normalize(); } } } // while he dives his arms hang a little out and behind
      else { l.w = 1; l.p.set(g * Math.max(0.095, Math.abs(at.x) * 0.72 * nar + 0.03), at.y * 0.46 - 0.05, at.z * 0.95 + 0.39).applyQuaternion(vq).add(W2); l.f.copy(S.hand[q]).applyQuaternion(vq); l.n.copy(S.palm[q]).applyQuaternion(vq);
        const e = q === 'L' ? aimW : 0; l.p.lerp(a.set(-g * (q === 'L' ? 0.205 : 0.225) * nar - tr.x * 0.06, lerp((q === 'L' ? -0.200 : -0.207) - (1 - nar) * 0.06, -0.36, e) + w * 1.4 + tr.z * 0.04, lerp(q === 'L' ? -0.46 : -0.45, -0.30, e) - (1 - nar) * 0.10).applyQuaternion(look).add(W2), K); l.f.lerp(a.set(g * 0.26, lerp(-0.16, -0.5, e), -0.88).applyQuaternion(look), K).normalize(); l.n.lerp(a.set(g * 0.42, lerp(-0.86, -0.5, e), lerp(-0.2, 0.5, e)).applyQuaternion(look), K).normalize(); } }
    if (aimW > 0.0004) { const at = third ? (s, o) => { const u = U.P['uarm' + s], g = G[s]; toWorld(u, o).add(b.set(g * 0.03, -0.25, 0.37).applyAxisAngle(UP, rot.yaw)); toWorld(b.set(u.x - g * 0.05 + tr.x * 0.05, u.y + 0.310 + ST5.lamp[0], u.z + 0.285 + ST5.lamp[1]), a); return o.lerp(a, K); } : mine(look, t, sp); torch(look, third, reach, aimW, at); }
  }
  let dv = null, sink = null; // dv: getting ready on the edge of the deck. sink: the first two seconds under water, after the big step
  const EDGE = -1.24, HOLD = 0.6;
  // his hands in the pictures of the big step
  const H9 = { p: V(), f: V(), n: V(), e: V() }; function hands(q, first, reach, w = 1) { for (const s of ['L', 'R']) { const r = bare(s), o = hold(q, s, first, H9); toWorld(o.p, r.p); dirWorld(o.f.x, o.f.y, o.f.z, r.f); dirWorld(o.n.x, o.n.y, o.n.z, r.n); r.pole = dirWorld(o.e.x, o.e.y, o.e.z, r.pl ||= V()); r.w = w; r.curl = o.c; reach[s] = r; } }
  // short signs with the left hand: a look at the gauge on his wrist, or two fingers on the mask to clear it
  function signal(dt, look, third, reach) {
    if (!sign) return; sign.t += dt; const L = sign.kind === 'gauge' ? 2.5 : 1.7, k = sign.t / L; if (k >= 1) { sign = null; return; } const w = ease(k * 5) * ease((1 - k) * 5), l = R.L, nar = clamp(cam.aspect / 1.15, 0.6, 1); eyes(W2); if (third) toWorld(b.set(0, 1.64, 0.13), W2);
    if (sign.kind === 'gauge') { l.p.set(0.09 * nar, -0.05, -0.30).applyQuaternion(look).add(W2); l.f.set(0.93, 0.26, -0.24).applyQuaternion(look); l.n.set(0.12, -0.42, -0.90).applyQuaternion(look); l.curl = 0.62; }
    else { l.p.set(-0.09, -0.12, -0.17).applyQuaternion(look).add(W2); l.f.set(0.45, 0.80, -0.25).applyQuaternion(look); l.n.set(0.5, 0.1, 0.85).applyQuaternion(look); l.curl = 0.35; }
    l.w = sign.w = w; l.aim = null; l.wrist = false; l.touch = null; l.under = afloat ? rest9.L : null; l.lock = l.close = false; l.pole = (l.pole || V()); if (sign.kind === 'gauge') l.pole.set(-1, 0.2, 0.2); else l.pole.set(-0.8, -0.7, 0.2); l.pole.applyQuaternion(look); reach.L = l;
  }
  const tilt = new T.Quaternion(), J = V(), feet = { L: { p: V(), w: 0, pitch: 0, floor: 0 }, R: { p: V(), w: 1, pitch: 0, floor: 0 } };
  const A = {
    U, rot, SW, DV, beam, sinking: () => sink,
    ready() { if (dv) return false; dv = { s: 'go', t: 0 }; return true; }, leaping: () => !!dv, off: () => dv?.s === 'off',
    launch(o) { dv = null; U.cut(0.3); bow = crouch = 0; return o.copy(U.eye0).add(U.eye).applyMatrix4(U.H.matrixWorld); }, // where his eyes really are at the moment he starts his big step
    toes(o) { const F = U.st.foot[1]; return o.set(F.x, DECK, F.z); }, span: (q, o) => U.span(stride(q, fig), 'R', o), // the foot he goes over the edge on, and how his eyes are placed over it
    enter(q) { sink = { t: 0, q }; Object.assign(SW, { go: 0, on: 0, ov: 0, run: 0, amp: 0, w: 1 }); rot.pitch = rot.vp = rot.roll = rot.vr = 0; }, gesture(kind) { sign = { kind, t: 0 }; },
    appear() { Object.assign(rot, { yaw: P.yaw + Math.PI, pitch: 0, roll: 0, vy: 0, vp: 0, vr: 0 }); SW.w = 1; SW.go = SW.on = SW.ov = SW.amp = 0; sink = null; was.set = true; DV.t = -1; DV.w = DV.still = 0; }, // he is in the water, all at once
    clear() { dv = sink = null; bow = crouch = 0; }, // a new round of checks
    // steering while he walks to the edge by himself: a wish for speed, or null when you steer
    steer(dt) {
      if (!dv) return null; const dx = GATE.x - P.pos.x, dz = EDGE - P.pos.z, d = Math.hypot(dx, dz), dy = wrap(-P.yaw); dv.t += dt; P.yaw += dy * damp(5.5, dt); P.pitch = lerp(P.pitch, -0.3, damp(4, dt));
      if (dv.s === 'go') { if ((d < 0.05 && Math.abs(dy) < 0.10) || dv.t > 2) { dv.s = 'hold'; dv.t = 0; } } else if (dv.t > HOLD && U.st.foot.every((q) => q.on)) dv.s = 'off'; if (dv.s !== 'go') return [0, 0]; const v = Math.min(1.9, d * 6); return [(dx / (d || 1)) * v, (dz / (d || 1)) * v];
    },
    place(dt, t, { mode, rig, third, jump, ok, sp, side, look, lampOn, eff = 0, wade = null }) {
      h.visible = true; afloat = false; const reach = {}, lamp = lampOn && ok.has('lamp') && ok('lamp');
      aboard = mode === 'boat'; if (aboard) { was.set = false; sink = null; look.premultiply(ship.quaternion);
        /* ---------- on deck ---------- */
        const mv = Math.hypot(P.vel.x, P.vel.z), go = mv > 0.25; let want = P.yaw + Math.PI; const head = Math.atan2(P.vel.x, P.vel.z);
        if (go && third && !dv) want = head; else if (go) { const d = wrap(head - want); want += Math.abs(d) > 2 ? wrap(d + Math.PI) * 0.35 : clamp(d, -0.75, 0.75) * 0.7; } else { const d = wrap(want - rot.yaw), free = dv ? 0.03 : 0.62; want = Math.abs(d) > free ? want - Math.sign(d) * free * 0.4 : rot.yaw; } // he turns his head first, and his feet only when he has to
        rot.vy = lerp(rot.vy, clamp(wrap(want - rot.yaw) * 9, -6, 6), damp(16, dt)); rot.yaw = wrap(rot.yaw + rot.vy * dt); rot.pitch = 0.06; rot.vp = rot.roll = rot.vr = 0; SW.w = 0;
        const s = Math.sin(rot.yaw), c = Math.cos(rot.yaw), back = third ? 0 : 0.05, x = P.pos.x - s * (0.129 + back), z = P.pos.z - c * (0.129 + back);
        h.rotation.set(-Math.PI / 2, rot.yaw, 0); h.position.set(x + s * 0.129, P.pos.y, z + c * 0.129).applyMatrix4(m.copy(ship.matrixWorld)); h.quaternion.premultiply(ship.quaternion); h.updateMatrixWorld(true);
        bow = lerp(bow, 0, damp(6, dt)); crouch = lerp(crouch, 0, damp(6, dt)); raise(dt, lamp && dv?.s !== 'hold', dv ? 17 : 9); rest = lerp(rest, go || !third || dv ? 0 : 1, damp(go ? 7 : 2.6, dt));
        if (dv?.s === 'hold') hands(1, !third, reach, ease(dv.t / 0.42)); else { if (aimW > 0.0004) torch(look, third, reach, aimW, third ? low : mine(look, t, 0, 0.075), true); signal(dt, look, third, reach); }
        const gaze = clamp(wrap(P.yaw + Math.PI - rot.yaw), -1.2, 1.2), diver = (id) => rig === 'sub' || (ok.has(id) && ok(id)); U.pose(dt, t, { stand: 1, deck: { x, z, yaw: rot.yaw }, ground: 1.6433 - 1.62, first: !third, tank: diver('tank'), mask: diver('mask'), fins: diver('fins'), torch: lamp && aimW > 0.12, up: P.pitch, side: gaze, reach, bend: bow, crouch }); return;
      }
      if (wade?.foot) { afoot = true; this.tread(dt, t, wade, { third, ok, look, lampOn }); return; } if (afoot) { afoot = false; U.cut(0.6); } // he pushes off from the sand, and nothing jumps
      const v = P.vel; if (!was.set) { if (!jump?.L) rot.yaw = P.yaw + Math.PI; was.set = true; }
      if (mode === 'jump' ? jump.L?.span : sink) { this.big(dt, t, mode === 'jump' ? jump.L : null, { third, ok, look, eff, wade, reach }); if (mode === 'jump' || sink) return; }
      /* ---------- in the water: the body turns and tips with some weight ---------- */
      const along = sp > 0.4 ? Math.asin(clamp(v.y / Math.max(sp, 0.01), -1, 1)) * clamp(sp / 1.8) : 0;
      { const dy = wrap(P.yaw + Math.PI - rot.yaw), kk = lerp(16, 26, clamp(sp / 3)); rot.vy += (dy * kk - rot.vy * 6.4) * dt; rot.yaw = wrap(rot.yaw + rot.vy * dt); const left = wrap(P.yaw + Math.PI - rot.yaw); if (Math.abs(left) > 1.0) rot.yaw += left - Math.sign(left); const still = 1 - SW.go, wp = clamp(along, -1.35, 1.2) * SW.go + still * (0.30 + 0.05 * Math.sin(t * 0.53 + 1)); rot.vp += ((wp - rot.pitch) * 17 - rot.vp * 6.6) * dt; rot.pitch += rot.vp * dt; const wr = clamp(-rot.vy * 0.30 - v.dot(side) * 0.05, -0.75, 0.75) + 0.045 * Math.sin(t * 0.61) * (0.4 + 0.6 * still); rot.vr += ((wr - rot.roll) * 20 - rot.vr * 6.5) * dt; rot.roll += rot.vr * dt; }
      { SW.w = lerp(SW.w, 1, damp(5, dt)); const g9 = smooth(0.3, 1.0, sp); SW.go = lerp(SW.go, g9, damp(g9 > SW.go ? 3 : 1.7, dt)); SW.rest += dt; { const to = g9, w = to > SW.on ? 4.4 : 3, H = dt / 2; for (let i = 0; i < 2; i++) { SW.ov += ((to - SW.on) * w * w - SW.ov * 2 * w) * H; SW.on = clamp(SW.on + SW.ov * H); } } /* from hanging in the water to swimming and back: his body takes its time */ SW.eff = eff; SW.run = lerp(SW.run, eff > 0.1 ? 1 : 0, damp(3.4, dt));
        SW.dv = lerp(SW.dv, dt > 0 ? clamp((sp - SW.sp) / dt, 0, 3) : 0, damp(4, dt)); SW.sp = sp; // to get going he kicks a little harder and quicker, then he settles into one steady beat, and when he stops his legs trail behind him
        SW.amp = lerp(SW.amp, lerp(0.16, 0.94 + 0.05 * SW.dv, SW.run), damp(2.6, dt)); SW.hz = lerp(SW.hz, lerp(0.5, 0.84 + 0.24 * clamp((sp - 2) / 4) + 0.05 * SW.dv, SW.run), damp(2, dt)); SW.kick = (SW.kick + dt * SW.hz) % 3; }
      // he starts to swim after hanging still: one dive, from picture 1 to 7, and then he swims
      { const go = sp > 0.45; if (DV.t < 0 && go && DV.still > 0.4 && v.y < 0.45 * sp && !wade) { DV.t = 0; DV.live = 1; this.onDive?.(); } DV.still = clamp(DV.still + (sp < 0.3 ? dt : -1.5 * dt)); if (DV.t >= 0) { DV.t += dt / 1.3; DV.live = lerp(DV.live, sp > 0.25 && !wade ? 1 : 0, damp(7, dt)); if (DV.t >= 1 || DV.live < 0.02) DV.t = -1; } DV.w = DV.t < 0 ? 0 : ease(DV.t / 0.16) * ease((1 - DV.t) / 0.24) * DV.live; }
      const stand = wade?.w ? wade.stand : 0, up9 = smooth(0.25, 0.75, stand), wet = SW.w * (wade ? 1 - 0.9 * smooth(0.1, 0.7, wade.w) : 1); /* up9: upright in the water he does not lie as in swimming, and his arms are not ahead of him */
      h.rotation.set((wade?.tilt || 0) - lerp(rot.pitch, Math.PI / 2, stand), rot.yaw, rot.roll * (1 - stand) + (wade?.roll || 0)); h.position.copy(P.pos); if (!third) h.position.add(a.set(0, lerp(-0.035, 0, stand), lerp(-0.10, -0.02, stand)).applyEuler(h.rotation)); if (!third && sign?.w && sign.kind === 'gauge') h.position.add(a.set(0.02, -0.07, -0.27 * (1 - stand * 0.6)).multiplyScalar(sign.w).applyQuaternion(cam.getWorldQuaternion(look))); if (third) h.position.y += 0.008 * SW.amp * SW.on * wet * Math.cos(Math.PI * 4 * SW.kick - 0.9); h.updateMatrixWorld(true); afloat = true;
      strokes(dt, t, look, third, reach, lampOn && ok('lamp'), sp);
      signal(dt, look, third, reach); this.hold?.(reach, dt); /* both hands on the cat */ cruise(SW.kick, SW.amp, t, figA); kick(SW.kick - 0.25, SW.amp, figB); mixed(figA, figB, aimW, fig); if (DV.w > 0.002) mixed(fig, plunge(1 + 6 * DV.t, figD), DV.w / Math.max(SW.on, DV.w), fig); fig.w = Math.max(SW.on, DV.w) * wet * (1 - up9);
      U.pose(dt, t, { stand, speed: sp, first: !third, up: P.pitch - rot.pitch * 0.9, side: clamp(wrap(P.yaw + Math.PI - rot.yaw), -0.9, 0.9), swim: wet * (1 - up9), eff: SW.eff, reach, fig: fig.w > 0.002 ? fig : null, torch: ok('lamp') && aimW > 0.12, tank: ok('tank'), mask: ok('mask'), fins: ok('fins'), vel: v, turn: rot.vy, dive: rot.vp, ...wade?.pose }); this.after?.(dt);
    },
    // the big step off the boat (L: its path, see js/dive.js), and the first moments under water until he floats upright
    big(dt, t, L, { third, ok, look, eff, wade, reach }) {
      let q; if (L) { q = L.q; if (L.foot) { rot.yaw = L.yaw + Math.PI; rot.vy = 0; } } else { const s = sink; s.t += dt; q = s.t < 0.3 ? lerp(s.q, 6, ease(s.t / 0.3)) : s.t < 0.9 ? 6 + ease((s.t - 0.3) / 0.6) : 7 + ease((s.t - 0.9) / 0.8); if (s.t > 2.4 || (s.t > 1.05 && eff > 0.35) || wade) { sink = null; U.cut(0.8); return; } }
      if (!L?.foot) { rot.vy = lerp(rot.vy, clamp(wrap(P.yaw + Math.PI - rot.yaw) * 5, -3, 3), damp(8, dt)); rot.yaw = wrap(rot.yaw + rot.vy * dt); } aimW = aimV = 0; const s = Math.sin(rot.yaw), c = Math.cos(rot.yaw), sway = L ? 0 : 0.05 * Math.sin(t * 0.9) * ease(sink.t);
      h.rotation.set(-Math.PI / 2 + sway, rot.yaw, sway * 0.6); h.position.copy(P.pos); if (!third) h.position.add(a.set(0, 0, -0.02).applyEuler(h.rotation)); h.updateMatrixWorld(true); hands(q, !third, reach); signal(dt, look, third, reach); stride(q, fig).w = 1;
      if (L?.foot) { U.sole(fig.R.ft, a); J.copy(L.J); feet.R.p.set(J.x + s * a.z, J.y + a.y, J.z + c * a.z); feet.R.pitch = fig.R.ft; feet.R.floor = feet.L.floor = J.y; feet.L.w = 0; }
      U.pose(dt, t, { stand: 1, speed: 0, first: !third, up: third ? -0.12 : P.pitch, side: clamp(wrap(P.yaw + Math.PI - rot.yaw), -0.9, 0.9), swim: 0, eff: 0, reach, fig, feet: L?.foot ? feet : null, torch: false, tank: ok('tank'), mask: ok('mask'), fins: ok('fins'), vel: P.vel });
    },
    // on the sea floor (js/wade.js): the same legs as on deck, but the water holds him back, and he leans into it
    tread(dt, t, w, { third, ok, look, lampOn }) {
      const reach = {}, mv = Math.hypot(P.vel.x, P.vel.z), go = mv > 0.14; let want = P.yaw + Math.PI; const head = Math.atan2(P.vel.x, P.vel.z);
      if (go && third) want = head; else if (go) { const d = wrap(head - want); want += Math.abs(d) > 2 ? wrap(d + Math.PI) * 0.35 : clamp(d, -0.75, 0.75) * 0.7; } else { const d = wrap(want - rot.yaw); want = Math.abs(d) > 0.62 ? want - Math.sign(d) * 0.25 : rot.yaw; }
      rot.vy = lerp(rot.vy, clamp(wrap(want - rot.yaw) * 6, -3, 3), damp(9, dt)); rot.yaw = wrap(rot.yaw + rot.vy * dt); rot.pitch = rot.vp = rot.roll = rot.vr = 0; SW.w = SW.go = SW.on = SW.ov = SW.run = SW.amp = 0; was.set = true; sink = null;
      const s = Math.sin(rot.yaw), c = Math.cos(rot.yaw), back = third ? 0 : 0.05, x = P.pos.x - s * (0.129 + back), z = P.pos.z - c * (0.129 + back); h.rotation.set(-Math.PI / 2, rot.yaw, 0); h.position.set(x + s * 0.129, P.pos.y, z + c * 0.129); h.updateMatrixWorld(true);
      if (w.landed) { w.landed = false; U.cut(0.45); }
      crouch = lerp(crouch, 0.03 + clamp(w.bend), damp(14, dt)); bow = lerp(bow, 0.02 + 0.08 * clamp(mv) + 0.25 * clamp(w.bend), damp(9, dt)); const on = lampOn && ok('lamp'); raise(dt, on); rest = 0; if (aimW > 0.0004) torch(look, third, reach, aimW, third ? low : mine(look, t, 0, 0.075), true); signal(dt, look, third, reach);
      for (const q of ['L', 'R']) if (!reach[q]) { const g = G[q], r = bare(q), n = 0.045 * Math.sin(t * 0.9 + g); toWorld(b.set(g * (0.36 + 0.03 * mv), 0.99 + n + 0.10 * clamp(w.bend), 0.13 + 0.05 * Math.sin(t * 0.7 + g * 2) + 0.05 * mv), r.p); dirWorld(g * 0.35, -0.55, 0.75, r.f); dirWorld(-g * 0.3, -0.85, -0.45, r.n); r.w = lerp(0.5, 0.14, clamp(mv * 1.6)); r.curl = 0.3; r.spread = 0.2; reach[q] = r; } // standing still, his arms float a little away from him. Walking, they swing
      const nz = w.nx * s + w.nz * c, nx = w.nx * c - w.nz * s; tilt.setFromEuler(se.set(Math.atan(nz) * 0.8, 0, -Math.atan(nx) * 0.8)); const gaze = clamp(wrap(P.yaw + Math.PI - rot.yaw), -1.2, 1.2);
      U.pose(dt, t, { stand: 1, deck: { x, z, yaw: rot.yaw, rise: (X, Z) => w.rise(X, Z), tilt }, ground: 1.6433 - 1.62, first: !third, tank: ok('tank'), mask: ok('mask'), fins: ok('fins'), torch: on && aimW > 0.12, up: P.pitch, side: gaze, reach, bend: bow, crouch, quick: true }); w.watch(U.st.foot);
    },
  };
  return A;
}
