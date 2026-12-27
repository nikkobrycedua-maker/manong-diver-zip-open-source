// How Sam's body takes a pose. A pose is a short list of numbers, in centimetres and degrees, that says where his hips, his paws, his head and his tail are.
// From that list his spine, his legs and his tail find their own way: knees and elbows bend like those of a real cat, his paws stay where they stand, and nothing sinks into the floor.
import { T, lerp, clamp, smooth } from './geo.js';
import { ID, AT, DAD } from './cat.js';
import { OPEN } from './catbody.js';

const V3 = T.Vector3, Q4 = T.Quaternion, V = (x = 0, y = 0, z = 0) => new V3(x, y, z), rad = Math.PI / 180, X = V(1, 0, 0), Y = V(0, 1, 0), Z = V(0, 0, 1);

/* ---------- the numbers of a pose ---------- */
// x y z: his hips. hp hr hw: how they pitch (+ nose up), roll and turn. p1..p4: how much further each part of his back bends up. sy, st: his back turned to the side, and twisted
// n1 n2: his neck, up from his chest. ny: to the side. hdp hdy hdr: his head, as seen from the floor: up, to his left, tilted. jaw: 0..1. eyes: 0..1.2. ear: + back, eary: + to the side
// tb tc ty tw: his tail: how high at the root, how much more in each part, and the same to the side. sc: his shoulders let his chest sink between them
// FL FR BL BR: his paws. x z: where. y: lifted. h: + the heel comes down. t: the toes point down. o: the elbow or knee points out. w: turned out
export const BASE = { x: 0, y: 21.4, z: -13.2, hp: 0, hr: 0, hw: 0, p1: 0, p2: 0, p3: 0, p4: 0, sy: 0, st: 0, n1: -16, n2: -10, ny: 0, hdp: 0, hdy: 0, hdr: 0, jaw: 0, eyes: 0.8, ear: 0, eary: 0, tb: -18, tc: 5, ty: 0, tw: 0, sc: 0, free: 0 };
const PAWS = { FL: [3.0, 11.9], FR: [-3.0, 11.9], BL: [3.3, -12.4], BR: [-3.3, -12.4] }; export const LEGS = ['FL', 'FR', 'BL', 'BR'];
for (const k of LEGS) Object.assign(BASE, { [`${k}x`]: PAWS[k][0], [`${k}y`]: 0, [`${k}z`]: PAWS[k][1], [`${k}h`]: 0, [`${k}t`]: 0, [`${k}o`]: 0, [`${k}w`]: 0 });
export const NAMES = Object.keys(BASE), N = NAMES.length, AT_ = Object.fromEntries(NAMES.map((k, i) => [k, i]));
export const pose = (o = {}, from = BASE) => { const p = new Float32Array(N); for (let i = 0; i < N; i++) p[i] = o[NAMES[i]] ?? (from instanceof Float32Array ? from[i] : from[NAMES[i]]); return p; };
const both = (k, o) => { const r = {}; for (const s of ['L', 'R']) for (const n in o) r[`${k}${s}${n}`] = (n === 'x' || n === 'w' ? (s === 'L' ? 1 : -1) : 1) * o[n]; return r; }; // the same for his left and his right paw

const SIT = { y: 8.0, z: -11.2, hp: 50, p1: -3, p2: -8, p3: -14, p4: -13, n1: -2, n2: -4, hdp: 0, tb: -40, tc: 4, ty: 72, tw: 24, ...both('F', { x: 2.1, z: 9.6, w: 4 }), ...both('B', { x: 5.2, z: 1.6, h: 62, o: 16, w: 14 }) };
const LIE = { y: 10.2, z: -12.0, hp: 6, p1: -2, p2: -3, p3: 0, p4: 3, n1: 2, n2: 2, hdp: -2, tb: -40, tc: 4, ty: 66, tw: 24, sc: 1, ...both('F', { x: 2.7, z: 16.4, h: 50, o: 10 }), ...both('B', { x: 5.6, z: -3.2, h: 62, o: 14, w: 10 }) };
const RAFT = { y: 8.6, z: -9.4, hp: 26, p1: -13, p2: -20, p3: -12, p4: 6, n1: 14, n2: 8, hdp: -2, sc: 1, tb: -34, tc: 6, ty: -24, tw: -9, eyes: 1, ear: 12, eary: 13, ...both('F', { x: 3.4, z: 19.0, h: 66, o: 16, w: 5 }), ...both('B', { x: 5.8, z: 1.0, h: 62, o: 16, w: 12 }) };
export const POSES = {
  stand: pose(),
  walk: pose({ n1: -26, n2: -16, hdp: 0, tb: -26, tc: 8 }),
  proud: pose({ y: 21.8, n1: -14, n2: -8, hdp: 4, tb: 46, tc: 9 }), // tail up: he is glad to see you
  sit: pose(SIT), // sitting up, with his tail around his feet
  lie: pose(LIE), // lying with his front paws ahead of him
  sleep: pose({ ...LIE, sy: 26, y: 9.8, p3: -4, p4: -10, n1: -44, n2: -34, hdp: -20, hdr: 10, hdy: 22, eyes: 0, ear: 8, ty: 84, tw: 27 }),
  doze: pose({ ...SIT, n1: -20, n2: -14, hdp: -26, eyes: 0.08, ear: 6 }), // asleep while he sits
  eat: pose({ y: 20.6, z: -14.5, hp: -5, p1: -5, p2: -6, p3: -6, p4: -8, n1: -46, n2: -34, hdp: -52, tb: -30, tc: 8, eyes: 0.5, ear: 10, ...both('F', { z: 9.4, x: 3.4 }), ...both('B', { z: -13.4 }) }),
  crouch: pose({ y: 19.4, z: -13.8, hp: -14, p1: -6, p2: -4, p3: 0, p4: 6, n1: 8, n2: 0, hdp: 0, tb: 44, tc: 9, sc: 1, eyes: 1.05, ear: -6, ...both('F', { z: 17.6, x: 4.0, h: 38, o: 16 }), ...both('B', { z: -13.0, h: 14 }) }), // ready to jump at something
  leap: pose({ y: 25, z: -15, hp: 16, p1: 0, p2: -4, p3: -4, p4: -4, n1: -18, n2: -12, hdp: 4, tb: 14, tc: -5, eyes: 1.1, ...both('F', { y: 16, z: 23.5, x: 3.0, h: -30, t: 20 }), ...both('B', { y: 3, z: -26.5, x: 3.2, h: -34, t: 10 }) }),
  reach: pose({ ...SIT, y: 8.6, n1: -14, n2: -12, hdp: -10, eyes: 1, FRy: 9.5, FRz: 19.5, FRx: -1.6, FRh: 34, FRt: 24 }), // sitting, and one paw goes for the toy
  back: pose({ y: 7.0, z: -9, hr: 176, hp: 0, p1: 2, p2: 3, p3: 3, p4: 0, n1: -40, n2: -30, hdp: 14, hdr: 96, hdy: 18, free: 1, tb: -40, tc: 3, ty: 20, tw: 10, eyes: 1, FLx: 4.4, FLy: 9.4, FLz: 14.5, FLh: 60, FLt: 40, FRx: -3.6, FRy: 8.0, FRz: 16.5, FRh: 30, FRt: 35, BLx: 6.0, BLy: 7.5, BLz: -7.0, BLh: 10, BRx: -5.4, BRy: 5.0, BRz: -9.5, BRh: 0 }), // on his back, all four paws in the air
  stretch: pose({ y: 21.6, z: -16.4, hp: -24, p1: -5, p2: 0, p3: 5, p4: 12, n1: 6, n2: 2, hdp: -4, tb: 40, tc: 7, eyes: 0.25, ear: 6, ...both('F', { z: 23.0, x: 4.0, h: 62, o: 16 }), ...both('B', { z: -13.6 }) }), // after a sleep: front paws far ahead, hips up
  groom: pose({ ...SIT, n1: -26, n2: -20, hdp: -40, hdy: 16, hdr: -8, eyes: 0.25, FLx: 1.4, FLy: 15.6, FLz: 15.2, FLh: 54, FLt: 46 }), // licking his paw
  cower: pose({ ...LIE, y: 12.4, z: -11.0, hp: 0, p1: -3, p2: -3, p3: 3, p4: 4, n1: -10, n2: -4, hdp: 4, tb: -44, tc: 3, ty: 82, tw: 25, eyes: 1.15, ear: 16, eary: 12, ...both('F', { x: 3.0, z: 13.6, h: 30, o: 8 }), ...both('B', { x: 5.2, z: -5.6, h: 46, o: 12 }) }), // small and low, holding on
  // alone on the planks, after the sheet "scared and freezing": his haunches are up, his chest is low, and his front paws hold on to the wood ahead of him
  raft: pose(RAFT), // he trembles and looks out over the sea
  duck: pose({ ...RAFT, y: 8.3, p2: -21, p3: -15, p4: 2, n1: -12, n2: -10, hdp: -46, hdr: 5, eyes: 0, ear: 24, eary: 16, tb: -36 }), // a wave comes over the edge: head down, eyes shut, ears flat
  sag: pose({ ...RAFT, p4: 3, n1: 0, n2: 0, hdp: -24, hdr: 4, eyes: 0.5, ear: 15 }), // his head sinks, tired
  alarm: pose({ ...RAFT, p4: 7, n1: 15, n2: 8, hdp: 2, eyes: 1.28, jaw: 0.16, ear: 2, eary: 18 }), // wide awake: what was that?
  cry: pose({ ...RAFT, p3: -7, p4: 11, n1: 16, n2: 8, hdp: 10, eyes: 0.95, ear: 9, eary: 14, ...both('F', { x: 3.3, z: 18.0, h: 54, o: 12, w: 5 }) }), // he calls for help with his head up
  brace: pose({ ...RAFT, y: 9.0, z: -10.6, hp: 22, p1: -10, p2: -16, p3: -10, p4: 4, n1: 11, n2: 5, eyes: 1.2, ear: 14, eary: 20, tb: -14, tc: 8, ty: -18, tw: -6, ...both('F', { x: 5.4, z: 19.6, h: 52, t: -6, o: 18, w: 12 }), ...both('B', { x: 7.0, z: -1.2, h: 58, o: 18, w: 18 }) }), // the planks tilt: legs wide, claws in the wood
  shift: pose({ ...RAFT, y: 14.4, z: -13.0, hp: 2, p1: -10, p2: -12, p3: -5, p4: 6, n1: 4, n2: 2, hdp: -4, eyes: 1.1, ear: 12, eary: 16, tb: -4, tc: 13, ty: -14, tw: -4, ...both('F', { x: 4.4, z: 18.4, h: 50, o: 14, w: 8 }), ...both('B', { x: 5.4, z: -9.0, h: 34, o: 8, w: 6 }) }), // and he half stands up to find a better hold
  huddle: pose({ ...RAFT, y: 8.4, z: -7.6, hp: 30, p1: -14, p2: -22, p3: -18, p4: -2, n1: -10, n2: -10, hdp: -50, hdr: 9, hdy: 8, eyes: 0.1, ear: 14, eary: 10, tb: -42, tc: 3, ty: -74, tw: -25, ...both('F', { x: 2.8, z: 17.0, h: 68, o: 14 }), ...both('B', { x: 5.6, z: 2.8, h: 62, o: 16, w: 12 }) }), // too tired to look: rolled up small, his tail around him
  carry: pose({ y: 8.4, z: -9.0, hp: 58, p1: -6, p2: -9, p3: -12, p4: -8, n1: -4, n2: -4, hdp: 0, free: 1, tb: -84, tc: 2, ty: 14, tw: 6, eyes: 0.95, ear: 8, FLx: 3.6, FLy: 8.2, FLz: 17.0, FLh: 40, FLt: 26, FRx: -3.4, FRy: 9.4, FRz: 15.4, FRh: 34, FRt: 26, BLx: 4.2, BLy: 7.6, BLz: -3.6, BLh: 40, BRx: -4.2, BRy: 7.2, BRz: -4.4, BRh: 40 }), // in your arms
};

/* ---------- from numbers to bones ---------- */
const a = V(), b = V(), c = V(), d = V(), e = V(), f = V(), g = V(), q = new Q4(), q1 = new Q4(), q2 = new Q4(), M = new T.Matrix4(), M2 = new T.Matrix4();
const frame = (dir, axis, out) => { b.crossVectors(dir, axis); return out.makeBasis(axis, b, dir); }; // dir: along the bone. axis: the line that the knee turns around
function limb(top, mid, end) { // how the two long bones of a leg lie while he stands
  const A = AT[ID[top]], E = AT[ID[mid]], C = AT[ID[end]], ac = C.clone().sub(A), u = ac.clone().normalize(), hint = E.clone().sub(A); hint.addScaledVector(u, -hint.dot(u)).cross(u).normalize(); const d1 = E.clone().sub(A), d2 = C.clone().sub(E), l1 = d1.length(), l2 = d2.length(); d1.normalize(); d2.normalize();
  return { top: ID[top], mid: ID[mid], end: ID[end], l1, l2, b1: new Q4().setFromRotationMatrix(frame(d1, hint, M)).invert(), b2: new Q4().setFromRotationMatrix(frame(d2, hint, M)).invert(), e: V() };
}
const LIMB = {}; for (const s of ['L', 'R']) { LIMB[`F${s}`] = { ...limb(`arm${s}`, `fore${s}`, `wrist${s}`), toe: ID[`toes${s}`], s: s === 'L' ? 1 : -1, front: true, low: 0.019 }; LIMB[`B${s}`] = { ...limb(`thigh${s}`, `shin${s}`, `foot${s}`), toe: ID[`btoe${s}`], s: s === 'L' ? 1 : -1, front: false, low: 0.022 }; }
for (const k in LIMB) { const L = LIMB[k]; L.up = AT[L.end].clone().sub(AT[L.toe]); L.high = AT[L.toe].y; L.len = L.l1 + L.l2; }
const TAILS = [1, 2, 3, 4, 5, 6, 7, 8].map((i) => ID[`tail${i}`]), WAG = TAILS.map((i, k) => { const to = k < 7 ? AT[TAILS[k + 1]] : AT[i].clone().add(V(0, 0, -0.035)); const v = to.clone().sub(AT[i]); return { l: v.length(), d: v.normalize() }; });
const pitch = (k) => q1.setFromAxisAngle(X, -k * rad), SP = ['sp1', 'sp2', 'sp3', 'chest'].map((k) => ID[k]), [HIPS, CHEST, N1, N2, HEADB, JAWB] = ['hips', 'chest', 'neck1', 'neck2', 'head', 'jaw'].map((k) => ID[k]), P = (p, k) => p[AT_[k]];

// p: the pose. o.tail: a small extra bend for each part of the tail [up, side], in degrees. o.feet: a paw that lies flat on something: q which way, h how far the heel is up, w how much. o.level: how his head stays level when the floor tilts
export function solve(cat, p, o = {}) {
  const v = (k) => p[AT_[k]]; e.set(v('x'), v('y'), v('z')).multiplyScalar(0.01); q.setFromAxisAngle(Y, v('hw') * rad).multiply(pitch(v('hp'))).multiply(q2.setFromAxisAngle(Z, v('hr') * rad)); cat.base(e, q);
  const sy = v('sy') / 4, st = v('st') / 4; SP.forEach((i, k) => { q.copy(cat.wq[DAD[i]]).multiply(q2.setFromAxisAngle(Y, sy * rad)).multiply(pitch(v(`p${k + 1}`))).multiply(q2.setFromAxisAngle(Z, st * rad)); cat.turn(i, q); });
  // his head looks where it wants, and his neck goes half of the way
  const chest = cat.wq[CHEST], hy = v('hdy'), hd = f.set(0, 0, 1).applyQuaternion(chest), cy = Math.abs(hd.y) > 0.93 ? 0 : Math.atan2(hd.x, hd.z) / rad, turn = clamp(((hy - cy + 540) % 360) - 180, -110, 110), ny = v('ny') + turn * 0.26;
  q.copy(chest).multiply(q2.setFromAxisAngle(Y, ny * rad)).multiply(pitch(v('n1'))); cat.turn(N1, q); q.multiply(q2.setFromAxisAngle(Y, ny * rad)).multiply(pitch(v('n2'))); cat.turn(N2, q);
  q.setFromAxisAngle(Y, hy * rad).multiply(pitch(v('hdp'))).multiply(q2.setFromAxisAngle(Z, v('hdr') * rad)); if (o.head) q.premultiply(o.head); cat.turn(HEADB, q); q.multiply(q2.setFromAxisAngle(X, -OPEN * (1 - clamp(v('jaw'), 0, 1.35)) * rad)); cat.turn(JAWB, q);
  const ear = v('ear'), out = v('eary'); cat.ears.forEach((n, i) => { const s = i ? -1 : 1, k = o.ears ? o.ears[i] : 0; n.rotation.set(-(ear + k) * 0.010, s * (out + ear * 0.9 + k * 0.6) * rad, -s * (ear * 0.55 + out * 0.25) * rad, 'YXZ'); });
  cat.lids(v('eyes') * (o.wink ?? 1), v('eyes') * (o.wink ?? 1)); if (o.eyes) cat.look(o.eyes[0], o.eyes[1]);
  // his shoulders glide along his chest when his front paws reach
  for (const k of LEGS) {
    const L = LIMB[k], x = v(`${k}x`) * 0.01, y = v(`${k}y`) * 0.01, z = v(`${k}z`) * 0.01, h = v(`${k}h`), w = v(`${k}w`) * rad, toes = v(`${k}t`) * rad, free = v('free');
    c.set(x, y + L.high, z); q2.setFromAxisAngle(Y, w); if (free > 0) { g.copy(c).sub(AT[L.front ? CHEST : HIPS]).applyQuaternion(cat.wq[L.front ? CHEST : HIPS]).add(cat.wp[L.front ? CHEST : HIPS]); c.lerp(g, free); } // free: his paws belong to his body, and not to the floor
    const foot = (L.fq ||= new Q4()).copy(q2).multiply(q1.setFromAxisAngle(X, -h * rad)); if (free > 0) foot.premultiply(q.identity().slerp(cat.wq[L.front ? CHEST : HIPS], free)); const on = o.feet?.[k], flat = on ? on.w : 0; if (flat > 0.002) foot.slerp(q.copy(on.q).multiply(q1.setFromAxisAngle(X, -on.h * rad)), flat); d.copy(L.up).applyQuaternion(foot).add(c); // where the wrist or the heel is
    if (L.front) { const sc = DAD[L.top]; q.copy(chest); cat.joint(sc, g); cat.wq[sc].copy(q); cat.wp[sc].copy(g); cat.joint(L.top, g); const far = d.distanceTo(g) / L.len, reach = clamp(((d.z - g.z) / L.len + 0.10) * 20, -14, 15) * (1 - 0.6 * free); q.copy(chest).multiply(q2.setFromAxisAngle(X, -reach * rad)); cat.turn(sc, q); }
    const A = cat.joint(L.top, g).clone(), C = d, ac = e.subVectors(C, A); let l = ac.length(); const max = L.len * 0.995; if (l > max) { C.copy(A).addScaledVector(ac, max / l); ac.subVectors(C, A); l = max; } const u = ac.clone().divideScalar(l), t = (L.l1 ** 2 - L.l2 ** 2 + l * l) / (2 * l), r = Math.sqrt(Math.max(1e-8, L.l1 ** 2 - t * t));
    // the elbow points back and the knee points forward, and both turn out as far as the floor makes them
    const way = V(0, L.front ? -0.15 : 0.25, L.front ? -1 : 1); if (free > 0) way.applyQuaternion(q.identity().slerp(cat.wq[L.front ? CHEST : HIPS], free)); way.addScaledVector(u, -way.dot(u)).normalize(); const sideways = V().crossVectors(u, way).normalize(); if (sideways.x * L.s < 0) sideways.negate(); let turnOut = v(`${k}o`) * rad; const E = L.e; for (let i = 0; i < 14; i++) { E.copy(A).addScaledVector(u, t).addScaledVector(way, r * Math.cos(turnOut)).addScaledVector(sideways, r * Math.sin(turnOut)); if (free > 0.5 || E.y > L.low || turnOut > 1.75) break; turnOut += 0.09; }
    const hint = f.copy(E).sub(A); hint.addScaledVector(u, -hint.dot(u)).cross(u).normalize(); const h0 = hint.clone(); q.setFromRotationMatrix(frame(d1.subVectors(E, A).normalize(), h0, M)).multiply(L.b1); cat.turn(L.top, q); q.setFromRotationMatrix(frame(d1.subVectors(C, E).normalize(), h0, M)).multiply(L.b2); cat.turn(L.mid, q); cat.turn(L.end, foot); q.copy(foot).multiply(q1.setFromAxisAngle(X, lerp(h * rad * (1 - free) + toes, on ? on.h * rad : 0, flat))); cat.turn(L.toe, q);
  }
  // his tail, part by part. It lies on the floor where the floor is in the way
  const hw = v('hw') * rad, tb = v('tb'), tc = v('tc'), ty = v('ty'), tw = v('tw'); TAILS.forEach((i, k) => { const w = o.tail?.[k], el = clamp(tb + tc * k + (w ? w[0] : 0), -88, 200) * rad, az = hw + (ty + tw * k + (w ? w[1] : 0)) * rad; d.set(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el)); if (o.hang) d.applyQuaternion(o.hang); cat.joint(i, g); const low = 0.0135 - 0.0004 * k, end = g.y + d.y * WAG[k].l; if (end < low && free0(v)) { const s = clamp((low - g.y) / WAG[k].l, -0.98, 0.98), m = Math.hypot(d.x, d.z) || 1e-4, r = Math.sqrt(1 - s * s) / m; d.set(d.x * r, s, d.z * r); } cat.turn(i, q.setFromUnitVectors(WAG[k].d, d)); });
}
const d1 = V(), free0 = (v) => v('free') < 0.5;
