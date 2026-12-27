// The dive: leaving the boat, how the water slows and carries a body, straps and hoses that float, and the splash.
import { T, U, FILM, lerp, clamp, smooth, noise, lite } from './geo.js';
import { rock, slope } from './terrain.js';
import { waveH } from './water.js';

const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), n = V(), a = V(), b = V(), c = V(), ease = (k) => { k = clamp(k); return k * k * (3 - 2 * k); };

/* ---------- the big step ---------- */
// One leg swings far out in front, and he goes over the edge on the other foot, which stays where it is on the deck until it leaves. Then only gravity acts, until the water takes his weight.
// q counts the pictures (js/frames.js): 1 on the edge, 2 the step, 3 in the air, 4 his feet touch the water, 5 up to his waist. 6 to 8 are under water.
const STEP = 0.66, TALL = 1.60;
export class Stride {
  // eye: where his eyes are. yaw: which way he looks. ship: the boat. at: the toes of the foot he stands on, in the boat's own metres. span(q, o): how his eyes are placed over those toes (x to his left, y up, z ahead)
  constructor(eye, yaw, ship, at, span) {
    Object.assign(this, { yaw, ship, at: at.clone(), span, s: 0, q: 1, foot: 1, p: eye.clone(), v: V(), was: V(), J: V(), off: V(), touched: false }); this.off.subVectors(eye, this.over(1, V()));
  }
  over(q, o) { this.J.copy(this.at).applyMatrix4(this.ship.matrixWorld); this.span(q, o); const s = -Math.sin(this.yaw), c = -Math.cos(this.yaw); return o.set(this.J.x + c * o.x + s * o.z, this.J.y + o.y, this.J.z - s * o.x + c * o.z); } // where his eyes are while he stands on that foot
  step(dt) {
    this.was.copy(this.p); this.s += dt; const top = waveH(this.p.x, this.p.z, U.time.value);
    if (this.foot) { const k = clamp(this.s / STEP); this.q = 1 + 1.25 * k ** 1.75; this.over(this.q, this.p).addScaledVector(this.off, 1 - ease(k * 1.4)); if (dt > 0) this.v.subVectors(this.p, this.was).divideScalar(dt); if (k >= 1) { this.foot = 0; this.a = 0; const h = Math.hypot(this.v.x, this.v.z) || 1, go = clamp(h, 1.25, 1.6) / h; this.v.set(this.v.x * go, 0.55, this.v.z * go); } return; }
    this.a += dt; const n = 3, h = dt / n; let deep = 0; for (let i = 0; i < n; i++) { deep = top - (this.p.y - TALL); const w = clamp(deep / TALL), sp = this.v.length(); this.v.y -= 9.81 * (1 - 0.9 * w) * h; this.v.multiplyScalar(1 / (1 + 0.42 * w * sp * h)); this.p.addScaledVector(this.v, h); }
    const w = deep - 0.3, to = w < 0 ? Math.max(lerp(2.25, 3, ease(this.a / 0.2)), 4 + Math.max(-1, w / 0.9)) : 4 + Math.min(1, w / 0.7) + 0.35 * clamp((w - 0.7) / 0.6); this.q = Math.max(this.q, Math.min(to, this.q + dt * 9));
  }
  tip(o) { return o.copy(this.p).setY(this.p.y - TALL); } // what gets wet first: his feet
}

/* ---------- through the water ---------- */
// Drag grows with the square of the speed: a fast body slows quickly, a slow one glides on for a long time. Sideways there is much more body in the way.
// want: the speed he works for. body: which way he lies in the water. push: how hard he works right now (1 is steady).
export function swim(v, want, body, dt, push = 1) {
  const top = want.length(), h = dt / 2; for (let i = 0; i < 2; i++) {
    const sp = v.length(), along = v.dot(body); a.copy(body).multiplyScalar(along); b.subVectors(v, a); // a: along the body, b: across it
    if (top > 0.05) { const kA = 1.55, dir = c.copy(want).divideScalar(top), q = v.dot(dir); n.copy(v).addScaledVector(dir, -q); v.addScaledVector(dir, kA * (top * push - (sp / top) * q) * h); v.addScaledVector(n, -clamp((1.5 + 0.35 * sp) * h, 0, 0.5)); } // fins push him, the water holds him back, and he carves round in a turn
    else { v.addScaledVector(a, -clamp((0.1 + 0.36 * Math.abs(along)) * h, 0, 0.5)); v.addScaledVector(b, -clamp((0.45 + 0.95 * b.length()) * h, 0, 0.5)); }
  }
  return v;
}
// A body that is faster than it can swim (after a jump) is slowed down by the water; gliding, its way bends to where the body points.
export function plunge(v, body, dt, drag = 0.36) { const sp = v.length(); if (sp < 1e-3) return; const s2 = sp / (1 + drag * sp * dt); a.copy(v).divideScalar(sp).lerp(body, 1 - Math.exp(-dt * 3.0)).normalize(); v.copy(a).multiplyScalar(s2 * Math.exp(-0.1 * dt)); }
// Close to rock he brakes before he touches it.
export function cushion(p, v, dt, gap, soft = 1.1) { const d0 = rock(p.x, p.y, p.z); if (d0 > gap + soft + 0.4) return; const d = slope(p.x, p.y, p.z, n), into = -v.dot(n); if (into > 0 && d < gap + soft) { const k = 1 - clamp((d - gap) / soft); v.addScaledVector(n, into * (1 - Math.exp(-dt * 7.5 * k * (0.6 + into * 0.5)))); } }

/* ---------- loose strap ends: chains of points with a little weight, pulled along by him and held back by the water ---------- */
const BLACK = [0.012, 0.014, 0.016], BLUE = [0.012, 0.085, 0.62];
// bone, where it is sewn on (he stands upright, y up, z to the front, x to his left), which way it leaves, length, width, thickness, colour, weight in water, wall: [axis, side, limit] it can't go through
const KIT = [
  { b: 'chest', p: [0.094, 1.290, 0.150], d: [0.1, -1, 0.35], L: 0.15, w: 0.020, h: 0.003, c: BLACK, tip: BLUE, g: -0.5, wall: [2, 1, 0.14] },
  { b: 'chest', p: [-0.114, 1.300, 0.143], d: [-0.1, -1, 0.35], L: 0.13, w: 0.020, h: 0.003, c: BLACK, tip: BLUE, g: -0.5, wall: [2, 1, 0.135] },
  { b: 'hips', p: [0.055, 1.015, 0.162], d: [0.35, -1, 0.5], L: 0.24, w: 0.03, h: 0.0035, c: BLACK, tip: BLACK, g: -0.45, wall: [2, 1, 0.13] },
  { b: 'footL', p: [0.135, 0.075, -0.035], d: [0.5, 0.3, -1], L: 0.055, w: 0.016, h: 0.003, c: BLACK, tip: BLACK, g: -0.3 },
  { b: 'footR', p: [-0.135, 0.075, -0.035], d: [-0.5, 0.3, -1], L: 0.055, w: 0.016, h: 0.003, c: BLACK, tip: BLACK, g: -0.3 },
];
const N = 8;
export class Straps {
  constructor(scene, body) { // body: the diver, with his bones
    this.body = body; const U0 = body.userData, H = U0.H; H.updateWorldMatrix(true, true); this.t = 0; const R0 = {}; for (const [k, o] of Object.entries(U0.bones)) R0[k] = U0.rest[k];
    this.list = (U0.kit?.STRAPS || KIT).map((k) => ({ ...k, bone: U0.bones[k.b], at: V(...k.p).sub(R0[k.b]), dir: V(...k.d).normalize(), side: V(0, 0, 1).cross(V(...k.d)).lengthSq() > 0.05 ? V(0, 0, 1).cross(V(...k.d)).normalize() : V(1), lim: k.wall ? k.wall[2] - R0[k.b].getComponent(k.wall[0]) : 0, x: Array.from({ length: N }, () => V()), v: Array.from({ length: N }, () => V()), was: Array.from({ length: N }, () => V()), on: false }));
    const m = this.list.length, P = new Float32Array(m * N * 4 * 3), C = new Float32Array(m * N * 4 * 3), I = []; this.list.forEach((s, j) => { for (let i = 0; i < N; i++) { const tip = i >= N - 2 && s.tip !== s.c; for (let q = 0; q < 4; q++) C.set(tip ? s.tip : s.c, (j * N * 4 + i * 4 + q) * 3); if (i < N - 1) for (let q = 0; q < 4; q++) { const A = j * N * 4 + i * 4 + q, B = j * N * 4 + i * 4 + ((q + 1) % 4); I.push(A, B, A + 4, B, B + 4, A + 4); } } const e = j * N * 4 + (N - 1) * 4; I.push(e, e + 1, e + 2, e, e + 2, e + 3); });
    const g = this.g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3).setUsage(T.DynamicDrawUsage)); g.setAttribute('color', new T.BufferAttribute(C, 3)); g.setIndex(I); this.o = V(); this.mesh = new T.Mesh(g, new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, side: T.DoubleSide, flatShading: true })); this.mesh.frustumCulled = false; this.mesh.castShadow = !lite; scene.add(this.mesh);
  }
  // flow: how the water (or the wind) moves here; wet 0..1
  update(dt, t, { wet = 1, flow = null, show = true, has = null }) {
    this.mesh.visible = show; if (!show) { for (const s of this.list) s.on = false; return; } const h = Math.min(dt, 0.05) / 2, pos = this.g.attributes.position.array, U0 = this.body.userData, X = a, D = b, Q = c; let j = -1; const o = this.o.copy(this.body.position).round(); this.mesh.position.copy(o);
    for (const s of this.list) { j++; const M = s.bone.matrixWorld, seg = s.L / (N - 1), hid = has && !has[s.b.startsWith('foot') ? 'fins' : 'vest']; X.copy(s.at).applyMatrix4(M); D.copy(s.dir).transformDirection(M);
      if (!s.on || s.x[0].distanceToSquared(X) > 1) { for (let i = 0; i < N; i++) { s.x[i].copy(X).addScaledVector(D, seg * i); s.v[i].set(0, 0, 0); } s.on = true; }
      this.v0 ||= V(); this.v0.subVectors(X, s.x[0]); const from = (this.f0 ||= V()).copy(s.x[0]), ws = wet && X.y > -3 ? wet * smooth(0.05, -0.06, X.y - waveH(X.x, X.z, t)) : wet, kd = lerp(1.4, 11, ws), G = lerp(-9.8, s.g, ws), wob = lerp(0.35, 1.7, ws); /* what sticks out of the water hangs down again */
      for (let q = 1; q <= 2; q++) { s.x[0].copy(from).addScaledVector(this.v0, q / 2); s.x[1].lerp(Q.copy(s.x[0]).addScaledVector(D, seg), 0.7);
        for (let i = 1; i < N; i++) { const v = s.v[i], x = s.x[i], e = Math.exp(-kd * h), u = i / N, sp = v.length(); Q.copy(x); const fx = flow ? flow.x : 0, fy = flow ? flow.y : 0, fz = flow ? flow.z : 0; v.set(fx + (v.x - fx) * e, fy + (v.y - fy) * e, fz + (v.z - fz) * e); v.y += G * h; const k = wob * u * (0.5 + Math.min(2.2, sp) * 2.4), w = t * (2.3 + sp * 1.6) + i * 0.95 + j * 1.7; v.x += Math.sin(w) * k * h * 6; v.y += Math.sin(w * 0.83 + 1) * k * h * 3.5; v.z += Math.cos(w * 1.07) * k * h * 6; s.was[i].copy(Q); x.addScaledVector(v, h); }
        for (let r = 0; r < 4; r++) { for (let i = 1; i < N; i++) { const p = s.x[i - 1], x = s.x[i]; Q.subVectors(x, p); const l = Q.length() || 1e-5, e = (l - seg) / l; if (i === 1) x.addScaledVector(Q, -e); else { x.addScaledVector(Q, -e * 0.5); p.addScaledVector(Q, e * 0.5); } } s.x[0].copy(from).addScaledVector(this.v0, q / 2);
          if (s.wall) { const [ax, sg] = s.wall; this.mi ||= new T.Matrix4(); if (!r) this.mi.copy(M).invert(); for (let i = 1; i < N; i++) { Q.copy(s.x[i]).applyMatrix4(this.mi); const z = Q.getComponent(ax); if ((z - s.lim) * sg < 0) { Q.setComponent(ax, s.lim); s.x[i].copy(Q.applyMatrix4(M)); } } } }
        for (let i = 1; i < N; i++) { s.v[i].subVectors(s.x[i], s.was[i]).divideScalar(Math.max(h, 1e-4)); if (s.v[i].lengthSq() > 400) s.v[i].setLength(20); } }
      const S = (this.s0 ||= V()).copy(s.side).transformDirection(M), K = (this.k0 ||= V()), W = (this.w0 ||= V()); for (let i = 0; i < N; i++) { K.subVectors(s.x[Math.min(i + 1, N - 1)], s.x[Math.max(i - 1, 0)]).normalize(); S.addScaledVector(K, -S.dot(K)).normalize(); W.crossVectors(K, S); const w = hid ? 0 : s.w / 2, th = hid ? 0 : s.h / 2; for (let q = 0; q < 4; q++) { const A = q === 0 || q === 3 ? 1 : -1, B = q < 2 ? 1 : -1, z = (j * N * 4 + i * 4 + q) * 3; pos[z] = s.x[i].x - o.x + S.x * w * A + W.x * th * B; pos[z + 1] = s.x[i].y - o.y + S.y * w * A + W.y * th * B; pos[z + 2] = s.x[i].z - o.z + S.z * w * A + W.z * th * B; } }
    }
    this.g.attributes.position.needsUpdate = true;
  }
}

/* ---------- the splash: drops that fly up and fall back, and a patch of foam ---------- */
// White water: soft clouds full of tiny bubbles. Out of the water they fly up in a crown and fall back; under water they roll up along him to the surface.
class Froth {
  constructor(scene) {
    const N = this.N = lite ? 60 : 130, g = new T.BufferGeometry(); this.p = new Float32Array(N * 3).fill(-9999); this.q = new Float32Array(N * 3); this.o = Array.from({ length: N }, () => ({ v: V(), t: 9, L: 1, s: 0.1, wet: 0 })); this.i = 0; this.live = 0; this.uL = { value: 1 };
    g.setAttribute('position', new T.BufferAttribute(this.p, 3)); g.setAttribute('q', new T.BufferAttribute(this.q, 3)); // q: size, how thick, seed
    this.m = new T.Points(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uHdr: U.hdr, uPx: U.px, uL: this.uL }, vertexShader: 'attribute vec3 q; uniform float uPx; varying float a, s; void main(){ vec4 m = modelViewMatrix * vec4(position, 1.); float d = -m.z; a = q.y * smoothstep(.25, 1.1, d); s = q.z; gl_PointSize = clamp(q.x * uPx / max(d, .3), 1., 420.); gl_Position = projectionMatrix * m; }',
      fragmentShader: `${FILM} uniform float uL; varying float a, s; float h2(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); } float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
      void main(){ vec2 p = gl_PointCoord * 2. - 1.; float c = cos(s * 6.3), e = sin(s * 6.3); p = mat2(c, e, -e, c) * p; vec2 w = p + s * 37.; float n = n2(w * 2.1) * .6 + n2(w * 4.7) * .4, b = n2(w * 15.), k = smoothstep(1., .25, length(p) + (n - .5) * .9) * (.55 + .75 * b * b) * a; if (k < .012) discard; gl_FragColor = vec4(film(mix(vec3(.62, .84, .90), vec3(1.), n * .6 + b * .4) * uL), min(k, .9)); }` }));
    this.m.frustumCulled = false; this.m.renderOrder = 6; this.m.visible = false; scene.add(this.m);
  }
  add(x, y, z, v, size, life, wet) { const j = this.i++ % this.N, o = this.o[j]; this.p.set([x, y, z], j * 3); o.v.copy(v); o.t = 0; o.L = life; o.s = size; o.wet = wet; this.q[j * 3 + 2] = Math.random(); this.live = 0.1; this.m.visible = true; }
  update(dt, t) {
    if (!this.m.visible) return; let on = 0; for (let j = 0; j < this.N; j++) { const o = this.o[j], k = j * 3; if (o.t >= o.L) { this.q[k + 1] = 0; continue; } on++; o.t += dt; const u = clamp(o.t / o.L), p = this.p, top = waveH(p[k], p[k + 2], t);
      if (o.wet) { o.v.multiplyScalar(Math.exp(-dt * 3.2)); o.v.y += dt * 3.4; if (p[k + 1] > top - 0.06) { o.v.y = 0; p[k + 1] = top - 0.06; } } else { o.v.multiplyScalar(Math.exp(-dt * 0.9)); o.v.y -= 9.8 * dt; if (o.v.y < 0 && p[k + 1] < top) o.t = o.L; }
      p[k] += o.v.x * dt; p[k + 1] += o.v.y * dt; p[k + 2] += o.v.z * dt; this.q[k] = o.s * (1 + (o.wet ? 1.5 : 1.9) * Math.sqrt(u)); this.q[k + 1] = smooth(0, 0.07, u) * (1 - u) ** 1.4 * (o.wet ? 0.85 : 0.8); }
    this.m.geometry.attributes.position.needsUpdate = this.m.geometry.attributes.q.needsUpdate = true; if (!on) this.m.visible = false;
  }
}
export class Splash {
  constructor(scene) {
    this.froth = new Froth(scene);
    const M = this.M = lite ? 150 : 320, g = new T.BufferGeometry(); this.p = new Float32Array(M * 3).fill(-9999); this.s = new Float32Array(M); this.v = Array.from({ length: M }, () => V()); this.i = 0; this.left = 0; this.age = 99;
    g.setAttribute('position', new T.BufferAttribute(this.p, 3)); g.setAttribute('size', new T.BufferAttribute(this.s, 1)); const vis = { uHdr: U.hdr, uPx: U.px };
    this.drops = new T.Points(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: vis, vertexShader: 'attribute float size; uniform float uPx; varying float a; void main(){ vec4 m = modelViewMatrix * vec4(position, 1.); float s = size * uPx / max(-m.z, .3); a = min(1., s / 1.6); gl_PointSize = clamp(s, 1.6, 60.); gl_Position = projectionMatrix * m; }', fragmentShader: `${FILM} varying float a; void main(){ vec2 q = gl_PointCoord * 2. - 1.; float r = dot(q, q); if (r > 1.) discard; float h = smoothstep(.5, 0., length(q - vec2(-.3, -.35))); gl_FragColor = vec4(film(mix(vec3(.72, .88, .93), vec3(1.), h)), a * (.42 + .5 * h) * (1. - r * r)); }` }));
    this.foamU = { uHdr: U.hdr, uT: U.time, uAge: { value: 99 }, uK: { value: 1 } }; const f = new T.PlaneGeometry(1, 1, 24, 24).rotateX(-Math.PI / 2);
    this.foam = new T.Mesh(f, new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: this.foamU, vertexShader: 'varying vec2 q; void main(){ q = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: `${FILM} varying vec2 q; uniform float uT, uAge, uK; float h2(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); } float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
      void main(){ float r = length(q), w = n2(q * 5. + uT * .3) * .6 + n2(q * 13. - uT * .4) * .4, R = mix(.25, .8, 1. - exp(-uAge * 1.5)); float body = smoothstep(R + .22 * w, R * .35, r) * smoothstep(.30 + uAge * .13, .72, w), ring = smoothstep(.12, 0., abs(r - R)) * .7 * exp(-uAge * 1.3); float a = (body * .85 + ring * w) * exp(-uAge * .42) * smoothstep(0., .1, uAge) * uK; if (a < .01) discard; gl_FragColor = vec4(film(vec3(.93, .98, 1.)), min(a, .92)); }` }));
    for (const o of [this.drops, this.foam]) { o.frustumCulled = false; o.renderOrder = 7; o.visible = false; scene.add(o); }
  }
  // v: how he goes in. big: how much water he throws up
  hit(x, y, z, v, big = 1) { this.at = [x, z]; this.age = 0; this.left = 0.34; this.big = big; this.dir = v.clone(); this.y = y; this.foamU.uK.value = Math.min(1, 0.6 + big * 0.4); this.drops.visible = this.foam.visible = true; }
  // air that he dragged down with him, near this place on his body
  air(p, v, size, light) { this.froth.uL.value = light; this.froth.add(p.x, p.y, p.z, v, size, 0.7 + 0.7 * Math.random(), 1); }
  update(dt, t) {
    this.froth.update(dt, t); if (this.age > 9) { if (this.drops.visible) this.drops.visible = this.foam.visible = false; return; } this.age += dt; const [X, Z] = this.at, R = Math.random;
    if (this.left > 0) { this.left -= dt; const k = this.left / 0.34, m = Math.ceil(this.M * 0.8 * (dt / 0.34) * this.big); if (this.left > 0.08) { this.froth.uL.value = 1; for (let i = Math.ceil((lite ? 90 : 200) * dt * this.big); i > 0; i--) { const w = R() * 6.283, o = 0.5 + 1.3 * R(), r = 0.12 + 0.2 * R(); b.set(Math.cos(w) * o + this.dir.x * 0.12, (1.2 + 2.6 * R()) * Math.sqrt(this.big), Math.sin(w) * o + this.dir.z * 0.12); this.froth.add(X + Math.cos(w) * r, this.y + 0.03, Z + Math.sin(w) * r, b, 0.09 + 0.10 * R(), 0.45 + 0.4 * R(), 0); } } for (let i = 0; i < m; i++) { const j = this.i++ % this.M, w = R() * 6.283, up = 1.4 + 3.9 * R() * R() * (0.5 + 0.5 * k), out = 0.35 + 1.5 * R(), r = 0.1 + 0.22 * R(); this.p.set([X + Math.cos(w) * r, this.y + 0.02, Z + Math.sin(w) * r], j * 3); this.v[j].set(Math.cos(w) * out + this.dir.x * 0.12, up * Math.sqrt(this.big), Math.sin(w) * out + this.dir.z * 0.12); this.s[j] = (0.011 + 0.04 * R() ** 3) * (0.8 + 0.4 * this.big); } }
    const e = Math.exp(-dt * 0.55); for (let j = 0; j < this.M; j++) { const k = j * 3; if (this.p[k + 1] < -999) continue; const v = this.v[j]; v.multiplyScalar(e); v.y -= 9.8 * dt; this.p[k] += v.x * dt; this.p[k + 1] += v.y * dt; this.p[k + 2] += v.z * dt; if (v.y < 0 && this.p[k + 1] < waveH(this.p[k], this.p[k + 2], t)) this.p[k + 1] = -9999; }
    this.drops.geometry.attributes.position.needsUpdate = this.drops.geometry.attributes.size.needsUpdate = true; this.foamU.uAge.value = this.age;
    const g = this.foam.geometry.attributes.position, S = 2.1 * Math.sqrt(this.big); for (let i = 0; i < g.count; i++) { const x = (this.fx ||= Float32Array.from({ length: g.count }, (_, q) => g.getX(q)))[i] * S * 2, z = (this.fz ||= Float32Array.from({ length: g.count }, (_, q) => g.getZ(q)))[i] * S * 2; this.w1 ||= g.array.slice(); this.w1[i * 3] = X + x; this.w1[i * 3 + 1] = waveH(X + x, Z + z, t) + 0.025; this.w1[i * 3 + 2] = Z + z; } g.array.set(this.w1); g.needsUpdate = true;
  }
}
