// Moves that were drawn picture by picture: the big step into the water, walking in fins with and without the light, and swimming with the light.
// A picture is a set of angles, in degrees. Seen from the side, he looks to the right: 0 hangs straight down, above 0 is in front of him, below 0 is behind him.
// th: thigh, sh: shin. ft: how far the toes point down (below 0: up). hip, ch: how far his hips and his chest lean forward.
import { STEP } from './steps.js';
const D = Math.PI / 180, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ease = (t) => { t = clamp(t); return t * t * (3 - 2 * t); }, lerp = (a, b, k) => a + (b - a) * k;

// A smooth line through the pictures. K: [when, numbers...]. loop: how long one round is, if it goes round and round
export function line(K, loop = 0) {
  const n = K.length, at = (i) => (loop ? [K[((i % n) + n) % n], Math.floor(i / n) * loop] : [K[clamp(i, 0, n - 1)], 0]), m = K[0].length - 1;
  const tan = (i, k) => { const [a, da] = at(i - 1), [b, db] = at(i), [c, dc] = at(i + 1), h0 = b[0] + db - a[0] - da, h1 = c[0] + dc - b[0] - db; if (h0 <= 0 || h1 <= 0) return 0; const s0 = (b[k] - a[k]) / h0, s1 = (c[k] - b[k]) / h1; return s0 * s1 <= 0 ? 0 : (s0 * h1 + s1 * h0) / (h0 + h1); };
  return (u, o = []) => {
    if (loop) u = ((u % loop) + loop) % loop; else u = clamp(u, K[0][0], K[n - 1][0]); let i = loop ? -1 : 0; while (i < n - 1 - (loop ? 0 : 1) && u >= at(i + 1)[0][0] + at(i + 1)[1]) i++;
    const [a, da] = at(i), [b, db] = at(i + 1), h = b[0] + db - a[0] - da || 1, t = (u - a[0] - da) / h, t2 = t * t, t3 = t2 * t;
    for (let k = 1; k <= m; k++) o[k - 1] = (2 * t3 - 3 * t2 + 1) * a[k] + (t3 - 2 * t2 + t) * h * tan(i, k) + (3 * t2 - 2 * t3) * b[k] + (t3 - t2) * h * tan(i + 1, k); return o;
  };
}

/* ---------- walking with his fins on ---------- */
// One leg, from its heel on the ground (0) to the next time (1). The other leg is half a round behind.
// Two ways to walk. FREE: long and easy steps with a nearly straight leg, his arms swing. LIT: with the light in his hand, shorter and more careful, with soft knees.
const FREE = [[
  [0, 33, 8, -14], //      the heel comes down far in front of him, the tip of the fin still up
  [0.06, 29, 4, -3], //    the foot goes flat
  [0.14, 24, -4, 0], [0.24, 13, -7, 0], [0.34, 2, -9, 0], // his weight goes over it
  [0.42, -8, -17, 8], [0.50, -14, -36, 27], // behind him the heel comes up, and the blade stays flat on the ground
  [0.57, -18, -46, 46],
  [0.64, -15, -56, 60], // he pushes off with his toes
  [0.71, -4, -68, 74], //  the foot is up behind him and the fin hangs down
  [0.78, 11, -62, 66],
  [0.86, 27, -36, 36], //  the knee comes forward
  [0.93, 35, -7, 6], [0.98, 35, 7, -12]], [ // for each step: how high his hips are, how far his hips and his chest lean forward
  [0, -0.056, 4, 6], [0.07, -0.050, 4.5, 6.5], [0.16, -0.030, 4, 6], [0.28, -0.008, 3, 4.5], [0.40, -0.022, 3, 5]], { stride: 1.44, v: 1.5, off: 0.63, arm: [-8, 19, 14, 15], turn: 1 }];
const LIT = [[
  [0, 22, 8, -14], [0.06, 21, 3, -3], [0.14, 21, -8, 0], [0.24, 15, -13, 0], [0.34, 4, -14, 1],
  [0.42, -5, -20, 9], [0.50, -11, -32, 25], [0.57, -14, -43, 42],
  [0.64, -9, -53, 55], [0.71, 2, -57, 60], [0.78, 13, -50, 50],
  [0.86, 21, -28, 23], [0.93, 23, -7, 3], [0.98, 23, 6, -12]], [
  [0, -0.038, 4, 7], [0.07, -0.044, 4.5, 7.5], [0.16, -0.036, 4, 7], [0.28, -0.024, 3, 6], [0.40, -0.028, 3.5, 6.5]], { stride: 1.16, v: 1.5, off: 0.65, arm: [-9, 12, 16, 10], turn: 0.7 }];
// The same kind of table as STEP in steps.js, made from those angles. arm: how the upper arm and the forearm hang, and how far each swings
const steps = ([K, B, { stride, v, off, arm, turn }]) => {
  const leg = line(K, 1), body = line(B, 0.5), n = 40, Z = { n, off, stride, front: 0, v, leg: STEP.leg, wide: 0.155, out: { L: 0.40, R: 0.16 } }, L1 = 0.4334 * (STEP.leg / 0.8715), L2 = 0.438 * (STEP.leg / 0.8715), r3 = (a) => a.map((x) => +x.toFixed(4)), quat = (x, y, z) => { const c = Math.cos, s = Math.sin; x *= D / 2; y *= D / 2; z *= D / 2; return r3([s(x) * c(y) * c(z) + c(x) * s(y) * s(z), c(x) * s(y) * c(z) - s(x) * c(y) * s(z), c(x) * c(y) * s(z) - s(x) * s(y) * c(z), c(x) * c(y) * c(z) + s(x) * s(y) * s(z)]); }, dir = (a, x) => r3([x, -Math.cos(a * D), Math.sin(a * D)]);
  for (const k of ['hips', 'hipsQ', 'spine1Q', 'spine2Q', 'chestQ', 'neckQ', 'headQ', 'foot', 'pitch', 'toe', 'up', 'low', 'hand', 'palm']) Z[k] = [];
  for (let i = 0; i < n; i++) {
    const u = i / n, c = Math.cos(u * 2 * Math.PI), side = Math.sin((u - 0.02) * 2 * Math.PI), [th, sh, ft] = leg(u), [y, hp, cp] = body(u);
    Z.hips.push(r3([0.024 * side, y, 0.012 + 0.012 * Math.cos((u - 0.12) * 4 * Math.PI)])); Z.foot.push(r3([0.092, 0.9376 * (STEP.leg / 0.8715) + y - L1 * Math.cos(th * D) - L2 * Math.cos(sh * D) - 0.072, -0.004 + L1 * Math.sin(th * D) + L2 * Math.sin(sh * D)])); Z.pitch.push(+(ft * D).toFixed(4)); Z.toe.push(0);
    const hy = -5 * turn * c, cy = 6 * turn * c, hz = -2.2 * side, cz = 1.2 * side; for (const [k, w] of [['hipsQ', 0], ['spine1Q', 0.3], ['spine2Q', 0.68], ['chestQ', 1]]) Z[k].push(quat(hp + (cp - hp) * w, hy + (cy - hy) * w, hz + (cz - hz) * w)); Z.neckQ.push(quat(cp * 0.5, cy * 0.4, 0)); Z.headQ.push(quat(1, 0, 0));
    const a = arm[0] - arm[1] * c, b = arm[2] - arm[3] * Math.cos((u - 0.05) * 2 * Math.PI); Z.up.push(dir(a, 0.22)); Z.low.push(dir(b, 0.10)); Z.hand.push(dir(b + 6, 0.02)); Z.palm.push([-0.97, 0, -0.25]); } // the arm on the same side goes back when the leg goes forward, and the forearm follows a little later
  Z.front = Z.foot[0][2] + 0.191 - 0.050 * Math.cos(Z.pitch[0]) - 0.072 * Math.sin(Z.pitch[0]); return Z; // where the joint of his toes comes to lie when the heel is down. wide, out: how he stands, his feet apart and the left one turned out
};
export const FINS = steps(FREE), LAMP = steps(LIT);

/* ---------- swimming ---------- */
// The smoothest curve that goes round and round through all pictures: a sum of slow and fast waves. There is a real pose for every moment, not only for the pictures.
// K: one row of numbers for each picture, all the same time apart. calm: how much is left of the fastest waves, which are mostly unsteadiness of the hand that drew.
export function wave(K, calm = [1, 1, 1, 1, 0.96, 0.9, 0.8]) {
  const n = K.length, m = K[0].length, H = n >> 1, A = [], B = []; for (let h = 0; h <= H; h++) { const k = (h && h * 2 < n ? 2 : 1) / n * (n > 6 ? calm[h] ?? 0.8 : 1); A.push(K[0].map((_, j) => k * K.reduce((s, r, i) => s + r[j] * Math.cos((2 * Math.PI * h * i) / n), 0))); B.push(K[0].map((_, j) => k * K.reduce((s, r, i) => s + r[j] * Math.sin((2 * Math.PI * h * i) / n), 0))); }
  return (u, o = []) => { for (let j = 0; j < m; j++) o[j] = A[0][j]; for (let h = 1; h <= H; h++) { const c = Math.cos(2 * Math.PI * h * u), s = Math.sin(2 * Math.PI * h * u); for (let j = 0; j < m; j++) o[j] += A[h][j] * c + (h * 2 < n ? B[h][j] * s : 0); } return o; };
}
// 12 pictures, and in them 3 full kicks, each a little different: in the odd pictures one leg is down and the other up, in the even ones they pass each other. After the 12th comes the 1st again.
// The water bends the fins as well (blade in js/human.js), so the toes are given a little less than drawn where the leg comes down, and a little more where it goes up.
// The leg that goes down leads with the knee and drags the fin behind it. The leg that goes up is nearly straight.
const CRUISE = [ // right: thigh, shin, toes | left: thigh, shin, toes
  [23, -18, 51, 12, -47, 94], //   1 right down
  [26, -7, 50, 20, -38, 73],
  [15, -48, 97, 47, -18, 47], //   3 left down
  [24, -57, 97, 18, -19, 63],
  [29, 1, 32, 15, -47, 107], //     5 right down
  [25, -29, 84, 27, -46, 78],
  [7, -49, 93, 25, -18, 54], //    7 left down
  [19, -36, 70, 26, -7, 48],
  [46, -17, 41, 13, -35, 75], //   9 right down
  [20, -16, 61, 25, -59, 97],
  [14, -48, 108, 29, 0, 33], //     11 left down
  [10, -51, 88, 27, -19, 63]], swing = wave(CRUISE), CALM = CRUISE[0].map((_, j) => CRUISE.reduce((s, r) => s + r[j], 0) / 12), sw12 = [], SOFT = 0.045;
// at: which kick he is in, 0 to 3, and then it starts again. amp: how hard he works. t: the time, for the slow drift of a body in water. Gives back a pose for js/human.js
export function cruise(at, amp, t, o) {
  swing(at / 3, sw12); const v = (i) => (CALM[i] + (sw12[i] - CALM[i]) * amp) * D, r = o.R, l = o.L, knee = (th, sh) => { const d = th - sh - SOFT; return th - SOFT - (d + Math.sqrt(d * d + 0.012)) / 2; }; // a knee never bends the wrong way, and it doesn't snap straight
  r.th = v(0); r.sh = knee(r.th, v(1)); r.ft = v(2); l.th = v(3); l.sh = knee(l.th, v(4)); l.ft = v(5); r.out = -0.055; l.out = 0.055;
  const d = r.th - l.th, p = 2 * Math.PI * at; o.hip[0] = -14 * D + 0.014 * amp * Math.cos(2 * p - 0.6) + 0.010 * Math.sin(t * 0.63); o.hip[1] = 0.17 * d; o.hip[2] = 0.030 * amp * Math.sin(p + 0.5); // his hips turn a little with the legs,
  o.ch[0] = -27 * D - 0.008 * amp * Math.cos(2 * p - 1.4) + 0.010 * Math.sin(t * 0.47 + 1); o.ch[1] = -0.07 * d; o.ch[2] = -0.012 * amp * Math.sin(p + 0.1) + 0.012 * Math.sin(t * 0.39); o.hd = null; o.flow = 1; return o; // and his chest turns the other way, much less, so his head stays still
}
export function mixed(a, b, k, o) { // one pose on its way to another
  for (const i of [0, 1, 2]) { o.hip[i] = lerp(a.hip[i], b.hip[i], k); o.ch[i] = lerp(a.ch[i], b.ch[i], k); } o.hd = null; o.flow = 1; for (const s of ['L', 'R']) for (const q of ['th', 'sh', 'ft', 'out']) o[s][q] = lerp(a[s][q], b[s][q], k); return o;
}

/* ---------- swimming with the light ---------- */
// The way he swims is straight up here, and his front is in front. The kick is 4 pictures long, and 5 to 8 are the same four again.
const KICK = wave([
  // right: thigh, shin, toes | left: thigh, shin, toes
  [30, -29, 52, 15, -52, 85],
  [15, -71, 108, 35, 13, 32],
  [17, -49, 67, 35, 5, 41],
  [18, -45, 64, 35, -26, 46]]);
const MEAN = [20, -40, 68, 30, -10, 50], kk = [];
// ph: 0 to 1 is one kick. amp: how hard he works. Gives back a pose for js/human.js
export function kick(ph, amp, o) {
  KICK(ph, kk); const v = (i) => (MEAN[i] + (kk[i] - MEAN[i]) * amp) * D, r = o.R, l = o.L; o.hip[0] = -13 * D; o.ch[0] = -29 * D; o.hip[1] = 0.05 * Math.sin(ph * 2 * Math.PI) * amp; o.hip[2] = 0; o.ch[1] = -o.hip[1] * 0.6; o.ch[2] = 0; o.hd = null;
  r.th = v(0); r.sh = Math.min(v(1), r.th - 0.02); r.ft = v(2); l.th = v(3); l.sh = Math.min(v(4), l.th - 0.02); l.ft = v(5); r.out = -0.06; l.out = 0.06; return o;
}

/* ---------- the dive: from hanging upright in the water to swimming ---------- */
// Seen the same way as the kick: the way he swims is straight up. He bends at the hips and the knees, his chest leads, his legs follow, and he stretches out.
const DIVE = line([
  // picture | hips, chest | right: thigh, shin, toes | left: the same
  [1, -61, -58, 104, 50, 4, 98, 58, -2], // upright, his knees a little bent, his fins hang down
  [2, -58, -51, 102, 50, 4, 95, 46, 8],
  [3, -55, -43, 98, 38, 12, 90, 44, 6], //  he leans over
  [4, -49, -37, 80, 20, 30, 68, 2, 48], //  half way
  [5, -40, -32, 54, 16, 32, 44, 10, 38], // his legs come up behind him
  [6, -23, -28, 34, -10, 52, 20, -32, 74],
  [7, -14, -27, 20, -30, 62, 30, -12, 50]]), d7 = [];
// q: which picture, 1 to 7 and everything in between
export function plunge(q, o) { DIVE(q, d7); const [h, c, a, b, f, a2, b2, f2] = d7.map((v) => v * D), r = o.R, l = o.L; o.hip[0] = h; o.ch[0] = c; o.hip[1] = o.hip[2] = o.ch[1] = o.ch[2] = 0; o.hd = null; o.flow = 1; r.th = a; r.sh = Math.min(b, a - 0.02); r.ft = f; r.out = -0.05; l.th = a2; l.sh = Math.min(b2, a2 - 0.02); l.ft = f2; l.out = 0.05; return o; }

/* ---------- the big step into the water ---------- */
const BIG = line([
  // picture | hips, chest | right: thigh, shin, toes, outward | left: the same
  [1, 0, 1, 1, -3, 0, 4, 1, -3, 0, 4], // he stands on the edge
  [2, 6, 10, -20, -35, 38, 3, 48, 30, -27, 4], // one leg swings far forward, and he goes over the edge on the other foot
  [2.25, 5, 9, -26, -37, 58, 3, 49, 28, -28, 4],
  [3, 4, 8, -14, -48, 82, 3, 47, 24, -27, 4], // in the air, the same pose
  [4, 1, -2, 23, 15, 40, 3, 40, -38, 50, 5], // his feet touch the water
  [5, 1, 0, 13, 11, -24, 3, 36, -56, 45, 5], // up to his waist
  [6, 0, 4, 36, -13, 72, 5, 17, 3, 45, 9], // under water, in a cloud of bubbles
  [7, 0, 0, 13, -26, 84, 6, 22, 3, 46, 10],
  [8, 0, 1, 25, -39, 82, 8, 30, -42, 78, 9]]); // he floats upright
const bb = [];
export function stride(q, o) { BIG(q, bb); const [h, c, a, b, f, x, a2, b2, f2, x2] = bb.map((v) => v * D), r = o.R, l = o.L; o.hip[0] = h; o.ch[0] = c; o.hip[1] = o.hip[2] = o.ch[1] = o.ch[2] = 0; o.hd = null; o.flow = 0; r.th = a; r.sh = Math.min(b, a - 0.02); r.ft = f; r.out = -x; l.th = a2; l.sh = Math.min(b2, a2 - 0.02); l.ft = f2; l.out = x2; return o; }
// The same step for a body with other measures (the metal suit, or the simple diver): how his eyes are placed over the toes he stands on. b: { L1, L2 thigh and shin, A ankle above the ground, B from the ankle to the toes, up and ahead: from the hips to the eyes, soft: how much of the angles his joints can do }
const f9 = { w: 1, hip: [0, 0, 0], ch: [0, 0, 0], hd: null, L: { th: 0, sh: 0, ft: 0, out: 0 }, R: { th: 0, sh: 0, ft: 0, out: 0 } };
export function stiff(q, soft, o = f9) { stride(q, o); o.hip[0] *= soft; for (const l of [o.L, o.R]) { const k = (l.th - l.sh) * lerp(1, soft, 0.6); l.th *= soft; l.sh = l.th - k; l.ft = clamp(l.ft * soft, -l.sh - 0.5, -l.sh + 0.6); l.out *= 0.5; } return o; }
export const over = (b) => (q, o) => { const F = stiff(q, b.soft), r = F.R, h = F.hip[0], p = Math.max(0, r.ft), s = Math.sin, c = Math.cos; return o.set(b.x || 0, b.up * c(h) - b.ahead * s(h) + b.L1 * c(r.th) + b.L2 * c(r.sh) + b.A * c(p) + b.B * s(p), b.up * s(h) + b.ahead * c(h) - b.L1 * s(r.th) - b.L2 * s(r.sh) + b.A * s(p) - b.B * c(p)); };
export const figure = () => ({ w: 0, hip: [0, 0, 0], ch: [0, 0, 0], hd: null, flow: 0, L: { th: 0, sh: 0, ft: 0, out: 0 }, R: { th: 0, sh: 0, ft: 0, out: 0 } });
// His hands in those pictures, for the left hand (the right hand is the mirror image). p: the wrist, x away from the middle, y up, z in front. f: where the fingers point, n: the palm, e: the elbow. eye: where it is when you look through his eyes, so that it does not cover your view
const HAND = {
  reg: { p: [0.080, 1.440, 0.265], f: [-0.46, 0.86, -0.05], n: [-0.30, 0.05, -1], e: [0.45, -1, 0.15], c: 0.50, eye: [0.135, 1.375, 0.345] }, // on the mouthpiece
  mask: { p: [0.135, 1.460, 0.235], f: [-0.42, 0.90, 0.02], n: [-0.60, 0.0, -0.9], e: [0.75, -1, 0.05], c: 0.44, eye: [0.165, 1.405, 0.335] }, // on the edge of the mask
  belt: { p: [0.135, 1.030, 0.185], f: [-0.95, -0.22, 0.12], n: [-0.15, 0, -1], e: [1, -0.1, -0.7], c: 0.45 }, belly: { p: [0.100, 1.075, 0.150], f: [-0.93, -0.32, 0.16], n: [-0.10, -0.15, -1], e: [1, -0.2, -0.5], c: 0.35 },
  side: { p: [0.425, 1.045, 0.020], f: [0.20, -0.96, 0.15], n: [-1, -0.1, 0.05], e: [0.6, 0, -1], c: 0.26 }, loose: { p: [0.425, 1.010, 0.085], f: [0.16, -0.94, 0.28], n: [-0.98, -0.1, -0.15], e: [0.7, 0, -1], c: 0.28 },
};
const TURN = { L: ['belt', 'mask', 'mask', 'mask', 'mask', 'side', 'mask', 'loose'], R: ['reg', 'belly', 'belly', 'side', 'reg', 'reg', 'side', 'loose'] };
// q: which picture (1 to 8, and everything in between). s: which hand. o gets p, f, n, e, c
export function hold(q, s, first, o) { const T = TURN[s], i = clamp(Math.floor(q), 1, 8), A = HAND[T[i - 1]], B = HAND[T[Math.min(i, 7)]], k = ease((q - i - 0.08) / 0.8), g = s === 'L' ? 1 : -1; for (const w of ['p', 'f', 'n', 'e']) { const a = first && w === 'p' && A.eye ? A.eye : A[w], b = first && w === 'p' && B.eye ? B.eye : B[w], arc = w === 'p' && A !== B ? 0.07 * Math.sin(Math.PI * k) : 0; o[w].set(g * (a[0] + (b[0] - a[0]) * k), a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k + arc); } o.c = A.c + (B.c - A.c) * k; return o; }
