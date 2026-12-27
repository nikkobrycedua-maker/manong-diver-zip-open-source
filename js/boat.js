// The boat: a bangka, the outrigger boat used all over the Philippines.
import { T, Build, col, lerp, smooth, xf, loft, fin, tube, ball, box, cyl, noise, TAU, clamp } from './geo.js';

export const DECK = 1.12;   // deck height above the water
export const AREA = { x0: -5.6, x1: 5.2, z0: -1.25, z1: 1.25 };
export const GATE = { x: 1.6, z: -1.25 }; // opening in the rail where you jump in

function sign(text, w = 1024, h = 200) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
  g.clearRect(0, 0, w, h); g.font = `400 ${h * 0.72}px Bungee, Impact, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  g.lineWidth = h * 0.16; g.strokeStyle = '#b3231d'; g.strokeText(text, w / 2 + 5, h / 2 + 8); g.fillStyle = '#ffd43a'; g.fillText(text, w / 2, h / 2 + 4);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t;
}

export function boat() {
  const G = new T.Group(), b = new Build();
  const white = col(0xf4f1e6), teal = col(0x12868f), red = col(0xc9342b), wood = col(0xa8794a), dark = col(0x6f4c2c), bam = col(0xd9bd76), yellow = col(0xf6c62f);
  const hull = [[10.4, 0.02, 0.1, 1.95], [9.6, 0.14, 0.4, 1.35], [8.2, 0.4, 0.75, 0.72], [5.5, 0.72, 0.92, 0.32], [0, 0.85, 0.95, 0.22], [-5, 0.8, 0.92, 0.26], [-8, 0.5, 0.75, 0.62], [-9.4, 0.1, 0.35, 1.25]];
  { const g = loft(hull, { seg: 56, rings: 70, pow: 0.8 }), P = g.attributes.position; // paint in bands that follow the curve of the hull
    const band = (i) => { const s = i % 56, a = Math.sin((s / 56) * TAU); return a > 0.5 ? white : a > 0.32 ? yellow : a > -0.32 ? teal : red; }; let i = 0; b.add(g, () => (i < 71 * 56 ? band(i++) : white), { m: xf({ r: [0, Math.PI / 2, 0] }) }); }
  // deck planks
  for (let i = 0; i < 11; i++) { const z = -1.45 + i * 0.29, c = wood.clone().multiplyScalar(0.86 + 0.28 * noise(i * 3.3, 2)); b.add(box(11.6, 0.07, 0.275), (x, y) => c.clone().multiplyScalar(0.93 + 0.14 * noise(x * 1.4, z * 9)), { m: xf({ p: [-0.2, DECK - 0.035, z] }) }); }
  for (const x of [-5.9, -3, 0, 3, 5.5]) b.add(box(0.12, 0.1, 3.2), dark, { m: xf({ p: [x, DECK - 0.12, 0] }) });
  // outriggers
  const bamboo = (pts, r) => b.add(tube(pts, r, r * 0.9, { seg: 8, rings: 40 }), (x, y, z) => bam.clone().multiplyScalar(0.8 + 0.25 * smooth(0.02, 0.1, Math.abs(Math.sin((Math.abs(x) + Math.abs(z)) * 2.2)))));
  for (const s of [-1, 1]) { bamboo([[-7.4, 0.3, s * 5.4], [-4, 0.06, s * 5.5], [3, 0.06, s * 5.5], [7.6, 0.55, s * 5.3]], 0.13); bamboo([[-6.4, 0.32, s * 5.2], [0, 0.26, s * 5.28], [6.2, 0.4, s * 5.1]], 0.08); for (const x of [-4.8, 0, 4.4]) { bamboo([[x, 0.93, 0], [x, 1.0, s * 2], [x, 0.86, s * 4], [x, 0.2, s * 5.5]], 0.075); b.add(cyl(0.11, 0.11, 0.22, 8), yellow, { m: xf({ p: [x, 0.22, s * 5.45], r: [Math.PI / 2, 0, 0] }) }); } }
  // rail with a gap where you jump in
  const rail = (x0, x1, z) => { for (let x = x0; x <= x1 + 0.01; x += (x1 - x0) / Math.max(1, Math.round((x1 - x0) / 1.4))) b.add(cyl(0.028, 0.028, 0.78, 7), white, { m: xf({ p: [x, DECK + 0.39, z] }) }); for (const y of [0.42, 0.78]) b.add(cyl(0.026, 0.026, x1 - x0, 7), y > 0.5 ? yellow : white, { m: xf({ p: [(x0 + x1) / 2, DECK + y, z], r: [0, 0, Math.PI / 2] }) }); };
  rail(-5.9, GATE.x - 0.65, -1.56); rail(GATE.x + 0.65, 5.4, -1.56); rail(-5.9, 5.4, 1.56);
  for (const s of [-0.65, 0.65]) b.add(cyl(0.035, 0.035, 1.05, 8), red, { m: xf({ p: [GATE.x + s, DECK + 0.5, -1.56] }) });
  for (let i = 0; i < 4; i++) b.add(cyl(0.022, 0.022, 0.6, 6), white, { m: xf({ p: [GATE.x, DECK - 0.25 - i * 0.32, -1.7], r: [0, 0, Math.PI / 2] }) });
  for (const s of [-0.3, 0.3]) b.add(cyl(0.024, 0.024, 1.5, 6), white, { m: xf({ p: [GATE.x + s, DECK - 0.6, -1.7] }) });
  // canopy over the stern half
  for (const x of [-5.6, -2.6, 0.2]) for (const z of [-1.45, 1.45]) b.add(cyl(0.04, 0.04, 2.35, 7), bam, { m: xf({ p: [x, DECK + 1.17, z] }) });
  { const g = new T.PlaneGeometry(6.6, 3.7, 26, 14).rotateX(-Math.PI / 2), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const z = P.getZ(i), x = P.getX(i); P.setY(i, 0.34 * (1 - (z / 1.85) ** 2) + 0.03 * Math.sin(x * 2.8)); } g.computeVertexNormals(); b.add(g, (x, y, z) => (Math.floor((x + 40) * 1.55) % 2 ? col(0x1b7fae) : col(0xf6f3e8)), { m: xf({ p: [-2.7, DECK + 2.32, 0] }) }); }
  // bunting and flag
  { const cs = [red, yellow, teal, white, col(0x2f62b8)]; let k = 0; for (let x = 0.4; x < 9; x += 0.42) { const y = DECK + 2.3 - 0.13 * (x - 0.2) - 0.32 * Math.sin(((x - 0.2) / 9) * Math.PI) + 0.3 * smooth(6, 9, x); { const z = 0; b.add(fin([[0.15, 0], [-0.15, 0], [0, -0.28]]), cs[k++ % 5], { m: xf({ p: [x, y, z], r: [0, Math.PI / 2, 0] }) }); } }
    const rope = []; for (let x = 0.2; x < 9.3; x += 0.6) rope.push([x, DECK + 2.3 - 0.13 * (x - 0.2) - 0.32 * Math.sin(((x - 0.2) / 9) * Math.PI) + 0.3 * smooth(6, 9, x), 0]); b.add(tube(rope, 0.012, 0.012, { seg: 5, rings: 40 }), white); b.add(cyl(0.03, 0.04, 1.5, 7), bam, { m: xf({ p: [9.2, 1.95, 0] }) }); }
  // bench, crates, tanks
  b.add(box(3.0, 0.07, 0.62), wood, { m: xf({ p: [-0.9, DECK + 0.5, 1.12] }) }); for (const x of [-2.2, 0.4]) b.add(box(0.1, 0.48, 0.5), dark, { m: xf({ p: [x, DECK + 0.24, 1.12] }) });
  for (let i = 0; i < 4; i++) tank(b, -4.2 + i * 0.32, DECK, 1.25, [yellow, col(0xd9dee0), yellow, col(0x3a86c8)][i]);
  b.add(box(1.9, 0.08, 0.1), dark, { m: xf({ p: [-3.7, DECK + 0.45, 1.02] }) });
  b.add(box(0.7, 0.45, 0.5), col(0x2d74b0), { m: xf({ p: [3.4, DECK + 0.23, 1.15] }) }); b.add(box(0.74, 0.09, 0.54), white, { m: xf({ p: [3.4, DECK + 0.49, 1.15] }) });
  b.add(box(1.1, 0.7, 0.9), col(0x3f6a52), { m: xf({ p: [-5.2, DECK + 0.35, -0.7] }) }); b.add(cyl(0.05, 0.05, 1.1, 8), col(0x555555), { m: xf({ p: [-5.4, DECK + 1.2, -0.7] }) });
  for (let i = 0; i < 5; i++) b.add(new T.TorusGeometry(0.24 - i * 0.03, 0.028, 6, 22), col(0xe9e2c8), { m: xf({ p: [4.7, DECK + 0.03 + i * 0.045, -0.9], r: [Math.PI / 2, 0, 0] }) });
  b.add(new T.TorusGeometry(0.33, 0.085, 10, 26), (x, y) => (Math.floor((Math.atan2(y - DECK - 0.72, x - 2.95) + 4) * 1.27) % 2 ? red : white), { m: xf({ p: [2.95, DECK + 0.72, 1.5] }) });
  G.add(b.done({}));
  const mats = []; G.userData.sign = () => { const m = sign('MANONG'); for (const q of mats) { q.map = m; q.needsUpdate = true; } };
  const s = sign('MANONG'); for (const z of [-1, 1]) { const q = new T.Mesh(new T.PlaneGeometry(2.7, 0.53), new T.MeshBasicMaterial({ map: s, transparent: true, side: T.FrontSide, fog: true })); mats.push(q.material); q.position.set(6.55, 1.06, z * 0.74); q.rotation.set(z * 0.05, z > 0 ? 0.1 : Math.PI - 0.1, 0); G.add(q); }
  G.traverse((o) => { o.frustumCulled = false; }); return G;
}
export function tank(b, x, y, z, c, s = 1) {
  const steel = col(0x9aa4a8); b.add(cyl(0.1 * s, 0.1 * s, 0.56 * s, 16), c, { m: xf({ p: [x, y + 0.3 * s, z] }) }); b.add(ball(0.1 * s, 16, 8), c, { m: xf({ p: [x, y + 0.58 * s, z], s: [1, 0.75, 1] }) }); b.add(cyl(0.105 * s, 0.105 * s, 0.07 * s, 16), col(0x1d2226), { m: xf({ p: [x, y + 0.035 * s, z] }) });
  b.add(cyl(0.028 * s, 0.028 * s, 0.1 * s, 8), steel, { m: xf({ p: [x, y + 0.69 * s, z] }) }); b.add(cyl(0.03 * s, 0.03 * s, 0.1 * s, 8), col(0x1d2226), { m: xf({ p: [x + 0.06 * s, y + 0.7 * s, z], r: [0, 0, Math.PI / 2] }) });
}

/* ---------- pieces of gear you pick up on deck ---------- */
export const GEAR = {
  lamp() { const b = new Build(), k = col(0x1d2327); b.add(cyl(0.035, 0.035, 0.2, 14), k, { m: xf({ r: [Math.PI / 2, 0, 0] }) }); b.add(cyl(0.062, 0.04, 0.08, 16), 0xf08a1f, { m: xf({ p: [0, 0, 0.13], r: [Math.PI / 2, 0, 0] }) }); b.add(cyl(0.052, 0.052, 0.01, 16), 0xf4fbff, { m: xf({ p: [0, 0, 0.172], r: [Math.PI / 2, 0, 0] }), glow: 0.6 }); b.add(tube([[0, 0.03, -0.07], [0, 0.085, -0.04], [0, 0.085, 0.05], [0, 0.03, 0.08]], 0.012, 0.012, { seg: 6 }), 0xf08a1f); return b.done(); },
  dome() { const b = new Build(), st = col(0xb9c4c8); b.add(ball(0.17, 26, 16), 0x9fdcec, { m: xf({ p: [0, 0.03, 0] }), glow: 0.15 }); b.add(new T.TorusGeometry(0.17, 0.026, 10, 34), st, { m: xf({ p: [0, -0.04, 0], r: [Math.PI / 2, 0, 0] }) }); b.add(new T.SphereGeometry(0.178, 26, 12, Math.PI, Math.PI, 0, Math.PI * 0.62), 0xf2a51f, { m: xf({ p: [0, 0.03, 0] }) }); for (let i = 0; i < 8; i++) b.add(ball(0.011, 7, 5), 0x2a3238, { m: xf({ p: [Math.cos(i * 0.785) * 0.187, -0.03, Math.sin(i * 0.785) * 0.187] }) }); return b.done(); },
  claws() { const b = new Build(), st = col(0xb9c4c8), k = col(0x2a3238); for (const s of [-1, 1]) { b.add(cyl(0.05, 0.062, 0.1, 18), 0xf2a51f, { m: xf({ p: [s * 0.13, 0, -0.06], r: [Math.PI / 2, 0, 0] }) }); b.add(ball(0.045, 12, 8), k, { m: xf({ p: [s * 0.13, 0, 0] }) }); for (const q of [-1, 1]) b.add(tube([[s * 0.13 + q * 0.015, 0, 0.02], [s * 0.13 + q * 0.055, 0, 0.09], [s * 0.13 + q * 0.012, 0, 0.18]], 0.014, 0.009, { seg: 8 }), st); } return b.done(); },
  air() { const b = new Build(); b.add(box(0.38, 0.5, 0.2), 0xfff3d8, { m: xf({ p: [0, 0.27, 0] }) }); b.add(box(0.4, 0.06, 0.22), 0xf2a51f, { m: xf({ p: [0, 0.4, 0] }) }); for (const s of [-1, 1]) b.add(cyl(0.055, 0.055, 0.4, 16), 0x3a86c8, { m: xf({ p: [s * 0.09, 0.27, -0.13] }) }); b.add(cyl(0.05, 0.05, 0.02, 20), 0x2a3238, { m: xf({ p: [0, 0.24, 0.105], r: [Math.PI / 2, 0, 0] }) }); b.add(cyl(0.04, 0.04, 0.01, 20), 0x7ff0e0, { m: xf({ p: [0, 0.24, 0.115], r: [Math.PI / 2, 0, 0] }), glow: 0.5 }); return b.done(); },
  thrusters() { const b = new Build(), k = col(0x2a3238); for (const s of [-1, 1]) { b.add(new T.TorusGeometry(0.085, 0.02, 10, 28), 0xf2a51f, { m: xf({ p: [s * 0.13, 0.02, 0] }) }); b.add(ball(0.026, 10, 8), k, { m: xf({ p: [s * 0.13, 0.02, 0] }) }); for (let i = 0; i < 4; i++) b.add(box(0.03, 0.065, 0.008), 0xb9c4c8, { m: xf({ p: [s * 0.13, 0.02, 0], r: [0, 0, i * 1.571] }).multiply(xf({ p: [0, 0.045, 0], r: [0, 0.6, 0] })) }); } b.add(box(0.1, 0.03, 0.03), k, { m: xf({ p: [0, 0.02, 0] }) }); return b.done(); },
  battery() { const b = new Build(); b.add(box(0.5, 0.34, 0.3), 0x12868f, { m: xf({ p: [0, 0.18, 0] }) }); b.add(box(0.52, 0.05, 0.32), 0x1d272c, { m: xf({ p: [0, 0.36, 0] }) }); b.add(box(0.05, 0.16, 0.01), 0xffd43a, { m: xf({ p: [0.02, 0.2, 0.153], r: [0, 0, -0.45] }), glow: 0.3 }); b.add(box(0.05, 0.16, 0.01), 0xffd43a, { m: xf({ p: [-0.03, 0.13, 0.153], r: [0, 0, -0.45] }), glow: 0.3 }); for (const s of [-1, 1]) b.add(cyl(0.03, 0.03, 0.06, 12), s > 0 ? 0xc9342b : 0x111111, { m: xf({ p: [s * 0.15, 0.41, 0] }) }); b.add(tube([[-0.24, 0.36, 0], [-0.2, 0.5, 0], [0.2, 0.5, 0], [0.24, 0.36, 0]], 0.013, 0.013, { seg: 7 }), 0x1d272c); return b.done(); },
  sonar() { const b = new Build(); b.add(box(0.36, 0.26, 0.16), 0xf6c62f, { m: xf({ p: [0, 0.03, 0] }) }); b.add(box(0.28, 0.18, 0.01), 0x07171d, { m: xf({ p: [0, 0.04, 0.083] }) }); for (let i = 1; i < 4; i++) b.add(new T.TorusGeometry(0.026 * i, 0.0025, 5, 30), 0x3affa0, { m: xf({ p: [0, 0.04, 0.09] }), glow: 1 }); b.add(box(0.075, 0.003, 0.003), 0x3affa0, { m: xf({ p: [0.032, 0.055, 0.092], r: [0, 0, 0.5] }), glow: 1.4 }); b.add(ball(0.007, 7, 5), 0xff5a3a, { m: xf({ p: [-0.04, 0.07, 0.092] }), glow: 1.6 }); return b.done(); },
  seal() { const b = new Build(); b.add(new T.TorusGeometry(0.2, 0.026, 12, 44), 0x1d272c, { m: xf({ p: [0, 0.02, 0], r: [Math.PI / 2, 0, 0] }) }); b.add(new T.TorusGeometry(0.2, 0.008, 8, 44), 0xc9342b, { m: xf({ p: [0, 0.045, 0], r: [Math.PI / 2, 0, 0] }) }); return b.done(); },
  flood() { const b = new Build(), k = col(0x1d272c); b.add(box(0.42, 0.05, 0.05), 0xf6c62f, { m: xf({ p: [0, -0.02, -0.03] }) }); for (const s of [-1, 0, 1]) { b.add(cyl(0.062, 0.045, 0.1, 18), k, { m: xf({ p: [s * 0.14, 0.03, 0.02], r: [Math.PI / 2, 0, 0] }) }); b.add(cyl(0.053, 0.053, 0.01, 18), 0xf4fbff, { m: xf({ p: [s * 0.14, 0.03, 0.074], r: [Math.PI / 2, 0, 0] }), glow: 0.9 }); } return b.done(); },
};
