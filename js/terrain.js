// The shape of the whole ocean. Everything here is a formula, so the sea goes on in every direction and the
// same place always looks the same. North is -z. North of the drop-off lies a wide shallow reef, south of it deep water.
import { noise, smooth, lerp, clamp, TAU } from './geo.js';

export const FLOOR = 10935;           // Challenger Deep, metres
export const SHELF = -6460;            // south of the trench a wide muddy ledge lies at this depth
// the deepest floor: soft mud, with loose rock piled up against the walls and the rock towers, and long cracks where the plate bends down
export const mudY = (x, z) => -FLOOR - 2.2 + 0.5 * noise(x * 0.06, z * 0.06, 9) + 0.12 * noise(x * 0.5, z * 0.5, 9) + 1.6 * noise(x * 0.011, z * 0.011, 5);
const pile = (n, tall, x, z) => { const h = tall - Math.max(n, -2) * 0.52; return h <= -2 ? 0 : (h > 2 ? h : (h + 2) * (h + 2) / 8) * (0.8 + 0.35 * noise(x * 0.13, z * 0.13, 6)); };
export function scree(x, z) { let h = 0; const n = z - wallZ(x, -FLOOR), s = southZ(x, -FLOOR) - z; if (n < 32) h = pile(n, 8.5 + 5 * noise(x * 0.021, 4, 2), x, z); if (s < 32) h = Math.max(h, pile(s, 8.5 + 5 * noise(x * 0.019, 9, 7), x, z)); if (z > 20) for (const p of pinsNear(x, z, 100)) { const c = Math.hypot(x - p.x, z - p.z) - pinWide(p, -FLOOR); if (c < 26) h = Math.max(h, pile(c, 7, x, z)); } return h; }
export function crack(x, z) { // how deep the cracks cut in here: long and narrow, never deeper than 2.6 m
  const S = 27, a = z + 7 * noise(x * 0.03, 2, 31) + 1.6 * noise(x * 0.16, 5, 31) + 0.12 * x, i = Math.round(a / S); let k = 0;
  for (let j = i - 1; j <= i + 1; j++) { const c = (j + (h3(j, 5, 61) - 0.5) * 0.7) * S, on = smooth(0.05, 0.42, noise(x * 0.021 + j * 7.3, j * 3.1, 77)); if (on > 0) { const w = 0.35 + 1.5 * on * (0.75 + 0.4 * noise(x * 0.3, j * 5, 78)), d = Math.abs(a - c); if (d < w) k = Math.max(k, on * 2.6 * (1 - (d / w) ** 2)); } } return k;
}
export const bottomY = (x, z) => { const h = scree(x, z); return mudY(x, z) + h - (h < 1.5 ? crack(x, z) * (1 - h / 1.5) : 0); };
export const EDGE = -11;              // where the reef drops off (z), near the boat
export const FAR = 2000;              // how far out you can swim before the current turns you around

// a fixed random number from 0 to 1 for a grid cell
export const h3 = (x, y, z = 0) => { let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(z | 0, 1103515245)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); h = Math.imul(h ^ (h >>> 16), 0x5bd1e995); return ((h ^ (h >>> 15)) >>> 0) / 4294967296; };

/* ---------- the drop-off ---------- */
const lean = (x) => { const q = x / (1 + (x / 70) ** 4) ** 0.25; return -0.0016 * q * q + 34 * noise(x * 0.006, 0, 9) * smooth(70, 260, Math.abs(x)); };
// In the trench the walls are broken into steep steps with a narrow ledge on top of each, and cut by deep gullies. q tells the two walls apart.
const steps = (x, y, q) => { const k = smooth(5500, 6400, -y); if (k <= 0) return 0; const u = (y + 11 * noise(x * 0.017, q, 41) + 3 * noise(x * 0.08, q, 43)) / 34, i = Math.floor(u), t = u - i, big = 1.6 + 3.4 * h3(i, q, 44), g = noise(x * 0.045 + 0.3 * noise(y * 0.02, q, 46), y * 0.004, q + 47); return k * (big * (t - 0.45) - big * smooth(0.93, 1, t) - 7 * smooth(0.18, 0.5, g) + 3 * smooth(0.1, 0.45, -g)); };
export const wallZ = (x, y) => EDGE - 3 + lean(x) + 6 * noise(x * 0.028, y * 0.022, 3) + 2.4 * noise(x * 0.09, y * 0.11, 8) + 0.8 * noise(x * 0.33, y * 0.4, 1) + 1.1 * Math.abs(Math.sin(y * 0.16 + noise(x * 0.05, 0, 5) * 2)) + (y < -5500 ? steps(x, y, 3) : 0);
export const southZ = (x, y) => 112 + 0.0107 * (y + FLOOR) + 26 * noise(x * 0.006, 3, 19) + 6 * noise(x * 0.027, y * 0.021, 14) + 2.4 * noise(x * 0.09, y * 0.11, 15) + 0.8 * noise(x * 0.33, y * 0.4, 16) - steps(x, y, 8); // the other wall of the trench
export const shelfEdge = (x) => southZ(x, SHELF);
export const JOHN = { x: -70, z: 206, yaw: -0.27, mid: 42 }; // where USS Johnston lies, which way she points, and how far behind her bow that is
export const hullD = (x, z) => { const c = Math.cos(JOHN.yaw), s = Math.sin(JOHN.yaw), dx = x - JOHN.x, dz = z - JOHN.z, u = Math.abs(c * dx - s * dz), v = s * dx + c * dz + JOHN.mid, w = 5.9 * clamp(v / 40) ** 0.75; return v < 0 ? Math.hypot(u, v) : v > 85 ? Math.hypot(Math.max(0, u - w), v - 85) : u - w; }; // metres from her side, along the mud
const heap = (x, z) => { const d = hullD(x, z); if (d > 22) return 0; const n = noise(x * 0.11, z * 0.11, 24), q = Math.max(0, d); return (0.62 + 0.5 * n) * Math.exp(-q / 2.1) - 0.22 * Math.exp(-(((q - 5.5) / 2.6) ** 2)) + 0.16 * noise(x * 0.42, z * 0.42, 25) * smooth(22, 6, q); }; // the mud she pushed up when she came down, and a shallow moat around it
export const shelfY = (x, z, e = shelfEdge(x)) => { const r = Math.hypot(x - JOHN.x, z - JOHN.z), w = smooth(75, 48, r); return SHELF + (clamp((z - e) * 0.035, 0, 5) + 1.5 * noise(x * 0.015, z * 0.015, 21)) * (1 - w) + 1.2 * w + 0.35 * noise(x * 0.07, z * 0.07, 22) + 0.1 * noise(x * 0.5, z * 0.5, 23) + (r < 75 ? heap(x, z) : 0); };
/* ---------- the plain: south of the ledge a second wall climbs to a wide floor of soft mud at 3,800 m, and there lie the two halves of the Titanic ---------- */
export const PLAIN = -3800;
export const TITANIC = { x: -90, z: 620, yaw: -0.3, mid: 68.5, len: 131, w: (v) => 14.1 * clamp(v / 56) ** 0.62 }; // where, which way (0 points north), how far behind the front end that is, how long, and half her width at the mud
export const STERN = { x: 330, z: 1070, yaw: 2.5, mid: 50, len: 103, w: (v) => 14.2 * clamp((105 - v) / 46) ** 0.55 };
export const besideD = (o, x, z) => { const c = Math.cos(o.yaw), s = Math.sin(o.yaw), dx = x - o.x, dz = z - o.z, u = Math.abs(c * dx - s * dz), v = s * dx + c * dz + o.mid, q = clamp(v, 0, o.len), k = Math.max(0, u - o.w(q)); return v < 0 || v > o.len ? Math.hypot(k, v - q) : u - o.w(v); }; // metres from her side, along the mud
export const plainZ = (x, y) => 455 + 0.0107 * (y - PLAIN) + 28 * noise(x * 0.0055, 7, 29) + 7 * noise(x * 0.024, y * 0.019, 34) + 2.6 * noise(x * 0.09, y * 0.1, 35) + 0.8 * noise(x * 0.33, y * 0.4, 36);
export const plainEdge = (x) => plainZ(x, PLAIN);
const mound = (o, x, z, tall) => { const d = besideD(o, x, z); if (d > 45) return 0; const n = noise(x * 0.07, z * 0.07, 27), q = Math.max(0, d); return tall * (0.62 + 0.55 * n) * Math.exp(-q / 5.2) - 0.5 * Math.exp(-(((q - 14) / 6) ** 2)) + 0.3 * noise(x * 0.2, z * 0.2, 28) * smooth(45, 12, q); }; // mud she pushed up when she hit the bottom
const lies = (x, z) => (Math.hypot(x - TITANIC.x, z - TITANIC.z) < 130 ? TITANIC : Math.hypot(x - STERN.x, z - STERN.z) < 115 ? STERN : null);
export const wreckD = (x, z) => { const o = lies(x, z); return o ? besideD(o, x, z) : 99; };
export function plainY(x, z, e = plainEdge(x)) {
  const o = lies(x, z), r = o ? Math.hypot(x - o.x, z - o.z) : 999, w = o ? smooth(o.mid + 50, o.mid + 18, r) : 0; let h = PLAIN + (clamp((z - e) * 0.03, 0, 4) + 2.2 * noise(x * 0.011, z * 0.011, 26) - 3) * (1 - w) + 0.4 * noise(x * 0.06, z * 0.06, 32) + 0.1 * noise(x * 0.5, z * 0.5, 33);
  if (o) h += mound(o, x, z, o === TITANIC ? 2.3 : 1.7); let p = 0; for (const q of pinsNear(x, z, 80)) { const c = Math.hypot(x - q.x, z - q.z) - pinWide(q, PLAIN); if (q.top > PLAIN && c < 22) p = Math.max(p, pile(c, 5.5, x, z)); } return h + p;
}
export const hulks = []; // the big wrecks, once they are loaded: { y, near(x, y, z): metres to the nearest steel }
export const edgeZ = (x) => wallZ(x, -9.5);

// Ledges, buttresses and hollows on top of the smooth formula. Never more than 0.7 m, so bumping into the wall still feels right.
export const ledge = (x, y, z) => { const a = noise(x * 0.16, y * 0.42, z * 0.16), b = noise(x * 0.42 + 5, y * 0.8, z * 0.42), c = noise(x * 0.07, y * 0.05, z * 0.07 + 9); return clamp(0.62 * smooth(-0.15, 0.25, a) - 0.3 + 0.36 * b + 0.25 * c, -0.6, 0.68); };
export const wallS = (x, y) => { const z = wallZ(x, y); return z + ledge(x, y, z) * smooth(0.5, 4, -9 - y); }; // the wall as you see it

/* ---------- islands, the blue hole and the shallow reef ---------- */
export const ISLES = [[-330, -330, 110, 42], [-150, -520, 90, 30], [270, -430, 130, 56], [430, -210, 75, 24], [392, 128, 58, 26], [-396, 300, 62, 30]]; // x, z, radius, height. The last two rise out of deep water.
export const HOLE = { x: -172, z: -176, r: 27, bottom: -124 };
export const holeR = (a, y) => HOLE.r + 3.4 * noise(Math.cos(a) * 1.9, y * 0.045, Math.sin(a) * 1.9 + 40) + 1.2 * noise(Math.cos(a) * 6, y * 0.16, Math.sin(a) * 6 + 9) + 5 * smooth(-22, -60, y) - 3 * smooth(-90, -122, y);
export const reefY = (x, z) => -8.6 + 2.6 * noise(x * 0.05, z * 0.06, 2) + 0.7 * noise(x * 0.2, z * 0.22, 4) + clamp((EDGE - 8 - z) * 0.045, 0, 2.6);
export function ground(x, z, s = 0) { // height of the shallow sea bed north of the drop-off. s: only for the map, leave out what is smaller than this many metres
  const back = edgeZ0(x) - z, k = smooth(34, 110, back), tiny = s ? 1 - smooth(0.7, 2.6, s) : 1, small = s ? 1 - smooth(1.6, 6, s) : 1; let g = k < 1 ? -8.6 + 2.6 * noise(x * 0.05, z * 0.06, 2) + 0.7 * tiny * noise(x * 0.2, z * 0.22, 4) + clamp((back - 8) * 0.045, 0, 2.6) : 0;
  if (k > 0) g = lerp(g, -16.5 + 11 * noise(x * 0.0062, z * 0.0062, 12) + 3.6 * noise(x * 0.021, z * 0.021, 7) + 0.7 * small * noise(x * 0.11, z * 0.11, 4) + (s ? 0 : 0.16) * Math.sin(x * 0.7 + z * 0.5 + 3 * noise(x * 0.03, z * 0.03, 5)), k);
  for (let i = 0; i < 4; i++) { const [ix, iz, w] = ISLES[i], q = Math.hypot(x - ix, z - iz) - w; if (q < 130) g = Math.max(g, -0.3 - q * 0.17 - 0.5 * noise(x * 0.1, z * 0.1, 3)); }
  const hx = x - HOLE.x, hz = z - HOLE.z, h = Math.hypot(hx, hz); if (h < 75) { g = lerp(-13.5 + 0.8 * noise(x * 0.12, z * 0.12, 4), g, smooth(34, 75, h)); if (h < 40 && h < holeR(Math.atan2(hz, hx), -13)) g = HOLE.bottom + 1.2 * noise(x * 0.1, z * 0.1, 2); }
  return Math.min(g, 6);
}
const edgeZ0 = (x) => EDGE - 3 + lean(x); // the drop-off without its small bumps

/* ---------- what grows where on the shallow reef ---------- */
export const MEADOW = [-62, -150, 52], FOREST = [78, -238, 62];
const near = ([X, Z, R], x, z) => 1 - smooth(R * 0.55, R, Math.hypot(x - X, z - Z));
export function biome(x, z) { // amounts of coral, seagrass and sargassum from 0 to 1; what is left is sand
  const back = edgeZ0(x) - z, a = noise(x * 0.0115 + 31, z * 0.0115, 1), b = noise(x * 0.012, z * 0.012 + 77, 2), m = near(MEADOW, x, z), f = near(FOREST, x, z), hole = 1 - smooth(30, 58, Math.hypot(x - HOLE.x, z - HOLE.z));
  const coral = Math.max(1 - smooth(34, 66, back), smooth(0.02, 0.3, a), hole * 0.9) * (1 - m) * (1 - f), weed = Math.max(f, smooth(0.2, 0.42, b) * (1 - coral) * smooth(60, 120, back)), grass = Math.max(m, smooth(0.05, 0.3, -a) * smooth(-0.3, 0.1, -b) * smooth(60, 120, back)) * (1 - weed);
  return { coral, grass, weed };
}

/* ---------- rock towers and undersea mountains south of the drop-off ---------- */
const CELL = 200, pins = new Map();
const FIXED = { // top: depth of the top, r: how wide the top is
  '0,0': { x: 34, z: 116, top: -7, r: 13 }, '-1,0': { x: -150, z: 92, top: -15, r: 17 }, '1,0': { x: 176, z: 104, top: -700, r: 42, id: 'city' }, '2,0': { x: 392, z: 128, top: 3, r: 58, isle: true },
  '0,1': { x: 40, z: 306, top: -2300, r: 44, id: 'smokers' }, '-1,1': { x: -196, z: 300, top: -4800, r: 48, id: 'whalefall' }, '-2,1': { x: -396, z: 300, top: 3, r: 62, isle: true }, '1,1': { x: 214, z: 318, top: -26, r: 22 },
};
export function pin(i, j) {
  if (j < 0) return null; const key = i + ',' + j; if (pins.has(key)) return pins.get(key); let p = FIXED[key];
  if (!p && h3(i, j, 1) > 0.16) { const k = h3(i, j, 2), q = h3(i, j, 3), deep = k > 0.72; p = { x: i * CELL + (h3(i, j, 4) - 0.5) * 84, z: 108 + j * CELL + (h3(i, j, 5) - 0.5) * 84, top: k < 0.5 ? -(6 + 44 * q ** 1.4) : !deep ? -(55 + 190 * q) : -Math.round(320 * 14 ** q), r: (deep ? 28 : 10) + 16 * h3(i, j, 6) }; }
  if (p) { p = { ...p, key, seed: Math.floor(h3(i, j, 7) * 900) }; } pins.set(key, p || null); return p || null;
}
export const pinWide = (p, y) => p.r * (0.7 + 0.3 * smooth(0, 7, p.top - y)) + Math.min(52, Math.max(0, p.top - y) * 0.2);
export function pinR(p, a, y) { const c = Math.cos(a), s = Math.sin(a), R = pinWide(p, y), k = R / 16; return R + 3.2 * Math.sqrt(k) * noise(c * 1.7 * k, y * 0.05, s * 1.7 * k + p.seed) + 1.1 * noise(c * 5 * k, y * 0.17, s * 5 * k + p.seed) + 0.9 * Math.abs(Math.sin(y * 0.17 + 2 * noise(c * 2, 0, s * 2 + p.seed))); }
export function pinS(p, a, y) { const r = pinR(p, a, y); return r + ledge(p.x + Math.cos(a) * r, y, p.z + Math.sin(a) * r); }
export const pinTop = (p, x, z) => p.top + 1.4 * noise(x * 0.09, z * 0.09, p.seed) + 0.4 * noise(x * 0.33, z * 0.33, p.seed) - 1.6 * (Math.hypot(x - p.x, z - p.z) / (p.r * 0.7)) ** 6;
export function pinsNear(x, z, reach) { const out = [], I = Math.round(x / CELL), J = Math.round((z - 108) / CELL); for (let i = I - 1; i <= I + 1; i++) for (let j = J - 1; j <= J + 1; j++) { const p = pin(i, j); if (p) { const d = Math.hypot(x - p.x, z - p.z) - p.r; if (d < reach) out.push([d, p]); } } return out.sort((a, b) => a[0] - b[0]).map((q) => q[1]); }

/* ---------- how far a point is from solid rock, roughly, in metres. Below zero is inside it ---------- */
export function rock(x, y, z) {
  const e = edgeZ(x); let d;
  if (z < e) {
    const hx = x - HOLE.x, hz = z - HOLE.z, h = Math.hypot(hx, hz);
    if (h < 42 && y < -14.5) { const g = HOLE.bottom + 1.2 * noise(x * 0.1, z * 0.1, 2); d = Math.min(holeR(Math.atan2(hz, hx), y) - h, y - g); }
    else { d = y - ground(x, z); if (d < 0) d = Math.max(d, z - wallZ(x, y)); }
  } else d = y > -8 ? y + 8 + (z - e) * 0.5 : z - wallZ(x, y);
  if (z > 20) for (const p of pinsNear(x, z, 64)) { const c = Math.hypot(x - p.x, z - p.z); if (y > p.top) d = Math.min(d, Math.hypot(Math.max(0, c - p.r * 0.7), y - (c < p.r * 0.72 ? pinTop(p, x, z) : p.top))); else d = Math.min(d, c - pinR(p, Math.atan2(z - p.z, x - p.x), y)); }
  if (y < SHELF + 90 && 58 - z < d) { const a = southZ(x, Math.min(y, SHELF)) - z, b = y - shelfY(x, z); d = Math.min(d, a > 0 && b > 0 ? Math.hypot(a, b) : Math.max(a, b)); }
  if (y < PLAIN + 90 && 400 - z < d) { const a = plainZ(x, Math.min(y, PLAIN)) - z, b = y - plainY(x, z); d = Math.min(d, a > 0 && b > 0 ? Math.hypot(a, b) : Math.max(a, b)); }
  for (const w of hulks) if (y - w.y < 60 && w.y - y < 20) d = Math.min(d, w.near(x, y, z));
  const b = y + FLOOR; return b - 14 > d ? d : Math.min(d, b < 30 ? (y - bottomY(x, z)) * 0.92 : b - 9);
}
export function slope(x, y, z, out, e = 0.45) { const d = rock(x, y, z); out.set(rock(x + e, y, z) - d, rock(x, y + e, z) - d, rock(x, y, z + e) - d); const l = out.length(); if (l < 1e-5) out.set(0, 1, 0); else out.multiplyScalar(1 / l); return d; } // which way is out of the rock

/* ---------- places worth finding ---------- */
export const PLACES = [
  { id: 'wreck', name: 'Shipwreck', x: 112, z: -118, note: 'An old cargo boat broke in two here. Fish moved in, and coral covers the hull.' },
  { id: 'jeepney', name: 'Sunken jeepney', x: -44, z: -84, note: 'Old vehicles are sometimes cleaned and sunk to give coral something hard to grow on.' },
  { id: 'hole', name: 'Blue hole', x: HOLE.x, z: HOLE.z, y: -40, note: 'A blue hole is a cave whose roof fell in when the sea was lower. This one goes down 124 m.' },
  { id: 'meadow', name: 'Seagrass meadow', x: MEADOW[0], z: MEADOW[1], note: 'Seagrass is a flowering plant, not a seaweed. Dugongs and green turtles graze on it.' },
  { id: 'forest', name: 'Sargassum forest', x: FOREST[0], z: FOREST[1], note: 'This brown seaweed stands up because small gas-filled floats hold it toward the light.' },
  { id: 'tower', name: 'Rock tower', x: 34, z: 116, y: -14, note: 'Towers like this catch the current, so plankton feeders gather all around them.' },
  { id: 'city', name: 'White spires', x: 176, z: 104, y: -690, note: 'Warm water seeps out and builds pale chimneys. The real Lost City field in the Atlantic has some 60 m tall.' },
  { id: 'smokers', name: 'Black smokers', x: 40, z: 306, y: -2288, note: 'Water hotter than 350 °C bursts out and turns black with minerals. Life here runs on chemicals, not sunlight.' },
  { id: 'whalefall', name: 'Whale fall', x: -196, z: 300, y: -4790, note: 'One dead whale can feed a whole community on the sea floor for decades.' },
];
for (const p of PLACES) if (p.y === undefined) p.y = ground(p.x, p.z) + 3;
