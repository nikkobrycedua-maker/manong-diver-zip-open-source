// Every animal in the game: where you meet it, what the source says, and a fact.
// d: meeting depth (m). r: reported depth range (m). L: real length (m).
// show: length used on screen when the animal is too small to see at true size.
import { reef } from './reeffish.js';
import { col, smooth, noise } from './geo.js';
import * as C from './creatures.js';
import { MORE } from './data2.js';
import { fit } from './real.js';

const FB = 'FishBase', SL = 'SeaLifeBase';

export const ANIMALS = [
  { id: 'clownfish', name: 'Clown anemonefish', sci: 'Amphiprion ocellaris', d: 7, r: [1, 15], L: 0.11, show: 0.42, mv: 'school', n: 7, sp: 0.5, spread: 1.6, near: true,
    b: reef('clownfish'), rf: { t: 'cloud', S: 30, w: 6, host: ['anemone'], wide: 0.45, high: 0.45, flee: 0.7 },
    fact: 'The father does the egg care: he guards the clutch and fans fresh water over it until it hatches.', src: [FB, 'https://fishbase.se/summary/6509'] },
  { id: 'moonjelly', name: 'Moon jelly', sci: 'Aurelia aurita', d: 11, r: [0, 1250], L: 0.5, show: 0.7, mv: 'drift', n: 9, sp: 0.15, spread: 9,
    b: () => C.jelly({ bell: 0xa9d8f5, inner: 0xe9a3d6, tent: 40, tentL: 0.16, armL: 0.36, r: 0.5, h: 0.24 }),
    fact: 'The four pale horseshoes you can see through its bell are its reproductive organs.', src: [SL, 'https://www.sealifebase.se/summary/44404'] },
  { id: 'greenturtle', name: 'Green sea turtle', sci: 'Chelonia mydas', d: 16, r: [0, 40], L: 1.1, show: 1.7, mv: 'pass', sp: 0.9,
    b: () => C.turtle({}),
    fact: 'Tagged turtles crossing open sea mostly swam near the surface, with deeper dives of about 10 to 20 m.', src: ['Lund University', 'https://lup.lub.lu.se/search/files/2967859/624186.pdf'] },
  { id: 'hammerhead', name: 'Scalloped hammerhead', sci: 'Sphyrna lewini', d: 24, r: [0, 1043], L: 3.2, mv: 'pass', n: 3, sp: 1.6, R: 11,
    b: () => C.shark({ hammer: 0.15, top: 0x75746a, belly: 0xeef1ee, d1: 0.15, tailUp: 0.22, snout: 0.8 }),
    fact: 'Young ones gather in large schools. Adults may travel alone, in pairs or in schools of their own.', src: [FB, 'https://fishbase.se/summary/912'] },
  { id: 'trevally', name: 'Bigeye trevally', sci: 'Caranx sexfasciatus', d: 36, r: [0, 146], L: 0.6, show: 0.8, mv: 'school', n: 90, sp: 1.3, spread: 7,
    b: () => C.fish({ h: 0.33, w: 0.13, top: 0x3f6470, side: 0xa9c0c8, belly: 0xf2f6f6, finC: 0x55686c, tail: 'lunate', tailS: 0.17, eyeR: 0.03, scutes: 1, dorsal: [[0.2, 0.06, 0.05], [0.05, -0.31, 0.13]], anal: [[0.0, -0.31, 0.12]], paint: (c, x, y, z, ny) => (Math.hypot((z - 0.245) / 0.014, (y - 0.035) / 0.016) < 1 ? c.set(0x0c1216) : c) }),
    fact: 'By day they circle in slow, tight schools. At night the school breaks up and each fish hunts alone.', src: [FB, 'https://www.fishbase.se/summary/1917'] },
  { id: 'whaleshark', name: 'Whale shark', sci: 'Rhincodon typus', d: 52, r: [0, 1928], L: 10, mv: 'pass', sp: 1.4, R: 9.5,
    b: () => C.shark({ blunt: 1, res: 3.4, h: 0.19, w: 0.22, top: 0x263c4a, belly: 0xe9eff0, d1: 0.1, d1z: -0.08, tailUp: 0.19, tailDn: 0.13, pect: 0.19, eyeR: 0.008, freq: 1.2, amp: 0.07,
      paint: (c, x, y, z, ny) => { if (ny < -0.2 || z > 0.482) return c; const head = z > 0.3, u = z * (head ? 46 : 27), v = Math.atan2(Math.abs(x), y + 0.02) * (head ? 9 : 5), a = u - Math.round(u), e = v - Math.round(v); const r = Math.hypot(a, e) / (head ? 0.19 : 0.15 + 0.07 * noise(Math.round(u) * 1.7, Math.round(v) * 2.3)); if (r < 1.25) return c.lerp(col(0xdfe9e6), 0.75 * smooth(1.25, 0.75, r)); return !head && Math.abs(a) > 0.44 && ny > 0 ? c.lerp(col(0xdfe9e6), 0.14) : c; } }),
    fact: 'The biggest fish in the sea eats some of the smallest food, straining plankton through its gills.', src: [FB, 'https://fishbase.se/summary/2081'] },
  { id: 'yellowfin', name: 'Yellowfin tuna', sci: 'Thunnus albacares', d: 74, r: [1, 1602], L: 1.8, mv: 'school', n: 14, sp: 4.2, spread: 9,
    b: () => C.fish({ prof: 'torpedo', h: 0.27, w: 0.19, top: 0x10283f, side: 0xa9bcc4, belly: 0xf4f7f6, finC: 0xc9a626, finlets: 0xe0b820, tail: 'lunate', tailS: 0.16, dorsal: [[0.2, 0.05, 0.07], [0.01, -0.09, 0.2]], anal: [[-0.05, -0.15, 0.2]], pect: 0.17, paint: (c, x, y, z, ny) => { const v = y / 0.1; return z < 0.3 && z > -0.36 ? c.lerp(col(0xd0b040), 0.7 * Math.exp(-(((v - 0.42 + z * 0.5) / 0.16) ** 2))).lerp(col(0x8fa2ac), 0.4 * smooth(0.55, 0.8, Math.sin(z * 95 + v * 5)) * smooth(0.1, -0.5, ny)) : c; }, eyeR: 0.02, amp: 0.06, freq: 9 }),
    fact: 'They school by size rather than by species, sometimes swimming alongside dolphins or porpoises.', src: [FB, 'https://fishbase.org/summary/143'] },
  { id: 'manta', name: 'Reef manta ray', sci: 'Mobula alfredi', d: 102, r: [0, 672], L: 2.6, mv: 'pass', n: 2, sp: 1.3, R: 8, tilt: 0.75,
    b: () => C.ray({ span: 1.75, horns: 1, tail: 0.5, top: 0x16222c, belly: 0xeef3f4, paint: (c, x, y, z, ny) => (ny > 0 ? c.lerp(col(0xdfe8ea), 0.8 * smooth(1.15, 0.7, Math.hypot((Math.abs(x) - 0.24) / 0.13, (z - 0.13 + (Math.abs(x) - 0.24) * 0.45) / 0.055))) : c) }),
    fact: 'One tagged manta off New Caledonia went down to 672 m, more than 200 m past the old record for its kind.', src: ['PLoS ONE study', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC7080230'] },
  { id: 'thresher', name: 'Pelagic thresher shark', sci: 'Alopias pelagicus', d: 124, r: [0, 250], L: 3, mv: 'pass', sp: 1.8, R: 8,
    b: () => C.shark({ top: 0x3c4f78, side: 0x8195ab, belly: 0xf1f3f1, tailUp: 0.42, tailLen: 0.5, tailDn: 0.06, d1: 0.1, pect: 0.24, eyeR: 0.02, snout: 0.85, freq: 2, amp: 0.11 }),
    fact: 'At Monad Shoal near Malapascua, Cebu, these sharks visit reef stations where small fish pick off their parasites.', src: ['Frontiers in Marine Science', 'https://www.frontiersin.org/journals/marine-science/articles/10.3389/fmars.2023.1128473/full'] },
  { id: 'mola', name: 'Ocean sunfish', sci: 'Mola mola', d: 152, r: [0, 200], L: 2.4, mv: 'pass', sp: 0.7, R: 7,
    b: () => C.mola(),
    fact: 'It hunts jelly-like siphonophores in the cold at 100 to 200 m, then comes up to warm itself again.', src: ['Dryad dataset', 'https://datadryad.org/dataset/doi:10.5061/dryad.84393'] },
  { id: 'nautilus', name: 'Nautilus', sci: 'Nautilus', d: 188, r: [130, 700], L: 0.2, show: 0.7, mv: 'drift', n: 4, sp: 0.2, spread: 4,
    b: () => C.nautilus(),
    fact: 'All night long it travels up and down between about 130 and 700 m. By day some rest at 160 to 225 m.', src: ['PLoS ONE study', 'https://doaj.org/article/803fef77bce447da8dd2bdce61800b06'] },
];
ANIMALS.push(...MORE); ANIMALS.forEach(fit);
ANIMALS.sort((a, b) => a.d - b.d);

export const ZONES = [
  { d: 0, name: 'Sunlight zone', note: 'Enough light for plants to grow' },
  { d: 200, name: 'Twilight zone', note: 'The last blue light fades out' },
  { d: 1000, name: 'Midnight zone', note: 'No sunlight reaches here' },
  { d: 4000, name: 'Abyss', note: 'Near freezing, and completely dark' },
  { d: 6000, name: 'Hadal zone', note: 'Only the deep trenches go this far' },
];
export const zoneAt = (d) => ZONES.reduce((a, z) => (d >= z.d ? z : a), ZONES[0]);
