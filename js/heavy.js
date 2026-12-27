// The old heavy suit: ADS-04 "Iron Leviathan" of 1914, cast iron and bronze (models/old.glb, made after the design sheet by the scripts in model-source/old). js/suit.js moves it.
// Here is what is different from the other metal suits: its size, its two gauges, its weight in the water, and the crane that puts it down on the sand.
// It can't swim. It sinks by its own weight, walks on the sea floor, and comes up only when the water is blown out of its ballast tank.
import { ground } from './terrain.js';
import { T, Build, xf, col, box, cyl, ball, tube, clamp, lerp, smooth, wet } from './geo.js';

const H = Math.PI / 2, WALKS = [6, 6, 6, 8, 2, 7, 27, 24]; // how he stands, in degrees, like a line of DIVE in js/suit.js. It is the same at both ends: nothing turns this suit flat
export const OLD = {
  name: 'old', old: true, tile: 10, shine: [0.80, 1.15, 0.92, 1.45],
  eyes: [0, 1.812, 0.092], up: 0.907, x: 0.150, arm: [0.262, 0.320], leg: { L1: 0.345, L2: 0.365, A: 0.195, B: 0.25, toe: 0.24, heel: -0.115 }, // in metres, from the middle of the soles
  lens: [0.326, 1.732, -0.045], open: 1.7, neck: 0.10, collar: 0.19, // one lamp, on his left shoulder; how far the pincers open; the helmet sits in its ring and hardly tips
  dive: [[0, 2, 1, 3, 7, 2, 6, 27, 24], [1, ...WALKS]], rise: [[0, 2, 1, 3, 7, 2, 6, 27, 24], [1, ...WALKS]],
  thrusters: [], flame: [0, 0, 0], tilt: () => 0, faces, gauges, lining,
};
// what js/wade.js has to know: longer steps in time, wide boots, short stiff legs
export const TREAD = { tall: OLD.eyes[1], ahead: OLD.eyes[2], up: OLD.up, x: OLD.x, leg: 0.703, ankle: OLD.leg.A, toe: OLD.leg.toe, heel: OLD.leg.heel, slow: 1.32, pace: [0.50, 0.74], sole: [0.25, 0.44] };

export const HEAVY = { id: 'suit', kit: 'old', name: 'Old heavy suit ADS-\u206004', max: 183, v: 0.5, fast: 0.74, win: 20, reach: 24, lamp: 46, about: 'Cast iron and bronze from 1914, 372 kg. The crane puts you down on the sand, and you walk.',
  checks: [['port', 'Portholes', 'Glass is clear, grilles are tight'], ['pincer', 'Pincers', 'They open, close and grip'], ['twin', 'Oxygen cylinders', 'Two, for four hours each'], ['lead', 'Ballast', 'The tank fills and empties']] };
export const FACTS = [['Model', 'ADS-04 Old Heavy Suit'], ['Design year', '1914'], ['Height', '2.11 m'], ['Dry weight', '372 kg (820 lbs)'], ['Depth rating', '600 ft (about 183 m)'], ['Material', 'Cast iron and bronze'], ['Oxygen supply', 'Two four-hour cylinders'], ['Moves by', 'Walking on the sea floor']];

// the inside of the helmet, seen through the glass: dark, with a little of the lamp over his head. A ball that is turned inside out
let ballG = null, liningM = null; function lining(head) {
  if (!ballG) { ballG = new T.SphereGeometry(1, 28, 18); const I = ballG.index; for (let i = 0; i < I.count; i += 3) { const a = I.getX(i); I.setX(i, I.getX(i + 1)); I.setX(i + 1, a); } const n = ballG.attributes.normal; for (let i = 0; i < n.count; i++) n.setXYZ(i, -n.getX(i), -n.getY(i), -n.getZ(i)); liningM = new T.MeshStandardMaterial({ color: 0x17110b, roughness: 0.9, emissive: 0x120b05 }); }
  const m = new T.Mesh(ballG, liningM); m.scale.set(0.168, 0.185, 0.172); m.position.set(0, 0.0, -0.01); m.frustumCulled = false; head.add(m); return m;
}

/* ---------- its weight in the water ---------- */
const RHO = 1025, G9 = 9.81, DRY = 372, PILOT = 80, ROOM = 0.485, TANK = 90, TRIM = 72; // sea water, kg in a cubic metre; the suit and who is in it, kg; the water they push aside with the tank, cubic metres; what the ballast tank holds, and what it holds when nobody touches it, litres
const DOWN = 0.5 * RHO * 1.1 * 0.55, ALONG = 0.5 * RHO * 1.2 * 0.85, ADDED = 0.5 * RHO * ROOM; // drag for a speed of 1 m/s, falling and sideways, and the water that has to move with him, kg
export class Weight {
  constructor() { this.reset(); }
  reset() { this.water = TRIM; this.blow = 0; }
  get heavy() { return DRY + PILOT + (this.water - ROOM * 1000) * (RHO / 1000); } // what he weighs in the water, kg. Below 0 he goes up
  get share() { return this.water / TANK; }
  // up: 1 lets air into the tank, -1 lets water in
  trim(dt, up) { const to = up > 0 ? 0 : up < 0 ? TANK : TRIM, was = this.water; this.water += clamp(to - was, -34 * dt, 26 * dt); this.blow = lerp(this.blow, this.water < was - 1e-4 ? 1 : 0, 1 - Math.exp(-dt * 6)); }
  // he hangs in the water: weight against drag, and arms that can only push a little. x, z: which way he wants to go
  fall(dt, v, x, z) {
    const m = DRY + PILOT + this.water + ADDED, n = 2, h = dt / n; for (let i = 0; i < n; i++) { const s = Math.hypot(v.x, v.z); v.y += ((-this.heavy * G9 - DOWN * Math.abs(v.y) * v.y) / m) * h; v.x += ((x * 74 - ALONG * s * v.x) / m) * h; v.z += ((z * 74 - ALONG * s * v.z) / m) * h; }
  }
}

/* ---------- turning ---------- */
// The helmet turns at once, the suit follows with all its weight. Gives back how far the helmet is turned (above 0: to his left)
export class Turn {
  constructor() { this.yaw = 0; this.w = 0; this.side = 0; }
  set(yaw) { this.yaw = yaw; this.w = this.side = 0; }
  tick(dt, P, still) {
    let d = Math.atan2(Math.sin(P.yaw - this.yaw), Math.cos(P.yaw - this.yaw)); const want = Math.abs(d) < (still ? 0.42 : 0.03) && Math.abs(this.w) < 0.12 ? 0 : clamp(d * 1.7, -1.05, 1.05); // while he stands he looks around a little without moving his boots
    this.w = lerp(this.w, want, 1 - Math.exp(-dt * 3.2)); this.yaw += this.w * dt; d = Math.atan2(Math.sin(P.yaw - this.yaw), Math.cos(P.yaw - this.yaw)); if (Math.abs(d) > 1.2) { d = Math.sign(d) * 1.2; P.yaw = this.yaw + d; } // as far as the helmet goes. From there he has to wait for his feet
    return (this.side = d);
  }
}

/* ---------- the gauges ---------- */
// two faces next to each other in one picture: the depth, with the red part from 183 m, and the pressure in the cylinders
const SPAN = 2.35, MAX = 200; // how far the needle turns to each side
function faces() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 256; const g = c.getContext('2d');
  if (g) for (const [i, name, unit, end, red, step] of [[0, 'DEPTH', 'metres', MAX, [183, 200], 40], [1, 'OXYGEN', 'bar', 150, [0, 25], 30]]) {
    const x = 128 + i * 256, y = 128, at = (v) => -H - SPAN + (v / end) * SPAN * 2; g.fillStyle = '#e9dfc4'; g.fillRect(i * 256, 0, 256, 256); const s = g.createRadialGradient(x, y, 30, x, y, 128); s.addColorStop(0, 'rgba(120,80,30,0)'); s.addColorStop(1, 'rgba(90,55,20,.55)'); g.fillStyle = s; g.fillRect(i * 256, 0, 256, 256);
    g.strokeStyle = '#a32316'; g.lineWidth = 13; g.beginPath(); g.arc(x, y, 100, at(red[0]), at(red[1])); g.stroke(); g.strokeStyle = g.fillStyle = '#1a1510'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '600 25px Georgia, serif';
    for (let v = 0; v <= end + 0.1; v += step / 4) { const a = at(v), big = Math.abs(v / step - Math.round(v / step)) < 0.01, r = big ? 88 : 98; g.lineWidth = big ? 6 : 3; g.beginPath(); g.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r); g.lineTo(x + Math.cos(a) * 110, y + Math.sin(a) * 110); g.stroke(); if (big) g.fillText(String(Math.round(v)), x + Math.cos(a) * 68, y + Math.sin(a) * 68); }
    g.font = '700 21px Georgia, serif'; g.fillText(name, x, y + 44); g.font = '17px Georgia, serif'; g.fillText(unit, x, y + 64);
  }
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t;
}
let faceM = null, needleM = null, capM = null; const Z1 = new T.Vector3(0, 0, 1);
const dial = (i, r) => { // a face with its needle, looking along z
  const g = new T.Group(), f = new T.CircleGeometry(r, 36), u = f.attributes.uv; for (let k = 0; k < u.count; k++) u.setX(k, (u.getX(k) + i) / 2); const n = new T.Mesh(new T.BoxGeometry(r * 0.055, r * 0.92, r * 0.03).translate(0, r * 0.30, r * 0.07), needleM), c = new T.Mesh(new T.CylinderGeometry(r * 0.11, r * 0.13, r * 0.10, 14).rotateX(H).translate(0, 0, r * 0.07), capM); g.add(new T.Mesh(f, faceM), n, c); g.traverse((o) => { o.frustumCulled = false; }); return { g, n };
};
// dials: where they are on his chest: place, which way they look, how big
function gauges(G, B, R0, map, dials) {
  faceM ||= wet(new T.MeshStandardMaterial({ map, roughness: 0.62, metalness: 0 })); needleM ||= wet(new T.MeshStandardMaterial({ color: 0x8a1a10, roughness: 0.5 })); capM ||= wet(new T.MeshStandardMaterial({ color: 0x6b4a22, roughness: 0.35, metalness: 0.85 }));
  const all = dials.map(([x, y, z, nx, ny, nz, r], i) => { const d = dial(i, r * 0.97); d.g.position.set(x, y, z).sub(R0.chest).addScaledVector(new T.Vector3(nx, ny, nz), 0.003); d.g.quaternion.setFromUnitVectors(Z1, new T.Vector3(nx, ny, nz)); B.chest.add(d.g); return d; });
  let deep = 0, air = 150; const turn = (d, v, end) => { d.n.rotation.z = SPAN - clamp(v / end, 0, 1.02) * SPAN * 2; };
  return { all, set(dt, t, d, used = 0) { deep = lerp(deep, Math.max(0, d), 1 - Math.exp(-dt * 3)); air = lerp(air, 150 * (1 - clamp(used / 28800)), 1 - Math.exp(-dt * 2)); turn(all[0], deep + 0.5 * Math.sin(t * 7.3) * Math.sin(t * 1.1), MAX); turn(all[1], air - 2.2 * Math.max(0, Math.sin(t * 1.55)), 150); } }; // the pressure drops a little with each breath
}

/* ---------- the pieces on the bench ---------- */
const IRON = col(0x3a3631), BRONZE = col(0x8a6231), PALE = col(0xb08a4e), LEAD = col(0x565a5e), RED = col(0x7a2a1c);
const ringy = (b, p, r, n, c = PALE) => { for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; b.add(ball(0.009, 8, 6), c, { m: xf({ p: [p[0] + Math.cos(a) * r, p[1] + Math.sin(a) * r, p[2]], s: [1, 1, 0.6] }) }); } };
export const PIECES = {
  port(b) { // a spare porthole: a thick bronze ring, glass, and the grille in front of it
    b.add(new T.TorusGeometry(0.105, 0.026, 14, 40), BRONZE, { m: xf({ p: [0, 0.13, 0] }) }); b.add(cyl(0.098, 0.098, 0.018, 32), col(0x24363a), { m: xf({ p: [0, 0.13, 0], r: [H, 0, 0] }) }); ringy(b, [0, 0.13, 0.024], 0.107, 12); for (const x of [-0.045, 0, 0.045]) b.add(tube([[x, 0.035, 0.02], [x, 0.13, 0.045], [x, 0.225, 0.02]], 0.0065, 0.0065, { seg: 8, rings: 10 }), IRON); for (const y of [-0.04, 0.04]) b.add(tube([[-0.095, 0.13 + y, 0.02], [0, 0.13 + y, 0.045], [0.095, 0.13 + y, 0.02]], 0.0065, 0.0065, { seg: 8, rings: 10 }), IRON); b.add(box(0.16, 0.022, 0.07), IRON, { m: xf({ p: [0, 0.011, 0] }) });
  },
  pincer(b) { // one iron hand
    b.add(cyl(0.052, 0.060, 0.09, 24), IRON, { m: xf({ p: [-0.12, 0.062, 0], r: [0, 0, H] }) }); b.add(new T.TorusGeometry(0.057, 0.010, 10, 28), BRONZE, { m: xf({ p: [-0.072, 0.062, 0], r: [0, H, 0] }) }); b.add(ball(0.040, 18, 12), BRONZE, { m: xf({ p: [-0.045, 0.062, 0] }) }); for (const s of [-1, 1]) { b.add(tube([[-0.03, 0.062, s * 0.022], [0.05, 0.066, s * 0.078], [0.13, 0.062, s * 0.066], [0.185, 0.055, s * 0.012]], 0.019, 0.010, { seg: 10, rings: 18 }), IRON); b.add(cyl(0.013, 0.013, 0.052, 14), PALE, { m: xf({ p: [-0.028, 0.062, s * 0.024] }) }); }
  },
  twin(b) { // two cylinders with their valves and the pipe between them
    for (const s of [-1, 1]) { const x = s * 0.085; b.add(cyl(0.072, 0.072, 0.50, 26), IRON, { m: xf({ p: [x, 0.27, 0] }) }); b.add(ball(0.072, 24, 12), IRON, { m: xf({ p: [x, 0.52, 0], s: [1, 0.7, 1] }) }); b.add(ball(0.072, 24, 10), IRON, { m: xf({ p: [x, 0.025, 0], s: [1, 0.35, 1] }) }); for (const y of [0.12, 0.42]) b.add(new T.TorusGeometry(0.075, 0.009, 8, 30), BRONZE, { m: xf({ p: [x, y, 0], r: [H, 0, 0] }) }); b.add(cyl(0.018, 0.022, 0.06, 14), BRONZE, { m: xf({ p: [x, 0.585, 0] }) }); b.add(new T.TorusGeometry(0.030, 0.006, 8, 20), RED, { m: xf({ p: [x, 0.622, 0], r: [H, 0, 0] }) }); } b.add(tube([[-0.085, 0.585, 0], [-0.04, 0.60, 0.05], [0.04, 0.60, 0.05], [0.085, 0.585, 0]], 0.010, 0.010, { seg: 8, rings: 16 }), PALE);
  },
  globe(b) { // the lamp from his shoulder: a glass globe in a cage
    b.add(cyl(0.050, 0.060, 0.05, 24), BRONZE, { m: xf({ p: [0, 0.03, 0] }) }); b.add(ball(0.052, 24, 16), 0xffe9c2, { m: xf({ p: [0, 0.115, 0], s: [1, 1.12, 1] }), glow: 1.1 }); for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); b.add(tube([[c * 0.056, 0.055, s * 0.056], [c * 0.070, 0.115, s * 0.070], [c * 0.05, 0.172, s * 0.05], [0, 0.192, 0]], 0.005, 0.005, { seg: 7, rings: 14 }), IRON); } for (const y of [0.085, 0.145]) b.add(new T.TorusGeometry(y < 0.1 ? 0.066 : 0.064, 0.005, 7, 28), IRON, { m: xf({ p: [0, y, 0], r: [H, 0, 0] }) }); b.add(new T.TorusGeometry(0.018, 0.005, 8, 18), BRONZE, { m: xf({ p: [0, 0.206, 0] }) });
  },
  lead(b) { // lead weights with their handles
    for (const [x, y, z, r] of [[-0.09, 0.035, 0, 0.1], [0.10, 0.035, 0.01, -0.15], [0.0, 0.105, 0, 0.05]]) { const m = xf({ p: [x, y, z], r: [0, r, 0] }); b.add(box(0.16, 0.066, 0.12), LEAD, { m }); b.add(tube([[-0.045, 0.033, 0], [-0.04, 0.058, 0], [0.04, 0.058, 0], [0.045, 0.033, 0]], 0.006, 0.006, { seg: 7, rings: 12 }), IRON, { m }); }
  },
};
export function piece(id) { const b = new Build(); PIECES[id](b); const g = new T.Group(), m = b.done({ skin: 5 }); m.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; }); g.add(m); return g; }

/* ---------- the crane ---------- */
// It puts him down on the first open sand north of the boat. The rope goes up out of sight, and is taken in again when he stands
export const SAND = { x: -27, y: ground(-27, -86), z: -86, yaw: 0.9 };
export class Crane {
  constructor(scene) { this.on = false; this.t = 0; this.slack = 0; const b = new Build(); b.add(cyl(0.011, 0.011, 1, 8).translate(0, 0.5, 0), col(0x4a4038)); this.rope = b.done({ skin: 5 }); const h = new Build(); h.add(tube([[0, 0.16, 0], [0, 0.05, 0], [0.045, -0.01, 0], [0, -0.055, 0], [-0.04, -0.02, 0]], 0.013, 0.009, { seg: 10, rings: 22 }), col(0x5c4426)); h.add(cyl(0.030, 0.030, 0.07, 16), col(0x2e2a26), { m: xf({ p: [0, 0.18, 0] }) }); this.hook = h.done({ skin: 5 }); this.G = new T.Group(); this.G.add(this.rope, this.hook); this.G.visible = false; scene.add(this.G); this.G.traverse((o) => { o.frustumCulled = false; }); }
  start() { this.on = true; this.t = this.slack = 0; this.G.visible = true; }
  stop() { this.on = false; this.G.visible = false; }
  let() { this.on = false; } // he stands: the hook goes up
  // ring: the place of the lifting ring on his helmet
  tick(dt, ring, top) {
    if (!this.G.visible) return; this.t += dt; if (this.on) this.hook.position.copy(ring); else { this.slack += dt; this.hook.position.y += dt * Math.min(2.2, this.slack * 1.6); this.hook.position.x += dt * 0.12; if (this.hook.position.y > top + 1) { this.G.visible = false; return; } }
    this.rope.position.copy(this.hook.position); this.rope.position.y += 0.2; this.rope.scale.y = Math.max(0.1, top + 6 - this.rope.position.y);
  }
}

/* ---------- where it was found ---------- */
// The suit in the shipwreck: nobody has touched it for a hundred years. It sits inside the broken hull, against the side that still stands. It is loaded when you come near, and gone when you have taken it
export const WRECK = { x: 112, z: -118 };
const SEAT = { x: -4.4, z: -3.15, yaw: 0.42, back: 0.34 }; // from the middle of the wreck, which way it looks, how far it leans back
export class Relic {
  // make(): a suit with nobody in it. owned(): you have it already
  constructor({ scene, make, owned, warm }) { Object.assign(this, { scene, make, owned, warm }); this.s = null; this.asked = false; this.near = 99; this.at = new T.Vector3(); }
  tick(p, wet) {
    this.near = 99; const far = Math.hypot(p.x - WRECK.x, p.z - WRECK.z); if (this.owned() || !wet) { if (this.s) this.s.G.visible = false; return; }
    if (far < 120 && !this.asked) { this.asked = true; this.make().then((s) => s && this.lay(s)).catch(() => { this.asked = false; }); }
    if (this.s && (this.s.G.visible = far < 70)) this.near = this.at.distanceTo(p);
  }
  // you can't swim through it
  block(p) { if (this.near > 2) return; const dx = p.x - this.at.x, dz = p.z - this.at.z, d = Math.hypot(dx, dz), r = 0.85; if (d < r && Math.abs(p.y - this.at.y) < 1.3 && d > 1e-3) { p.x += (dx / d) * (r - d); p.z += (dz / d) * (r - d); } }
  lay(s) {
    this.s = s; const { G, B } = s, x = WRECK.x + SEAT.x, z = WRECK.z + SEAT.z, set = (n, a, b, c, o = 'XYZ') => B[n].rotation.set(a, b, c, o); G.position.set(0, 0, 0); G.rotation.set(-SEAT.back, SEAT.yaw, 0.05);
    set('spine', 0.10, 0, 0.02); set('chest', 0.08, 0.03, 0.03); set('neck', 0, 0, 0); set('head', 0.13, -0.42, 0.05, 'YXZ');
    for (const [n, g, th, out, kn, ft, a, ao, el] of [['L', 1, 1.12, 0.26, 0.42, 0.10, 0.30, 0.30, 0.75], ['R', -1, 1.24, 0.20, 0.16, 0.24, 0.10, 0.52, 0.28]]) { set('thigh' + n, -th, 0, g * out, 'ZXY'); set('shin' + n, kn, 0, 0); set('knee' + n, kn / 2, 0, 0); set('foot' + n, ft, g * 0.25, 0); set('uarm' + n, -a, 0, g * ao, 'ZXY'); set('pad' + n, -a / 2, 0, g * ao * 0.5, 'ZXY'); set('fore' + n, -el, 0, g * -0.12); set('hand' + n, 0.25, 0, g * -0.15); B['claw1' + n].rotation.z = g * 0.42; B['claw3' + n].rotation.z = g * -0.16; }
    G.updateMatrixWorld(true); const hip = B.hips.getWorldPosition(new T.Vector3()); G.position.set(x - hip.x, ground(x, z) + 0.19 - hip.y, z - hip.z); this.at.set(x, ground(x, z) + 0.95, z);
    const old = new Map(); G.traverse((o) => { if (!o.isMesh || !o.material.isMeshStandardMaterial) return; let m = old.get(o.material); if (!m) { m = o.material.clone(); m.onBeforeCompile = o.material.onBeforeCompile; m.customProgramCacheKey = o.material.customProgramCacheKey; m.color.multiply(GROWN); m.envMapIntensity *= 0.6; old.set(o.material, m); } o.material = m; }); // a hundred years in the sea: dull, and green
    G.visible = false; this.scene.add(G); this.warm?.();
  }
}
const GROWN = col(0xa9c4a4);
