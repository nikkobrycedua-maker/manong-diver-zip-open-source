// The camera: everything is drawn with real light values first, and then goes through these steps, the way a film camera and a lab would do it.
// 1 ambient occlusion (corners and gaps get less light)  2 volumetric fog (sun shafts and the torch beam light up the water)  3 bloom around things that give light
// 4 ACES film tone mapping.  Slow computers and phones skip steps and draw straight to the screen.
import { SUN_WATER, v3 } from './sky.js';
import { T, U, clamp } from './geo.js';

const VS = 'varying vec2 q; void main(){ q = uv; gl_Position = vec4(position.xy, 0., 1.); }';
const DEPTH = `uniform highp sampler2D tD; uniform vec4 uPr; // from the depth picture back to a place in front of the camera
  float deep(vec2 u){ return uPr.w / (texture2D(tD, u).r * 2. - 1. + uPr.z); }
  vec3 at(vec2 u){ float z = deep(u); return vec3((u * 2. - 1.) * z / uPr.xy, -z); }`;
const STEPS = 18, TAPS = 9;

export class Post {
  constructor(R, cam, lamp) {
    this.R = R; this.cam = cam; this.lamp = lamp; this.off = false; this.scale = 1; /* how much smaller the world is drawn than the picture on the page. The last step makes it as large again, and a little sharper */ this.air1 = 2; /* the light in the water is worked out for one dot out of so many, in both directions */ this.wob = 0; this.haze = true; this.rich = true; this.shade = true; this.wave = 1; this.smear = 0; this.last = new T.Matrix4(); this.now = new T.Matrix4(); this.fresh = false; /* shade: the torch throws shadows. wave: how much the water bends the light. smear: motion blur, 0 is off */ this.gain = { sun: 0.18, beam: 0.03, ao: 0.9, bloom: 1 }; this.w = 0; this.k = 0; this.scene = new T.Scene(); this.eye = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.q = new T.Mesh(new T.PlaneGeometry(2, 2)); this.q.frustumCulled = false; this.scene.add(this.q);
    const sh = (uniforms, f, x = {}) => new T.ShaderMaterial({ uniforms, depthTest: false, depthWrite: false, toneMapped: false, vertexShader: VS, fragmentShader: `varying vec2 q; ${f}`, ...x }), v = (value = null) => ({ value }), pr = this.pr = v(new T.Vector4()), tD = this.tD = v();
    this.main = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, samples: 4, depthTexture: new T.DepthTexture(4, 4, T.UnsignedIntType) }); tD.value = this.main.depthTexture;
    const half = (d) => new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, depthBuffer: false, ...d }); this.air = [half(), half()]; this.rt = [0, 1, 2, 3].map(() => half());
    this.mix = sh({ tD, uPr: pr, uLight: U.light, uT: U.time, tSh: v(), uCamW: v(new T.Matrix4()), uLM: v(new T.Matrix4()), uCam: v(new T.Vector3()), uPx: v(new T.Vector2()), uLP: v(new T.Vector3()), uLD: v(new T.Vector3()), uSun: v(0), uBeam: v(0), uA: v(0.8), uB: v(0.9), uFrom: v(0.3), uDens: v(0.01), uProj: v(500), uSh: v(0), uAo: v(1) }, `
      ${DEPTH} uniform sampler2D uLight, tSh; uniform mat4 uCamW, uLM; uniform vec3 uCam, uLP, uLD; uniform vec2 uPx; uniform float uT, uSun, uBeam, uA, uB, uFrom, uDens, uProj, uSh, uAo;
      #include <packing>
      float h3(vec3 p){ p = fract(p * .3183 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
      float n3(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y), mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z); }
      const vec3 SUN = ${v3(SUN_WATER)}; // where the sun stands after its light bends into the water
      float hg(float m, float g){ return (1. - g * g) / pow(1. + g * g - 2. * g * m, 1.5) * .25; }
      void main(){
        vec3 p = at(q); float dist = -p.z, ign = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))); float ao = 1.;
        if (dist < 90.) { // ambient occlusion: how much of the surroundings is hidden by things close by
          vec2 e = vec2(uPx.x, 0.), f = vec2(0., uPx.y); vec3 r = at(q + e) - p, l = p - at(q - e), u = at(q + f) - p, d = p - at(q - f); vec3 n = normalize(cross(abs(r.z) < abs(l.z) ? r : l, abs(u.z) < abs(d.z) ? u : d));
          float rad = clamp(dist * .075, .16, 1.7), px = min(rad * uProj / dist, 90.), s = 0., r2 = rad * rad;
          for (int i = 0; i < ${TAPS}; i++) { float a = (float(i) + ign) / ${TAPS}., th = a * 6.28318 * 4. + ign * 6.28318; vec3 v = at(q + vec2(cos(th), sin(th)) * a * px * uPx) - p; float vv = dot(v, v), vn = dot(v, n) - .006 * dist - .004, g = max(r2 - vv, 0.); s += g * g * g * max(vn / (.0002 + vv), 0.); }
          ao = max(0., 1. - s * rad * 7.5 / (${TAPS}. * r2 * r2 * r2)); ao = mix(1., ao * ao * .75 + ao * .25, uAo * exp(-uDens * uDens * dist * dist * 1.5) * smoothstep(90., 60., dist)); }
        vec3 w = (uCamW * vec4(p, 1.)).xyz - uCam; float L = length(w), end = min(L, 46.); w /= L; vec2 sum = vec2(0.);
        if (uSun + uBeam > .002 && end > uFrom) for (int i = 0; i < ${STEPS}; i++) { // volumetric fog: walk along the view and add up the light that the water throws back
          float a = (float(i) + ign) / ${STEPS}., t = uFrom + (end - uFrom) * a * a, dt = (end - uFrom) * 2. * a / ${STEPS}.; vec3 x = uCam + w * t; if (x.y > 0.) break; float haze = .45 + 1.1 * n3(x * .3 + vec3(uT * .03, uT * .05, 0.));
          if (uSun > .002) { vec2 s = x.xz - x.y * vec2(.345, .288); float b = textureLod(uLight, s * .0125 + uT * vec2(.0012, .0007), 1.).r, c = textureLod(uLight, s.yx * .041 - uT * vec2(.0019, .003), 1.).g; sum.x += smoothstep(.14, .46, b) * (.35 + 2.2 * c) * haze * exp(x.y * .05 - t * .05) * dt; }
          if (uBeam > .002) { vec3 l = x - uLP; float d = length(l), k = smoothstep(uA, uB, dot(l / d, uLD)); if (k > 0.) { if (uSh > .5) { vec4 c = uLM * vec4(x, 1.); c.xyz /= c.w; if (c.z < 1. && unpackRGBAToDepth(texture2D(tSh, c.xy)) < c.z - .0015) k = 0.; } sum.y += k * haze / (d * d * .22 + d * .7 + .35) * exp(-.055 * (d + t)) * dt; } } }
        float m = dot(w, SUN); sum.x *= uSun * (hg(m, .62) * 1.5 + .22); sum.y *= uBeam; gl_FragColor = vec4(sum, ao, 1.); }`);
    this.soft = sh({ tD, uPr: pr, a: v(), p: v(new T.Vector2()) }, `${DEPTH} uniform sampler2D a; uniform vec2 p; void main(){ float z = deep(q), w = 1.; vec3 c = texture2D(a, q).rgb; for (int i = -3; i <= 3; i++) { if (i == 0) continue; vec2 u = q + p * float(i); float k = exp(-float(i * i) * .16) * max(0., 1. - abs(deep(u) - z) / (.05 + z * .06)); c += texture2D(a, u).rgb * k; w += k; } gl_FragColor = vec4(c / w, 1.); }`);
    this.pick = sh({ a: v(), p: v(new T.Vector2()), k: v(1) }, 'uniform sampler2D a; uniform vec2 p; uniform float k; vec3 g(vec2 o){ vec3 c = min(max(texture2D(a, q + p * o).rgb, 0.), 9.); float m = max(c.r, max(c.g, c.b)), s = clamp(m - k * .6, 0., k * .8); return c * max(s * s / (1.6 * k), m - k) / max(m, 1e-4); } void main(){ gl_FragColor = vec4((g(vec2(-1.)) + g(vec2(1., -1.)) + g(vec2(-1., 1.)) + g(vec2(1.))) * .25, 1.); }');
    this.blur = sh({ a: v(), p: v(new T.Vector2()) }, 'uniform sampler2D a; uniform vec2 p; void main(){ vec3 c = texture2D(a, q).rgb * .227; c += (texture2D(a, q + p * 1.385).rgb + texture2D(a, q - p * 1.385).rgb) * .316; c += (texture2D(a, q + p * 3.231).rgb + texture2D(a, q - p * 3.231).rgb) * .07; gl_FragColor = vec4(c, 1.); }');
    this.out = sh({ tD, uPr: pr, a: v(this.main.texture), m: v(this.air[0].texture), b: v(this.rt[0].texture), c: v(this.rt[3].texture), p: v(new T.Vector2()), uSunC: v(new T.Color()), uLampC: v(new T.Color(0.62, 0.86, 0.95)), uAir: v(1), uBl: v(1), uCol: v(1), uT: U.time, uWob: v(0), uGam: v(1), uCb: v(new T.Matrix3()), uCbOn: v(0), uSmear: v(0), uSharp: v(0), uTx: v(new T.Vector2()), uNear: v(1), uBack: v(new T.Matrix4()) }, `${DEPTH}
      uniform sampler2D a, m, b, c; uniform vec2 p, uTx; uniform float uSharp; uniform vec3 uSunC, uLampC; uniform float uAir, uBl, uCol, uT, uWob, uGam, uCbOn, uSmear, uNear; uniform mat3 uCb; uniform mat4 uBack; vec2 vq(){ return q; }
      void main(){ vec2 q = vq(); if (uWob > 0.) { float far = smoothstep(1.2, 16., deep(q)); vec2 w = vec2(sin(q.y * 21. + uT * 1.15) + .6 * sin(q.y * 47. - uT * 1.9 + q.x * 13.), cos(q.x * 24. - uT * 1.05) + .6 * cos(q.x * 41. + uT * 1.7 + q.y * 17.)) * uWob * (.12 + far); vec2 u = clamp(q + w * min(1., 12. * min(min(q.x, 1. - q.x), min(q.y, 1. - q.y))), 0., 1.); if (deep(u) > 1.1 || uWob > .004) q = u; } // light bends on its way through moving water, more so from far away
        vec3 o = min(max(texture2D(a, q).rgb, 0.), 900.); // a value that is not a number would show up as a black dot in a white glow
        if (uSharp > 0.) { vec3 e = min(max(texture2D(a, q + vec2(uTx.x, 0.)).rgb, 0.), 900.), w = min(max(texture2D(a, q - vec2(uTx.x, 0.)).rgb, 0.), 900.), n = min(max(texture2D(a, q + vec2(0., uTx.y)).rgb, 0.), 900.), s = min(max(texture2D(a, q - vec2(0., uTx.y)).rgb, 0.), 900.); o = clamp(o + (o * 4. - e - w - n - s) * uSharp, min(o, min(min(e, w), min(n, s))), max(o, max(max(e, w), max(n, s)))); } // drawn smaller than the page: edges get their sharpness back
        if (uSmear > 0.) { float z = deep(q), k = smoothstep(uNear, uNear + 2., z); if (k > 0.) { vec4 h = uBack * vec4(at(q), 1.); vec2 mv = (q - (h.xy / h.w * .5 + .5)) * uSmear * k; float L = length(mv); mv *= min(1., .035 / max(L, 1e-5)); if (L > .0008) { float r = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) - .5, n = 1.; for (int i = 0; i < 8; i++) { vec2 u = clamp(q + mv * ((float(i) + r) / 7. - .5), 0., 1.); if (deep(u) > uNear) { o += texture2D(a, u).rgb; n += 1.; } } o /= n; } } } // motion blur: along the way each point moved since the last picture. What you hold, and the cabin around you, stay sharp
        if (uAir > .5) { float z = deep(q), w = 1e-4; vec3 s = vec3(0.); for (int i = 0; i < 4; i++) { vec2 u = q + (vec2(i & 1, i >> 1) * 2. - 1.) * p * .5; float k = 1. / (.02 + abs(deep(u) - z) / z); s += texture2D(m, u).rgb * k; w += k; } s /= w; o = o * s.z + uSunC * s.x + uLampC * s.y; }
        o += (texture2D(b, q).rgb * .5 + texture2D(c, q).rgb * .8) * uBl;
        o = max(mix(vec3(dot(o, vec3(.2126, .7152, .0722))), o, uCol), 0.); gl_FragColor = vec4(o, 1.); // film takes some colour away, this gives it back
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        if (uCbOn > .5) gl_FragColor.rgb = clamp(uCb * gl_FragColor.rgb, 0., 1.);
        if (uGam != 1.) gl_FragColor.rgb = pow(gl_FragColor.rgb, vec3(uGam)); // brightness: dark parts change most, black and white stay
        gl_FragColor.rgb += (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) - .5) / 255.; // stops dark water from showing bands
      }`, { toneMapped: true });
  }
  size() {
    const s = this.R.getDrawingBufferSize(this.s ||= new T.Vector2()); s.x = Math.max(4, Math.round(s.x * this.scale)); s.y = Math.max(4, Math.round(s.y * this.scale)); if (this.w === s.x && this.h === s.y && this.n === this.air1) return; this.w = s.x; this.h = s.y; this.n = this.air1; const at = (n) => [Math.max(2, Math.ceil(s.x / n)), Math.max(2, Math.ceil(s.y / n))];
    this.main.setSize(s.x, s.y); this.air.forEach((r) => r.setSize(...at(this.n))); this.rt.forEach((r, i) => r.setSize(...at(i < 2 ? 4 : 16)));
  }
  pass(m, t) { this.q.material = m; this.R.setRenderTarget(t); this.R.render(this.scene, this.eye); }
  // o: under (is the camera in the water), sun, sunC, beam (how strong the shafts and the torch beam are), from (where the water starts, inside the submarine), dens
  draw(scene, o) {
    const R = this.R, cam = this.cam, L = this.lamp; this.size(); const was = R.autoClear; U.hdr.value = 1; R.setRenderTarget(this.main); R.render(scene, cam); U.hdr.value = 0;
    const P = cam.projectionMatrix.elements; this.pr.value.set(P[0], P[5], P[10], P[14]); const [a, b, c, d] = this.rt, [m0, m1] = this.air;
    if (this.haze) {
      const u = this.mix.uniforms; u.uCamW.value.copy(cam.matrixWorld); u.uCam.value.setFromMatrixPosition(cam.matrixWorld); u.uPx.value.set(1 / this.w, 1 / this.h).multiplyScalar(this.n); u.uProj.value = (m0.height * P[5]) / 2; u.uSun.value = o.sun * this.gain.sun; u.uBeam.value = o.beam * this.gain.beam; u.uAo.value = this.gain.ao; u.uFrom.value = o.from; u.uDens.value = o.dens;
      if (o.beam > 0) { L.getWorldPosition(u.uLP.value); L.target.getWorldPosition(u.uLD.value).sub(u.uLP.value).normalize(); u.uA.value = Math.cos(L.angle); u.uB.value = Math.cos(L.angle * (1 - L.penumbra)); const map = L.shadow.map; u.uSh.value = L.castShadow && map && this.shade ? 1 : 0; u.tSh.value = map?.texture || null; u.uLM.value.copy(L.shadow.matrix); }
      this.pass(this.mix, m0); const s = this.soft.uniforms; s.a.value = m0.texture; s.p.value.set(1 / m0.width, 0); this.pass(this.soft, m1); s.a.value = m1.texture; s.p.value.set(0, 1 / m0.height); this.pass(this.soft, m0);
    }
    const g = this.pick.uniforms, bl = (x, y, dx, dy) => { const n = this.blur.uniforms; n.a.value = x.texture; n.p.value.set(dx / x.width, dy / x.height); this.pass(this.blur, y); }; g.a.value = this.main.texture; g.p.value.set(1 / this.w, 1 / this.h); g.k.value = o.cut; this.pass(this.pick, a); bl(a, b, 1, 0); bl(b, a, 0, 1); bl(a, c, 2, 0); bl(c, d, 0, 1); bl(d, c, 1.6, 0); bl(c, d, 0, 1.6);
    const f = this.out.uniforms; f.uSharp.value = this.scale < 0.99 ? 0.1 : 0; f.uTx.value.set(1 / this.w, 1 / this.h); f.uAir.value = this.haze ? 1 : 0; f.p.value.set(1 / m0.width, 1 / m0.height); f.uSunC.value.copy(o.sunC); f.uBl.value = o.bloom * this.gain.bloom; f.uCol.value = o.colour; f.uWob.value = o.under ? (0.00085 + this.wob * 0.007) * this.wave : 0; f.uNear.value = Math.max(1.4, o.from); this.now.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); f.uBack.value.multiplyMatrices(this.last, cam.matrixWorld); f.uSmear.value = this.fresh ? this.smear : 0; this.last.copy(this.now); this.fresh = this.smear > 0; this.pass(this.out, null); R.autoClear = was;
  }
  // gets every shader ready for drawing into the light buffer
  warm(scene) { this.size(); this.R.setRenderTarget(this.main); const p = this.R.compileAsync(scene, this.cam); this.R.setRenderTarget(null); return p; }
}

/* ---------- soft shadows: sharp where things touch, and softer the farther the shadow falls ---------- */
export function softShadows(few) {
  const C = T.ShaderChunk, k = 'shadowmap_pars_fragment'; let s = C[k]; if (!s.includes('float getShadow(') || s.includes('softer(')) return;
  s = s.replace('float getShadow(', `vec2 vogel(float i, float n, float a){ float r = sqrt((i + .5) / n), t = i * 2.39996 + a; return vec2(cos(t), sin(t)) * r; }
  float softer(sampler2D m, vec2 size, float R, vec3 c){ float a = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) * 6.28318, n = 0., z = 0.;
    for (int i = 0; i < ${few ? 4 : 6}; i++) { float b = unpackRGBAToDepth(texture2D(m, c.xy + vogel(float(i), ${few ? '4.' : '6.'}, a) * R * 1.4 / size)); if (b < c.z) { z += b; n += 1.; } }
    if (n < .5) return 1.; float w = clamp((c.z - z / n) * 560., 1.1, R), s = 0.; for (int i = 0; i < ${few ? 6 : 12}; i++) s += step(c.z - .00006 * w, unpackRGBAToDepth(texture2D(m, c.xy + vogel(float(i), ${few ? '6.' : '12.'}, a) * w / size))); return s / ${few ? '6.' : '12.'}; }
  float getShadow(`).replace('if ( frustumTest ) {', 'if ( frustumTest ) shadow = softer(shadowMap, shadowMapSize, shadowRadius, shadowCoord.xyz);\n\t\tif ( false ) {'); C[k] = s;
}
