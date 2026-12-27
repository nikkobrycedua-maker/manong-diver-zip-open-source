// The abyssal spiderfish: a fish that stands on the mud on three long, stiff fin rays, two under its belly and one under its tail, and feels the water with its thin side fins.
// The rays, the jaw and the gill covers have their own joints (kinds 60 to 100 of JOINTS in geo.js). Nose toward +z, the body is 1 long.
import { T, detail, Build, lerp, clamp, smooth, TAU, noise, xf, sheet, tube, ball, cone } from './geo.js';
import { V, fine, profAt, flesh, blade, aim, eyeball } from './fish.js';
import { plainY, plainEdge, wreckD, rock } from './terrain.js';
import { current } from './physics.js';
import { Swarm } from './hadal.js';
import { Life } from './life.js';

const V3 = T.Vector3, a = new V3(), b = new V3(), n = new V3(), q = new T.Quaternion(), M = new T.Matrix4(), O = new V3(), UP = new V3(0, 1, 0), F = {}, rnd = (p, r) => p + (r - p) * Math.random(), turnTo = (d) => Math.atan2(Math.sin(d), Math.cos(d));
const PROP = 60, FEEL = 70, JAW = 80, GILL = 90, TAILRAY = 100;
export const STILT = 0.405; // how high the middle of the body stands above the mud

/* ---------- the shape ---------- */
export function spiderfish(o = {}) {
  const { skin = 0x9c8474, back = 0x5a483e, side = 0xbba898, pale = 0xd6c8b8 } = o, B = new Build(), near = detail.q === 1; B.legged = true;
  const S = V(skin), K = V(back), G = V(side), P = V(pale), gum = V(0x2a1012), tooth = V(0xe6e0cc), out = new T.Color();
  // the upper half of the head is a broad, flat roof over the mouth. The lower jaw is a trough of its own
  const sec = [[0.502, 0.012, 0.006, 0.021], [0.496, 0.034, 0.015, 0.021], [0.475, 0.054, 0.0235, 0.021], [0.44, 0.068, 0.033, 0.0185], [0.395, 0.077, 0.045, 0.012], [0.34, 0.081, 0.058, 0.004], [0.27, 0.079, 0.066, -0.001], [0.18, 0.069, 0.067, -0.003], [0.08, 0.057, 0.061, -0.002], [-0.06, 0.044, 0.05, 0], [-0.2, 0.031, 0.038, 0.002], [-0.32, 0.0195, 0.028, 0.004], [-0.39, 0.0115, 0.0235, 0.004], [-0.425, 0.005, 0.021, 0.004]];
  const edge = (t) => 0.158 + 0.03 * (2 * t - 1) ** 2; // the back edge of the gill cover, from its top to its bottom
  const fold = (z, y) => { const u = z * 58 + 5 * noise(z * 9, y * 13, 2) + y * 14; return smooth(0.55, 0.98, Math.sin(u)) * smooth(0.14, 0.3, z); }; // loose skin of the head lies in soft folds
  const paint = (x, y, z, nx, ny) => { out.copy(S).lerp(K, smooth(0.15, 0.9, ny) * 0.75).lerp(G, 0.62 * smooth(0.75, 0.2, Math.abs(ny + 0.1)) * (0.6 + 0.5 * noise(x * 30, y * 34, z * 16))); out.lerp(K, 0.5 * smooth(-0.35, -0.8, ny) * smooth(0.1, 0.3, z)); const m = noise(x * 70, y * 70, z * 46), f = noise(x * 190, y * 190, z * 150); out.multiplyScalar(0.76 + 0.3 * m + 0.2 * f); out.lerp(P, 0.4 * smooth(0.72, 0.95, noise(z * 24, y * 40, x * 24 + 7))); if (near) out.lerp(K, 0.55 * fold(z, y)); const t = clamp((0.6 - Math.asin(clamp((y + 0.002) / 0.067, -1, 1))) / 1.55), d = z - edge(t); if (Math.abs(t - 0.5) < 0.5) out.lerp(K, 0.85 * Math.exp(-((d / 0.011) ** 2))); out.lerp(K, 0.35 * smooth(-0.3, -0.42, z)); return z > 0.33 && ny < -0.72 ? out.lerp(gum, 0.8) : out; };
  B.add(flesh(sec, { seg: fine(48, 28, 12), rings: fine(130, 60, 22), px: 1.04, bump: (z, an) => 0.0011 * (noise(Math.cos(an) * 5, Math.sin(an) * 5, z * 34) - 0.5) - 0.0013 * fold(z, Math.sin(an) * 0.06) }), paint);
  // the lower jaw
  const J = [0, -0.036, 0.29], jw = (z) => 0.0765 * (1 - clamp((z - 0.3) / 0.205) ** 2.6) ** 0.62 + 0.0002, jy = (z) => -0.036 + 0.05 * clamp((z - 0.3) / 0.2) ** 1.25, jh = (z) => 0.046 * (1 - 0.62 * clamp((z - 0.3) / 0.205)) * smooth(0.507, 0.47, z) ** 0.4 + 0.001, jt = [J, JAW, [0, 0, 0], 1];
  B.add(sheet((s, t) => { const an = s * TAU, z = lerp(0.265, 0.505, t ** 0.75), c = Math.cos(an), sn = Math.sin(an), w = jw(z), up = sn > 0; return [c * w * (up ? 0.94 : 1.0), jy(z) - Math.abs(sn) ** 0.8 * jh(z) * (up ? 0.55 : 1) + (near && !up ? 0.0012 * noise(z * 60, an * 3) : 0), z]; }, fine(44, 26, 12), fine(26, 16, 7), [0, -0.05, 0.37]), (x, y, z, nx, ny) => (ny > 0.25 && y < jy(z) - 0.0005 ? gum.clone().multiplyScalar(0.7 + 0.5 * noise(x * 60, z * 60)) : paint(x, y, z - 0.1, nx, ny).clone().lerp(K, 0.25)), { jt });
  if (near) B.add(ball(1, 14, 8), gum.clone().lerp(P, 0.22), { m: xf({ p: [0, -0.0375, 0.385], s: [0.03, 0.006, 0.05], r: [-0.2, 0, 0] }), jt });
  // teeth like fine needles, in rows along both jaws, some long and some short
  const N = fine(19, 12, 0), needle = (p, d, L, k) => B.pair(cone(0.00125, L, fine(5, 4, 3)).translate(0, L / 2, 0), tooth, { part: -100, m: aim(p, d, [1, 0, 0]), jt: k });
  for (let i = 0; i < N; i++) { const u = (i + 0.3) / N, z = 0.5 - 0.175 * u ** 1.35, L = (i % 3 === 1 ? 0.0225 : i % 3 ? 0.0125 : 0.017) * (1.1 - 0.5 * u) * (0.85 + 0.3 * noise(i * 3.3)), lean = 0.12 + 0.14 * noise(i * 5.1, 2); const [, w, h, y] = profAt(sec, z); needle([w * 0.86, y - h * 0.46, z - 0.002], [-0.1, -1, -lean], L, null); const zj = z - 0.004; needle([jw(zj) * 0.96, jy(zj) - 0.002, zj], [-0.14, 1, -lean], L * 0.95, jt); }
  // eyes no bigger than a pinhead: down here they are nearly useless
  { const z = 0.418, an = 0.62, [, w, h, y] = profAt(sec, z), p = [w * Math.cos(an) * 0.99, y + h * Math.sin(an) * 0.99, z]; eyeball(B, p, [0.8, 0.42, 0.28], 0.0088, { iris: 0x1d1c22, pupil: 0x020203, rim: K, open: 0.55 }); }
  if (near) B.pair(ball(0.0026, 8, 6), 0x0a0606, { m: xf({ p: [0.022, 0.041, 0.478], s: [1, 0.7, 1.4] }) });
  // the gill covers open and close when it breathes
  B.pair(sheet((s, t) => { const e = edge(t), z = lerp(0.318, e, s), an = lerp(0.6, -0.95, t), [, w, h, y] = profAt(sec, z), l = 1.012 + 0.075 * s ** 2.5; return [w * Math.cos(an) * l + 0.0008, y + h * Math.sin(an) * l, z]; }, fine(20, 12, 5), fine(22, 12, 5), [0, 0, 0.25]), (x, y, z, nx, ny) => paint(x, y, z + 0.06, nx, ny).clone().multiplyScalar(1.1), { jt: [[0.05, 0, 0.318], GILL, [0, 0, 0], (x, y, z) => 1 + clamp((0.318 - z) / 0.15)] });
  // soft fins: on the back, under the tail, a tiny one near the tail, and the tail itself
  const finC = (x, y, z) => out.copy(K).lerp(G, 0.3 + 0.4 * noise(z * 60, y * 30)).clone();
  B.add(blade([[0.05, 0.05], [0.035, 0.12], [0.0, 0.172], [-0.045, 0.155], [-0.085, 0.108], [-0.105, 0.045]], { n: 3 }), finC); B.add(blade([[-0.13, -0.036], [-0.15, -0.088], [-0.19, -0.112], [-0.235, -0.088], [-0.262, -0.03]], { n: 3 }), finC); B.add(blade([[-0.262, 0.03], [-0.29, 0.05], [-0.315, 0.05], [-0.3, 0.03]], { n: 2 }), finC);
  B.add(blade([[-0.405, 0.026], [-0.45, 0.066], [-0.525, 0.122], [-0.552, 0.118], [-0.52, 0.05], [-0.498, 0.004], [-0.515, -0.045], [-0.545, -0.098], [-0.52, -0.105], [-0.45, -0.058], [-0.405, -0.018]], { n: 2 }), finC);
  // a long ray that bends more toward its tip. along: how far down the ray a point is
  const ray = (pts, r0, r1, kind, ph, extra = [0, 0, 0], one = false, bulge = null, root = pts[0]) => { const far = Math.max(...pts.map((p) => Math.hypot(p[0] - root[0], p[1] - root[1], p[2] - root[2]))), jt = [root, kind + ph, extra, (x, y, z) => 1 + clamp(Math.hypot(Math.abs(x) - root[0], y - root[1], z - root[2]) / far)], g = tube(pts, 1, 1, { seg: fine(6, 5, 3), rings: fine(26, 16, 6), bulge: bulge || ((t) => lerp(r0, r1, t ** 0.7) * (near ? 1 + 0.08 * Math.sin(t * 150) : 1)) }), C = (x, y, z) => { const t = clamp(Math.hypot(Math.abs(x) - root[0], y - root[1], z - root[2]) / far); return out.copy(K).lerp(G, 0.55 + 0.3 * noise(t * 30, ph)).lerp(P, 0.55 * smooth(0.5, 1, t)).clone(); }; one ? B.add(g, C, { jt }) : B.pair(g, C, { jt }); return jt; };
  // the three stilts
  const hip = [0.03, -0.052, 0.075], foot = [0.225, -STILT + 0.003, 0.115], pj = ray([hip, [0.075, -0.15, 0.115], [0.14, -0.275, 0.128], foot], 0.0072, 0.0036, PROP, 0); B.pair(ball(1, 10, 7), P, { m: xf({ p: [foot[0], foot[1] + 0.001, foot[2]], s: [0.0062, 0.0034, 0.011] }), jt: pj });
  B.pair(blade([[0.012, 0], [0.02, 0.05], [0.004, 0.115], [-0.022, 0.12], [-0.04, 0.075], [-0.022, 0]], { n: 3 }), finC, { m: aim([0.034, -0.05, 0.068], [0.42, -0.84, 0.12], [1, 0.3, 0]), jt: pj });
  ray([[0, -0.012, -0.415], [0, -0.1, -0.48], [0, -0.25, -0.575], [0, -STILT + 0.004, -0.655]], 0.0062, 0.0032, TAILRAY, 0, [0, 0, 0], true); B.add(ball(1, 8, 6), P, { m: xf({ p: [0, -STILT + 0.004, -0.655], s: [0.005, 0.0034, 0.009] }), jt: [[0, -0.012, -0.415], TAILRAY, [0, 0, 0], 2] });
  // the side fins: thin separate rays, spread out like the fingers of a hand, or like the legs of a spider
  const R = 10, sh = [0.0665, 0.004, 0.205]; B.pair(ball(1, 12, 9), K, { m: xf({ p: [0.064, 0, 0.2], r: [0, 0.25, 0.1], s: [0.009, 0.026, 0.016] }) });
  for (let i = 0; i < R; i++) { const u = i / (R - 1), L = lerp(0.74, 0.25, u ** 0.62) * (0.94 + 0.12 * noise(i * 7.7)), el = lerp(0.98, -0.42, u ** 0.85), az = lerp(0.42, 1.42, u), d = [Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)], r = [sh[0], sh[1] + 0.019 - 0.036 * u, sh[2] + 0.004 - 0.008 * u], at = (t, w = 0) => [r[0] + d[0] * L * t + 0.07 * L * Math.sin(t * 2.6) + w * 0.05 * t, r[1] + d[1] * L * t - 0.2 * L * t * t * (1 - u * 0.6) + 0.05 * L * Math.sin(t * 3), r[2] + d[2] * L * t - 0.2 * L * t * t + w * 0.09 * t], X = [2.72 - az, 0, 0], th = i < 2 ? 0.0058 : 0.0044;
    const jr = ray([at(0), at(0.2), at(0.42), at(0.62), at(0.8), at(1)], th, 0.0017, FEEL, i, X); if (i < 4) ray([at(0.55), at(0.7, 0.35), at(0.84, 0.8), at(0.97, 1.35)], th * 0.55, 0.0014, FEEL, i, X, false, null, r); void jr; }
  return B.done({ mode: 1, amp: 0.08, freq: 0, k: 6.6, skin: 2, legs: true, sss: 0.3 });
}

/* ---------- how it lives ---------- */
// It stands with its nose into the current and waits. It walks a few steps, or lifts off, swims a little way just above the mud and comes down again.
// Someone who comes near is watched from where it stands. Closer than that, and it swims away slowly into the dark.
export class Stand {
  constructor(pod) {
    this.pod = pod; const h = pod.home; this.c = new V3(h.x, h.y, h.z); this.R = pod.sp.star.R; let i = 0;
    for (const k of pod.kids) { k.free = true; k.s = 0.84 + 0.2 * (((k.ph * 0.159 + 0.37 * i) % 1 + 1) % 1); i++; const r = 0.8 * k.r * (pod.sp.spread || 3); Object.assign(k, { at: new V3(h.x + Math.cos(k.a) * r, h.y, h.z + Math.sin(k.a) * r), n: new V3(0, 1, 0), q: new T.Quaternion(), yaw: Math.random() * TAU, om: 0, v: 0, alt: 0, va: 0, fold: 0, g: 0, walk: 0, sw: 0, amp: 0, mouth: 0.05, gape: rnd(4, 20), mode: 'stand', T: rnd(2, 16), want: new V3(), face: null, calm: 0, high: 0.5, pitch: 0 }); k.at.y = this.under(k.at.x, k.at.y, k.at.z); k.face = k.yaw; }
  }
  free() {}
  under(x, y, z) { const f = this.pod.dist < 40 && Life.bed?.floor(x, z, y + 0.4, F); return f ? f.y : plainY(x, z); }
  clear(x, z) { return z > plainEdge(x) + 5 && wreckD(x, z) > 1 && rock(x, plainY(x, z) + 1.3, z) > 0.95; }
  // a free place r metres away, near direction h, with nothing in between
  aim(k, h, wide, r0, r1) { for (let i = 0; i < 9; i++) { const w = h + (Math.random() - 0.5) * wide * (1 + i * 0.25), r = rnd(r0, r1) * (1 - i * 0.06), x = Math.sin(w), z = Math.cos(w); let ok = true; for (let e = 1; e <= 4 && ok; e++) ok = this.clear(k.at.x + (x * r * e) / 4, k.at.z + (z * r * e) / 4); if (!ok || Life.bed?.taken(a.set(k.at.x + x * r, k.at.y, k.at.z + z * r), 0.12)) continue; k.want.set(k.at.x + x * r, 0, k.at.z + z * r); return true; } return false; }
  home(k) { a.subVectors(this.c, k.at).setY(0); return a.length() > this.R ? [Math.atan2(a.x, a.z), 1.2] : [k.yaw, 3.4]; }
  update(dt, t, you) {
    const pod = this.pod, D = Math.min(dt, 0.1), LG = pod.lg.array, far = pod.dist > 34;
    for (const k of pod.kids) {
      const s = pod.size * k.s; k.T -= D; k.calm = Math.max(0, k.calm - D); let foe = null, fd = 9;
      if (!far) for (const e of Swarm.danger) { const l = k.at.distanceTo(e.p) - e.r; if (l < fd) { fd = l; foe = e; } }
      if (foe && fd < 1.7 + Math.min(1.4, (foe.sp || 0) * 0.6) && !(k.mode === 'swim' && k.calm)) { a.subVectors(k.at, foe.p); if (this.aim(k, Math.atan2(a.x, a.z), 1.1, 5, 11)) { k.mode = 'swim'; k.fast = 1; k.high = rnd(0.35, 0.9); k.T = 60; k.calm = rnd(5, 9); } else k.calm = 2; }
      else if (foe && fd < 6.5 && k.mode === 'stand' && !k.calm) { k.mode = 'watch'; k.T = rnd(7, 18); }
      if (k.mode === 'watch') { if (!foe || k.T < 0 || fd > 8) { k.mode = 'stand'; k.T = rnd(3, 9); k.calm = rnd(14, 30); } else { a.subVectors(foe.p, k.at); k.face = Math.atan2(a.x, a.z); } }
      if (k.mode === 'stand' && k.T < 0) { const r = Math.random(), [h, w] = this.home(k); if (r < 0.3 && this.aim(k, h, w, 0.25, 1.1)) { k.mode = 'walk'; k.T = 40; } else if (r < 0.62 && this.aim(k, h, w, 2, 7)) { k.mode = 'swim'; k.fast = 0; k.high = rnd(0.2, 0.8); k.T = 60; } else { current(k.at, t, b); k.face = Math.atan2(-b.x, -b.z) + rnd(-0.5, 0.5); k.T = rnd(6, 24); } }
      let vT = 0, hT = 0, face = k.face, W = 0.22; const L = Math.hypot(k.want.x - k.at.x, k.want.z - k.at.z);
      if (k.mode === 'walk' || k.mode === 'swim') { face = Math.atan2(k.want.x - k.at.x, k.want.z - k.at.z); const off = Math.abs(turnTo(face - k.yaw));
        if (k.mode === 'walk') { vT = 0.13 * s * smooth(1.1, 0.4, off); if (L < 0.2 * s + 0.02 || k.T < 0) { k.mode = 'stand'; k.face = k.yaw; k.T = rnd(5, 20); } }
        else { W = 0.75; const land = L < 0.55; hT = land ? 0 : k.high; vT = (k.fast ? 0.95 : 0.6) * s * smooth(2.2, 0.7, off) * (land ? 0.25 + 0.75 * smooth(0.05, 0.55, L) : 1); if (k.alt < 0.02 && !land) vT *= 0.35; if (L < 0.14) { vT = 0; face = k.yaw; } if ((land && k.alt < 0.012 && k.fold < 0.05) || k.T < 0) { k.mode = 'stand'; k.face = k.yaw; k.T = rnd(6, 22); } } }
      // nothing here is sudden: speed, turning and height all change slowly
      k.v += clamp(vT - k.v, -0.4 * s * D, 0.34 * s * D); const wT = clamp(turnTo(face - k.yaw) * 0.9, -W, W); k.om += (wT - k.om) * (1 - Math.exp(-D * 1.8)); if (k.mode !== 'swim' && Math.abs(k.om) < 0.012) k.om *= Math.exp(-D * 3); k.yaw += k.om * D;
      const aT = clamp((hT - k.alt) * 0.7, -0.16, 0.13); k.va += (aT - k.va) * (1 - Math.exp(-D * 1.5)); k.alt = Math.max(0, k.alt + k.va * D); if (!k.alt) k.va = Math.max(0, k.va);
      const up = smooth(0.0, 0.05, k.alt), legs = STILT * s, step = k.v * (1 - up) + Math.abs(k.om) * 0.16 * s * (1 - up); k.g = (k.g + (D * step) / (legs * 0.3 * 0.637)) % TAU; k.walk += (Math.min(1, step / (0.035 * s)) - k.walk) * (1 - Math.exp(-D * 3)); const go = k.v * lerp(Math.abs(Math.cos(k.g)) / 0.637, 1, up); // on its stilts it moves on in small pushes, and each foot stays where it is while it carries the fish
      k.at.x += Math.sin(k.yaw) * go * D; k.at.z += Math.cos(k.yaw) * go * D; if (up > 0.5) { current(k.at, t, b); k.at.x += b.x * 0.15 * D; k.at.z += b.z * 0.15 * D; }
      if (!far || k.first !== 1) { const e = 0.12 * s + 0.03, { x, y, z } = k.at, h = this.under(x, y, z); n.set(this.under(x - e, h, z) - this.under(x + e, h, z), 2 * e, this.under(x, h, z - e) - this.under(x, h, z + e)).normalize(); n.lerp(UP, 0.35 + 0.65 * up).normalize(); const f = k.first ? 1 - Math.exp(-D * 3.5) : 1; k.at.y += (h - k.at.y) * f; k.n.lerp(n, f).normalize(); k.first = 1; }
      k.fold += clamp((k.mode === 'swim' && hT > 0 && k.alt > 0.045 ? 1 : 0) - k.fold, -0.75 * D, 0.6 * D); const pT = clamp(k.va / Math.max(0.1, k.v + 0.05), -0.32, 0.32) * up; k.pitch += (pT - k.pitch) * (1 - Math.exp(-D * 2));
      k.sw = (k.sw + D * TAU * (0.35 + 0.62 * (k.v / s) * 1.5)) % 6283.18; k.amp += ((up * clamp(0.55 + 1.5 * k.v / s, 0, 2)) - k.amp) * (1 - Math.exp(-D * 2)); if ((k.gape -= D) < 0) k.gape = rnd(9, 30); k.mouth += ((k.gape < 1.5 ? 0.7 : k.mode === 'watch' ? 0.16 : 0.04) - k.mouth) * (1 - Math.exp(-D * 2.6));
      a.set(Math.sin(k.yaw), 0, Math.cos(k.yaw)); a.addScaledVector(k.n, -a.dot(k.n)).normalize(); a.addScaledVector(k.n, k.pitch).normalize(); M.lookAt(a, O, n.copy(k.n).addScaledVector(a, -k.n.dot(a)).normalize()); k.q.setFromRotationMatrix(M); if (Math.abs(k.om) > 0.02 && up > 0) k.q.multiply(q.setFromAxisAngle(b.set(0, 0, 1), -k.om * 0.35 * up));
      const i = k.i * 4; LG[i] = k.g; LG[i + 1] = k.walk; LG[i + 2] = k.mouth; LG[i + 3] = smooth(0, 1, k.fold); b.copy(k.at).addScaledVector(k.n, legs).addScaledVector(UP, k.alt - 0.012 * s * k.walk * (1 - up) * Math.sin(k.g * 2) ** 2 + 0.006 * s * Math.sin(t * 0.8 + k.ph) * up); pod.pose(k, b, k.q, s, [k.sw, k.amp, clamp(k.om * 0.9, -0.7, 0.7), 0]); k.f.set(0, 0, 1).applyQuaternion(k.q);
    }
    pod.lg.needsUpdate = true;
  }
}
