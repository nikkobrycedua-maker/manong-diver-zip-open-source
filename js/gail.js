// Gail's gear, after the design sheet of the game's maker: a closed-circuit rebreather with two silver tanks, a tactical mask with a display in the glass and a camera, black vented fins, a round dive computer and a navigation console.
// Her body, suit, harness, pouches and knife come with her model (models/gail.glb). Everything here uses the same frame as diver.js.
import { T, Form, rbox, col, xf, tube, cyl, lerp, box, noise, TAU } from './geo.js';
import { part, n, worn, RB, ST, WB, GL, maskParts, finParts } from './diver.js';

const H = Math.PI / 2, black = col(0x14161b), web = col(0x1e2127), web2 = col(0x30343d), steel = col(0xb8c0c8), dark = col(0x4a515b), coal = col(0x181b20), frame = col(0x35618f), wine = col(0x6e2130), cyan = 0x7fe3ff, green = 0x8dffb4;
const at = (x, y, z, ...r) => xf({ p: [x, y, z], ...(r.length && { r }) });
// a number of lit bars, like on a small display. It stands on the x and z axes, and one digit is w wide and h high
const BARS = { 0: 'abcdef', 1: 'bc', 2: 'abged', 3: 'abgcd', 4: 'fgbc', 5: 'afgcd', 6: 'afgedc', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg' };
const number = (b, text, x, y, z, w, h, c, m0) => [...text].forEach((d, i) => { const X = x + i * w * 1.45, t = w * 0.24, P = { a: [0, -h / 2, w, t], g: [0, 0, w, t], d: [0, h / 2, w, t], f: [-w / 2, -h / 4, t, h / 2], b: [w / 2, -h / 4, t, h / 2], e: [-w / 2, h / 4, t, h / 2], c: [w / 2, h / 4, t, h / 2] }; for (const k of BARS[d]) { const [px, pz, sx, sz] = P[k], m = at(X + px, y, z + pz); b.add(box(sx, 0.0010, sz), c, { ...GL, m: m0 ? m0.clone().multiply(m) : m, glow: 1.15 }); } });

export function tanks() { // two tanks on a plate, the box of the rebreather between them, and the valves with the bar that joins them
  const R = 0.0720, X = 0.0905, Y = 0.236, C = new Form([[-0.236, 0.015, 0.015], [-0.241, 0.026, 0.026], [-0.252, 0.044, 0.044], [-0.270, 0.058, 0.058], [-0.298, 0.068, 0.068], [-0.335, R, R], [-0.540, R, R], [-0.752, R, R], [-0.780, 0.069, 0.069], [-0.794, 0.056, 0.056], [-0.797, 0.018, 0.018]]);
  return part((b) => {
    for (const q of [-1, 1]) {
      const m = at(q * X, Y, 0); b.add(C.body(n(46), n(50)), worn, { ...ST, m }); b.add(C.patch((s, t) => [lerp(-0.700, -0.7925, t), s * TAU], n(46), 8, 0.0032, 0.06), web2, { ...RB, m }); // the tank and its rubber boot
      for (const z of [-0.372, -0.590]) { b.add(C.patch((s, t) => [lerp(z, z - 0.046, t), s * TAU], n(46), 6, 0.0055, 0.10), web, { ...WB, m }); for (const e of [0.004, 0.0385]) b.add(C.patch((s, t) => [lerp(z - e, z - e - 0.0032, t), s * TAU], n(46), 3, 0.0063, 0.2), web2, { ...WB, m }); b.add(rbox(0.040, 0.011, 0.040, 0.004), black, { ...GL, m: at(q * X, Y + R + 0.0075, z - 0.023) }); b.add(rbox(0.030, 0.006, 0.005, 0.002), steel, { ...ST, m: at(q * X, Y + R + 0.0140, z - 0.034) }); b.add(rbox(0.030, 0.006, 0.005, 0.002), steel, { ...ST, m: at(q * X, Y + R + 0.0140, z - 0.012) }); }
      // the valve: a body, a knob on the outside, and the first stage in front of it with a small gauge
      b.add(cyl(0.0160, 0.0195, 0.036, n(20)), steel, { ...ST, m: at(q * X, Y, -0.222, H, 0, 0) }); b.add(rbox(0.036, 0.034, 0.038, 0.008), steel, { ...ST, m: at(q * X, Y, -0.187) }); b.add(cyl(0.0115, 0.0135, 0.014, n(16)), dark, { ...ST, m: at(q * X, Y, -0.162, H, 0, 0) });
      b.add(cyl(0.0085, 0.0085, 0.030, 14), steel, { ...ST, m: at(q * (X + 0.030), Y, -0.187, 0, 0, H) }); b.add(cyl(0.0185, 0.0170, 0.022, n(22)), black, { ...RB, m: at(q * (X + 0.052), Y, -0.187, 0, 0, -q * H) }); for (let i = 0; i < 8; i++) { const a = (i * TAU) / 8; b.add(rbox(0.020, 0.005, 0.005, 0.0018), web2, { ...RB, m: at(q * (X + 0.052), Y + Math.cos(a) * 0.0180, -0.187 + Math.sin(a) * 0.0180) }); }
      b.add(cyl(0.0175, 0.0175, 0.036, n(22)), steel, { ...ST, m: at(q * X, Y - 0.036, -0.187) }); b.add(cyl(0.0195, 0.0195, 0.012, n(22)), q > 0 ? wine : dark, { ...GL, m: at(q * X, Y - 0.050, -0.187) }); b.add(cyl(0.0155, 0.0155, 0.012, n(22)), dark, { ...ST, m: at(q * X, Y + 0.024, -0.187) }); b.add(cyl(0.0125, 0.0125, 0.0135, n(20)), 0xe9efec, { ...GL, m: at(q * X, Y + 0.0245, -0.187), glow: 0.10 }); b.add(rbox(0.0016, 0.0145, 0.009, 0.0006), wine, { m: at(q * X + 0.002, Y + 0.0245, -0.189, 0, 0.6, 0) });
      // the bags of the breathing loop at her sides, and the black hoses that lead to them
      b.add(rbox(0.046, 0.082, 0.150, 0.016), web, { ...WB, m: at(q * 0.1735, Y - 0.018, -0.672, 0, 0, q * 0.10) }); b.add(rbox(0.050, 0.086, 0.046, 0.012), web2, { ...WB, m: at(q * 0.1735, Y - 0.018, -0.622, 0, 0, q * 0.10) }); b.add(rbox(0.008, 0.030, 0.040, 0.003), dark, { ...GL, m: at(q * 0.2000, Y - 0.014, -0.655) });
      b.add(tube([[q * (X + 0.004), Y - 0.030, -0.176], [q * 0.128, Y - 0.022, -0.150], [q * 0.172, Y - 0.016, -0.200], [q * 0.194, Y - 0.012, -0.330], [q * 0.194, Y - 0.012, -0.480], [q * 0.178, Y - 0.014, -0.600]], 0.0062, 0.0062, { seg: 8, rings: n(50) }), black, RB);
    }
    // the bar that joins the valves, with a knob to close it
    b.add(cyl(0.0088, 0.0088, X * 2 - 0.03, n(16)), steel, { ...ST, m: at(0, Y, -0.187, 0, 0, H) }); b.add(rbox(0.034, 0.026, 0.026, 0.006), steel, { ...ST, m: at(0, Y, -0.187) }); b.add(cyl(0.0070, 0.0070, 0.024, 12), steel, { ...ST, m: at(0, Y + 0.020, -0.187) }); b.add(cyl(0.0165, 0.0150, 0.014, n(22)), black, { ...RB, m: at(0, Y + 0.036, -0.187) }); for (const q of [-1, 1]) b.add(cyl(0.0125, 0.0125, 0.010, 6), dark, { ...ST, m: at(q * 0.055, Y, -0.187, 0, 0, H) });
    // the rebreather: a hard box with a cover plate, a display and a gauge
    b.add(rbox(0.076, 0.118, 0.420, 0.014), web, { ...GL, m: at(0, Y - 0.004, -0.520) }); b.add(rbox(0.060, 0.010, 0.330, 0.006), web2, { ...GL, m: at(0, Y + 0.058, -0.505) }); b.add(rbox(0.050, 0.008, 0.062, 0.004), dark, { ...ST, m: at(0, Y + 0.064, -0.385) }); b.add(rbox(0.038, 0.005, 0.040, 0.002), 0x0c2430, { ...GL, m: at(0, Y + 0.069, -0.385), glow: 0.3 }); number(b, '12', -0.006, Y + 0.0722, -0.392, 0.0065, 0.014, cyan); b.add(box(0.026, 0.001, 0.002), cyan, { ...GL, m: at(0, Y + 0.0722, -0.374), glow: 1 });
    for (let i = 0; i < 6; i++) b.add(rbox(0.044, 0.006, 0.006, 0.0025), black, { ...RB, m: at(0, Y + 0.0645, -0.440 - i * 0.0135) }); for (const [z, r] of [[-0.548, 0.0135], [-0.612, 0.0265]]) { b.add(cyl(r, r, 0.012, n(30)), dark, { ...ST, m: at(0, Y + 0.0665, z) }); b.add(cyl(r * 0.82, r * 0.82, 0.0135, n(28)), z < -0.6 ? 0xe9efec : web2, { ...GL, m: at(0, Y + 0.0668, z), ...(z < -0.6 && { glow: 0.12 }) }); } b.add(rbox(0.0024, 0.0145, 0.018, 0.0008), wine, { m: at(0.004, Y + 0.0672, -0.616, 0, 0.7, 0) }); for (let i = 0; i < 9; i++) { const a = -2.2 + i * 0.55; b.add(box(0.0014, 0.0142, 0.004), black, { m: at(Math.sin(a) * 0.0185, Y + 0.0669, -0.612 - Math.cos(a) * 0.0185, 0, -a, 0) }); }
    for (const [x, z] of [[-0.024, -0.350], [0.024, -0.350], [-0.024, -0.660], [0.024, -0.660]]) b.add(cyl(0.0042, 0.0042, 0.0060, 6), steel, { ...ST, m: at(x, Y + 0.0640, z) }); b.add(rbox(0.030, 0.034, 0.020, 0.006), dark, { ...ST, m: at(0, Y - 0.006, -0.300) }); b.add(rbox(0.070, 0.030, 0.012, 0.004), web2, { ...WB, m: at(0, Y - 0.034, -0.288) }); // a handle on top of it
  });
}

export function mask() { // a dark blue frame, clear glass with a display in it, and a camera under the nose
  return maskParts({ frame, tint: 0x3f6f86, opacity: 0.20, cam: true, over: 0.010, shine: (b, on) => {
    const c = [cyan, green]; for (const [x, y, w, h, k] of [[-0.052, 0.026, 0.018, 0.0012, 0], [-0.052, 0.021, 0.011, 0.0012, 0], [-0.060, -0.010, 0.0012, 0.022, 0], [-0.0575, -0.018, 0.004, 0.0012, 0], [-0.0575, -0.010, 0.0026, 0.0012, 0], [-0.0575, -0.002, 0.004, 0.0012, 0], [0.046, 0.027, 0.020, 0.0012, 1], [0.060, 0.021, 0.0012, 0.010, 1]]) { const p = on(x, y); b.add(box(w, h, 0.0006), c[k], { ...GL, m: at(...p, 0, x * 7.2, 0), glow: 0.9 }); }
    for (const r of [0.0075, 0.0125]) { const p = on(0.046, 0.004); b.add(new T.TorusGeometry(r, 0.0005, 4, 26), cyan, { ...GL, m: at(...p, 0, 0.33, 0), glow: 0.9 }); }
  } });
}
export function fins() { // black vented fins with grey rails, and a steel spring round the heel
  return finParts({ c: col(0x353b45), rail: col(0x0f1115), notch: 2.1, spring: true });
}
export function watch(b) { // the round dive computer on her left wrist
  const z0 = -0.196, m = (y, ...r) => at(0, y, z0, ...r); for (const z of [-0.172, -0.220]) b.add(new T.TorusGeometry(0.0435, 0.0035, 6, n(28)), black, { ...RB, m: xf({ p: [0, 0.003, z], s: [z < -0.2 ? 0.90 : 0.99, z < -0.2 ? 0.90 : 0.95, 3.2] }) });
  b.add(rbox(0.030, 0.012, 0.074, 0.005), black, { ...RB, m: m(0.0445) }); b.add(cyl(0.0305, 0.0320, 0.016, n(40)), dark, { ...ST, m: m(0.0525) }); b.add(new T.TorusGeometry(0.0278, 0.0034, 8, n(40)), web2, { ...GL, m: m(0.0605, H, 0, 0) }); for (let i = 0; i < 20; i++) { const a = (i * TAU) / 20; b.add(rbox(0.0030, 0.0070, 0.0050, 0.001), i % 5 ? steel : black, { ...ST, m: at(Math.sin(a) * 0.0302, 0.0585, z0 + Math.cos(a) * 0.0302, 0, a, 0) }); }
  b.add(cyl(0.0258, 0.0258, 0.003, n(36)), 0x06121a, { ...GL, m: m(0.0606), glow: 0.25 }); number(b, '235', -0.0120, 0.0626, z0 - 0.0095, 0.0058, 0.0100, 0xe8fbff); number(b, '100', -0.0120, 0.0626, z0 + 0.0060, 0.0058, 0.0100, green); b.add(new T.TorusGeometry(0.0056, 0.0008, 5, 20, 4.4), 0xffb84d, { ...GL, m: at(0.0155, 0.0624, z0 - 0.0085, H, 0, 0), glow: 1 }); b.add(new T.TorusGeometry(0.0050, 0.0008, 5, 20, 5.2), cyan, { ...GL, m: at(0.0160, 0.0624, z0 + 0.0065, H, 0, 0.8), glow: 1 }); b.add(box(0.034, 0.001, 0.0010), cyan, { ...GL, m: at(0, 0.0624, z0 - 0.0015), glow: 0.8 }); b.add(box(0.016, 0.001, 0.0022), 0x8fb6c4, { ...GL, m: at(0, 0.0624, z0 + 0.0160), glow: 0.7 }); b.add(box(0.014, 0.001, 0.0018), 0xffb84d, { ...GL, m: at(0, 0.0624, z0 - 0.0185), glow: 0.8 });
  for (const [a, c] of [[1.15, steel], [1.95, wine], [-1.15, steel], [-1.95, steel]]) b.add(cyl(0.0042, 0.0042, 0.007, 14), c, { ...ST, m: at(Math.sin(a) * 0.0335, 0.0535, z0 + Math.cos(a) * 0.0335, 0, a, H) });
}
export function navigator(b) { // the flat navigation console on her right forearm
  const z0 = -0.150; for (const z of [z0 - 0.036, z0 + 0.034]) b.add(new T.TorusGeometry(0.0445, 0.0030, 6, n(28)), web2, { ...WB, m: xf({ p: [0, 0.002, z], s: [z < z0 ? 0.99 : 1.08, z < z0 ? 0.95 : 1.02, 3.0] }) });
  b.add(rbox(0.058, 0.014, 0.100, 0.007), black, { ...RB, m: at(0, 0.0490, z0) }); b.add(rbox(0.052, 0.008, 0.092, 0.0045), dark, { ...ST, m: at(0, 0.0555, z0) }); b.add(rbox(0.044, 0.004, 0.066, 0.002), 0x0b2c3c, { ...GL, m: at(0, 0.0590, z0 - 0.008), glow: 0.42 });
  for (const r of [0.007, 0.0135]) b.add(new T.TorusGeometry(r, 0.0006, 4, 28), cyan, { ...GL, m: at(0, 0.0614, z0 - 0.018, H, 0, 0), glow: 1 }); b.add(box(0.030, 0.0008, 0.0007), cyan, { ...GL, m: at(0, 0.0614, z0 - 0.018), glow: 0.7 }); b.add(box(0.0007, 0.0008, 0.030), cyan, { ...GL, m: at(0, 0.0614, z0 - 0.018), glow: 0.7 }); b.add(cyl(0.0016, 0.0016, 0.0012, 8), 0xffd45a, { ...GL, m: at(0.006, 0.0616, z0 - 0.024), glow: 1.4 });
  for (const [x, z, w] of [[-0.008, 0.007, 0.022], [-0.011, 0.012, 0.016], [-0.006, 0.017, 0.026]]) b.add(box(w, 0.0008, 0.0020), x > -0.007 ? green : 0xbfeaf6, { ...GL, m: at(x, 0.0614, z0 + z), glow: 0.9 }); for (const q of [-1, 0, 1]) b.add(rbox(0.010, 0.005, 0.007, 0.002), q ? web2 : wine, { ...GL, m: at(q * 0.0145, 0.0600, z0 + 0.036) });
}
// where the two hoses of her breathing loop run: from the valves over the shoulders to her mouth. Right first, then left
export const LOOP = [1, -1].map((s) => [['chest', [s * -0.086, 1.470, -0.150]], ['chest', [s * -0.128, 1.520, -0.120]], ['chest', [s * -0.168, 1.505, -0.010]], ['head', [s * -0.132, 1.548, 0.112]], ['head', [s * -0.050, 1.571, 0.172]]]);
// how she stands and moves: her feet closer together, her shoulders lower and her elbows nearer to her body than his, a little more life in her hips, and when she swims she reaches ahead with one arm and then with the other. hair: how light it is
export const style = { hip: 0.078, arm: 0.70, sway: 1.35, elbow: 0.10, drop: 0.055, hand: 0.036, reach: 1, lamp: [0.115, -0.075], hair: [2.15, 1.9, 1.7], smile: 1, iris: '#5a3c1c', skin: 0xb98468 };
export const lie = 0.236, back = 0.073, foot = 0.93, under = -0.029; // where the plate of the tanks lies on her back, how big her fins are, and how far the sole is under her ankle
// the ends of her straps, which hang loose and drift in the water (dive.js)
const D0 = [0.02, 0.021, 0.024], D1 = [0.16, 0.018, 0.034];
export const STRAPS = [
  { b: 'chest', p: [0.092, 1.128, 0.158], d: [0.15, -1, 0.35], L: 0.10, w: 0.018, h: 0.003, c: D0, tip: D1, g: -0.5, wall: [2, 1, 0.13] },
  { b: 'chest', p: [-0.092, 1.128, 0.158], d: [-0.15, -1, 0.35], L: 0.09, w: 0.018, h: 0.003, c: D0, tip: D1, g: -0.5, wall: [2, 1, 0.13] },
  { b: 'hips', p: [0.040, 0.972, 0.150], d: [0.35, -1, 0.5], L: 0.16, w: 0.026, h: 0.0035, c: D0, tip: D0, g: -0.45, wall: [2, 1, 0.12] },
  { b: 'footL', p: [0.176, 0.072, -0.035], d: [0.5, 0.3, -1], L: 0.050, w: 0.015, h: 0.003, c: D0, tip: D0, g: -0.3 },
  { b: 'footR', p: [-0.176, 0.072, -0.035], d: [-0.5, 0.3, -1], L: 0.050, w: 0.015, h: 0.003, c: D0, tip: D0, g: -0.3 },
];
