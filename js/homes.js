// Where every animal lives. Each kind has many homes scattered over the whole ocean, always at its real depth.
import { clamp, smooth, TAU } from './geo.js';
import { jeepHomes } from './jeep.js';
import { FLOOR, SHELF, PLAIN, JOHN, bottomY, ground, edgeZ, plainY, plainEdge, wreckD, wallZ, rock, slope, biome, pinsNear, pinR, h3, HOLE, scree, crack, shelfY, shelfEdge, hullD } from './terrain.js';

const V = { x: 0, y: 0, z: 0, set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; }, length() { return Math.hypot(this.x, this.y, this.z); }, multiplyScalar(k) { this.x *= k; this.y *= k; this.z *= k; return this; } };
const ids = new Map(), num = (sp) => { let n = ids.get(sp.id); if (n === undefined) { n = 7; for (const c of sp.id) n = (Math.imul(n, 31) + c.charCodeAt(0)) | 0; n = Math.abs(n % 99991); ids.set(sp.id, n); } return n; };
export const roam = (sp, size) => sp.R || Math.max(4.5, 2.6 + size * 1.25 + (sp.mv === 'school' ? (sp.spread || 4) * 0.8 : 0)); // how wide a circle it swims
// An animal is only ever found at its own depth: this many metres above or below it, and no more.
export const band = (sp) => sp.rf?.w ?? sp.w ?? clamp(1.5 + 0.05 * sp.d, 2.5, 40);
const depthOf = (sp, q) => clamp(sp.d + (q - 0.5) * 1.8 * band(sp), Math.min(Math.max(sp.r[0], 0.8), sp.d), Math.max(sp.r[1], sp.d));

// Clownfish live in anemones, so the reef grows anemones at the same spots.
const clowns = new Map(), CC = 74;
export const clownHome = {
  at(i, j) { const k = i + ',' + j; if (clowns.has(k)) return clowns.get(k); let out = null; if (i === 0 && j === -1) { const x = 7, z = edgeZ(7) - 1.8; out = { x, z, y: ground(x, z) }; } else for (let q = 0; q < 7 && !out; q++) { const x = (i + 0.08 + 0.84 * h3(i, j, 60 + q)) * CC, z = (j + 0.08 + 0.84 * h3(i, j, 80 + q)) * CC; if (z > edgeZ(x) - 1.5) continue; const y = ground(x, z); if (y < -11.5 || y > -4.5 || biome(x, z).coral < 0.55) continue; out = { x, z, y }; } clowns.set(k, out); return out; },
  inside(x0, z0, s) { const out = []; for (let i = Math.floor(x0 / CC); i <= Math.floor((x0 + s) / CC); i++) for (let j = Math.floor(z0 / CC); j <= Math.floor((z0 + s) / CC); j++) { const h = this.at(i, j); if (h && h.x >= x0 && h.x < x0 + s && h.z >= z0 && h.z < z0 + s) out.push(h); } return out; },
};

const memo = new Map(), keep = (k, make) => { let v = memo.get(k); if (v === undefined) { if (memo.size > 9000) memo.clear(); v = make(); memo.set(k, v); } return v; };
// Whales and dolphins keep to themselves: the sea is a board of wide fields, and only one kind of whale lives in each. So you never see all of them in one place, and there is always another kind further on.
const HERDS = [[230, ['humpback', 'orca', 'bluewhale', 'pilotwhale', 'bowhead']], [230, ['spermwhale', 'narwhal', 'cuviers']], [165, ['bottlenose', 'spotdolphin', 'dolphin']]], herd = new Map(HERDS.flatMap(([S, L]) => L.map((id, k) => [id, { S, k, n: L.length }])));
function open(sp, size, i, j, S, D = null, tag = '', n = num(sp), pad = 0.12) { // a place in open water with enough room to swim
  const x = (i + pad + (1 - 2 * pad) * h3(i, j, n)) * S, z = (j + pad + (1 - 2 * pad) * h3(i, j, n + 1)) * S, R = roam(sp, size), need = R * 0.62 + size * 0.5 + 1.2, d = D === null ? depthOf(sp, h3(i, j, n + 2)) : D, key = `${sp.id}|${i},${j}${tag}`; let y = -d, X = x, Z = z;
  for (let q = 0; q < 5; q++) { const r = slope(X, y, Z, V, 1); if (Math.abs(-y - sp.d) > band(sp)) return null; if (r >= need) return { x: X, y, z: Z, key }; if (z < edgeZ(x)) { const up = -Math.max(sp.r[0], 1 + size * 0.2); if (y >= up - 0.01) return need < 9 && r > need * 0.5 ? { x: X, y, z: Z, key } : null; y = Math.min(up, y + (need - r)); } else { const l = Math.hypot(V.x, V.z) || 1; X += (V.x / l) * (need - r + 1); Z += (V.z / l) * (need - r + 1); } }
  return null;
}
// Food sinks down from far above: here a tree trunk, there a dead fish. On the trench floor and on the muddy ledge these are the places where the animals gather.
const LEDGE = 74, DEEP = 84, two = [[-0.55, 0], [0.55, 0], [0, 0.55], [0, -0.55]];
const FIXED = { j: [[JOHN.x + 17, JOHN.z - 31, 0, 0.9], [JOHN.x - 27, JOHN.z + 39, 1, 2.2]], f: [[4, 25, 0, 0.5], [-31, 29, 1, 1.2]] }; // two beside the wreck, two near the place where you usually come down
export function fallsIn(x, z, reach, layer, out = []) {
  const S = layer === 'j' ? LEDGE : DEEP, add = (h) => { if (h && Math.hypot(h.x - x, h.z - z) < reach) out.push(h); }, make = (X, Z, kind, yaw, key) => ({ x: X, z: Z, y: (layer === 'j' ? shelfY : bottomY)(X, Z), kind, yaw, key, layer });
  const good = (X, Z) => layer === 'j' ? Z > shelfEdge(X) + 6 && hullD(X, Z) > 5 : two.every(([a, b]) => scree(X + a * 5, Z + b * 5) < 0.04 && crack(X + a * 3.6, Z + b * 3.6) < 0.05) && rock(X, bottomY(X, Z) + 4, Z) > 3;
  FIXED[layer].forEach(([a, b, k, w], i) => add(keep(`fall|${layer}${i}`, () => { for (let q = 0; q < 14; q++) { const X = a + q * 1.7 * Math.cos(q * 2.4), Z = b + q * 1.7 * Math.sin(q * 2.4); if (good(X, Z)) return make(X, Z, k, w, `fall|${layer}${i}`); } return null; })));
  for (let i = Math.floor((x - reach) / S); i <= Math.floor((x + reach) / S); i++) for (let j = Math.floor((z - reach) / S); j <= Math.floor((z + reach) / S); j++) add(keep(`fall|${layer}${i},${j}`, () => { const n = layer === 'j' ? 501 : 502; if (h3(i, j, n) > 0.78) return null; for (let q = 0; q < 6; q++) { const X = (i + 0.1 + 0.8 * h3(i, j, n + 2 + q * 2)) * S, Z = (j + 0.1 + 0.8 * h3(i, j, n + 3 + q * 2)) * S; if (!good(X, Z) || FIXED[layer].some((f) => Math.hypot(f[0] - X, f[1] - Z) < 30)) continue; return make(X, Z, h3(i, j, n + 40) < 0.55 ? 0 : 1, h3(i, j, n + 41) * TAU, `fall|${layer}${i},${j}`); } return null; }));
  return out;
}
export const fallsNear = (p, reach) => (Math.abs(p.y - SHELF) < 140 ? fallsIn(p.x, p.z, reach, 'j') : p.y < -FLOOR + 140 ? fallsIn(p.x, p.z, reach, 'f') : []);
export const wrecks = []; // places on a wreck where a small animal can stand: { key, x, y, z, perches: [{ p, n, r }] }
// Which of these depths an animal of the deep is really found at
export const layers = (sp) => (sp.lay ||= (sp.hd ? [['j', -SHELF], ['f', FLOOR], ...(sp.hd.wreck ? [['k', -PLAIN]] : [])] : []).filter(([k, d]) => d >= sp.r[0] - (k === 'f' ? 45 : 5) && d <= sp.r[1] + (k === 'f' ? 45 : 5)));

// on: what it sits on. 'wall' is the drop-off, 'pin' a rock tower, 'bed' the shallow sea floor.
export function homes(sp, size, x, z, reach, out) {
  if (sp.hd) { // the animals of the deep: around what has sunk down, and some of them on a wreck
    for (const [k] of layers(sp)) { if (k !== 'k') for (const f of fallsIn(x, z, reach, k)) { if (sp.hd.on !== undefined && f.kind !== sp.hd.on) continue; if (h3(Math.round(f.x), Math.round(f.z), num(sp)) > (sp.hd.often ?? 1)) continue; out.push(keep(`${sp.id}|${f.key}`, () => ({ x: f.x, y: f.y, z: f.z, key: `${sp.id}|${f.key}`, on: 'fall', fall: f }))); } if (sp.hd.wreck) for (const w of wrecks) if (w.layer === k) for (let i = 0; i < w.sets.length; i++) { const s = w.sets[i]; if (Math.hypot(s.x - x, s.z - z) < reach) out.push(keep(`${sp.id}|${w.key}${i}`, () => ({ x: s.x, y: s.y, z: s.z, key: `${sp.id}|${w.key}${i}`, on: 'wreck', perches: s.perches }))); } }
    if (sp.hd.only) return out;
  }
  if (sp.star) { // brittle stars and others that live on the ground: near the corals of the reef, or on the mud of the plain and on the wreck there
    const { on, S, wreck, often = 1 } = sp.star, n = num(sp), grid = (S, tag, make) => { for (let i = Math.floor((x - reach) / S); i <= Math.floor((x + reach) / S); i++) for (let j = Math.floor((z - reach) / S); j <= Math.floor((z + reach) / S); j++) { const h = keep(`${sp.id}|${tag}${i},${j}`, () => { for (let q = 0; q < 6; q++) { const h = make((i + 0.06 + 0.88 * h3(i, j, n + q * 2)) * S, (j + 0.06 + 0.88 * h3(i, j, n + q * 2 + 1)) * S); if (h) return { ...h, key: `${sp.id}|${tag}${i},${j}` }; } return null; }); if (h) out.push(h); } };
    if (wreck) for (const w of wrecks) if (w.layer === 'k') w.sets.forEach((s, i) => { if (h3(i, n, 5) <= wreck && Math.hypot(s.x - x, s.z - z) < reach) out.push(keep(`${sp.id}|${w.key}${i}`, () => ({ x: s.x, y: s.y, z: s.z, key: `${sp.id}|${w.key}${i}`, on: 'wreck', perches: s.perches }))); });
    if (on === 'plain') { if (z + reach > 440) grid(S, 'm', (X, Z) => h3(Math.round(X), Math.round(Z), n) > often || Z < plainEdge(X) + 9 || wreckD(X, Z) < 1.6 || rock(X, plainY(X, Z) + 2.5, Z) < 2 ? null : { x: X, y: plainY(X, Z), z: Z, on: 'plain' }); }
    else grid(S, 'r', (X, Z) => { if (Z > edgeZ(X) - 9 || Math.hypot(X - HOLE.x, Z - HOLE.z) < 36) return null; const y = ground(X, Z); return Math.abs(ground(X + 1.5, Z) - ground(X - 1.5, Z)) > 1.2 || Math.abs(-y - sp.d) > band(sp) || biome(X, Z).coral < 0.4 ? null : { x: X, y, z: Z, on: 'bed' }; });
    return out;
  }
  if (sp.rf && !sp.near) { // reef fish: a home is a good coral, a patch of sand or a place just under the waves
    const { S, on = 'coral', up = [0.5, 1.2], top } = sp.rf, n = num(sp); for (let i = Math.floor((x - reach) / S); i <= Math.floor((x + reach) / S); i++) for (let j = Math.floor((z - reach) / S); j <= Math.floor((z + reach) / S); j++) { const h = keep(`${sp.id}|${i},${j}`, () => { for (let q = 0; q < 12; q++) { const X = (i + 0.08 + 0.84 * h3(i, j, n + q * 2)) * S, Z = (j + 0.08 + 0.84 * h3(i, j, n + q * 2 + 1)) * S; if (Z > edgeZ(X) - 4 || Math.hypot(X - HOLE.x, Z - HOLE.z) < 34) continue; const g = ground(X, Z), b = biome(X, Z); if (g > -2.6 || (on === 'sand' ? b.coral + b.grass + b.weed > 0.4 : b.coral < 0.5)) continue; const y = top ? -(top[0] + (top[1] - top[0]) * h3(i, j, n + 40)) : g + up[0] + (up[1] - up[0]) * h3(i, j, n + 40); if (y > -0.8 || y < g + 0.3 || Math.abs(-y - sp.d) > sp.rf.w || -y < sp.r[0] || -y > sp.r[1]) continue; return { x: X, y, z: Z, key: `${sp.id}|${i},${j}`, on: 'reef' }; } return null; }); if (h) out.push(h); } const at = jeepHomes()[sp.id]; if (at && Math.hypot(at.x - x, at.z - z) < reach) out.push(at); /* the ones that found the sunken jeepney */ return out; }
  if (sp.near) { for (let i = Math.floor((x - reach) / CC); i <= Math.floor((x + reach) / CC); i++) for (let j = Math.floor((z - reach) / CC); j <= Math.floor((z + reach) / CC); j++) { const h = clownHome.at(i, j); if (h) out.push(keep(`${sp.id}|${i},${j}`, () => ({ x: h.x, y: h.y + 0.62, z: h.z, key: `${sp.id}|${i},${j}`, on: 'near' }))); } return out; }
  if (sp.mv === 'wall') {
    const n = num(sp), S = 62; if (sp.d > 8) for (let i = Math.floor((x - reach) / S); i <= Math.floor((x + reach) / S); i++) out.push(keep(`${sp.id}|w${i}`, () => { const X = (i + 0.1 + 0.8 * h3(i, 0, n)) * S, y = -Math.max(8, depthOf(sp, h3(i, 1, n))); return { x: X, y, z: wallZ(X, y), key: `${sp.id}|w${i}`, on: 'wall' }; }));
    for (const p of pinsNear(x, z, reach + 40)) { const h = keep(`${sp.id}|p${p.key}`, () => { const y = -depthOf(sp, h3(p.seed, 2, n)); if (y > p.top - 1.5) return null; const a = h3(p.seed, 3, n) * TAU, r = pinR(p, a, y); return { x: p.x + Math.cos(a) * r, y, z: p.z + Math.sin(a) * r, key: `${sp.id}|p${p.key}`, on: 'pin', pin: p, a }; }); if (h) out.push(h); }
    if (sp.r[0] < 34 && z < 120) { const B = 84; for (let i = Math.floor((x - reach) / B); i <= Math.floor((x + reach) / B); i++) for (let j = Math.floor((z - reach) / B); j <= Math.floor((z + reach) / B); j++) { const h = keep(`${sp.id}|b${i},${j}`, () => { for (let q = 0; q < 4; q++) { const X = (i + h3(i, j, n + 5 + q)) * B, Z = (j + h3(i, j, n + 15 + q)) * B; if (Z > edgeZ(X) - 3 || Math.hypot(X - HOLE.x, Z - HOLE.z) < 36) continue; const g = ground(X, Z); if (g > -2 || Math.abs(-g - sp.d) > band(sp)) continue; return { x: X, y: g, z: Z, key: `${sp.id}|b${i},${j}`, on: 'bed' }; } return null; }); if (h) out.push(h); } }
    return out;
  }
  if (sp.deck) for (const w of wrecks) if (w.layer === 'k') for (let i = 0; i < sp.deck; i++) { const h = keep(`${sp.id}|${w.key}${i}`, () => { for (let g = 0; g < 4; g++) { const s = w.sets[(Math.floor((i * w.sets.length) / sp.deck) + g * 3) % w.sets.length], need = roam(sp, size) * 0.62 + size * 0.5 + 0.8; let X = s.x, Y = s.y + 2.5, Z = s.z; for (let q = 0; q < 12; q++) { const r = slope(X, Y, Z, V, 1); if (r >= need) return { x: X, y: Y, z: Z, key: `${sp.id}|${w.key}${i}` }; const l = V.length() || 1; X += (V.x / l) * (need - r + 0.6); Z += (V.z / l) * (need - r + 0.6); Y += Math.max(0, V.y / l) * (need - r) * 0.6; } } return null; }); if (h && Math.hypot(h.x - x, h.z - z) < reach) out.push(h); } // some of these swim around the big wreck on the plain
  const w = herd.get(sp.id); if (w) { const S = w.S; for (let i = Math.floor((x - reach) / S); i <= Math.floor((x + reach) / S); i++) for (let j = Math.floor((z - reach) / S); j <= Math.floor((z + reach) / S); j++) { if ((((i + 2 * j) % w.n) + w.n) % w.n !== w.k) continue; const h = keep(`${sp.id}|${i},${j}`, () => { let h = null; for (let c = 0; c < 8 && !h; c++) h = open(sp, size, i, j, S, null, '', num(sp) + c * 37, 0.24); return h; }); if (h) out.push(h); } return out; }
  const S = sp.d < 200 ? 118 : 92, many = sp.d < 200 ? 1 : 2; for (let q = 0; q < many; q++) for (let i = Math.floor((x - reach) / S); i <= Math.floor((x + reach) / S); i++) for (let j = Math.floor((z - reach) / S); j <= Math.floor((z + reach) / S); j++) { const h = keep(`${sp.id}|${i},${j}|${q}`, () => { let h = null; for (let c = 0; c < 6 && !h; c++) h = open(sp, size, i, j, S, null, q ? '|' + q : '', num(sp) + q * 211 + c * 37); return h; }); if (h) out.push(h); } // up to six tries to find a free place in this part of the sea
  return out;
}

// The sea floor at the very bottom has its own animals: only the kinds whose own depth is the bottom itself.
export function floorHomes(sp, x, z, reach, out) {
  if (sp.mv !== 'wall' || sp.hd || sp.d + band(sp) < FLOOR - 60) return out; const n = num(sp), S = 62;
  for (let i = Math.floor((x - reach) / S); i <= Math.floor((x + reach) / S); i++) for (let j = Math.floor((z - reach) / S); j <= Math.floor((z + reach) / S); j++) { const h = keep(`${sp.id}|f${i},${j}`, () => { const X = (i + h3(i, j, n + 9)) * S, Z = (j + h3(i, j, n + 10)) * S, y = bottomY(X, Z); return rock(X, y + 4, Z) < 3 || Math.abs(-y - sp.d) > 60 ? null : { x: X, y, z: Z, key: `${sp.id}|f${i},${j}`, on: 'floor' }; }); if (h) out.push(h); }
  return out;
}
