// Sky, reef, trench wall, light and particles.
import { Sea, waveH } from './water.js';
import { Seabed } from './seabed.js';
import { Sand } from './sand.js';
import { isles } from './isles.js';
import { SKY, SUN, SUN_LIGHT, HORIZON } from './sky.js';
import { T, U, lite, Build, WATER_GRAD, FILM, film, col, lerp, clamp, smooth, rng, noise, fbm, mat, xf, tube, ball, cyl, box, TAU, loft } from './geo.js';

export { FLOOR, wallZ, reefY } from './terrain.js';
export { waveH };

// Water colour, thickness and light by depth.
const KEYS = [ // depth, fog colour, fog density, sky light, sun, caustics, rim colour
  [0, 0x2aa9c6, 0.0175, 2.0, 2.6, 1.0, 0x9feaff], [15, 0x1784b0, 0.018, 1.45, 1.7, 0.7, 0x74cdf4], [45, 0x0b5488, 0.0195, 0.85, 0.7, 0.12, 0x4aa2d8],
  [80, 0x06355f, 0.021, 0.48, 0.28, 0, 0x2f7fc0], [120, 0x03213f, 0.0225, 0.27, 0.1, 0, 0x2566a4], [200, 0x01122a, 0.024, 0.13, 0.03, 0, 0x1a4a80], [400, 0x010814, 0.025, 0.055, 0, 0, 0x123456],
  [1000, 0x000308, 0.025, 0.02, 0, 0, 0x0b2138], [4000, 0x000206, 0.025, 0.014, 0, 0, 0x0b1e30], [11000, 0x000204, 0.025, 0.012, 0, 0, 0x0f1c28],
].map(([d, c, ...r]) => [d, col(c), ...r.slice(0, 4), col(r[4])]);
export function water(d) {
  let i = 0; while (i < KEYS.length - 2 && d > KEYS[i + 1][0]) i++;
  const a = KEYS[i], b = KEYS[i + 1], t = clamp((d - a[0]) / (b[0] - a[0]));
  return { fog: a[1].clone().lerp(b[1], t), dens: lerp(a[2], b[2], t), hemi: lerp(a[3], b[3], t), sun: lerp(a[4], b[4], t), caustic: lerp(a[5], b[5], t), rim: a[6].clone().lerp(b[6], t) };
}

/* ---------- the world ---------- */
export class World {
  constructor(scene, camera) {
    this.scene = scene; this.cam = camera; scene.fog = new T.FogExp2(HORIZON, 0.0011);
    this.shade = new T.Vector3(); /* above water: the place where things throw shadows */ this.hemi = new T.HemisphereLight(0xdff4ff, 0x3a5a62, 2); this.sun = new T.DirectionalLight(0xfff2d8, 2.6); this.sun.position.copy(SUN).multiplyScalar(70); scene.add(this.hemi, this.sun, this.sun.target);
    this.sky(); this.surface(); this.dome(); this.seabed = new Seabed(scene); this.sand = new Sand(scene, this.seabed); this.now = new T.Vector3(); this.rays(); this.snow(); this.bubbles();
  }
  sky() {
    const g = new T.SphereGeometry(900, 40, 24), m = new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, uniforms: { uClouds: U.clouds, uWind: U.wind, uHdr: U.hdr }, vertexShader: 'varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
      fragmentShader: `${FILM} ${SKY} varying vec3 d; void main(){ gl_FragColor = vec4(film(skyAt(normalize(d), 1.)), 1.); }` });
    this.skyM = new T.Mesh(g, m); this.skyM.renderOrder = -10; this.skyM.frustumCulled = false; this.scene.add(this.skyM);
    this.isles = isles(); this.scene.add(this.isles);
  }
  surface() { this.sea = new Sea(this.scene, matchMedia('(pointer: coarse)').matches); this.surfU = this.sea.u; this.surfM = this.sea.mesh; }
  dome() {
    this.domeU = { c: { value: new T.Color() }, uHdr: U.hdr };
    this.domeM = new T.Mesh(new T.SphereGeometry(300, 32, 24), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, depthTest: false, uniforms: this.domeU, vertexShader: 'varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
      fragmentShader: `${FILM} varying vec3 d; uniform vec3 c; ${WATER_GRAD} void main(){ gl_FragColor = vec4(film(c * waterGrad(normalize(d).y)), 1.); }` }));
    this.domeM.renderOrder = -9; this.domeM.frustumCulled = false; this.scene.add(this.domeM);
  }
  rays() {
    const N = 18, g = new T.PlaneGeometry(1, 1).translate(0, -0.5, 0), im = new T.InstancedBufferGeometry(); im.index = g.index; im.attributes.position = g.attributes.position; im.attributes.uv = g.attributes.uv; const o = [], R = rng(9);
    for (let i = 0; i < N; i++) o.push(R() * 80, R() * 80, 1.6 + R() * 5, R() * 9); im.setAttribute('o', new T.InstancedBufferAttribute(new Float32Array(o), 4)); im.instanceCount = N;
    this.rayU = { uHdr: U.hdr, uT: U.time, uCam: { value: new T.Vector3() }, uA: { value: 0 } };
    this.rayM = new T.Mesh(im, new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: this.rayU,
      vertexShader: `attribute vec4 o; uniform float uT; uniform vec3 uCam; varying vec2 q; varying float a;
        void main(){ vec2 c = mod(o.xy + vec2(uT * .25, 0.) - uCam.xz, 80.) - 40.; q = uv; float L = 62.; vec2 dir = normalize(c + .001); vec3 side = vec3(-dir.y, 0., dir.x);
          vec3 p = vec3(uCam.x + c.x, 0., uCam.z + c.y) + side * position.x * o.z * (1. + -position.y * .9) + vec3(.51, 1., .42) * position.y * L; float d = length(c);
          a = smoothstep(3., 12., d) * smoothstep(40., 22., d) * (.45 + .55 * sin(uT * .5 + o.w * 3.)) ; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`,
      fragmentShader: `${FILM} varying vec2 q; varying float a; uniform float uA; void main(){ float e = sin(q.x * 3.14159); float s = .7 + .3 * sin(q.x * 23.); gl_FragColor = vec4(shine(vec3(.55, .92, 1.) * e * e * s * pow(max(q.y, 0.), 1.3) * a * uA), 1.); }` }));
    this.rayM.frustumCulled = false; this.rayM.renderOrder = 4; this.scene.add(this.rayM);
  }
  // Marine snow: tiny clumps of dead plankton that sink from the sunlit water. Small ones hang almost still, big ones sink 2 to 6 cm a second. The current carries them, and whatever moves pushes them aside and drags them along behind it.
  snow() {
    const N = lite ? 1900 : 5200, B = 28, p = new Float32Array(N * 3), e = new Float32Array(N), R = rng(2); for (let i = 0; i < N * 3; i++) p[i] = R() * B; for (let i = 0; i < N; i++) e[i] = R(); const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('seed', new T.BufferAttribute(e, 1));
    const v3 = () => new T.Vector3(); this.snowU = { uHdr: U.hdr, uT: U.time, uCam: { value: v3() }, uDir: { value: v3() }, uAmb: { value: 0.5 }, uLamp: { value: 0 }, uPx: U.px, uMany: { value: 1 }, uIn: { value: 0 }, uRoom: { value: new T.Vector4(0, -5.2, 0.2, 1.78) }, uSub: { value: new T.Matrix4() }, uFlow: { value: this.flow = v3() },
      uP: { value: [v3(), v3()] }, uV: { value: [v3(), v3()] }, uA: { value: [v3(), v3()] }, uR: { value: new T.Vector4(0, 0, 0, 0) }, uLp: { value: v3() }, uLd: { value: v3() }, uLk: { value: 0 }, uLo: { value: v3() } }; // two things that move through it (R: how wide, how long), and a second lamp
    this.snowM = new T.Points(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: this.snowU,
      vertexShader: `attribute float seed; uniform float uT, uAmb, uLamp, uPx, uIn, uMany, uLk; uniform mat4 uSub; uniform vec4 uRoom; uniform vec3 uCam, uDir, uLo, uFlow, uP[2], uV[2], uA[2], uLp, uLd; uniform vec4 uR; varying float a, vS, vP;
        void push(inout vec3 w, vec3 c, vec3 v, vec3 ax, float R, float L, float k){ if (R < .1) return; vec3 q = w - c; float al = clamp(dot(q, ax), -L, L); q -= ax * al; float l = max(length(q), .02), n = pow(l * l * l + R * R * R, 1. / 3.); w += q / l * (n - l); // water flows around it
          float sp = length(v); if (sp > .15) { vec3 d = v / sp; float b = -dot(w - c, d), side = length(w - c + d * b); float wk = smoothstep(0., R, b) * exp(-b / (6. + sp)) * smoothstep(R * 2.4, R * .6, side) * min(sp / 3., 1.); w += wk * (.9 * vec3(sin(w.y * 1.7 + k * 9. + uT * 1.3), sin(w.z * 1.9 + k * 5. - uT * 1.1), sin(w.x * 1.8 + k * 7. + uT * 1.2)) - d * -1.2 * min(R, 2.)); } }
        void main(){ float big = seed * seed * seed, s1 = fract(seed * 91.7), s2 = fract(seed * 37.3), sz = .012 + .036 * big, fall = .006 + .054 * (.25 * s1 + .75 * big);
          vec3 b = position + uFlow * (1. - .12 * big) + vec3(sin(uT * (.11 + .1 * s1) + position.y) * .35, -uT * fall, cos(uT * (.09 + .1 * s2) + position.x) * .35), r = mod(b - uCam, ${B}.) - ${B / 2}., w = uCam + r; float d = length(r), keep = step(s2, uMany);
          push(w, uP[0], uV[0], uA[0], uR.x, uR.y, seed); push(w, uP[1], uV[1], uA[1], uR.z, uR.w, seed); vec3 e = w - uCam; float de = max(length(e), .01);
          vec3 k0 = w - uLo; float kl = max(length(k0), .3), l = smoothstep(.55, .93, dot(k0 / kl, uDir)) * uLamp * smoothstep(-.1, 1.2, dot(k0, uDir)); l = min(l * 9. / (1. + kl * .22 + kl * kl * .012), 2.6); vec3 q = w - uLp; float ql = max(length(q), .3), l2 = uLk * smoothstep(.55, .9, dot(q / ql, uLd)) / (1. + ql * ql * .03);
          a = keep * (uAmb + l + min(l2 * 4.5, 2.4)) * smoothstep(${B / 2}., ${B / 4}., d) * smoothstep(.25, 1.1, de) * (.55 + .9 * s1);
          if (uIn > .5) { vec3 k = (uSub * vec4(w, 1.)).xyz; if (length(vec3(k.x, k.y - uRoom.x, k.z - clamp(k.z, uRoom.y, uRoom.z))) < uRoom.w) a = 0.; } // no drifting specks inside the submarine
          vec4 m = viewMatrix * vec4(w, 1.); float px = sz * uPx / max(-m.z, .3); a *= min(1., px / 1.6); vP = clamp(px, 1.2, 15.); vS = seed * 40.; gl_PointSize = vP; gl_Position = projectionMatrix * m; }`,
      fragmentShader: `${FILM} varying float a, vS, vP; void main(){ vec2 p = (gl_PointCoord - .5) * 2.; float r = length(p); if (vP > 3.) { float g = atan(p.y, p.x) + vS + uT * .15; r *= 1. + .42 * sin(g * 2. + vS) + .26 * sin(g * 3. + vS * 2.3) + .14 * sin(g * 7. + vS * 5.1); r += .25 * sin(p.x * 7. + vS) * sin(p.y * 6. + vS * 1.7); } // loose clumps, no two alike
        gl_FragColor = vec4(shine(vec3(.80, .88, .88) * a * smoothstep(1., .25, r)), 1.); }`.replace('varying float a', 'uniform float uT; varying float a') }));
    this.snowM.frustumCulled = false; this.snowM.renderOrder = 5; this.scene.add(this.snowM);
  }
  // something that moves through the snow: which one (0 or 1), where, how fast, how wide, which way it points and half its length
  through(i, p, v, r, axis, half) { const u = this.snowU; if (!p) { if (i) u.uR.value.z = 0; else u.uR.value.x = 0; return; } u.uP.value[i].copy(p); u.uV.value[i].copy(v); if (axis) u.uA.value[i].copy(axis); if (i) { u.uR.value.z = r; u.uR.value.w = half || 0; } else { u.uR.value.x = r; u.uR.value.y = half || 0; } }
  bubbles() {
    const N = this.bn = lite ? 300 : 720, g = new T.BufferGeometry(); this.bp = new Float32Array(N * 3).fill(9999); this.bs = new Float32Array(N); this.bv = Array.from({ length: N }, () => ({ v: 0, x: 0, life: 0, mx: 0, my: 0, mz: 0, s: 0, age: 0 })); this.bi = 0;
    g.setAttribute('position', new T.BufferAttribute(this.bp, 3)); g.setAttribute('size', new T.BufferAttribute(this.bs, 1));
    this.bubU = { uHdr: U.hdr, uPx: U.px, uL: { value: 1 } };
    this.bubM = new T.Points(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: this.bubU, vertexShader: 'attribute float size; uniform float uPx; varying float d, a; void main(){ vec4 m = modelViewMatrix * vec4(position, 1.); d = -m.z; float s = size * uPx / max(d, .25); a = min(1., s / 1.8); gl_PointSize = clamp(s, 1.8, 90.); gl_Position = projectionMatrix * m; }',
      fragmentShader: `${FILM} varying float d, a; uniform float uL; void main(){ vec2 q = gl_PointCoord * 2. - 1.; float r = length(q); if (r > 1.) discard; float e = smoothstep(.55, .95, r) * (1. - smoothstep(.95, 1., r)); float h = smoothstep(.35, .0, length(q - vec2(-.35, -.4))); gl_FragColor = vec4(film(vec3(.82, .97, 1.) * uL), (e * .75 + h * .9 + .07) * exp(-d * .05) * a); }` }));
    this.bubM.frustumCulled = false; this.bubM.renderOrder = 6; this.scene.add(this.bubM);
  }
  // one bubble: small ones rise slowly and stay in his wake, big ones wobble up fast. m: the way it is carried at first
  bubble(x, y, z, size, life = 7, mx = 0, my = 0, mz = 0) { const k = this.bi++ % this.bn, b = this.bv[k], j = k * 3; this.bp[j] = x; this.bp[j + 1] = y; this.bp[j + 2] = z; b.s = size; this.bs[k] = 0; b.v = size > 0.028 ? 0.7 + Math.random() * 1.1 : 0.1 + size * 17; b.x = Math.random() * 6; b.life = life; b.age = 0; b.mx = mx; b.my = my; b.mz = mz; }
  puff(x, y, z, n, spread = 0.15, size = 0.05) { const r = () => (Math.random() - 0.5) * spread; for (let i = 0; i < n; i++) this.bubble(x + r(), y + r(), z + r(), size * (0.35 + Math.random())); }
  // the sand and everything on it. now: the current here, lamp: his torch in the world, or null
  floor(dt, t, under, lamp) {
    if (!under) { if (!this.dryBed) { this.dryBed = true; this.sand.hide(); } return; } this.dryBed = false; const c = this.cam.getWorldPosition(this.tmp ||= new T.Vector3()), k = 1 / Math.PI, L = this.lit ||= new T.Color(), H = this.hemi, S = this.sun, q = H.intensity * k, w = S.intensity * k * 0.8, u = U.caustic.value * 0.24;
    L.setRGB(H.color.r * q + S.color.r * w + u, H.color.g * q + S.color.g * w + u, H.color.b * q + S.color.b * w + u); this.sand.update(dt, t, c, this.now, L, this.scene.fog, lamp, this.cam.getWorldDirection(this.tmp2 ||= new T.Vector3()));
  }
  // Performance: the waves only mirror what you can make out in them. From below that is the rock, the bigger corals and the animals near you: no blades of grass, no pebbles, and nothing that is above the water
  mirror(R, cam, hide, below, light) { const b = this.seabed; if (below) this.few = [...b.plants.parts, ...Object.entries(b.crowd.mesh).flatMap(([k, L]) => (/^(crag|branch|table|brain|plate|fan|weed)/.test(k) ? [L[0]] : L)).filter(Boolean), ...b.places.map((p) => p.root), ...this.sand.parts].filter((o) => o.visible); this.sea.mirror(R, this.scene, cam, below ? [this.rayM, this.snowM, this.bubM, this.sand.hopM, this.sand.grM, this.sand.vlM, ...this.few, ...hide] : [...this.seabed.parts, ...this.sand.parts, ...hide], below, light); }
  update(dt, t, d, under, lamp, ambientBoost = 0) {
    const c = this.cam.getWorldPosition(this.tmp ||= new T.Vector3()), W0 = water(Math.max(d, 0));
    for (const o of [this.skyM, this.surfM, this.isles]) o.visible = !under || o === this.surfM && d < 130;
    this.domeM.visible = this.rayM.visible = this.snowM.visible = this.bubM.visible = under; this.surfU.uUnder.value = under ? 1 : 0; this.surfU.uCam.value.copy(c);
    this.surfM.position.set(c.x, 0, c.z);
    this.seabed.update(c, this.cam, dt, t, under, this.rush); this.rush = false; // the sea hides the reef from above
    const f = this.scene.fog;
    if (under) {
      film(f.color.copy(W0.fog)); f.density = W0.dens * (1 - 0.48 * ambientBoost); this.hemi.intensity = W0.hemi; this.hemi.color.set(0xcdf2ff); this.hemi.groundColor.set(0x1c5a78); this.sun.intensity = W0.sun; this.sun.color.set(0xd6fbff); U.caustic.value = W0.caustic; U.rim.value.copy(W0.rim).multiplyScalar(lerp(0.75, 0.5, smooth(200, 900, d)));
      const s = this.domeU.c.value.copy(W0.fog).convertLinearToSRGB(); this.surfU.uFog.value.copy(s); this.surfU.uDens.value = f.density; this.domeM.position.copy(c);
      this.rayU.uCam.value.copy(c); this.rayU.uA.value = 0.24 * Math.exp(-d / 38); this.rayM.visible = d < 170; this.snowU.uCam.value.copy(c); this.snowU.uAmb.value = lerp(0.16, 0.05, smooth(100, 600, d)) * lerp(1, 0.25, smooth(1500, 6000, d)); this.snowU.uMany.value = lerp(0.45, 0.75, smooth(60, 500, d)) + 0.25 * smooth(5500, 7500, d); /* trenches gather more of it than the open sea */ this.snowU.uLamp.value = lamp; this.bubU.uL.value = lerp(1, 0.28, smooth(60, 500, d));
      for (let k = 0; k < this.bn; k++) { const b = this.bv[k]; if (b.life > 0) { b.life -= dt; b.age += dt; const e = Math.exp(-dt * 3.4), wo = Math.min(1, b.s * 28); b.mx *= e; b.my *= e; b.mz *= e; this.bs[k] = b.s * Math.min(1, b.age * 9) * Math.min(1, b.life * 1.6); this.bp[k * 3 + 1] += (b.my + b.v * Math.min(1, b.age * 2.5)) * dt; this.bp[k * 3] += (b.mx + Math.sin(t * 4 + b.x) * 0.3 * wo) * dt; this.bp[k * 3 + 2] += (b.mz + Math.cos(t * 3.4 + b.x) * 0.22 * wo) * dt; if (b.life <= 0 || this.bp[k * 3 + 1] > 0) { this.bp[k * 3 + 1] = 9999; b.life = 0; } } }
      this.bubM.geometry.attributes.position.needsUpdate = this.bubM.geometry.attributes.size.needsUpdate = true;
    } else { film(f.color.set(HORIZON)); f.density = 0.0010; this.hemi.intensity = 2.2; this.hemi.color.set(0xd8e8ff); this.hemi.groundColor.set(0x7f8a86); this.sun.intensity = 3.3; this.sun.color.set(SUN_LIGHT); U.caustic.value = 0; U.rim.value.setRGB(0.12, 0.14, 0.15); this.skyM.position.set(c.x, 0, c.z); }
    if (!under) c.copy(this.shade); this.sun.target.position.copy(c); this.sun.position.copy(c).addScaledVector(SUN, 70);
  }
}
