// Standing and walking on the sea floor, for the diver and for the metal suit. Hold Down near flat sand: he sinks upright, and his feet take his weight.
// He walks against the water, so he is slow, and it takes him a moment to get going and to stop. Up pushes him off again.
import { T, clamp, lerp, smooth } from './geo.js'; import { glide } from './gait.js'; import { collide } from './physics.js';
const TALL = { scuba: 1.62, suit: 1.66 }, PACE = { scuba: [0.80, 1.22], suit: [0.62, 0.94] }, SOLE = [0.21, 0.36], STEEP = 0.55; // eyes above his soles. walking and hurrying, in metres a second. the steepest sand he can walk on
const V = () => new T.Vector3(), ease = (k) => { k = clamp(k); return k * k * (3 - 2 * k); }, wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), f0 = {}, f1 = {}, f2 = {}, f3 = {}, a = V(), was = V();

// The prints his feet leave: the edge toward the light is in shade, the other edge is bare. The water fills them up again in about a minute.
class Prints {
  constructor(scene, n = 40) {
    this.n = n; this.i = 0; const g = new T.InstancedBufferGeometry(), q = new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2); g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('uv', q.attributes.uv); this.age = new T.InstancedBufferAttribute(new Float32Array(n * 3).fill(1e9), 3).setUsage(T.DynamicDrawUsage); g.setAttribute('age', this.age); // age: when it was made, left or right, boot of the suit
    this.u = { uT: { value: 0 } }; this.m = new T.InstancedMesh(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6, uniforms: this.u,
      vertexShader: `attribute vec3 age; uniform float uT; varying vec2 p; varying float vA, vB; void main(){ float t = uT - age.x; p = uv * 2. - 1.; p.x *= age.y; vB = age.z; vec4 m = modelViewMatrix * instanceMatrix * vec4(position, 1.); vA = (t < 0. ? 0. : smoothstep(0., .5, t) * (1. - smoothstep(14., 62., t))) * smoothstep(26., 9., -m.z); gl_Position = projectionMatrix * m; }`,
      fragmentShader: `varying vec2 p; varying float vA, vB; float sole(vec2 q){ float w = mix(mix(.50, .40, smoothstep(-.8, -.1, q.y)), .74, smoothstep(-.15, .5, q.y)); w = mix(w, .74, vB); float c = mix(.10 * smoothstep(-.4, .5, q.y), 0., vB); vec2 d = vec2((q.x - c) / w, q.y / .88); return 1. - smoothstep(.80, 1.06, pow(pow(abs(d.x), 3.) + pow(abs(d.y), 3.6), .30)); }
        void main(){ if (vA < .004) discard; float a = sole(p), e = sole(p + vec2(.10, .055)), b = sole(p * .82); float ribs = .5 + .5 * sin(p.y * mix(34., 22., vB)); float dark = clamp(a * .27 + max(0., a - e) * .62 + a * b * ribs * .12, 0., .68); gl_FragColor = vec4(vec3(.05, .035, .02) * .4, dark * vA); }` }), n); this.m.frustumCulled = false; this.m.renderOrder = 1; this.m.count = n; this.m.visible = false; scene.add(this.m);
  }
  add(t, f, x, z, yaw, side, heavy, sole = SOLE) { const i = this.i++ % this.n, y = UPV.set(f.nx, 1, f.nz).normalize(), fw = FW.set(Math.sin(yaw), 0, Math.cos(yaw)); fw.addScaledVector(y, -fw.dot(y)).normalize(); const r = RT.crossVectors(y, fw), k = heavy ? sole : [0.125, 0.30]; MM.makeBasis(r.multiplyScalar(k[0]), y, fw.multiplyScalar(-k[1])); MM.setPosition(x, f.y + 0.006, z); this.m.setMatrixAt(i, MM); this.m.instanceMatrix.needsUpdate = true; this.age.setXYZ(i, t, side, heavy ? 1 : 0); this.age.needsUpdate = true; this.last = t; this.m.visible = true; }
  tick(t) { this.u.uT.value = t; if (this.m.visible && t - this.last > 64) this.m.visible = false; }
}
const UPV = V(), FW = V(), RT = V(), MM = new T.Matrix4();

export class Wade {
  // o: { P, bed (the sea floor), sand() , thud(k, heavy), jeep }
  constructor(o) { this.o = o; this.way = 'off'; this.w = 0; this.t = 0; this.rest = 0; this.y = 0; this.push = { x: 0, z: 0 }; this.bend = 0; this.bendV = 0; this.held = 0; this.near = 9; this.look = 0; this.feet = [{ on: true }, { on: true }]; this.S = null; this.id = 'scuba'; this.nx = this.nz = 0; this.fit(); }
  // the metal suit that is worn: its size, where the eyes and the hips are, how far the leg reaches, the ankle over the ground, the ends of the boot, how slow a step is, how fast he goes, and how big his prints are
  fit({ z = 1, tall = 1.66, ahead = 0.05, up = 0.715, x = 0.112, leg = 0.782, ankle = 0.150, toe = 0.17, heel = -0.11, slow = 1, pace = PACE.suit, sole = SOLE } = {}) { this.m = { z, tall, ahead, up, x, leg, ankle, toe, heel, slow, pace, sole }; this.face = null; }
  get on() { return this.way !== 'off'; }
  get foot() { return this.way === 'walk' || this.way === 'up'; } // his weight is on his feet
  get stand() { return ease(this.w); }
  under(x, z, y, o) { return this.o.bed().floor(x, z, y, o); }
  rise(x, z) { const f = this.under(x, z, this.y + 0.9, f3); return f && Math.abs(f.y - this.y) < 0.7 ? f.y - this.y : 0; } // how much higher the sand is there than under his body
  quit() { this.way = 'off'; this.t = 0; this.rest = 0.5; this.S = null; this.push.x = this.push.z = 0; }
  drop() { this.quit(); this.w = 0; this.bend = this.bendV = 0; } // another gear, or back on the boat
  leave() { if (this.way === 'walk' && this.t > 0.5) { this.way = 'up'; this.t = 0; return true; } if (this.way === 'down') this.quit(); return false; }
  // face: which way the suit points, when it does not follow his eyes at once.
  // k: { f, r, u: what the keys ask for, fast, id, free: he can start walking now, falls: he comes down by his own weight, without a key, slack: how much of his pace is left while he turns }. Gives back true while his feet decide where he goes
  tick(dt, k) {
    this.now = k.t; this.marks?.tick(k.t); const { P } = this.o, tall = k.id === 'suit' ? this.m.tall * this.m.z : TALL[k.id], p = P.pos, v = P.vel; this.rest = Math.max(0, this.rest - dt); this.held = k.free && (k.falls || k.u < 0) ? this.held + dt : 0; if (this.on && k.id !== this.id) this.drop();
    { const h = dt / 2; for (let i = 0; i < 2; i++) { this.bendV += (-this.bend * 60 - this.bendV * 11) * h; this.bend = clamp(this.bend + this.bendV * h, -0.05, 0.85); } } // his knees give way when he lands, and straighten slowly
    if (!tall) { this.near = 9; return false; }
    if (this.way === 'off') {
      this.w = Math.max(0, this.w - dt / 0.8); if ((this.look -= dt) < 0) { this.look = 0.2; const f = this.under(p.x, p.z, p.y, f0); this.near = f && Math.hypot(f.nx, f.nz) < 0.46 ? p.y - f.y : 9; }
      if (this.held < 0.12 || this.rest > 0 || this.near > (k.falls ? tall + 0.9 : 3.2) || Math.hypot(v.x, v.z) > 3.4 || p.y > -tall - 0.7) return false; const f = this.under(p.x, p.z, p.y, f0); if (!f || Math.hypot(f.nx, f.nz) > 0.46) return false; this.way = 'down'; this.id = k.id; this.t = 0; this.y = f.y; this.held = 0;
    }
    this.t += dt; const f = this.under(p.x, p.z, p.y, f0); if (!f || Math.hypot(f.nx, f.nz) > STEEP + 0.12 || p.y - f.y > tall + 2) { this.quit(); return false; } this.nx = lerp(this.nx, f.nx, 1 - Math.exp(-dt * 6)); this.nz = lerp(this.nz, f.nz, 1 - Math.exp(-dt * 6));
    if (this.way === 'down') return this.sink(dt, k, f, tall);
    const step = this.way === 'walk' && (k.id === 'suit' || this.t > 0.25) && k.go ? (k.id === 'suit' ? this.m.pace : PACE.scuba)[k.fast ? 1 : 0] * (k.slack ?? 1) : 0, s = Math.sin(P.yaw), c = Math.cos(P.yaw), q = Math.max(1, Math.hypot(k.f, k.r)); let wx = ((-s * k.f + c * k.r) / q) * step, wz = ((-c * k.f - s * k.r) / q) * step;
    { const up = -(wx * f.nx + wz * f.nz); if (step && up !== 0) { const m = up > 0 ? 1 - 0.85 * smooth(0.14, STEEP, up / Math.hypot(wx, wz)) : 1 - 0.3 * smooth(0.2, 0.6, -up / Math.hypot(wx, wz)); wx *= m; wz *= m; } } // uphill he is slower
    glide(v, this.push, wx, wz, dt * (k.id === 'suit' ? 0.34 / this.m.slow : 0.46)); v.y = 0; was.copy(p); p.x += v.x * dt; p.z += v.z * dt;
    a.copy(p); collide(a, v, k.id === 'suit' ? 0.6 : 0.42, 2e4); v.y = 0; p.x = a.x; p.z = a.z; for (const h of [0.45, 1.05]) { a.set(p.x, f.y + h, p.z); this.o.bed().crowd.solid(a, k.id === 'suit' ? 0.42 : 0.28, a); p.x = a.x; p.z = a.z; } { const L = Math.hypot(p.x - was.x, p.z - was.z), m = (0.25 + Math.hypot(v.x, v.z) * 1.6) * dt; if (L > m && L > 0) { p.x = was.x + ((p.x - was.x) * m) / L; p.z = was.z + ((p.z - was.z) * m) / L; } } // rocks and corals are in the way
    const g = this.under(p.x, p.z, f.y + 1, f1); if (!g || g.y < f.y - 0.45) { this.quit(); return false; } if (g.y > f.y + 0.4) { p.x = was.x; p.z = was.z; v.x = v.z = 0; } else { this.y += clamp((g.y - this.y) * (1 - Math.exp(-dt * 10)), -1.4 * dt, 1.4 * dt); }
    if (k.id === 'suit') this.tread(dt); p.y = this.y + tall - (this.S ? this.S.drop : 0); this.w = Math.min(1, this.w + dt * 2);
    if (this.way === 'walk' && k.u > 0 && this.t > 0.3) { this.way = 'up'; this.t = 0; } if (this.way === 'up') { this.bend = Math.max(this.bend, 0.3 * ease(this.t / 0.22)); if (this.t > 0.3) { v.y = k.falls !== undefined ? 0.35 : k.id === 'scuba' ? 1.9 : 1.6; this.puff(1.1, 0.16); this.o.thud(0.8, k.id === 'suit'); this.quit(); this.rest = 1; } }
    return true;
  }
  // he comes down upright: his legs go under him as far as there is room, and he reaches for the sand with his feet
  sink(dt, k, f, tall) {
    const { P } = this.o, p = P.pos, v = P.vel, h = p.y - f.y, to = f.y + tall - p.y, room = this.id === 'suit' ? 1 : Math.asin(clamp(h / tall)) / (Math.PI / 2); if (k.u > 0 || this.t > 5) { this.quit(); return false; }
    this.w = Math.min(Math.max(room, this.w), this.w + dt / 0.9); const e = 1 - Math.exp(-dt * 4), g = Math.exp(-dt * 1.6), ready = smooth(0.35, 0.85, this.w); v.x *= g; v.z *= g; v.y = lerp(v.y, clamp(to * 2.6, -1.25 * lerp(0.35, 1, ready), 0.95), e); was.copy(p); p.addScaledVector(v, dt); a.copy(p); collide(a, v, 0.42, 2e4); p.x = a.x; p.z = a.z; this.y = f.y;
    if (this.w > 0.9 && Math.abs(f.y + tall - p.y) < 0.07) { const hit = Math.max(0, -v.y); this.way = 'walk'; this.t = 0; this.y = f.y; p.y = f.y + tall; v.y = 0; this.push.x = this.push.z = 0; this.bendV = 1.6 + 2.6 * hit; this.landed = true; this.puff(0.55 + 0.45 * hit, this.id === 'suit' ? 0.24 : 0.14); this.o.thud(0.5 + 0.5 * hit, this.id === 'suit'); }
    return true;
  }
  puff(k, wide) { const { P } = this.o, s = Math.sin(P.yaw), c = Math.cos(P.yaw), r = this.id === 'suit' ? 0.17 : 0.10; for (const g of [1, -1]) this.o.sand()?.kick(P.pos.x + c * g * r - s * 0.05, this.y + 0.1, P.pos.z - s * g * r - c * 0.05, 0, 0, k, wide, 1.2); }
  // a foot comes down or goes up. x, z: where. vx, vz: which way he goes
  print(x, z, yaw, side, heavy) { const f = this.under(x, z, this.y + 0.9, f2); if (f && f.bare < 0.35 && Math.abs(f.y - this.y) < 0.6) (this.marks ||= new Prints(this.o.scene)).add(this.now, f, x, z, yaw, side, heavy, this.m.sole); }
  dust(down, x, z, sp, vx, vz, heavy) { const m = heavy ? 1.7 : 1, S = this.o.sand(); if (!S) return; const y = this.y + 0.3; if (down) S.kick(x, y, z, vx * 0.28, vz * 0.28, (0.50 + 0.50 * Math.min(1.4, sp)) * m, heavy ? 0.20 : 0.095, 1); else S.kick(x, y, z, -vx * 0.16, -vz * 0.16, (0.30 + 0.35 * Math.min(1.4, sp)) * m, heavy ? 0.16 : 0.08, 0.7); }
  // the diver's own feet (js/gait.js): each time one touches the sand or leaves it
  watch(F) { const { P } = this.o, sp = Math.hypot(P.vel.x, P.vel.z); F.forEach((f, i) => { const w = this.feet[i], on = f.on && !f.lift; if (this.foot && on !== w.on && f.x !== null && this.t > 0.1) { this.dust(on, on ? f.x : f.a.x, on ? f.z : f.a.z, Math.max(0.25, sp), P.vel.x, P.vel.z, false); if (on) { this.o.thud(0.18 + 0.2 * sp, false); this.print(f.x - Math.sin(f.yaw) * 0.055, f.z - Math.cos(f.yaw) * 0.055, f.yaw, i ? -1 : 1, false); } } w.on = on; }); }
  /* ---------- the metal suit ---------- */
  // each boot stays where it is put. When it is far enough behind him it is lifted and swung forward, slowly, and put down with all its weight
  tread(dt) {
    const { P, } = this.o, { z: Q, tall: E, ahead: AH, up: UP, x: HX, leg: LG, ankle: AN, toe: TO, heel: HE, slow: SL } = this.m, p = P.pos, v = P.vel, yaw = (this.face ?? P.yaw) + Math.PI, s = Math.sin(yaw), c = Math.cos(yaw), sp = Math.hypot(v.x, v.z), go = clamp(sp / 0.55), tip = 0.19 * go, back = (AH + 0.06 * go) * Q, wide = lerp(HX * 1.5, HX * 1.23, go) * Q, home = (g, o) => o.set(p.x + c * g * wide - s * back, 0, p.z - s * g * wide - c * back), S = (this.S ||= { drop: 0, roll: 0, side: 0, foot: { 1: null, '-1': null }, last: -1, T: 0.7 });
    for (const g of [1, -1]) if (!S.foot[g]) { home(g, a); S.foot[g] = { x: a.x, z: a.z, yaw, k: -1, up: 0, pitch: 0, heel: 0, tip: 0 }; } const F = S.foot, busy = F[1].k >= 0 || F[-1].k >= 0, off = (g) => { home(g, a); return Math.hypot(F[g].x - a.x, F[g].z - a.z) + Math.abs(wrap(yaw - F[g].yaw)) * 0.22; };
    if (!busy) { const far = [1, -1].map(off), g = sp > 0.1 ? (Math.abs(far[0] - far[1]) > 0.12 ? (far[0] > far[1] ? 1 : -1) : -S.last) : far[0] > far[1] ? 1 : -1; if (off(g) > (sp > 0.1 ? 0.16 * Q : 0.10)) { const f = F[g]; Object.assign(f, { k: 0, x0: f.x, z0: f.z, yaw0: f.yaw }); S.T = lerp(0.74, 0.92, clamp(1.5 - sp * 1.6)) * SL; S.last = g; this.dust(false, f.x, f.z, Math.max(0.3, sp), v.x, v.z, true); } }
    let need = 0.02; for (const g of [1, -1]) { const f = F[g]; if (f.k >= 0) { f.k = Math.min(1, f.k + dt / S.T); home(g, a); const left = (1 - f.k) * S.T, e = ease(f.k), tx = a.x + v.x * (left + S.T * 0.5), tz = a.z + v.z * (left + S.T * 0.5); f.x = lerp(f.x0, tx, e); f.z = lerp(f.z0, tz, e); f.yaw = f.yaw0 + wrap(yaw - f.yaw0) * e; f.up = 0.13 * Math.sin(Math.PI * f.k ** 0.85) ** 1.3 * clamp(0.35 + sp); f.pitch = 0.30 * Math.sin(Math.PI * clamp(f.k * 1.7)) * clamp(sp * 1.6) - 0.20 * Math.sin(Math.PI * clamp(f.k * 1.9 - 0.9)) * clamp(sp * 1.6); if (f.k >= 1) { f.k = -1; f.up = f.pitch = 0; this.dust(true, f.x, f.z, Math.max(0.35, sp), v.x, v.z, true); this.print(f.x + Math.sin(f.yaw) * 0.04, f.z + Math.cos(f.yaw) * 0.04, f.yaw, g, true); this.o.thud(0.35 + 0.3 * sp, true); this.bendV += 0.30 + 0.30 * go; } }
      f.y = this.rise(f.x, f.z) + f.up; const dx = f.x - p.x, dz = f.z - p.z, X = c * dx - s * dz - g * HX * Q, Z = s * dx + c * dz + (AH + UP * Math.sin(tip)) * Q; f.heel = lerp(f.heel, f.k < 0 ? 0.62 * smooth(0.10, 0.40, -Z) * go : 0, 1 - Math.exp(-dt * 8)); f.tip = f.pitch + f.heel; /* the boot behind him rolls over its toes */ need = Math.max(need, (E - UP * Math.cos(tip)) * Q - (f.y + (AN * Math.cos(f.tip) + (f.tip > 0 ? TO : HE) * Math.sin(f.tip)) * Q) - Math.sqrt(Math.max(0.2, (LG * Q) ** 2 - X * X - Z * Z))); }
    const q = 1 - Math.exp(-dt * 9), lift = F[1].k >= 0 ? -1 : F[-1].k >= 0 ? 1 : 0; S.drop = lerp(S.drop, clamp(need, lerp(0.015, 0.045, go), 0.32) + Math.max(0, this.bend) * 0.32, q); S.roll = lerp(S.roll, lift * 0.05 * clamp(0.3 + sp), 1 - Math.exp(-dt * 5)); S.side = lift * clamp(0.3 + sp); S.yaw = yaw;
  }
}
