// The dolphins, shaped after photos and measurements of real ones: about one unit long, nose toward +z.
// The body carries no colours of its own. Every point only knows how high it sits on the body and which part it belongs to, and the graphics card paints the skin from that, sharp at any distance (HIDE below).
import { T, detail, Build, clamp, smooth, tube, xf } from './geo.js';
import { V, profAt, fine, flesh, eyeball, aim, flap } from './fish.js';
import { foil, along, wrap } from './swimmers.js';

const hump = (v, w) => Math.exp(-((v / w) ** 2)), C = new T.Color();
const seat = (sec, z, a, sink = 0) => { const [, w, h, y] = profAt(sec, z), c = Math.cos(a), s = Math.sin(a), l = Math.hypot(c * h, s * w) || 1; return { p: [w * c - (c * h / l) * sink, y + h * s - (s * w / l) * sink, z], n: [c * h / l, s * w / l, 0] }; };
// kind: 1 bottlenose, 2 Atlantic spotted, 3 common. beak: how long the snout is, thick: how stout it is, w and h: the widest and highest point of the body, fin: the height of the fin on its back
export function dolphin({ kind = 1, beak = 0.05, thick = 1, w = 0.2, h = 0.206, fin = 0.095, flip = 0.155, fluke = 0.122, freq = 3.4 }) {
  const W = w / 0.201, H = h / 0.206, L = beak, r = thick, b = new Build(), m = 0.5 - L;
  const sec = [[0.5, 0.006 * r, 0.005 * r, -0.0285], [0.5 - 0.07 * L, 0.0145 * r, 0.0108 * r, -0.0284], [0.5 - 0.35 * L, 0.0205 * r, 0.0148 * r, -0.0278], [0.5 - 0.74 * L, 0.0245 * r, 0.0182 * r, -0.0268], [m, 0.0315, 0.0262, -0.0232], [m - 0.010, 0.0405, 0.0375, -0.0155], [m - 0.027, 0.0525 * W ** 0.5, 0.0525 * H ** 0.5, -0.0078], [m - 0.054, 0.0645 * W ** 0.7, 0.0648 * H ** 0.7, -0.0028], [0.362 - (L - 0.05) * 0.7, 0.0755 * W, 0.0752 * H, 0], [0.312 - (L - 0.05) * 0.3, 0.0868 * W, 0.0862 * H, 0], [0.24, 0.0962 * W, 0.0968 * H, 0], [0.14, 0.1005 * W, 0.103 * H, 0], [0.04, 0.0965 * W, 0.1012 * H, 0.001], [-0.06, 0.083 * W, 0.0905 * H, 0.003], [-0.16, 0.0615 * W, 0.0735 * H, 0.006], [-0.26, 0.0385 * W, 0.0545 * H, 0.009], [-0.34, 0.0222, 0.0392, 0.011], [-0.41, 0.0125, 0.0275, 0.012], [-0.455, 0.0085, 0.0170, 0.012], [-0.482, 0.005, 0.0075, 0.012]];
  const zE = m - 0.078, aE = -0.06, fz = 0.262, fa = -0.62;
  const bump = (z, a) => { const c = Math.cos(a), s = Math.sin(a), a1 = Math.atan2(s, Math.abs(c)), t = Math.acos(clamp(s, -1, 1)); // a1: the angle on one side, t: how far from the ridge of its back
    let d = 0.0019 * hump(z - zE, 0.013) * hump(a1 - aE, 0.17) + 0.0016 * hump(z - zE + 0.004, 0.016) * hump(a1 - aE - 0.26, 0.10); // the eye sits in a low mound with a brow over it
    d += 0.012 * hump(t, 0.095) * smooth(0.10, 0.05, z) * smooth(-0.095, -0.05, z) + 0.006 * hump(t, 0.2) * smooth(-0.12, -0.28, z) * smooth(-0.47, -0.40, z) + 0.004 * hump(Math.PI - t, 0.2) * smooth(-0.16, -0.30, z) * smooth(-0.47, -0.40, z); // the skin runs up into the fin, and the tail has a sharp edge above and below
    d += 0.013 * hump(a1, 0.42) * smooth(-0.405, -0.462, z) + 0.008 * hump(z - fz, 0.032) * hump(a1 - fa, 0.2); // and out into the flukes and the flippers
    return d; };
  const seg = fine(76, 40, 18), rings = fine(190, 84, 32), low = (x, y, z) => { const [, , hh, yy] = profAt(sec, z); return C.setRGB(clamp((y - yy) / (hh + 0.004), -1, 1) * 0.5 + 0.5, 0, hh / 0.12); };
  b.add(flesh(sec, { seg, rings, bump: detail.q === 1 ? bump : null }), low);
  const part = (id, len, axis) => (x, y, z, nx, ny) => C.setRGB(ny * 0.5 + 0.5, id * 0.25, clamp((axis === 'x' ? Math.abs(x) : Math.abs(y)) / len));
  { const y = profAt(sec, 0)[3] + profAt(sec, 0)[2], F = fin; b.add(foil([[0.088, -0.022], [0.052, F * 0.22], [0.012, F * 0.52], [-0.04, F * 0.82], [-0.098, F]], [[-0.076, -0.024], [-0.070, F * 0.16], [-0.071, F * 0.44], [-0.085, F * 0.76], [-0.108, F * 0.985]], { thick: 0.115 }), (x, yy, z, nx, ny) => C.setRGB(0.75, 0.25, clamp((yy - y) / F)), { m: xf({ p: [0, y, 0] }) }); }
  { const y = sec.at(-1)[3], F = fluke; b.pair(foil([[0.070, -0.004], [0.056, F * 0.2], [0.030, F * 0.48], [-0.008, F * 0.78], [-0.052, F]], [[-0.018, -0.004], [-0.043, F * 0.16], [-0.047, F * 0.44], [-0.050, F * 0.74], [-0.064, F * 0.985]], { thick: 0.10 }), part(2, F, 'x'), { m: aim([0, y, -0.448], [1, 0.03, 0], [0, 1, 0]) }); }
  { const F = flip, { p } = seat(sec, fz, fa, 0.006); b.pair(flap(foil([[0.040, -0.022], [0.043, F * 0.22], [0.034, F * 0.5], [0.006, F * 0.8], [-0.046, F]], [[-0.036, -0.022], [-0.034, F * 0.2], [-0.041, F * 0.5], [-0.052, F * 0.78], [-0.062, F * 0.985]], { thick: 0.15 }), 0.4), (x, y, z, nx, ny) => C.setRGB(ny * 0.5 + 0.5, 0.75, clamp(Math.hypot(x - p[0], y - p[1], z - p[2]) / F)), { m: aim(p, [0.66, -0.56, -0.5], [0.5, 1, 0.15]) }); }
  // a small dark eye between two soft lids
  { const er = 0.0068, e = seat(sec, zE, aE, -0.0006); eyeball(b, e.p, [1, 0.0, 0.16], er, { iris: 0x2b2019, open: 0.7, rim: null, dome: 0.62 });
    if (detail.q === 1) for (const up of [1, -1]) b.pair(tube(wrap(sec, (t) => { const q = (t - 0.5) * 2.5; return [zE + 0.0098 * Math.sin(q), aE + up * (0.105 * Math.cos(q) - 0.012)]; }, 12, (z, a) => bump(z, a) - 0.0002), 0.0019, 0.0019, { seg: 7, rings: fine(26, 16, 8), bulge: (t) => 0.0004 + 0.0019 * Math.sin(Math.PI * clamp(t, 0.03, 0.97)) ** 0.6 }), low); }
  return b.done({ mode: 2, amp: 0.05, freq, k: 3, len: 1, skin: 2, hide: { kind, at: new T.Vector4(zE, Math.sin(aE), m, zE + 0.004) } });
}
export const KINDS = {
  bottlenose: () => dolphin({ kind: 1, beak: 0.050, thick: 1.08, w: 0.198, h: 0.208, freq: 3.4 }),
  spotdolphin: () => dolphin({ kind: 2, beak: 0.062, thick: 0.98, w: 0.180, h: 0.190, fin: 0.098, freq: 4 }),
  dolphin: () => dolphin({ kind: 3, beak: 0.068, thick: 0.84, w: 0.166, h: 0.180, fin: 0.100, flip: 0.150, freq: 4 }),
};
