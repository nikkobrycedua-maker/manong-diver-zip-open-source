// The white water behind the submarine's propellers. At the tip of a fast blade the pressure drops so low that bubbles form there. Each blade leaves a spiral of them, and they spread out and shrink again behind the boat.
// The graphics card works out where every bubble is from its age, so thousands of them cost almost nothing.
import { T, U, FILM, lite } from './geo.js';
import { FANS } from './sub.js';

const v = new T.Vector3(), q = new T.Quaternion(), MOST = 6; // the most propellers a submarine has
export class Wash {
  // most: how many bubbles for each propeller
  constructor(scene, most = 2000) {
    const EACH = lite ? Math.round(most * 0.21) : most, F = FANS.length, N = MOST;
    const n = EACH * F, a = new Float32Array(n * 4), r = new Float32Array(n * 4), g = new T.BufferGeometry(), R = Math.random;
    for (let i = 0; i < n; i++) { a.set([Math.floor(i / EACH), (i % 5) * Math.PI * 0.4, R(), R()], i * 4); r.set([R() * 2 - 1, R() * 2 - 1, R() * 2 - 1, R()], i * 4); }
    g.setAttribute('position', new T.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('a', new T.BufferAttribute(a, 4)); g.setAttribute('r', new T.BufferAttribute(r, 4));
    const rows = [...FANS, ...Array(N - F).fill([[0, 0, 0], [0, 0, 0], 0.1])].map(([p, e, s]) => ({ p: new T.Vector3(...p), m: new T.Matrix4().makeRotationFromEuler(new T.Euler(...e)), s: s * 0.88 })), axis = (i) => rows.map((o) => new T.Vector3().setFromMatrixColumn(o.m, i));
    this.u = { uHdr: U.hdr, uPx: U.px, uL: { value: 1 }, uQ: { value: 0 }, uV: { value: new T.Vector3() }, uUp: { value: new T.Vector3(0, 1, 0) }, uP: { value: rows.map((o) => o.p) }, uX: { value: axis(0) }, uY: { value: axis(1) }, uZ: { value: axis(2) }, uS: { value: rows.map((o) => o.s) }, uW: { value: rows.map(() => new T.Vector4()) } };
    this.m = new T.Points(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: this.u,
      vertexShader: `attribute vec4 a, r; uniform float uPx, uQ, uS[${N}]; uniform vec3 uV, uUp, uP[${N}], uX[${N}], uY[${N}], uZ[${N}]; uniform vec4 uW[${N}]; varying float d, al, big;
        void main() {
          int f = int(a.x + .5); vec4 w = uW[f]; float life = mix(.22, 1.5, r.w * r.w * r.w * .4 + fract(a.w * 53.) * fract(a.w * 53.) * .6), age = mod(uQ + a.z * life, life), old = age / life, s = uS[f], u = (1. - exp(-2.6 * age)) / 2.6, on = smoothstep(0., .16, w.z - a.w);
          bool tip = r.w < .72, hub = r.w > .93, mist = fract(a.z * 41.) < .12; // mist: a soft cloud of bubbles too small to see
           float rad = tip ? .85 + .012 * r.x : hub ? .05 : mix(.25, .84, sqrt(fract(r.w * 37.))); // most leave at the tip, some along the blade, some behind the hub
          float th = a.y - (hub ? 0. : .10 * fract(r.w * 91.)) + w.x - w.y * age + sign(w.y) * u * 1.5 * w.z; rad *= mix(1., .9, smoothstep(0., .25, age)) + .28 * age;
          vec3 off = uX[f] * cos(th) * rad - uZ[f] * sin(th) * rad + uY[f] * (.06 + .05 * r.y) * w.w; off *= s; off += uY[f] * w.w * u * (.6 + 4.4 * w.z) * (tip ? 1. : 1.25);
          float mess = age * age * .42 + (tip || hub ? .006 : .03); off += r.xyz * mess * (.5 + .5 * w.z);
          vec3 p = uP[f] + off - uV * age * .93 + uUp * age * age * .22; vec4 g = modelMatrix * vec4(p, 1.), m = viewMatrix * g; d = -m.z;
          float size = (tip ? .0095 : .0075) + .020 * pow(fract(r.w * 57.), 5.); size *= (.6 + .9 * s) * smoothstep(0., .03, age) * (1. - .5 * smoothstep(.3, 1., old)); if (mist) size = (.22 + .8 * age) * (.5 + s); float px = size * uPx / max(d, .25); big = mist ? -1. : smoothstep(3., 9., px);
          al = on * min(1., px / 1.6) * (1. - smoothstep(.5, 1., old)) * step(g.y, -.12) * (mist ? .035 * smoothstep(0., .08, age) * smoothstep(.4, 1.6, d) : 1.); gl_PointSize = al < .004 ? 0. : clamp(px, 1.8, mist ? 160. : 60.); gl_Position = al < .004 ? vec4(2., 2., 2., 1.) : projectionMatrix * m;
        }`,
      fragmentShader: `${FILM} varying float d, al, big; uniform float uL; void main() { vec2 q = gl_PointCoord * 2. - 1.; float r = length(q); if (r > 1.) discard; if (big < 0.) { gl_FragColor = vec4(film(vec3(.90, .95, .94) * uL), (1. - r * r) * (1. - r * r) * exp(-d * .045) * al); return; } float e = smoothstep(.5, .92, r) * (1. - smoothstep(.95, 1., r)), h = smoothstep(.4, 0., length(q - vec2(-.35, -.4))); gl_FragColor = vec4(film(vec3(.92, .985, .985) * uL), mix(1. - r * r * r, e * .7 + h * .9 + .08, big) * exp(-d * .045) * al); }` }));
    this.m.frustumCulled = false; this.m.matrixAutoUpdate = false; this.m.renderOrder = 6; this.m.visible = false; this.m.name = 'wash'; this.fans = F; scene.add(this.m);
  }
  // sub: its group, fans: the turning parts, work: for every propeller [how hard it works 0 to 1, how fast it turns, which way it pushes the water], vel: how the boat moves, light: how bright the water is here
  update(dt, sub, fans, work, vel, light) {
    const u = this.u; let any = false; u.uQ.value = (u.uQ.value + dt) % 600; u.uL.value = light;
    work.forEach(([w, turn, way], i) => { const c = u.uW.value[i]; c.z += (w - c.z) * (1 - Math.exp(-dt * 5)); c.x = fans[i].rotation.y % (Math.PI * 2); c.y = turn; c.w = way; if (c.z > 0.01) any = true; });
    this.m.visible = any; if (!any) return; q.setFromRotationMatrix(sub.matrixWorld).invert(); u.uV.value.lerp(v.copy(vel).clampLength(0, 6.5).applyQuaternion(q), 1 - Math.exp(-dt * 6)); u.uUp.value.set(0, 1, 0).applyQuaternion(q); this.m.matrix.copy(sub.matrixWorld); this.m.matrixWorldNeedsUpdate = true;
  }
}
