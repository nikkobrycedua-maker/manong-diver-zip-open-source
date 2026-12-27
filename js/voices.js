// The voices of the sea birds, worked out note by note: the pitch, how rough the voice is, and which overtones the throat lets through.
// at: [seconds, hertz, loudness]; rough: how hard the voice rattles, rate: how fast; throat: [hertz, width, gain]
export const CALLS = {
  tern: [
    { at: [[0, 1500, 0], [0.018, 2050, 1], [0.06, 1850, 0.8], [0.078, 1500, 0.12], [0.098, 1650, 0.2], [0.125, 2150, 1], [0.2, 1800, 0.95], [0.262, 1350, 0.5], [0.285, 1200, 0]], rough: 0.75, rate: 118, air: 0.16, throat: [[2300, 1100, 1], [4300, 1300, 0.75]] }, // kerrick
    { at: [[0, 1750, 0], [0.025, 2350, 0.9], [0.1, 2250, 1], [0.15, 1900, 0.9], [0.34, 1420, 0.75], [0.46, 1150, 0.35], [0.5, 1050, 0]], rough: 0.6, rate: 96, air: 0.13, throat: [[2200, 1000, 1], [4100, 1200, 0.6]] }, // kee-arrr
    { at: [[0, 1700, 0], [0.012, 2300, 1], [0.07, 2050, 0.75], [0.1, 1600, 0]], rough: 0.5, rate: 135, air: 0.14, throat: [[2500, 1100, 1], [4600, 1400, 0.7]] }, // kik
  ],
  booby: [
    { at: [[0, 420, 0], [0.03, 560, 1], [0.13, 540, 0.95], [0.24, 430, 0.6], [0.29, 360, 0]], rough: 0.85, rate: 62, air: 0.2, throat: [[1150, 520, 1], [2500, 800, 0.5]] }, // ark
    { at: [[0, 480, 0], [0.025, 620, 1], [0.09, 560, 0.7], [0.12, 470, 0]], rough: 0.8, rate: 70, air: 0.2, throat: [[1250, 560, 1], [2700, 800, 0.45]] },
  ],
};
export function voice({ at, rough, rate, air, throat }, sr) {
  const dur = at.at(-1)[0] + 0.02, n = Math.ceil(dur * sr), out = new Float32Array(n); const tone = new Float32Array(10); let ph = 0, rp = 0, i = 0, drift = 0, n1 = 0, n2 = 0, top = 0, s = 1234567; const rnd = () => ((s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff) * 2 - 1;
  for (let k = 0; k < n; k++) {
    const t = k / sr; while (i < at.length - 2 && t > at[i + 1][0]) i++; const [a, f0, l0] = at[i], [b, f1, l1] = at[i + 1], u = Math.max(0, Math.min(1, (t - a) / (b - a))), e = u * u * (3 - 2 * u); drift += (rnd() * 0.02 - drift) * 0.004; const f = (f0 + (f1 - f0) * e) * (1 + drift * 6 + 0.006 * Math.sin(t * 190)), l = l0 + (l1 - l0) * e;
    ph += f / sr; rp += (rate * (1 + drift * 20)) / sr; const r = rp % 1, am = 1 - rough * (1 - Math.exp(-r * 5.5)) * (1 - 0.15 * Math.sin(ph * 0.7)), w = Math.PI * 2 * ph; let v = 0;
    if (k % 24 === 0) for (let h = 1; h <= 9; h++) { const F = f * h; let g = 0.16; for (const [c, wd, q] of throat) g += q * Math.exp(-(((F - c) / wd) ** 2)); tone[h] = F > sr * 0.45 || F > 11000 ? 0 : g * h ** -0.35; } // the throat changes slowly, so now and then is enough
    for (let h = 1; h <= 9 && tone[h]; h++) v += Math.sin(w * h + h * h * 0.6) * tone[h];
    const x = rnd(); n1 += (x - n1) * 0.55; n2 += (n1 - n2) * 0.12; v = v * (1 + 0.35 * n1) + (n1 - n2) * air * 9; out[k] = v * am * l; top = Math.max(top, Math.abs(out[k]));
  }
  for (let k = 0; k < n; k++) out[k] /= top || 1; return out;
}
