// What dolphins and whales say, worked out sound by sound in the browser: whistles, clicks, and long deep calls. No recordings.
// Each kind has its own calls, after what is known about the real animal. A blue whale sings at about 17 hertz, too low for our ears, so its song is played three times higher here. The clicks of a dolphin go far above what we can hear, so you only hear their lower part.
import { voice } from './voices.js';

const TAU = Math.PI * 2, noise = (seed) => { let s = seed * 7919 + 13; return () => ((s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff) * 2 - 1; };
// a clean whistle that follows [seconds, hertz, loudness]
function whistle(at, sr, { over = 0.10, shake = 0.004, air = 0.02 } = {}) {
  const n = Math.ceil((at.at(-1)[0] + 0.03) * sr), out = new Float32Array(n), rnd = noise(at.length + at[0][1]); let ph = 0, i = 0, w = 0;
  for (let k = 0; k < n; k++) { const t = k / sr; while (i < at.length - 2 && t > at[i + 1][0]) i++; const [a, f0, l0] = at[i], [b, f1, l1] = at[i + 1], u = Math.max(0, Math.min(1, (t - a) / (b - a))), e = u * u * (3 - 2 * u); w += (rnd() - w) * 0.01; const f = (f0 + (f1 - f0) * e) * (1 + shake * Math.sin(t * 61) + w * 0.02), l = l0 + (l1 - l0) * e; ph += f / sr; out[k] = l * (Math.sin(TAU * ph) + (f * 2 < sr * 0.42 ? over * Math.sin(TAU * 2 * ph + 1) : 0)) * (1 + w * 2) + l * rnd() * air; }
  return out;
}
// clicks: from r0 to r1 of them a second. f: how high each one sounds, ms: how long it rings, twin: a second pulse this many seconds later
function clicks(dur, r0, r1, sr, { f = 7000, ms = 0.35, twin = 0, soft = 0.12, bend = 1, seed = 3 } = {}) {
  const n = Math.ceil(dur * sr), out = new Float32Array(n), rnd = noise(seed); let t = 0.005;
  while (t < dur - 0.02) { const u = t / dur, rate = r0 * (r1 / r0) ** (u ** bend), g = Math.min(1, u / soft, (1 - u) / soft) * (0.82 + 0.18 * rnd()), ff = f * (1 + 0.05 * rnd()); for (const [dt, q] of twin ? [[0, 1], [twin, 0.45], [twin * 2, 0.18]] : [[0, 1]]) { const k0 = Math.floor((t + dt) * sr), m = Math.ceil(ms * 0.008 * sr); for (let k = 0; k < m && k0 + k < n; k++) { const s = k / sr; out[k0 + k] += g * q * Math.exp((-s * 1000) / ms) * Math.sin(TAU * ff * s + 0.4) * Math.min(1, k / 3); } } t += (1 + 0.06 * rnd()) / rate; }
  return out;
}
const join = (sr, L) => { let n = 0; for (const [t, a] of L) n = Math.max(n, Math.ceil(t * sr) + a.length); const out = new Float32Array(n); for (const [t, a, g = 1] of L) { const o = Math.ceil(t * sr); for (let k = 0; k < a.length; k++) out[o + k] += a[k] * g; } return out; };
const row = (sr, times, a, g = (i) => 1) => join(sr, times.map((t, i) => [t, a, g(i)])), pitch = (at, k, q = 1) => at.map(([t, f, l]) => [t * q, f * k, l]);
const moan = (sr, at, o = {}) => voice({ at, rough: 0.16, rate: 26, air: 0.05, throat: [[320, 260, 1], [850, 420, 0.5]], ...o }, sr);

// a dolphin's own whistle is like a name: every dolphin has one and repeats it
const NAMES = [
  [[0, 5200, 0], [0.05, 5600, 0.7], [0.22, 9800, 1], [0.33, 10400, 0.8], [0.52, 6400, 0.9], [0.62, 5900, 0.5], [0.66, 5800, 0]],
  [[0, 10200, 0], [0.04, 9900, 0.8], [0.2, 6200, 1], [0.34, 7000, 0.9], [0.5, 11200, 0.9], [0.58, 11600, 0]],
  [[0, 6800, 0], [0.05, 7000, 0.9], [0.18, 9300, 1], [0.3, 7100, 0.95], [0.42, 9500, 1], [0.54, 7200, 0.9], [0.68, 10300, 0.7], [0.74, 10600, 0]],
];
const dolphin = (k) => ({
  whistle: (sr) => NAMES.flatMap((at) => { const a = whistle(pitch(at, k), sr), b = whistle(pitch(at, k * 1.02, 0.92), sr); return [a, join(sr, [[0, a], [at.at(-1)[0] + 0.13, b, 0.9]]), join(sr, [[0, a], [at.at(-1)[0] + 0.1, b, 0.95], [at.at(-1)[0] * 2 + 0.24, a, 0.7]])]; }),
  click: (sr) => [clicks(1.5, 18, 46, sr, { f: 6800 * k, bend: 1.4 }), clicks(1.1, 30, 240, sr, { f: 6200 * k, bend: 1.8, seed: 8 }), clicks(0.8, 60, 16, sr, { f: 7400 * k, seed: 5 })],
  squeak: (sr) => [[[0, 900, 0], [0.03, 1300, 1], [0.12, 1900, 1], [0.24, 1250, 0.6], [0.28, 1100, 0]], [[0, 1500, 0], [0.02, 1900, 1], [0.1, 1400, 0.9], [0.16, 2300, 1], [0.27, 1700, 0]]].map((at) => voice({ at: pitch(at, k), rough: 0.35, rate: 210, air: 0.08, throat: [[3400, 1700, 1], [6800, 2200, 0.8]] }, sr)),
  chatter: (sr) => { const s = voice({ at: pitch([[0, 1200, 0], [0.015, 1700, 1], [0.05, 1500, 0.9], [0.085, 1200, 0]], k), rough: 0.3, rate: 260, air: 0.08, throat: [[3600, 1700, 1], [7000, 2200, 0.7]] }, sr); return [row(sr, [0, 0.11, 0.21, 0.33, 0.42], s, (i) => 0.75 + 0.25 * Math.cos(i * 2)), join(sr, [[0, s], [0.12, s, 0.8], [0.26, clicks(0.5, 60, 260, sr, { f: 6400 }), 0.7]])]; },
});
// near: up to here it is at full strength, far: from here on you hear nothing. every: how long it waits between calls. loud: how strong, sr: enough samples a second for a deep voice, so it is ready sooner
export const SONGS = {
  spotdolphin: { near: 7, far: 48, every: [4, 10], loud: 0.13, calls: dolphin(1.12) },
  dolphin: { near: 7, far: 48, every: [4, 10], loud: 0.13, calls: dolphin(1.04) },
  bottlenose: { near: 7, far: 52, every: [4, 10], loud: 0.14, calls: dolphin(0.88) },
  orca: { near: 14, far: 85, every: [6, 13], loud: 0.2, calls: { // short calls that jump in pitch, the same ones for the whole family
    call: (sr) => [[[0, 620, 0], [0.04, 740, 0.9], [0.42, 860, 1], [0.5, 1450, 0.95], [0.78, 1240, 0.7], [0.84, 1100, 0]], [[0, 1250, 0], [0.03, 1400, 1], [0.2, 980, 1], [0.62, 820, 0.9], [0.95, 1050, 0.6], [1.0, 1100, 0]], [[0, 520, 0], [0.05, 640, 1], [0.25, 1150, 1], [0.36, 1180, 0.8], [0.44, 900, 0]]].map((at) => voice({ at, rough: 0.22, rate: 88, air: 0.05, throat: [[1500, 700, 1], [3600, 1300, 0.9], [6000, 1500, 0.35]] }, sr)),
    click: (sr) => [clicks(1.6, 9, 26, sr, { f: 4200, ms: 0.5 })] } },
  pilotwhale: { near: 12, far: 70, every: [6, 13], loud: 0.14, calls: { call: (sr) => [whistle([[0, 2600, 0], [0.06, 2900, 0.9], [0.4, 4600, 1], [0.7, 3900, 0.9], [1.0, 5200, 0.6], [1.06, 5300, 0]], sr, { over: 0.3 }), whistle([[0, 5200, 0], [0.05, 5000, 0.9], [0.5, 2800, 1], [0.8, 3300, 0.7], [0.88, 3400, 0]], sr, { over: 0.3 }), clicks(1.3, 24, 150, sr, { f: 4800, ms: 0.4, bend: 1.6 })] } },
  narwhal: { near: 10, far: 60, every: [6, 13], loud: 0.13, calls: { call: (sr) => [clicks(1.8, 5, 130, sr, { f: 5200, ms: 0.4, bend: 1.5 }), clicks(1.4, 90, 24, sr, { f: 4400, ms: 0.6 }), whistle([[0, 6200, 0], [0.05, 6400, 0.8], [0.5, 5600, 1], [0.86, 7800, 0.6], [0.92, 7900, 0]], sr)] } },
  spermwhale: { near: 26, far: 150, every: [2.5, 6], loud: 0.24, calls: { // the loudest clicks of all: slow and even while it hunts, and short patterns to talk to its family
    call: (sr) => { const c = clicks(0.06, 40, 40, sr, { f: 2600, ms: 1.1, twin: 0.0062, soft: 0.01 }).map((v) => v * 1.4); return [row(sr, [0, 0.62, 1.25, 1.86, 2.5], c), row(sr, [0, 0.32, 0.64, 0.8, 0.96], c), row(sr, [0, 0.2, 0.41, 0.6, 0.98], c), row(sr, [0, 0.55, 1.1], c)]; } } },
  cuviers: { near: 12, far: 60, every: [6, 14], loud: 0.1, calls: { call: (sr) => { const c = whistle([[0, 4200, 0], [0.004, 4700, 1], [0.014, 7600, 0.9], [0.02, 8200, 0]], sr, { shake: 0, air: 0 }); return [row(sr, [0, 0.4, 0.8, 1.2, 1.6], c), row(sr, [0, 0.41, 0.82], c)]; } } },
  humpback: { sr: 12000, near: 30, far: 170, every: [9, 17], loud: 0.26, calls: { // only the males sing, in phrases that they repeat
    call: (sr) => { const up = moan(sr, [[0, 130, 0], [0.12, 160, 0.8], [0.9, 260, 1], [1.4, 420, 0.9], [1.65, 520, 0]], { throat: [[420, 300, 1], [1100, 500, 0.5]] }), low = moan(sr, [[0, 210, 0], [0.2, 230, 0.9], [1.3, 150, 1], [2.1, 105, 0.7], [2.4, 95, 0]], { rough: 0.3, rate: 34 }), cry = whistle([[0, 640, 0], [0.12, 760, 0.8], [0.7, 1350, 1], [1.2, 1020, 0.9], [1.7, 780, 0.5], [1.85, 740, 0]], sr, { over: 0.45, shake: 0.012, air: 0.012 }), grunt = moan(sr, [[0, 90, 0], [0.05, 130, 1], [0.28, 220, 0.8], [0.36, 260, 0]], { rough: 0.5, rate: 48 }); return [join(sr, [[0, low], [2.7, up, 0.9], [4.7, cry, 0.55]]), join(sr, [[0, cry, 0.6], [2.2, cry, 0.5], [4.3, low]]), join(sr, [[0, grunt], [0.55, grunt, 0.9], [1.3, up], [3.3, low, 0.9]]), join(sr, [[0, up], [2.0, up, 0.9], [4.0, cry, 0.6]])]; } } },
  bowhead: { sr: 12000, near: 26, far: 150, every: [9, 17], loud: 0.24, calls: { // sings with two voices at the same time
    call: (sr) => { const a = moan(sr, [[0, 220, 0], [0.15, 260, 0.8], [1.2, 430, 1], [2.2, 300, 0.8], [2.5, 270, 0]], { rough: 0.24, rate: 31, throat: [[600, 380, 1], [1500, 600, 0.4]] }), b = whistle([[0, 900, 0], [0.2, 1050, 0.7], [0.9, 1900, 1], [1.5, 1500, 0.9], [2.3, 2300, 0.4], [2.45, 2350, 0]], sr, { over: 0.35, shake: 0.016, air: 0.02 }); return [join(sr, [[0, a], [0.2, b, 0.4]]), join(sr, [[0, b, 0.4], [0.7, a], [3.4, b, 0.35]]), join(sr, [[0, a], [2.8, a, 0.85], [3.0, b, 0.35]])]; } } },
  bluewhale: { sr: 8000, near: 45, far: 210, every: [12, 22], loud: 0.4, calls: { // the loudest animal there is
    call: (sr) => { const pulse = moan(sr, [[0, 54, 0], [0.8, 54, 0.9], [4.6, 52, 1], [5.6, 51, 0]], { rough: 0.75, rate: 1.7, air: 0.012, throat: [[60, 50, 1], [165, 70, 0.8], [270, 90, 0.35]] }), slide = moan(sr, [[0, 56, 0], [0.6, 56, 0.9], [2.2, 53, 1], [5.4, 46, 0.9], [6.4, 45, 0]], { rough: 0.05, rate: 3, air: 0.01, throat: [[55, 45, 1], [150, 70, 0.9], [250, 90, 0.4]] }); return [slide, join(sr, [[0, pulse, 0.9], [6.2, slide]]), pulse]; } } },
};
