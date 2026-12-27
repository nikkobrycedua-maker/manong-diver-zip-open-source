// Brings animals in and out as you swim past their homes, moves them, and notices when you see one.
import { T, detail, lite, depthMat, lerp, clamp, smooth, rng, TAU } from './geo.js';
import { PLAIN, bottomY, ground, wallS, pinS, rock, slope } from './terrain.js';
import { homes, floorHomes, layers, roam, band } from './homes.js';
import { bump } from './physics.js';
import { Stroke, styleOf } from './real.js';
import { Shoal } from './shoal.js';
import { Swarm, spotAt } from './hadal.js';
import { forget } from './reeffish.js';

spotAt(() => v1); const v1 = new T.Vector3(), was = new T.Vector3(), face = new T.Vector3(), v2 = new T.Vector3(), n2 = new T.Vector3(), M = new T.Matrix4(), Q = new T.Quaternion(), S = new T.Vector3(), UP = new T.Vector3(0, 1, 0), Q2 = new T.Quaternion(), look = new T.Matrix4(), O = new T.Vector3(), VIEW = new T.Frustum(), BALL = new T.Sphere();
export const seenLength = (sp) => sp.show || sp.L;
const eyeFor = (size) => Math.min(30 + size * 26, 12 + size * 90), closeFor = (size) => 1.6 + size * 45; // from how far you can make out an animal of this size, and how close you must be to know what it is
// How fast an animal swims when nothing hurries it, in m/s. Real ones take it easy: small fish a few body lengths a second, big ones less than one. The fast hunters keep half as much more.
export const cruise = (sp, size) => { const v = sp.sp ?? 0.6; return Math.min(v, 1.8, (0.05 + 0.5 * size ** 0.6) * (v >= 2 ? 1.5 : 1)); };
const step = (from, to, rate, most, dt) => { v1.subVectors(to, from).multiplyScalar(1 - Math.exp(-dt * rate)); return from.add(v1.clampLength(0, most * dt)); }; // moves over softly, but never faster than "most"

// One animal body is built once and shared by every group of its kind: a simple one for far away, a detailed one for close up.
class Body {
  constructor(sp) { const R = rng(sp.d * 13 + 7); this.sp = sp; this.n = sp.n || 1; this.used = 0; this.idle = 0; this.kids = Array.from({ length: this.n }, (_, i) => ({ ...(this.n > 18 ? { a: R() * TAU, r: 0.3 + 0.7 * Math.sqrt(R()) } : { a: i * 2.4 + 0.5 * R(), r: 0.25 + 0.75 * Math.sqrt((i + 0.3 + 0.4 * R()) / this.n) }), dy: (R() - 0.5) * 2, ph: R() * TAU, s: 0.88 + R() * 0.17, sp: 0.8 + R() * 0.4, i })); this.sets = [null, null]; }
  get(near) { // [solid parts, glowing points]
    const w = near ? 1 : 0; if (this.sets[w]) return this.sets[w]; detail.fin = !near ? 0 : Math.max(0, (this.n > 40 ? 0 : this.n > 12 ? 1 : 2) - (lite ? 1 : 0)); detail.q = near ? (this.n > 2 ? 0.76 : 1) : 0.42; /* one alone gets the finest body, in a group each one gets fewer triangles */ let base; try { base = this.sp.b(); } finally { detail.fin = 2; detail.q = 1; } const solid = [], points = [];
    for (const c of [...base.children]) { if (c.isPoints) { points.push([c.geometry, this.kids.map((k) => { const m = c.material.clone(); m.uniforms = { ...c.material.uniforms, uSw: { value: new T.Vector4() } }; return m; })]); continue; } solid.push([c.geometry, c.material, c.renderOrder, near && !lite && !c.material.transparent ? depthMat(c.material.userData.u) : null]); }
    return this.sets[w] = [solid, points];
  }
  free() { for (const s of this.sets) if (s) { for (const [g, m, , d] of s[0]) { g.dispose(); m.dispose(); forget(m); d?.dispose(); } for (const [g, L] of s[1]) { g.dispose(); for (const m of L) m.dispose(); } } }
}

// The same shape for every group, with each animal's own swimming stroke added. The shape itself stays shared.
const own = (g, sw, lg) => { const o = new T.BufferGeometry(); if (lg) o.setAttribute('aLg', lg); o.setIndex(g.index); for (const k in g.attributes) o.setAttribute(k, g.attributes[k]); o.setAttribute('aSw', sw); o.boundingSphere = g.boundingSphere; return o; };
const drop = (g) => { g.index = null; for (const k in g.attributes) if (k !== 'aSw' && k !== 'aLg') delete g.attributes[k]; g.dispose(); };

class Pod {
  constructor(body, scene, home) {
    const sp = body.sp; this.sp = sp; this.body = body; body.used++; this.scene = scene; this.n = body.n; this.root = new T.Group(); this.root.visible = true; scene?.add(this.root); this.size = seenLength(sp); this.v = cruise(sp, this.size); this.hold = 0; this.pos = new T.Vector3(); this.dist = 1e9; this.t = Math.random() * 40; this.dir = Math.random() < 0.5 ? 1 : -1; this.a = Math.random() * TAU; this.R = roam(sp, this.size); this.skip = 0;
    this.kids = body.kids.map((k) => ({ ...k, p: new T.Vector3(), f: new T.Vector3(0, 0, 1) })); this.ball = new T.Sphere(new T.Vector3(), 1); this.looks = [null, null]; this.zoom = Math.min(9 + this.size * 6, 2.5 + this.size * 24); this.sw = new T.InstancedBufferAttribute(new Float32Array(this.n * 4), 4); this.sw.setUsage(T.DynamicDrawUsage); this.turn = Math.floor(Math.random() * 4); if ((sp.hd && !sp.hd.fish) || sp.mind) { this.lg = new T.InstancedBufferAttribute(new Float32Array(this.n * 4), 4); this.lg.setUsage(T.DynamicDrawUsage); } this.wear(home ? 0 : 1); if (home) this.settle(home);
  }
  wear(w) { // 0 the simple body, 1 the detailed one
    if (this.w === w) return; if (this.looks[this.w]) this.looks[this.w].g.visible = false; this.w = w; let L = this.looks[w]; if (!L) { L = this.looks[w] = { g: new T.Group(), m: [], pts: [] }; this.root.add(L.g); const [solid, points] = this.body.get(w === 1);
      for (const [g, m, order, depth] of solid) { const im = new T.InstancedMesh(own(g, this.sw, this.lg), m, this.n); im.renderOrder = order; im.instanceMatrix.setUsage(T.DynamicDrawUsage); im.boundingSphere = this.ball; if (depth) { im.castShadow = im.receiveShadow = true; im.customDepthMaterial = depth; } L.g.add(im); L.m.push(im); }
      for (const [g, P] of points) for (const k of this.kids) { const q = new T.Points(g, P[k.i]); q.onBeforeRender = () => { if (!k.st) return; P[k.i].uniforms.uSw.value.set(...k.st.w); P[k.i].uniformsNeedUpdate = true; }; q.frustumCulled = false; q.matrixAutoUpdate = false; q.renderOrder = 3; L.g.add(q); L.pts.push([q, k]); } }
    L.g.visible = true; this.m = L.m; this.pts = L.pts;
  }
  // Deep down, numbers get so big that the graphics card rounds them to half a millimetre, which breaks up the smallest animals. So a group is drawn around its own home.
  settle(h) { this.home = h; if (!this.sp.rf) this.root.position.set(h.x, h.y, h.z); this.c = new T.Vector3(h.x, h.y, h.z); this.ph = (h.x * 0.13 + h.z * 0.07) % TAU; this.pull = new T.Vector3(); }
  dispose() { this.brain?.free(); this.scene?.remove(this.root); this.body.used--; for (const L of this.looks) if (L) for (const m of L.m) { drop(m.geometry); m.dispose(); } }
  put(k, x, y, z, fx, fy, fz, roll = 0, up = UP) { // place one animal, nose along f
    if (k.free) { (k.slot ||= new T.Vector3()).set(x, y, z); (k.hope ||= new T.Vector3()).set(fx, fy, fz).normalize(); return; } // it is out playing: only remember where its place in the group is
    const s = this.size * k.s, V = this.v, dt = this.dt || 0.016, free = this.home && !this.home.on; if (free) { const a = this.dodge(k, x, y, z, fx, fy, fz, s); x += a.x; y = Math.min(y + a.y, -0.25 - s * 0.08); z += a.z; }
    // It swims to where it should be, no faster than it can, and it looks where it really goes.
    if (free) { v2.set(x, y, z); if (!k.q) { k.q = v2.clone(); k.go = new T.Vector3(); } else { v1.subVectors(v2, k.q); const l = v1.length(), most = (k.hard ? 2.4 * V + 0.3 : 1.5 * V + 0.05) * dt; if (l > most) v1.multiplyScalar(most / l); k.q.add(v1); k.go.lerp(v1.divideScalar(Math.max(dt, 1e-3)), 1 - Math.exp(-dt * 2.2)); } x = k.q.x; y = k.q.y; z = k.q.z; if (this.sp.mv !== 'drift') { const n = Math.hypot(fx, fy, fz) || 1, g = smooth(0.15, 0.7, k.go.length() / V) * 0.85, q = k.go.length() || 1; fx = lerp(fx / n, k.go.x / q, g); fy = lerp(fy / n, clamp(k.go.y / q, -0.6, 0.6), g); fz = lerp(fz / n, k.go.z / q, g); } }
    if (k.o) { x += k.o.x; y += k.o.y; z += k.o.z; } k.p.set(x, y, z); if (k.ov && k.ov.lengthSq() > 0.09) { const h = Math.min(1, k.ov.length() * 0.5); fx = lerp(fx, k.ov.x, h); fy = lerp(fy, k.ov.y, h); fz = lerp(fz, k.ov.z, h); } v1.set(fx, fy, fz).normalize(); k.f.lerp(v1, k.on ? 1 - Math.exp((-dt * 5) / (1 + s * 0.3)) : 1).normalize(); k.on = true; look.lookAt(k.f, O, up); Q.setFromRotationMatrix(look); if (roll) Q.multiply(Q2.setFromAxisAngle(v2.set(0, 0, 1), roll)); (k.M ||= new T.Matrix4()).compose(v1.subVectors(k.p, this.root.position), Q, S.set(s, s, s));
    this.sw.array.set((k.st ||= new Stroke(this.sp, k.ph)).go(k.p, k.f, s, V, dt), k.i * 4); for (const m of this.m) m.setMatrixAt(k.i, k.M);
  }
  // for an animal that swims by itself: p where it is, q how it is turned, w its stroke
  pose(k, p, q, s, w) { k.p.copy(p); (k.M ||= new T.Matrix4()).compose(v1.subVectors(p, this.root.position), q, S.set(s, s, s)); this.sw.array.set(w, k.i * 4); for (const m of this.m) { m.setMatrixAt(k.i, k.M); m.instanceMatrix.needsUpdate = true; } this.sw.needsUpdate = true; }
  // Every animal feels for rock at its nose, its middle and its tail, and bends its path around it. k.at is how far it should move aside, k.av how far it has, k.aw how fast.
  dodge(k, x, y, z, fx, fy, fz, s) {
    const dt = this.dt || 0.016, first = !k.at; if (first) { k.at = new T.Vector3(); k.av = new T.Vector3(); k.aw = new T.Vector3(); k.chk = 0; }
    if (--k.chk <= 0) {
      const long = ['pass', 'drift'].includes(this.sp.mv) ? 0.46 * s : 0.3 * s, n = Math.hypot(fx, fy, fz) || 1, need = 0.9 + s * 0.24; let low = 1e9;
      for (let turn = 0; turn < (first ? 9 : 1); turn++) { low = 1e9; for (const q of s > 0.8 ? [1, 0, -1] : [0]) { const e = long * q + (q === 1 ? this.v * 0.8 : 0), px = x + k.at.x + (fx / n) * e, py = y + k.at.y + (fy / n) * e, pz = z + k.at.z + (fz / n) * e, d = rock(px, py, pz); low = Math.min(low, d); if (d < need) { slope(px, py, pz, v2, 0.8); k.at.addScaledVector(v2, Math.min(3, need - d) * (q ? 0.5 : 0.8)); } } if (low >= need) break; }
      const l = k.at.length(); if (l > 26) k.at.multiplyScalar(26 / l); if (low >= need) { if (l > 0.02) { k.at.multiplyScalar(1 - Math.min(0.12, (low - need) * 0.05)); k.chk = 3; } else k.chk = clamp(Math.round((low - need) * 4), 5, 40); } else k.chk = 2; k.hard = low < need * 0.6 ? 1 : 0;
    }
    if (first) k.av.copy(k.at); else { const h = Math.min(dt, 0.06); v1.subVectors(k.at, k.av).multiplyScalar(k.hard ? 22 : 7).addScaledVector(k.aw, k.hard ? -9.4 : -5.2); k.aw.addScaledVector(v1, h).clampLength(0, k.hard ? 2 * this.v + 0.3 : this.v); k.av.addScaledVector(k.aw, h); } return k.av;
  }
  // Where an animal sits on rock: u metres along it, w metres up it. Sets v1 to the spot and v2 to the way out of the rock.
  spot(u, w) {
    const h = this.home; if (h.on === 'floor') { const x = h.x + u, z = h.z + w; v1.set(x, bottomY(x, z), z); return v2.set(0, 1, 0); }
    if (h.on === 'bed') { const x = h.x + u, z = h.z + w, e = 0.4, y = ground(x, z); v1.set(x, y, z); return v2.set((y - ground(x + e, z)) / e, 1, (y - ground(x, z + e)) / e).normalize(); }
    if (h.on === 'pin') { const y = h.y + w * 0.7, r0 = pinS(h.pin, h.a, y), a = h.a + u / r0, r = pinS(h.pin, a, y); v1.set(h.pin.x + Math.cos(a) * r, y, h.pin.z + Math.sin(a) * r); return v2.set(Math.cos(a), 0.55, Math.sin(a)).normalize(); }
    const x = h.x + u, y = h.y + w * 0.7, z = wallS(x, y); v1.set(x, y, z); return v2.set(clamp((z - wallS(x + 0.5, y)) * 2, -1.5, 1.5), 0.55, 1).normalize();
  }
  // The smooth rock in our sums and the rock you see differ by a hand's width. Small animals would sink in or float, so each one feels for the real surface.
  seat(k, n, s) {
    const bed = Life.bed; if (!bed || this.dist > 30) return n;
    if (this.dist < 24 && !k.placed) { k.placed = true; was.copy(v1); face.copy(n); const u = (this.n > 1 ? Math.cos(k.a) * (this.sp.spread || 2) * k.r : 0), w = (this.n > 1 ? Math.sin(k.a) * (this.sp.spread || 2) * k.r : 0); let a = 0, b = 0; for (let i = 0; i < 9 && bed.taken(v1, s * 0.4 + 0.04); i++) { const g = k.ph + i * 2.4, r = 0.35 + i * 0.22; a = Math.cos(g) * r; b = Math.sin(g) * r; this.spot(u + a, w + b); } k.tu = a; k.tw = b; k.du = k.dw = 0; v1.copy(was); n = v2.copy(face); }
    if (k.tu !== k.du || k.tw !== k.dw) { const l = Math.hypot(k.tu - k.du, k.tw - k.dw), q = Math.min(1, ((s < 0.6 && this.dist > 8 ? 99 : 0.3 + this.v) * (this.dt || 0.016)) / (l || 1)); k.du += (k.tu - k.du) * q; k.dw += (k.tw - k.dw) * q; } // it moves out from behind a coral
    if (Life.casts > 0 && (!k.felt || k.felt.distanceToSquared(v1) > Math.max(0.0009, s * s * 0.03) || !(k.wait-- > 0))) { Life.casts--; n.normalize(); const o = bed.touch(v1, n, n2); (k.felt ||= new T.Vector3()).copy(v1); k.wait = 90; if (o !== null) { k.to = o; (k.face ||= n2.clone()).copy(n2); if (k.sit === undefined) { k.sit = s < 0.6 ? o : 0; k.fn = (s < 0.6 ? n2 : n).clone(); } } }
    if (k.sit === undefined) return n; const h = 1 - Math.exp(-(this.dt || 0.016) * 8); k.sit += (k.to - k.sit) * h; k.fn.lerp(k.face, h).normalize(); v1.addScaledVector(n, k.sit); return n.lerp(k.fn, smooth(1.6, 0.5, s)).normalize();
  }
  update(dt, t, p) {
    const sp = this.sp, s = this.size, spd = this.v; this.t += dt; this.dt = dt; const zoom = this.zoom * Life.detail; if (this.w ? this.dist > zoom * 1.25 : this.dist < zoom && Life.build-- > 0) this.wear(this.w ? 0 : 1); const mv = sp.mv, h = this.home, c = this.c, R = this.R; if (sp.mind) { (this.brain ||= sp.mind(this)).update(dt, t, p); return this.sum(p); } if (sp.rf) { (this.brain ||= new Shoal(this)).update(dt, t, p, Life.big); return this.sum(p); } if (sp.hd && (h.on || !sp.hd.fish)) { (this.brain ||= new Swarm(this)).update(dt, t, p); return this.sum(p); }
    if (!h.on) { // a home in open water: they wander around it, and come a little closer when you are near
      const w = 5 + Math.min(14, spd * 9), slow = (0.3 * spd) / w, near = Math.hypot(p.x - h.x, p.z - h.z); v1.set(p.x - h.x, 0, p.z - h.z).multiplyScalar(near < 48 ? smooth(48, 24, near) * 0.8 : 0); v2.copy(v1); step(this.pull, v2, 0.22, 0.35 * spd, dt); c.set(h.x + this.pull.x + Math.sin(t * slow + this.ph) * w, h.y, h.z + this.pull.z + Math.cos(t * slow * 0.8 + this.ph * 2) * w);
      const need = R * 0.75 + s * 0.45 + 1; if (!(this.look-- > 0)) { this.look = 9; const d = slope(c.x, c.y, c.z, v2, 1); this.push ||= new T.Vector3(); if (d < need) { v2.y *= 0.4; this.push.addScaledVector(v2, (need - d) * 0.5); } else this.push.multiplyScalar(0.92); if (!this.eased) { for (let i = 0; i < 8; i++) { const e = slope(c.x + this.push.x, c.y + this.push.y, c.z + this.push.z, v2, 1); if (e >= need) break; v2.y *= 0.4; this.push.addScaledVector(v2, (need - e) * 0.8); } this.eased = this.push.clone(); } } step(this.eased, this.push, 0.8, 0.7 * spd, dt); c.add(this.eased);
    }
    if (mv === 'pass') {
      this.a += (this.dir * spd * dt) / R;
      for (const k of this.kids) {
        const a = this.a - this.dir * k.i * ((s * 1.25) / R) * (k.i % 2 ? 1 : 0.9), r = R + (k.i ? k.dy * s * 0.5 : 0), yy = c.y + Math.sin(t * 0.23 * k.sp + k.ph) * Math.min(1.6, s * 0.35 + 0.2) + (k.i ? k.dy * s * 0.45 : 0);
        this.put(k, c.x + Math.cos(a) * r, Math.min(yy, -0.25 - s * 0.08), c.z + Math.sin(a) * r * 0.62, -Math.sin(a) * this.dir, Math.cos(t * 0.23 * k.sp + k.ph) * 0.1, Math.cos(a) * this.dir * 0.62, this.dir * 0.1);
      }
    } else if (mv === 'school') {
      const sr = sp.spread || 4; if (!sp.near) this.a += (this.dir * spd * 0.25 * dt) / R; const cx = sp.near ? c.x : c.x + Math.cos(this.a) * R, cz = sp.near ? c.z : c.z + Math.sin(this.a) * R * 0.62;
      for (const k of this.kids) {
        if (sp.line) { const a = this.a * 1 - this.dir * (k.i * s * 0.9) / R; this.put(k, c.x + Math.cos(a) * (R + k.dy * s), c.y + k.dy * s * 0.8 + Math.sin(t + k.ph) * 0.1, c.z + Math.sin(a) * (R + k.dy * s) * 0.62, -Math.sin(a) * this.dir, 0, Math.cos(a) * this.dir * 0.62); continue; }
        const r = sr * k.r, a = k.a + (this.dir * spd * k.sp * this.t) / Math.max(r, sr * 0.4), y = Math.min(-0.3, c.y + k.dy * sr * (sp.near ? 0.22 : 0.42) + Math.sin(t * 0.6 + k.ph) * 0.25);
        this.put(k, cx + Math.cos(a) * r, y, cz + Math.sin(a) * r, -Math.sin(a) * this.dir, Math.cos(t * 0.6 + k.ph) * 0.08, Math.cos(a) * this.dir, this.dir * 0.12);
      }
    } else if (mv === 'drift') {
      const sr = this.n > 1 ? sp.spread || 4 : 0, cx = c.x + Math.cos(this.a) * R * 0.7, cz = c.z + Math.sin(this.a) * R * 0.45;
      for (const k of this.kids) {
        const a = k.a + t * 0.05 * spd, yaw = k.a + t * 0.12 * k.sp, one = this.n === 1; this.put(k, cx + Math.cos(a) * sr * k.r + Math.sin(t * 0.2 + k.ph) * spd, Math.min(-0.3 - s * 0.1, c.y + k.dy * sr * 0.4 + Math.sin(t * 0.35 * k.sp + k.ph) * 0.4), cz + Math.sin(a) * sr * k.r + Math.cos(t * 0.17 + k.ph) * spd,
          one ? Math.cos(t * 0.1 + this.a + 1.5) : Math.cos(yaw), Math.sin(t * 0.3 + k.ph) * 0.06, one ? Math.sin(t * 0.1 + this.a + 1.5) : Math.sin(yaw));
      }
    } else { // on the drop-off, a rock tower or the sea bed
      const sr = sp.spread || 2;
      for (const k of this.kids) {
        // walkers go a little way, stop, and come back; the rest stay where they are
        const pace = sp.face || !spd ? 0 : Math.min(spd, 0.05 + 0.16 * Math.sqrt(s)), way = clamp(0.25 + s * 0.6, 0.15, 1.8), c = (t * pace) / (way * 8) + k.ph, q4 = (c - Math.floor(c)) * 4, half = q4 < 2 ? 1 : -1, go = Math.min(1, q4 % 2), g = half, U1 = (this.n > 1 ? Math.cos(k.a) * sr * k.r : 0) + (k.du || 0) - half * way * Math.cos(Math.PI * go) * (pace ? 1 : 0), W1 = (this.n > 1 ? Math.sin(k.a) * sr * k.r : 0) + (k.dw || 0), n = this.seat(k, this.spot(U1, W1), s), nx = n.x, ny = n.y, nz = n.z, x = v1.x + nx * 0.02 * s, y = v1.y + ny * 0.02 * s, z = v1.z + nz * 0.02 * s, l = Math.hypot(nx, nz), tx = l > 0.3 ? nz / l : 1, tz = l > 0.3 ? -nx / l : 0, f = sp.face ? Math.cos(k.a) * 0.5 : g, q = sp.face ? 0.6 : 0.3 * Math.sin(k.ph), ox = l > 0.3 ? nx / l : 0, oz = l > 0.3 ? nz / l : 1;
        let hx = tx * f + ox * q, hy = sp.face && this.home.on !== 'bed' && this.home.on !== 'floor' ? 0.4 : 0.05, hz = tz * f + oz * q; if (sp.side) { const a = ny * hz - nz * hy, b = nz * hx - nx * hz, c2 = nx * hy - ny * hx; hx = a; hy = b; hz = c2; } // crabs walk sideways
        this.put(k, x, y, z, hx, hy, hz, 0, (k.up ||= new T.Vector3()).set(nx, ny, nz));
      }
    }
    this.sum(p);
  }
  sum(p) { // hand it to the graphics card, and work out how close the nearest one is
    const s = this.size; for (const m of this.m) m.instanceMatrix.needsUpdate = true; this.sw.needsUpdate = true; for (const [q, k] of this.pts) { q.matrix.copy(k.M); q.matrixWorldNeedsUpdate = true; }
    let best = 1e9, far = 0; const b = this.ball.center.set(0, 0, 0); for (const k of this.kids) { const d = k.p.distanceTo(p); if (d < best) { best = d; this.pos.copy(k.p); } b.addScaledVector(k.p, 1 / this.n); } for (const k of this.kids) far = Math.max(far, k.p.distanceTo(b)); this.ball.radius = far + s * 1.1 + 0.5; b.sub(this.root.position); this.dist = best;
  }
}

export class Life {
  static lazy = 1; static detail = 1; // for slow computers: how much earlier far animals move in bigger steps, and how much closer the detailed bodies start
  static build = 1; // how many detailed bodies may be built in this frame
  static big = 0; // how much room the diver's suit or submarine takes up
  static casts = 0; static bed = null; // how many animals may feel for the ground in this frame, and the ground
  constructor(scene, camera, animals, found, onFind) { Object.assign(this, { scene, cam: camera, animals, found, onFind }); this.pods = new Map(); this.bodies = new Map(); this.cool = 0; this.wait = 0; this.list = []; this.goals = []; }
  // Performance: build one animal of each kind of skin while the page loads, so its shader is ready before you meet it.
  warm() { if (this.kept) return; this.kept = ['clownfish', 'moonjelly', 'bluering', 'krill', 'bottlenose', 'barracuda'].map((id) => this.animals.find((a) => a.id === id)).filter(Boolean).map((sp) => { const p = new Pod(new Body(sp), this.scene); p.root.visible = false; return p; }); }
  clear() { this.job = null; for (const p of this.pods.values()) p.dispose(); this.pods.clear(); this.goals = []; this.wait = 0; this.tidy(0); }
  tidy(keep = 26) { const L = [...this.bodies.values()].filter((b) => !b.used && !b.keep).sort((a, b) => a.idle - b.idle); while (L.length > keep) { const b = L.shift(); b.free(); this.bodies.delete(b.sp.id); } }
  // Behind the loading screen every kind of animal is built, the simple body and the detailed one, and kept: building one takes too long to do it while you swim up to it.
  async stock(rest, stop, tell) { let n = 0; for (const sp of this.animals) for (const near of [false, true]) { if (stop()) return; let b = this.bodies.get(sp.id); if (!b) this.bodies.set(sp.id, (b = new Body(sp))); b.keep = true; b.get(near); if (near) tell(++n, this.animals.length); await rest(); } }
  // one of each, to get them onto the graphics card before you meet them
  samples() {
    const G = new T.Group(), a4 = () => new T.InstancedBufferAttribute(new Float32Array(4), 4); for (const b of this.bodies.values()) for (const s of b.sets) { if (!s) continue; const sp = b.sp, lg = (sp.hd && !sp.hd.fish) || sp.mind ? a4() : null;
      for (const [g, m, , depth] of s[0]) { const im = new T.InstancedMesh(own(g, a4(), lg), m, 1); if (depth) { im.castShadow = im.receiveShadow = true; im.customDepthMaterial = depth; } im.position.y = 4000; G.add(im); } for (const [g, P] of s[1]) for (const m of P) { const q = new T.Points(g, m); q.position.y = 4000; G.add(q); } } return G;
  }
  strike(G) { for (const o of G.children) if (o.isInstancedMesh) { drop(o.geometry); o.dispose(); } }
  // which homes are close enough to matter, looked up a few times a second, some of the animals in each picture
  *scan(pos, win, sight) {
    const d = -pos.y, want = new Map(), goals = [], hits = []; let n = 0;
    for (const sp of this.animals) { if (++n % 12 === 0) yield; const size = seenLength(sp), w = Math.max(win, size * 1.3), slack = band(sp) + (sp.mv === 'wall' ? 12 : 0); if (Math.abs(d - sp.d) > w + slack && !(sp.hd && layers(sp).some((l) => Math.abs(d - l[1]) < w + 12)) && !(sp.deck && Math.abs(d + PLAIN) < w + 26)) continue; const met = this.found.has(sp.id), eye = Math.min(sight, eyeFor(size) + (sp.n > 4 ? (sp.spread || 4) * 3 : 0)), reach = Math.max(eye + size, met ? 0 : 210); hits.length = 0; homes(sp, size, pos.x, pos.z, reach, hits); floorHomes(sp, pos.x, pos.z, reach, hits); let best = null, bd = 1e9;
      for (const h of hits) { if (!h) continue; const flat = Math.hypot(h.x - pos.x, h.z - pos.z), dy = Math.abs(h.y - pos.y); if (dy > w + 6) continue; const R = flat - roam(sp, size); if (R < eye && dy < w) want.set(h.key, [sp, h, R]); if (!met) { const q = Math.hypot(flat, dy * 1.5); if (q < bd) { bd = q; best = h; } } } if (best) goals.push({ sp, h: best, q: bd }); }
    this.want = new Map([...want].sort((a, b) => a[1][2] - b[1][2])); this.goals = goals.sort((a, b) => a.q - b.q).slice(0, 6);
    for (const [k, p] of this.pods) if (!want.has(k) && !p.guest) { const h = p.home, w = Math.max(win, p.size * 1.3) + 14; if (Math.hypot(h.x - pos.x, h.z - pos.z) - p.R > Math.min(sight, eyeFor(p.size) + 12) + 18 || Math.abs(h.y - pos.y) > w) { p.dispose(); this.pods.delete(k); p.body.idle = performance.now(); } } this.tidy();
  }
  update(dt, t, pos, yaw, win, reach, sight = 95, near = 0) {
    let hit = null, made = 0, fresh = 0; this.small = false; VIEW.setFromProjectionMatrix(M.multiplyMatrices(this.cam.projectionMatrix, this.cam.matrixWorldInverse)); Life.build = 1; Life.casts = 1; this.cool -= dt; if (--this.wait <= 0 || !this.want) { this.wait = 9; this.job ||= this.scan(pos, win, sight); }
    if (this.job) { this.want ||= new Map(); const all = this.rush, t0 = performance.now(); for (;;) { if (this.job.next().done) { this.job = null; break; } if (!all && performance.now() - t0 > 0.7) break; } }
    for (const [k, [sp, h]] of this.want) if (!this.pods.has(k)) { let b = this.bodies.get(sp.id); if (!b) { if (made++) break; b = new Body(sp); this.bodies.set(sp.id, b); } this.pods.set(k, new Pod(b, this.scene, h)); this.pods.get(k).update(0.01, t, pos); if (made || (++fresh && !this.rush)) break; /* a few groups in each picture: all at once would stop it */ }
    for (const pod of this.pods.values()) {
      // Performance: groups far away or out of the picture move in bigger steps, every second to fourth picture
      const sp = pod.sp, R = pod.dist * Life.lazy; BALL.copy(pod.ball); BALL.center.add(pod.root.position); BALL.radius += 1.5; const often = R > 55 || (R > 9 && !VIEW.intersectsSphere(BALL)) ? 4 : R > 32 ? 3 : R > 15 ? 2 : 1; pod.skip += dt; if (++pod.turn % often && pod.skip < 0.066) continue; pod.update(pod.skip, t, pos); const step = pod.skip; pod.skip = 0; pod.root.visible = pod.dist < sight + 30 + pod.size;
      if (this.me && pod.dist < (this.me.tail ? 14 : 4) + pod.size && sp.mv !== 'wall') { const long = ['pass', 'school'].includes(sp.mv); for (const k of pod.kids) { if (k.free) continue; const hit = bump(k, pod.size * k.s, long, this.me, step); if (hit > 0.05) this.onBump?.(hit, sp); if (this.me.tail) for (const q of this.me.tail) bump(k, pod.size * k.s, long, q, 0); } } else if (pod.kids[0].o) for (const k of pod.kids) if (k.o && !k.free) { k.ov.addScaledVector(k.o, -1.1 * step).multiplyScalar(Math.exp(-step * 1.5)); k.o.addScaledVector(k.ov, step); }
      if (this.also && !['wall', 'cling'].includes(sp.mv) && pod.pos.distanceTo(this.also[0].p) < 30 + pod.size) for (const k of pod.kids) if (!k.free) { const s = pod.size * k.s; for (const q of this.also) { v1.subVectors(k.p, q.p); const l = v1.length() || 1, R = q.r + s * 0.3 + (s < 2.2 ? 2.2 : 0.8); if (l < R) { k.o ||= new T.Vector3(); k.ov ||= new T.Vector3(); k.ov.addScaledVector(v1, ((R - l) * 3.5 * step) / l); if (l < q.r) k.o.addScaledVector(v1, (q.r - l) / l); } } } // something big comes by: they get out of its way
      if (pod.size < 0.13 && pod.dist < closeFor(pod.size) * 1.3) this.small = true; // something tiny is near
      if (!this.found.has(sp.id)) {
        v1.copy(pod.pos).project(this.cam); const see = v1.z < 1 && Math.abs(v1.x) < 0.8 && Math.abs(v1.y) < 0.85 && pod.dist < Math.max(Math.min(reach, closeFor(pod.size)), near) + pod.size * 0.9; pod.hold = see ? pod.hold + step : 0;
        if (pod.hold > 0.6 && (!hit || pod.dist < hit.dist)) hit = pod;
      }
    }
    if (hit && this.cool <= 0) { this.cool = 1.8; this.found.add(hit.sp.id); this.wait = 0; this.onFind(hit.sp); }
  }
  // the closest animals you have not met yet, seen or not: [name, place, distance]
  nearest(pos, n) {
    const out = [], seen = new Set(); for (const p of this.pods.values()) if (!this.found.has(p.sp.id) && p.root.visible) out.push({ sp: p.sp, p: p.pos, dist: p.dist }); out.sort((a, b) => a.dist - b.dist); const list = out.filter((o) => !seen.has(o.sp.id) && seen.add(o.sp.id)); for (const g of this.goals) if (!seen.has(g.sp.id) && !this.found.has(g.sp.id)) { seen.add(g.sp.id); list.push({ sp: g.sp, p: g.h, dist: Math.hypot(g.h.x - pos.x, g.h.y - pos.y, g.h.z - pos.z) }); }
    return list.sort((a, b) => a.dist - b.dist).slice(0, n);
  }
  // how far below (or above) the closest animal you have not met yet is
  gap(d, down = true) { let g = 1e9; for (const sp of this.animals) if (!this.found.has(sp.id)) { const q = down ? sp.d - d : d - sp.d; if (q > -6 && q < g) g = q; } return g; }
}
