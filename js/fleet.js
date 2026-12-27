// The submarines you can choose in Customize: the small one, and the MS-08 "Leviathan-V" after the design sheet of the game's maker. Everything that is different about them is here:
// the files, the propellers, the lamps, the furniture you can't walk through, the shape of the hull, the weight and the strength of the thrusters. board() makes the whole game use the numbers of one of them.
// Places are measured from the submarine: x to the pilot's left, y up, z to the front, in metres. In both of them the pilot's eyes are in the same place.
import { T, lerp, clamp } from './geo.js';
import { FANS, HEADS } from './sub.js';
import { HOLE, RODS, LAMPS } from './hatch.js';
import { SOLID, CHAIR, SCREEN, LADDER, FOOT, HULL } from './cabin.js';
import { CONFIG, BUMPS } from './helm.js';
import { RIGS } from './rigs.js';

const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), copy = (o) => JSON.parse(JSON.stringify(o)), three = (v) => [v.x, v.y, v.z], both = (list) => list.flatMap(([x0, x1, ...o]) => [[x0, x1, ...o], [-x1, -x0, ...o]]);
const SUB = RIGS.find((r) => r.id === 'sub');

/* ---------- the small submarine: the numbers that stand in the other files ---------- */
const small = {
  id: 'small', name: SUB.name, files: { sub: 'sub', cabin: 'cabin', light: 'cab-light' }, fans: copy(FANS), heads: copy(HEADS), hole: three(HOLE), rods: copy(RODS), lamps: copy(LAMPS), solid: SOLID.filter((b) => b !== CHAIR), screen: three(SCREEN), ladder: three(LADDER), foot: three(FOOT), hull: { ...HULL }, config: copy(CONFIG), bumps: copy(BUMPS), rig: { name: SUB.name, max: SUB.max, v: SUB.v, fast: SUB.fast, about: SUB.about },
  floats: -2.05, top: -2.5, deck: -1.9, dock: [5.2, -10], spine: [0.4, -6.6, 2.3], tail: [[-2.6, 2.1], [-5.0, 1.9], [-7.1, 1.1]], middle: [0, 0, -2.6], keel: -0.1, wide: 2.2, lamp: [0, -1.0, 2.55], glow: [0.7, 3.9, -2.9], // floats: how deep it lies at the surface; top: how high the pilot's eyes can come there; deck: when its back is out of the water; tail: the hull behind the pilot, for the animals; middle: the middle of its weight; glow: the warm light where you come back in
  view: { want: 15.5, rise: 3.6, back: 0, least: 0.9 }, wash: 2000, ends: { x: 1.45, y: [-1.0, 1.32], z: [-5.2, 1.68] }, dry: [0, -5.2, 0.2, 1.78], sea: [0, -5.0, 0.1, 1.66], foam: [-2.6, 4.6, 0, 1.75, 0.914], through: [-2.5, 2.0, 3.6], // view: the camera behind it; ends, dry, sea: the room inside, where the beams of the lamps begin, where nothing floats and where no waves show (y, from z, to z, how wide); foam: where it leaves foam at the surface; through: how it pushes the specks aside
  light: { row: [0.60, 1.09, -5.1, -1.0], lo: [-1.46, -0.98, -5.2], hi: [1.46, 1.3, 1.4], mid: [0, 0.35, -2.5], walls: [-99, -99, -99, -99] }, // for fittings.js: the two rows of lamps (x, y, from z, to z), the room that shines back in polished things, and the walls between the rooms
  work: (i, h) => (i ? h.pods[i - 1] : h.th.ahead * 1.6), ways: null,
};

/* ---------- MS-08 "Leviathan-V" ---------- */
const CY = 0.35, RZ = [[-20, 0.82], [-18.8, 1.22], [-17.4, 1.72], [-16, 2.12], [-14.6, 2.36], [-13, 2.45], [-3, 2.45], [-1.5, 2.40], [-0.4, 2.24], [0.3, 2.03]], around = (z) => { if (z <= RZ[0][0]) return RZ[0][1]; for (let i = 1; i < RZ.length; i++) if (z <= RZ[i][0]) { const [a, r] = RZ[i - 1], [b, s] = RZ[i]; return lerp(r, s, (z - a) / (b - a)); } return RZ.at(-1)[1]; };
const WALLS = [-2.56, -7.14, -10.78, -14.58], DOOR = 0.46; // the walls between the five rooms, and half the width of the doorways
const FURNITURE = [ // from x to x, from z to z, and how high it is when you can look over it
  [-1.5, -0.6, -0.78, 1, -0.15], [0.6, 1.5, -0.78, 1, -0.15], [-0.7, 0.7, 0.08, 1, 0.10], ...both([[1.43, 3, -2.38, -0.62], [1.36, 3, -0.62, 1], [0.86, 1.32, -1.84, -1.40, -0.05]]), // the controls, the wall desks and the two crew chairs
  ...WALLS.flatMap((z) => both([[DOOR, 3, z - 0.07, z + 0.07]])),
  [1.38, 3, -4.82, -2.62], [1.20, 3, -7.08, -4.82], [-3, -1.34, -7.08, -2.62], [-1.18, -0.82, -6.63, -6.27, -0.35], // the laboratory: desks, tanks and a stool
  [1.66, 3, -9.06, -7.20], [1.80, 3, -10.72, -9.06], [-3, -1.42, -10.45, -7.20], // the air bottles, the round door and the diving suits
  [1.43, 3, -11.46, -10.84], [0.93, 3, -13.20, -11.50, -0.15], [1.40, 3, -14.52, -13.20], [-3, -1.08, -13.80, -11.66], [-3, -1.40, -14.52, -13.80], // locker, table with its benches, kitchen, bunks, lockers
  [-3, -0.74, -16.68, -14.84], [1.10, 3, -16.12, -14.84], [0.96, 3, -17.45, -16.12], // the fusion cell, the generators and the switch boxes
];
const levi = {
  id: 'levi', name: 'MS-08 “Leviathan-V”', files: { sub: 'levi', cabin: 'levi-rooms', light: 'levi-light' }, big: true,
  fans: [[[1.80, 0.45, -20.55], 0.52], [[-1.80, 0.45, -20.55], 0.52], [[0, 2.25, -20.55], 0.52], [[0, -1.35, -20.55], 0.52], [[2.45, -0.80, -12.05], 0.41], [[-2.45, -0.80, -12.05], 0.41]].map(([p, s]) => [p, [-Math.PI / 2, 0, 0], s]), heads: [[-0.98, -1.72, 0.45], [0.98, -1.72, 0.45]],
  claw: [-1.33, -1.235, 3.05], // the scanner in the right claw
  hole: [0, -2.30, -9.0], rods: [[0, 0.32, 0.20, 0, 0.32, -14.4, 2.56], [0, 0.36, -14.4, 0, 0.42, -18.4, 1.95], [0, 0.45, -18.4, 0, 0.45, -21.2, 1.0], [0, 2.75, -7.7, 0, 2.75, -10.2, 0.80]],
  lamps: [[0, 3.75, -9.4, 0xff5a34, 1.6, 1], [0, -2.30, -9.0, 0xffc777, 1.5, 0], [-2.37, 0.10, 0.4, 0xe4f1ff, 2.4, 0], [2.37, 0.10, 0.4, 0xe4f1ff, 2.4, 0], [-1.80, 0.45, -21.2, 0x46b4ff, 1.7, 0], [1.80, 0.45, -21.2, 0x46b4ff, 1.7, 0]],
  solid: FURNITURE, screen: [-1.60, 0.42, -4.65], ladder: [0, 0, -9.0], foot: [0, 0, -7.95],
  name5: [-7.03, 2.44, 0.19, 0.35, 2.475], // its name on the hull: from where, how long, from which angle to which, and how far from the middle
  hull: {
    wide: (z) => Math.min(1.78, Math.sqrt(Math.max(0.2, (around(z) - 0.17) ** 2 - (0.75 + CY) ** 2)) - 0.24), back: -17.05, front: -0.12, doors: WALLS,
    exit: (S) => Math.hypot(S.x, S.z + 9) < 1.45, // beside the round hatch in the floor of the airlock
    room(v, pass, seat) { // is there nothing at this place? For the camera
      if (v.y < -0.98 + 0.2 || v.y > (v.z > WALLS[0] ? 1.75 : 1.38) || v.z < -17.2 || Math.hypot(v.x, v.y - CY) > around(Math.min(v.z, 0.3)) - 0.30) return false; if (v.z > -0.05 && (v.y < 0.12 || Math.hypot(v.x, v.y - 0.25, v.z - 0.8) > 1.75)) return false;
      for (const w of WALLS) if (Math.abs(v.z - w) < 0.17 && (Math.abs(v.x) > DOOR - 0.12 || v.y > 0.90)) return false;
      for (const [x0, x1, z0, z1, h] of FURNITURE) if (v.x > x0 - 0.09 && v.x < x1 + 0.09 && v.z > z0 - 0.09 && v.z < z1 + 0.09 && (h === undefined || v.y < h + 0.12)) return false; return pass || Math.hypot(v.x, v.z - seat) > 0.42 || v.y > 0.72;
    }, air: (v) => v.y < 1.34,
  },
  config: { // 154 tonnes on the sheet, more than twice as heavy as the small one: it starts slowly, stops slowly and turns slowly
    long: 0.16, mass: 154000, added: { ahead: 1.09, side: 1.75, up: 1.65, turn: 1.6 }, volume: 150.1, drag: { ahead: [0.050, 0.0042], side: [0.30, 0.070], up: [0.12, 0.0060] }, thrust: { ahead: [3.9, 9.2], side: [3.6, 5.0], up: [3.8, 9.0], brake: 0.55 }, governor: { go: 0.80, stop: 0.36 }, spool: 0.46,
    turn: { yaw: [6.2, 5.4, 1.9, 0.78], pitch: [3.4, 3.8, 0.7], roll: [3.4, 2.4, 0.7] }, tilt: { climb: 0.34, look: 0.06, most: 0.17, squat: 0.004, bank: 0.022, lean: 0.10 }, sway: [0.004, 0.006, 0.007], battery: { ...CONFIG.battery, rest: 0.06, lights: 0.35, sonar: 0.2, thrusters: 2.0, boost: 2.6, cell: 1.6 },
  },
  bumps: [[0, 0.32, 0.25, 2.50], [0, 0.32, -3.2, 2.58], [0, 0.32, -6.9, 2.62], [0, 0.32, -10.6, 2.62], [0, 0.34, -14.2, 2.45], [0, 0.40, -17.4, 2.0], [0, 0.45, -20.5, 2.40], [0, 2.75, -8.95, 0.95], [1.28, -1.2, 2.7, 0.5], [-1.28, -1.2, 2.7, 0.5], [2.35, -0.95, -6.5, 0.85], [-2.35, -0.95, -6.5, 0.85], [2.35, -0.95, -11.0, 0.85], [-2.35, -0.95, -11.0, 0.85]],
  rig: { name: 'MS-08 Leviathan-V', max: 3500, v: 13, fast: 38, about: 'A heavy research submersible with five rooms: cockpit, laboratory, airlock, living room and engine room. It needs time to get going, and it dives to 3,500 m.' },
  floats: -2.30, top: -2.02, deck: -2.6, dock: [14, -11.4], spine: [0.2, -20.4, 2.75], tail: [[-2.6, 2.6], [-6.5, 2.7], [-10.6, 2.7], [-15.0, 2.4], [-20.2, 2.2]], middle: [0, 0, -9.3], keel: 0.3, wide: 2.75, lamp: [0, -0.95, 3.3], glow: [0.7, -3.6, -7.8],
  view: { want: 23, rise: 7.6, back: -9.3, least: 4.5 }, wash: 1000, ends: { x: 2.0, y: [-1.0, 1.6], z: [-17.4, 2.6] }, dry: [0.35, -17.4, 0.7, 2.32], sea: [0.35, -17.3, 0.6, 2.26], foam: [-8.6, 10.2, 0.35, 2.5, 0.95], through: [-9.2, 2.9, 9.0],
  light: { row: [0.80, 1.455, -17.2, -2.7], lo: [-2.2, -0.98, -17.45], hi: [2.2, 1.55, 1.6], mid: [0, 0.35, -2.5], walls: WALLS },
  work: (i, h) => { const t = h.th; return i < 4 ? clamp(t.ahead * 1.5 + (i < 2 ? (i ? 0.35 : -0.35) * t.turn : 0) + (i > 1 ? 0.45 * Math.abs(t.up) : 0), -1, 1) : clamp(h.pods[i - 4], -1, 1); }, // the four big ones at the stern push it ahead and help it turn, the two at the sides do the rest
  ways: [[0, -3.9, -9.0], [4.3, -0.4, -9.8], [-4.3, -0.4, -9.8], [4.3, -0.4, -5.0], [-4.3, -0.4, -5.0], [4.3, -0.4, -14.0], [-4.3, -0.4, -14.0]], // where he can come out: under the airlock, or at one of its sides
};
levi.rods.push([1.95, -0.95, -3.0, 1.95, -0.95, -12.2, 0.85], [-1.95, -0.95, -3.0, -1.95, -0.95, -12.2, 0.85], [1.28, -1.22, 2.0, 1.28, -1.22, 3.1, 0.40], [-1.28, -1.22, 2.0, -1.28, -1.22, 3.1, 0.40], [1.80, 0.45, -19.9, 1.80, 0.45, -21.1, 0.66], [-1.80, 0.45, -19.9, -1.80, 0.45, -21.1, 0.66], [0, 2.25, -19.9, 0, 2.25, -21.1, 0.66], [0, -1.35, -19.9, 0, -1.35, -21.1, 0.66]);

export const KITS = { small, levi }, KIT = { ...small }; // KIT: the one in use
export const kitOf = (id) => KITS[id] || small;
const fill = (a, b) => a.splice(0, a.length, ...b), deep = (a, b) => { for (const k in b) if (b[k] && typeof b[k] === 'object' && !Array.isArray(b[k])) deep(a[k], b[k]); else a[k] = Array.isArray(b[k]) ? [...b[k]] : b[k]; };
// the whole game uses this submarine from now on. Gives back whether that is another one than before
export function board(id) {
  const k = kitOf(id); if (k.id === KIT.id) return false; for (const n in KIT) delete KIT[n]; Object.assign(KIT, k); fill(FANS, k.fans); fill(HEADS, k.heads); HOLE.set(...k.hole); fill(RODS, k.rods); fill(LAMPS, k.lamps); fill(SOLID, [CHAIR, ...k.solid]); SCREEN.set(...k.screen); LADDER.set(...k.ladder); FOOT.set(...k.foot); for (const n in HULL) delete HULL[n]; Object.assign(HULL, k.hull);
  deep(CONFIG, small.config); deep(CONFIG, k.config); fill(BUMPS, k.bumps); Object.assign(SUB, k.rig); return true;
}
