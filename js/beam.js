// The light of the lamps in the water. Every lamp is a cone of light; for each point of the picture we add up what the drifting specks in that cone send back to your eyes.
import { T, U } from './geo.js';
const N = 4;
export class Beams {
  constructor(cam, touch, head = '', wrap = '') { // head, wrap: how the picture wants its colours
    const v = () => Array.from({ length: N }, () => new T.Vector3()); this.cam = cam; this.most = touch ? 2 : N; this.from = v(); this.dir = v();
    this.u = { uA: { value: this.from }, uV: { value: this.dir }, uN: { value: 0 }, uK: { value: 0 }, uFar: { value: 0.3 }, uWide: { value: new T.Vector2(0.9, 0.98) }, uEnd: { value: 40 }, uZ: { value: 2 }, uFog: { value: 0.03 }, uHalf: { value: new T.Vector2(1, 1) }, uT: U.time, uHdr: U.hdr || { value: 0 }, uView: { value: new T.Matrix4() } };
    const m = this.mesh = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: this.u, defines: { N, STEPS: touch ? 6 : 10 },
      vertexShader: 'uniform vec2 uHalf; uniform float uZ; varying vec3 vD; void main(){ vD = vec3(position.xy * uHalf, -1.); gl_Position = projectionMatrix * vec4(vD * uZ, 1.); }',
      fragmentShader: `${head}
        uniform vec3 uA[N], uV[N]; uniform float uK, uEnd, uFog, uT, uFar; uniform vec2 uWide; uniform int uN; uniform mat4 uView; varying vec3 vD;
        vec2 inside(vec3 w, vec3 d, vec3 v, float c) { // where the line of sight goes into the cone, and where it comes out
          float k = c * c, dv = dot(d, v), wv = dot(w, v), a = dv * dv - k, b = dv * wv - k * dot(d, w), e = wv * wv - k * dot(w, w), q = b * b - a * e; if (q < 0.) return vec2(1., 0.); q = sqrt(q);
          float x = (-b - q) / a, y = (-b + q) / a, lo = min(x, y), hi = max(x, y); if (a < 0.) return wv + dv * .5 * (lo + hi) > 0. ? vec2(lo, hi) : vec2(1., 0.); return dv > 0. ? vec2(hi, 1e4) : vec2(-1e4, lo); }
        void main(){
          vec3 d = normalize(vD), dw = mat3(uView) * d; float sum = 0., n0 = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715))));
          for (int i = 0; i < N; i++) { if (i >= uN) break; vec3 w = -uA[i]; vec2 r = inside(w, d, uV[i], uWide.x); float lo = max(r.x, 0.), hi = min(r.y, uEnd); if (hi <= lo) continue;
            float tc = -dot(w, d), h = max(length(w + d * tc), .06), a0 = atan((lo - tc) / h), a1 = atan((hi - tc) / h), s = 0.; // take more steps where the light is strong, close to the lamp
            for (int j = 0; j < STEPS; j++) { float t = tc + h * tan(mix(a0, a1, (float(j) + .35 + n0 * .3) / float(STEPS))); vec3 p = w + d * t; float l = length(p), c = dot(p, uV[i]) / l, g = smoothstep(uWide.x, uWide.y, c); vec3 q = dw * t;
              float dust = .86 + .14 * sin(q.x * .9 + uT * .23 + 1.7 * sin(q.z * .43 - uT * .17)) * sin(q.y * 1.1 - uT * .19 + 1.3 * sin(q.x * .37)); s += g * g * dust * (1. + uFar * l) * exp(-uFog * (l + t * .8)) * smoothstep(uEnd, uEnd * .72, t) * smoothstep(.0, .5, l); }
            sum += s * (a1 - a0) / (h * float(STEPS)); }
          vec3 C = vec3(.62, .88, 1.) * sum * uK; C += (n0 - .5) / 255. * step(.002, sum * uK); C *= mix(vec3(1.), vec3(.74, .92, 1.04), step(.5, uHdr)); C /= 1. + max(C.r, max(C.g, C.b)) * .55; gl_FragColor = vec4(${wrap ? wrap + '(C)' : 'C'}, 1.); }` }));
    m.frustumCulled = false; m.renderOrder = 6; m.visible = false; cam.add(m);
  }
  // list: [x, y, z, x, y, z] = where a lamp is and where it points, seen from the camera
  set(list, o) {
    const u = this.u, c = this.cam, h = Math.tan((c.fov * Math.PI) / 360); u.uN.value = Math.min(list.length, this.most); u.uHalf.value.set(h * c.aspect, h); u.uView.value.copy(c.matrixWorld);
    list.slice(0, this.most).forEach((a, i) => { this.from[i].copy(a[0]); this.dir[i].copy(a[1]).normalize(); });
    u.uK.value = o.k; u.uFar.value = o.far; u.uEnd.value = o.end; u.uFog.value = o.fog; u.uZ.value = o.z; u.uWide.value.set(Math.cos(o.wide), Math.cos(o.core));
  }
}
