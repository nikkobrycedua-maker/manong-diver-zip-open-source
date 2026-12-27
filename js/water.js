// The sea surface, seen from above and from below, with what it mirrors.
import { T, U, WATER_GRAD, FILM, SEEN } from './geo.js';
import { SKY, HAZE } from './sky.js';

// Six real waves. The same list moves the mesh, the boat, the camera and everything that floats.
// [direction x, direction z, metres from crest to crest, height, speed]
export const WAVES = [[0.94, 0.34, 27, 0.19, 1.51], [0.72, -0.69, 17, 0.11, 1.9], [0.99, 0.1, 10.5, 0.075, 2.42], [0.5, 0.87, 7.1, 0.05, 2.95], [0.87, -0.5, 4.6, 0.028, 3.66], [0.28, 0.96, 3.1, 0.016, 4.46]];
export const waveH = (x, z, t) => { let h = 0; for (const [dx, dz, L, A, w] of WAVES) h += A * (2.4 * Math.exp(Math.sin((x * dx + z * dz) * (6.28318 / L) + t * w * 0.72) - 1) - 1.117); return h; };
const waveGLSL = `vec3 waves(vec2 p){ vec3 o = vec3(0.); float a, e, k; ${WAVES.map(([dx, dz, L, A, w]) => { const f = (v) => v.toFixed(5); return `k = ${f(6.28318 / L)}; a = (p.x * ${f(dx)} + p.y * ${f(dz)}) * k + uT * ${f(w * 0.72)}; e = exp(sin(a) - 1.) * ${f(A * 2.4)}; o += vec3(e * cos(a) * k * ${f(dx)}, e - ${f(A * 1.117)}, e * cos(a) * k * ${f(dz)});`; }).join('\n')} return o; }`;

const picture = (file) => { const t = new T.TextureLoader().load(`pictures/${file}`); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; return t; };
U.waves = { value: picture('waves.jpg') }; U.light = { value: picture('light.jpg') };

export class Sea {
  constructor(scene, touch) {
    const flat = (n, R, pow) => { const g = new T.PlaneGeometry(2, 2, n, n).rotateX(-Math.PI / 2), P = g.attributes.position; for (let i = 0; i < P.count; i++) for (const k of ['X', 'Z']) { const v = P[`get${k}`](i); P[`set${k}`](i, Math.sign(v) * Math.abs(v) ** pow * R); } return g; };
    const u = this.u = { uT: U.time, uWaves: U.waves, uLight: U.light, uFog: { value: new T.Color() }, uDens: { value: 0.02 }, uUnder: { value: 0 }, uCam: { value: new T.Vector3() }, uMir: { value: null }, uMirM: { value: new T.Matrix4() }, uHas: { value: 0 }, uLevel: { value: 0 }, uBoat: { value: 1 }, uClouds: U.clouds, uWind: U.wind, uHdr: U.hdr, uFoam: { value: Array.from({ length: 8 }, () => new T.Vector4(0, 0, 1, 0)) }, uFoams: { value: 0 }, uDry: { value: new T.Matrix4() }, uDryOn: { value: 0 }, uSeaIn: { value: new T.Vector4(0, -5.0, 0.1, 1.66) } };
    const m = new T.ShaderMaterial({ side: T.DoubleSide, uniforms: u, vertexShader: `uniform float uT; varying vec3 w; varying float hh; ${waveGLSL}
        void main(){ vec4 p = modelMatrix * vec4(position, 1.); float f = 1. - smoothstep(90., 260., length(position.xz)); hh = waves(p.xz).y; p.y += f * hh; w = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }`,
      fragmentShader: `varying vec3 w; varying float hh; uniform float uT, uDens, uUnder, uHas, uLevel, uBoat, uFoams, uDryOn; uniform vec4 uFoam[8]; uniform mat4 uDry; uniform vec4 uSeaIn; uniform vec3 uFog, uCam; uniform sampler2D uWaves, uLight, uMir; uniform mat4 uMirM; ${FILM} ${SEEN} vec3 mirror(vec2 u){ vec3 c = texture2D(uMir, clamp(u, .002, .998)).rgb; return uHdr > .5 ? seen(c) : c; } ${WATER_GRAD} ${waveGLSL}
        ${SKY}
        vec3 fine(vec2 p, float d){ // three layers of small ripples, each drifting its own way; far ones are left out so nothing flickers
          vec3 a = texture2D(uWaves, p * .061 + uT * vec2(.013, .006)).xyz - .5, b = texture2D(uWaves, p.yx * .143 - uT * vec2(.021, .012)).yxz - .5, c = texture2D(uWaves, mat2(.8, .6, -.6, .8) * p * .41 + uT * vec2(-.043, .036)).xyz - .5;
          return a * 1.1 + b * .62 * exp(-d * .012) + c * .42 * exp(-d * .05); }
        float around(vec4 a, vec4 b){ vec2 p = w.xz - a.xy; p = vec2(p.x * a.z - p.y * a.w, p.x * a.w + p.y * a.z); float e = abs(p.x) / b.x; if (e > 1.12) return 0.; float s = abs(p.y) - b.y * pow(max(1. - pow(min(e, 1.), b.z), 0.), .7); return smoothstep(b.w * (1. + .4 * sin(uT * 1.2 + p.x * 3. / b.w)), 0., s + max(e - 1., 0.) * b.x); } // foam around something that floats: where it is and how it lies, and half its length, half its width, how full its shape is and how far the foam reaches
        void main(){
          if (uDryOn > .5) { vec3 o = (uDry * vec4(w, 1.)).xyz; if (length(vec3(o.x, o.y - uSeaIn.x, o.z - clamp(o.z, uSeaIn.y, uSeaIn.z))) < uSeaIn.w) discard; } // no sea inside the submarine
          vec3 v = w - uCam; float d = length(v); v /= d; vec3 g = waves(w.xz), f = fine(w.xz, d); vec2 sl = g.xz * (uUnder > .5 ? .8 : 1.) + f.xy * (uUnder > .5 ? .42 : .6) / (1. + d * (uUnder > .5 ? .03 : .008)); vec3 n = normalize(vec3(-sl.x, 1., -sl.y)), s = SUN;
          if (uUnder < .5) {
            float c0 = max(dot(n, -v), 0.), fr = .02 + .98 * pow(max(1. - c0, 0.), 5.); vec3 r = reflect(v, n); r.y = abs(r.y) + .02; r = normalize(r); vec3 sky = skyAt(r, 0.);
            if (uHas > .5) { vec4 q = uMirM * vec4(w.x, uLevel, w.z, 1.); vec2 uv = q.xy / q.w + vec2(-n.x, n.z) * .11 / (1. + d * .05); sky = mix(sky, mirror(uv), .92); }
            float reef = smoothstep(-9., -17., w.z + 4. * sin(w.x * .09) + 2. * sin(w.x * .23)) * smoothstep(-140., -60., w.z);
            vec3 deep = mix(vec3(.004, .125, .235), vec3(.05, .47, .52), reef * .8); // light that went in, and came back out blue
            float back = pow(max(dot(v, normalize(vec3(s.x, -.15, s.z))), 0.), 3.), crest = smoothstep(-.05, .5, hh + f.z * .35);
            deep += vec3(.02, .30, .30) * crest * (.32 + .9 * back) + vec3(.01, .06, .07) * max(dot(n, s), 0.);
            vec3 c = mix(deep, sky, clamp(fr * 1.05, 0., 1.));
            float sp = max(dot(r, s), 0.); c += vec3(1., .94, .8) * (pow(sp, 900.) * 5. + pow(sp, 90.) * .35);
            float fm = texture2D(uLight, w.xz * .33 + uT * .012).b * .6 + texture2D(uLight, w.zx * .87 - uT * .02).b * .55; // foam
            float x = w.x, hull = abs(w.z) - .8 * pow(max(1. - pow(abs((x - .3) / 9.5), 3.2), 0.), .8), wash = smoothstep(.75 + .3 * sin(uT * 1.1 + x * .8), .0, hull) * step(abs(x - .3), 9.8);
            float o = abs(abs(w.z) - 5.42), arm = smoothstep(.55 + .2 * sin(uT * 1.7 + x * 1.3), .08, o) * smoothstep(7.6, 6.2, abs(x)); wash = max(wash, arm * .9) * uBoat; if (uFoams > .5) for (int i = 0; i < 4; i++) if (float(i) < uFoams) wash = max(wash, around(uFoam[i * 2], uFoam[i * 2 + 1]) * .95);
            float cap = smoothstep(.42, .7, hh + f.z * .6) * .6; float a = clamp(smoothstep(1. - max(wash * 1.0, cap * .75), 1.35 - max(wash, cap) * .55, fm + .12), 0., 1.);
            c = mix(c, vec3(.93, .97, .97) * (.72 + .28 * max(dot(n, s), 0.)), a * .85 / (1. + d * .012));
            c = mix(c, ${HAZE} * .86, (1. - exp(-pow(d * .0019, 1.35))) * .82); gl_FragColor = vec4(film(c), 1.);
          } else {
            vec3 N = -n; float ci = max(dot(-v, N), 0.); vec3 r = refract(v, N, 1.333); vec3 m2 = reflect(v, N);
            vec3 inside = uFog * waterGrad(m2.y) * 1.05 + vec3(.02, .07, .08) * smoothstep(-.1, .3, f.z + hh); if (uHas > .5) { vec4 q = uMirM * vec4(w.x, 0., w.z, 1.); vec2 uv = q.xy / q.w + vec2(-n.x, n.z) * .16 / (1. + d * .06); vec3 mr = mirror(uv); inside = mix(inside, mr, .9 * smoothstep(-.02, .03, uv.x) * smoothstep(1.02, .97, uv.x)); } vec3 c = inside; // the mirror: the reef and the animals, seen upside down
            if (dot(r, r) > .01) { float fr = .02 + .98 * pow(1. - min(1., max(dot(r, -N), 0.)), 5.); vec3 out_ = skyAt(normalize(r), 0.) * vec3(1.0, 1.32, 1.28) + vec3(.03, .12, .14); float sp = max(dot(r, s), 0.); out_ += vec3(1., .97, .86) * (pow(sp, 60.) * 1.4 + pow(sp, 7.) * .28); c = mix(out_, inside, clamp(fr, 0., 1.)); }
            c += vec3(.25, .36, .36) * pow(max(f.z + hh * .6 + .2, 0.), 2.) * smoothstep(.2, .75, ci);
            vec3 tr = exp(-uDens * d * vec3(1.55, 1., .88)); gl_FragColor = vec4(film(c * tr + uFog * waterGrad(v.y) * (1. - tr)), 1.);
          } }` });
    this.mesh = new T.Mesh(flat(touch ? 120 : 190, 1000, 3.1), m); this.mesh.frustumCulled = false; scene.add(this.mesh);
    this.cam = new T.PerspectiveCamera(); this.rt = null; this.touch = touch;
  }
  // planar reflection: draws what the water mirrors, upside down
  mirror(R, scene, cam, hide, below, light) { // below: the camera is under water, and the surface mirrors the reef. light: keep real light values, like the picture itself, so that both use the same shaders
    if (this.touch || this.off) { this.u.uHas.value = 0; return; }
    const s = R.getSize(new T.Vector2()), f0 = below ? 0.45 : 0.6, w = Math.round(s.x * f0), h = Math.round(s.y * f0); if (this.rt && this.light !== light) { this.rt.dispose(); this.rt = null; } if (!this.rt) { this.light = light; this.rt = new T.WebGLRenderTarget(w, h, { type: light ? T.HalfFloatType : T.UnsignedByteType }); if (!light) { this.rt.texture.colorSpace = T.SRGBColorSpace; this.rt.isXRRenderTarget = true; } this.u.uMir.value = this.rt.texture; } else if (this.rt.width !== w || this.rt.height !== h) this.rt.setSize(w, h);
    const c = this.cam, p = cam.getWorldPosition(new T.Vector3()), f = cam.getWorldDirection(new T.Vector3()), up = new T.Vector3(0, 1, 0).transformDirection(cam.matrixWorld); const low = below ? 0 : Math.min(0, p.y - 0.35); this.u.uLevel.value = low; /* close to the waves the mirror lies a little lower, so that your eyes are always above it */ c.position.set(p.x, 2 * low - p.y, p.z); c.up.set(up.x, -up.y, up.z).multiplyScalar(-1); c.lookAt(p.x + f.x, c.position.y - f.y, p.z + f.z);
    c.near = cam.near; c.far = cam.far; c.fov = cam.fov; c.aspect = cam.aspect; c.updateProjectionMatrix(); c.updateMatrixWorld();
    const M = this.u.uMirM.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse); void M;
    // cut away what is under the water, so only the dry parts are reflected
    const pl = new T.Plane(new T.Vector3(0, below ? -1 : 1, 0), 0.03 - low).applyMatrix4(c.matrixWorldInverse), v = new T.Vector4(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant), P = c.projectionMatrix, e = P.elements, q = new T.Vector4((Math.sign(v.x) + e[8]) / e[0], (Math.sign(v.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); v.multiplyScalar(2 / v.dot(q)); e[2] = v.x; e[6] = v.y; e[10] = v.z + 1; e[14] = v.w;
    const was = hide.map((o) => o.visible); hide.forEach((o) => (o.visible = false)); this.mesh.visible = false; const old = R.getRenderTarget(), sh = R.shadowMap.needsUpdate; R.shadowMap.needsUpdate = false; R.setRenderTarget(this.rt); R.clear(); U.hdr.value = light ? 1 : 0; R.render(scene, c); U.hdr.value = 0; R.setRenderTarget(old); R.shadowMap.needsUpdate = sh; hide.forEach((o, i) => (o.visible = was[i])); this.mesh.visible = true; this.u.uHas.value = 1;
  }
}
