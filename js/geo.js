// Small geometry kit: every animal, prop and piece of gear is built in code from
// these pieces, so the game ships no model files.
import * as T from './vendor/three.module.min.js';
export { T };
// every picture that goes to the graphics card, so that the settings can make them sharper or softer
export const pictures = new Set(); { const p = T.Texture.prototype, d = Object.getOwnPropertyDescriptor(p, 'needsUpdate'); Object.defineProperty(p, 'needsUpdate', { configurable: true, set(v) { if (v === true && !this.isCanvasTexture && !this.isDataTexture) pictures.add(this); d.set.call(this, v); } }); }
import { SWAY, LEAF } from './sway.js';

// Lamps with a good reflector light a wall evenly: the light that goes to the sides is made stronger to match.
// Your eyes get used to bright and dark places at the same time, a screen can't: so light gets weaker with distance more gently than outside. 'decay' says how wide the lamp is.
{ const C = T.ShaderChunk, k = 'lights_pars_begin'; C[k] = C[k].replace('return smoothstep( coneCosine, penumbraCosine, angleCosine );', 'return smoothstep( coneCosine, penumbraCosine, angleCosine ) * pow( max( angleCosine, 0.3 ), -2.4 );').replace('light.color *= getDistanceAttenuation( lightDistance, spotLight.distance, spotLight.decay );', 'light.color *= pow2( saturate( 1.0 - pow4( lightDistance / spotLight.distance ) ) ) / ( spotLight.decay * ( spotLight.decay + 1.5 * lightDistance ) );'); }

export const col = (h) => new T.Color(h);
export const lerp = (a, b, t) => a + (b - a) * t;
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const TAU = Math.PI * 2;

// Seeded random numbers, so the reef looks the same on every visit.
export function rng(seed = 1) {
  let s = seed >>> 0;
  return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
/* ---------- ACES film tone mapping, forwards by three.js and backwards here ---------- */
// The sky, the sea and the colour of deep water were picked by eye on the screen. film() turns such a colour back into the light that
// ACES maps to exactly that colour, so they keep their look while everything that is lit gets the film curve.
export const EXPOSURE = 1.05;
const inv = (m) => new T.Matrix3().fromArray(m).invert().elements, IN = inv([0.59719, 0.076, 0.0284, 0.35458, 0.90834, 0.13383, 0.04823, 0.01566, 0.83777]), OUT = inv([1.60475, -0.10208, -0.00327, -0.53108, 1.10813, -0.07276, -0.07367, -0.00605, 1.07602]), gl3 = (m) => `mat3(${m.map((v) => v.toFixed(6)).join(',')})`;
export const FILM = `uniform float uHdr; vec3 film(vec3 c){ if (uHdr < .5) return c; vec3 over = max(c - 1., 0.); c = clamp(c, 0., 1.); c = mix(c / 12.92, pow((c + .055) / 1.055, vec3(2.4)), step(.04045, c));
  c = clamp(${gl3(OUT)} * c, 0., .93); vec3 a = .983729 * c - 1., b = .432951 * c - .0245786, k = .238081 * c + .000090537; c = (-b - sqrt(max(b * b - 4. * a * k, 0.))) / (2. * a); return max(${gl3(IN)} * c, 0.) * ${(0.6 / EXPOSURE).toFixed(4)} + over * 5.; }
  vec3 shine(vec3 c){ return uHdr < .5 ? c : c * c * .8 + c * .16; } // light that is added on top
`;
// and forwards: what light looks like on the screen in the end
export const SEEN = `vec3 seen(vec3 c){ c *= ${(EXPOSURE / 0.6).toFixed(4)}; c = mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777) * c; c = (c * (c + .0245786) - .000090537) / (c * (.983729 * c + .432951) + .238081); c = clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602) * c, 0., 1.); return mix(c * 12.92, 1.055 * pow(max(c, 1e-6), vec3(1. / 2.4)) - .055, step(.0031308, c)); }`;
export function film(c) { // the same for a colour of three.js (linear)
  const m = (M, v) => [0, 1, 2].map((i) => M[i] * v[0] + M[i + 3] * v[1] + M[i + 6] * v[2]), v = m(OUT, [c.r, c.g, c.b]).map((x) => { x = Math.min(0.93, Math.max(0, x)); const a = 0.983729 * x - 1, b = 0.432951 * x - 0.0245786, k = 0.238081 * x + 0.000090537; return (-b - Math.sqrt(Math.max(b * b - 4 * a * k, 0))) / (2 * a); }), w = m(IN, v).map((x) => Math.max(0, x) * 0.6 / EXPOSURE); return c.setRGB(w[0], w[1], w[2], T.LinearSRGBColorSpace);
}
const h3 = (x, y, z) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 2147483647 ^ 0x5bd1e995); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
export function noise(x, y = 0, z = 0) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const f = (t) => t * t * (3 - 2 * t), u = f(x - xi), v = f(y - yi), w = f(z - zi);
  const e = (a, b, c) => h3(xi + a, yi + b, zi + c);
  return lerp(lerp(lerp(e(0, 0, 0), e(1, 0, 0), u), lerp(e(0, 1, 0), e(1, 1, 0), u), v), lerp(lerp(e(0, 0, 1), e(1, 0, 1), u), lerp(e(0, 1, 1), e(1, 1, 1), u), v), w) * 2 - 1;
}
export const fbm = (x, y = 0, z = 0) => noise(x, y, z) * 0.6 + noise(x * 2.1 + 9, y * 2.1, z * 2.1) * 0.28 + noise(x * 4.3, y * 4.3 + 5, z * 4.3) * 0.12;

// Phones get the cheaper materials.
export const lite = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;

// Uniforms shared by every material.
export const U = {
  time: { value: 0 },
  caustic: { value: 0 },
  rim: { value: new T.Color(0.2, 0.5, 0.7) },
  px: { value: 800 },
  tune: { value: new T.Vector4(0.4, 0.9, 0.7, 1) }, // strength of: shine on wet rock, light through skin, bright edges, relief
  me: { value: new T.Vector4(0, 0, 0, 0) }, // where you swim, and how far around you plants are pushed aside
  hdr: { value: 0 }, // 1 while drawing with real light values (see post.js), 0 while drawing straight to the screen
  rocks: { value: null }, crust: { value: null }, sands: { value: null }, grains: { value: null }, // surfaces: height, and how it slopes to the right and up. grains: brightness, colour and height of single grains of sand
  bed: { value: new T.Vector4(0, 0, 1, 0) }, // how far the moving sand has slid along the sea floor (x, z), and which way it goes
  stone: { value: 0 }, // 1 once the three pictures above are here
};
export function surfaces(base = 'pictures/', max = 4) {
  const one = (n) => new T.TextureLoader().loadAsync(base + n + '.jpg').then((t) => { t.wrapS = t.wrapT = T.RepeatWrapping; t.flipY = false; t.anisotropy = max; t.colorSpace = T.NoColorSpace; return t; });
  return Promise.all(['rock', 'crust', 'sand', 'grains'].map(one)).then(([a, b, c, d]) => { U.rocks.value = a; U.crust.value = b; U.sands.value = c; U.grains.value = d; U.stone.value = 1; }).catch((e) => console.info('Rock pictures not loaded', e?.message || e));
}

/* ---------- fog: colour depends on where you look, and red fades first ---------- */
T.ShaderChunk.fog_pars_vertex = `#ifdef USE_FOG
varying float vFogDepth; varying vec3 vFogDir;
#endif`;
T.ShaderChunk.fog_vertex = `#ifdef USE_FOG
vFogDepth = length(mvPosition.xyz); vFogDir = (vec4(mvPosition.xyz, 0.) * viewMatrix).xyz;
#endif`;
export const WATER_GRAD = `float waterGrad(float y){ return mix(.22, 1., smoothstep(-.95, .15, y)) + pow(max(y, 0.), 2.5) * 1.5; }`;
T.ShaderChunk.fog_pars_fragment = `#ifdef USE_FOG
uniform vec3 fogColor; uniform float fogDensity; varying float vFogDepth; varying vec3 vFogDir;
${WATER_GRAD}
#endif`;
T.ShaderChunk.fog_fragment = `#ifdef USE_FOG
if (fogDensity > .004) {
  vec3 tr = exp(-fogDensity * vFogDepth * vec3(1.55, 1., .88));
  gl_FragColor.rgb = gl_FragColor.rgb * tr + fogColor * waterGrad(normalize(vFogDir).y) * (1. - tr);
} else {
  gl_FragColor.rgb = mix(fogColor, gl_FragColor.rgb, exp(-fogDensity * vFogDepth));
}
#endif`;

/* ---------- torchlight in water: a bright middle, weaker spill around it, and water that soaks up red first ---------- */
T.ShaderChunk.lights_pars_begin = T.ShaderChunk.lights_pars_begin.replace('light.color = spotLight.color * spotAttenuation;', `float hot = smoothstep(mix(spotLight.coneCos, 1., .45), mix(spotLight.coneCos, 1., .985), angleCos);
			light.color = spotLight.color * spotAttenuation * (.26 + .74 * hot * hot) * exp(-lightDistance * vec3(.115, .034, .026)) * smoothstep(.15, .7, lightDistance) * min(1., lightDistance * lightDistance / 2.6);`);

/* ---------- the way things move, done in the vertex shader ---------- */
const DEFORM = `
uniform float uT, uA, uF, uK, uL, uPh; uniform int uM; uniform vec4 uEv, uFn, uBe;
#ifdef USE_INSTANCING
attribute float aPh; attribute vec4 aSw;
#endif
// one animal's own beat: where in the beat, how strong, the curve into a turn, the curve up. Without it everything runs on the clock.
vec4 stroke() {
  vec4 w = vec4(uT * uF + uPh, 1., 0., 0.);
  #ifdef USE_INSTANCING
    w.x += uPh < -.5 ? 6.2832 * fract(sin(dot(instanceMatrix[3].xz, vec2(12.9898, 78.233))) * 43758.5453) : aPh; /* what is rooted keeps its own time, by the place where it stands */ if (aSw.w < .9) w = aSw;
  #endif
  return w;
}
// the backbone at s (0 the nose, 1 the tail): how far it is to the side, and how much it leans there
vec2 spine(float s, vec4 w, float turn) {
  float s2 = s * s, a = uA * w.y, e = uEv.x + uEv.y * s + uEv.z * s2 + uEv.w * s2 * s2, d = uEv.y + 2. * uEv.z * s + 4. * uEv.w * s2 * s, q = s - .35, th = w.x - s * uK;
  return vec2(a * e * sin(th) + .5 * turn * q * q, a * (d * sin(th) - uK * e * cos(th)) + turn * q);
}
float squeeze(float t) { float c = fract(t / 6.28318); return c < .3 ? smoothstep(0., .3, c) : 1. - smoothstep(.3, 1., c); } // quick in, slow out
vec3 fins(vec3 p, vec3 o, float beat, vec4 w) { // side fins and flippers. beat: how far this point is from the root of the fin
  if (beat <= 0.) return p;
  float sg = o.x < 0. ? -1. : 1., t = w.x * uFn.z - beat * uFn.w;
  if (uFn.y < .5) { float a = uFn.x * w.y; p.x += sg * beat * (.12 + a * (.35 + .6 * sin(t))); p.z += beat * a * .55 * cos(t); p.y += beat * a * .3 * sin(t + .8); } // rowing back and forth
  else { float a = uFn.x * w.y * (sin(t) + .18 * cos(2. * t)); p.y += beat * sin(a); p.x -= sg * beat * (1. - cos(a)); p.z -= beat * uFn.x * w.y * .32 * cos(t); } // wings: up and down, a little forward on the way down
  return p;
}
// a fin gives way at the toes (uBe: how far, height and place of that line, how soft)
vec2 crease(float z) { float a = uBe.x * (1. - smoothstep(uBe.z - uBe.w, uBe.z + uBe.w, z)); return vec2(cos(a), sin(a)); }
vec3 deform(vec3 p, vec4 w) {
  vec3 o = p;
  float s = clamp(.5 - p.z / uL, 0., 1.4), t = w.x, A = uA * w.y;
  if (uM == 1 || uM == 6) { vec2 h = spine(s, w, w.z); float l = inversesqrt(1. + h.y * h.y); p.z += p.x * h.y * l; p.x = h.x * uL + p.x * l; } // side to side
  else if (uM == 2) { vec2 h = spine(s, w, w.w); float l = inversesqrt(1. + h.y * h.y), q = s - .35; p.z += p.y * h.y * l; p.y = h.x * uL + p.y * l; p.x += .35 * w.z * q * q * uL; if (uBe.x != 0.) { vec2 c = crease(o.z), r = p.yz - uBe.yz; p.yz = uBe.yz + vec2(r.x * c.x - r.y * c.y, r.x * c.y + r.y * c.x); } } // up and down
  else if (uM == 3) { float a = abs(p.x) / uL, y = A * pow(a * 2., 1.5) * (sin(t - a * uK + p.z / uL * uEv.x) + .12), k = y / (a + .04); p.y += uL * y; p.x *= inversesqrt(1. + .8 * k * k); }
  else if (uM == 4) {
    float y = p.y / uL, q = squeeze(t), r = squeeze(t + y * 2.2);
    p.xz *= 1. + A * (y > -.05 ? (.45 - 1.7 * q) * smoothstep(.45, -.05, y) : (.3 - 1.1 * r) * exp(y * 2.));
    p.y += A * uL * .5 * (y > -.05 ? q : r) * (y > .1 ? 1. : .6);
    if (y < 0.) { p.x += uA * uL * .55 * -y * sin(t * .3 + y * uK); p.z += uA * uL * .55 * -y * cos(t * .25 + y * uK * .8); }
  }
  else if (uM == 5) { // legs: each one lifts, swings and pushes in its turn
    float r = length(p.xz) / uL, d = smoothstep(.12, .7, r), g = t + (p.x < 0. ? 3.14159 : 0.) + atan(p.z, abs(p.x) + .001) * uK - r * uEv.y;
    p.y += A * uL * d * (uEv.y > 0. ? sin(g) : max(sin(g), 0.) * 1.6); vec2 m = uEv.x > .5 ? vec2(1., .15) : vec2(.1, 1.); p.xz += m * (A * uL * d * cos(g));
  }
  else if (uM == 7) { float a = s * s, j = uEv.z * squeeze(t);
    p.x += A * uL * a * sin(t - s * uK + p.y * 9. / uL); p.y += A * uL * a * cos(t * .8 - s * uK + p.x * 9. / uL);
    if (s < .5) p.y += A * uL * uEv.x * 1.3 * max(abs(p.x) / uL - .06, 0.) * 2. * sin(t * 2. + p.z / uL * 16.);
    p.xy *= 1. + j * (s < .52 ? .035 - .1 * smoothstep(.02, .2, s) * smoothstep(.55, .4, s) : -.22 * smoothstep(.55, 1., s)); }
  else if (uM == 8) { float d = max(abs(p.y) / uL - .22, 0.), k = d * uK - (p.z / uL + .1) * 2.2; p.x += A * uL * d * sin(t + k); p.y -= sign(p.y) * uL * A * A * d * .35 * abs(sin(t + k)); }
  else if (uM == 9) { float a = max(p.y, 0.); p.x += A * a * sin(t + p.x); p.z += A * a * .7 * cos(t * .8 + p.z); }
  return p;
}
// the skin turns with the backbone, so that the light runs along a swimming body
vec3 lean(vec3 n, vec3 p, vec4 w) {
  if (uM != 1 && uM != 2 && uM != 6) return n;
  float s = clamp(.5 - p.z / uL, 0., 1.4), h = spine(s, w, uM == 2 ? w.w : w.z).y, l = inversesqrt(1. + h * h);
  if (uM == 2) { n = vec3(n.x, (n.y - n.z * h) * l, (n.z + n.y * h) * l); if (uBe.x != 0.) { vec2 c = crease(p.z); n.yz = vec2(n.y * c.x - n.z * c.y, n.y * c.y + n.z * c.x); } return n; }
  return vec3((n.x - n.z * h) * l, n.y, (n.z + n.x * h) * l);
}`;

// Legs with joints. aJ: where the leg turns at the body, and which kind of limb it is. aN: the knee, and how far down the limb a point is (0 the body, 1 above the knee, 2 below it; a feeler counts on from 1 to its tip).
const JOINTS = `
#ifdef LEGS
attribute vec4 aJ, aN;
#ifdef USE_INSTANCING
attribute vec4 aLg;
#endif
vec2 swing(vec2 q, float a) { float c = cos(a), s = sin(a); return vec2(q.x * c + q.y * s, q.y * c - q.x * s); } // above 0 brings a hanging leg forward
#ifdef ARMS
// An arm of a brittle star is a chain of many small joints. Every arm has its own numbers in a small picture (see stars.js): how far it turns at the disc, and how much it bends near the disc, in the middle and at the tip, sideways and up.
uniform highp sampler2D uArm;
void arm(inout vec3 p, inout vec3 n, vec3 h, int i, int row) {
  vec4 a = texelFetch(uArm, ivec2(i * 2, row), 0), b = texelFetch(uArm, ivec2(i * 2 + 1, row), 0); float q0 = float(i) * 1.256637, l = clamp(p.z / h.y, 0., 1.), yaw = q0 + a.x, up = b.x, st = h.y / 16.; vec3 c = vec3(sin(q0) * h.x, h.z, cos(q0) * h.x);
  for (int j = 0; j < 16; j++) { float f = clamp(l * 16. - float(j), 0., 1.); if (f <= 0.) break; float q = (float(j) + .5) / 16., e = 1. - q; vec3 k = vec3(e * e, 2. * q * e, q * q) * f / 16.; yaw += dot(a.yzw, k) * .5; up += dot(b.yzw, k) * .5; c += vec3(sin(yaw) * cos(up), sin(up), cos(yaw) * cos(up)) * st * f; yaw += dot(a.yzw, k) * .5; up += dot(b.yzw, k) * .5; }
  vec3 Z = vec3(sin(yaw) * cos(up), sin(up), cos(yaw) * cos(up)), X = vec3(cos(yaw), 0., -sin(yaw)), Y = cross(Z, X); p = c + X * p.x + Y * p.y + Z * (p.z - l * h.y); n = X * n.x + Y * n.y + Z * n.z;
}
#endif
void joints(inout vec3 p, inout vec3 n, vec4 w) {
  #ifdef ARMS
  int row = 255;
  #ifdef USE_INSTANCING
  row = int(aLg.x + .5);
  #endif
  if (aN.w > .5) arm(p, n, aJ.xyz, int(aJ.w + .5), row); return;
  #endif
  if (aN.w < .5) return; vec4 g = vec4(uT * 2.4, .55, .3, 0.); float id = 0.; // how far the walk is, how strong it is, eating, legs folded for swimming
  #ifdef USE_INSTANCING
  g = aLg; id = float(gl_InstanceID) * 1.7;
  #endif
  float kd = floor(aJ.w * .1 + .0005), ph = aJ.w - kd * 10., sd = aJ.x < 0. ? -1. : 1., a = 0., b = 0., c = 0., f = max(aN.w - 1., 0.);
  if (kd > 5.5) { // the parts of a fish that stands on its fins, see stand.js. g: steps, how strong they are, how wide the mouth is, fins folded for swimming
    #ifndef USE_INSTANCING
    g = vec4(0., 0., .25, 0.);
    #endif
    vec3 o = aJ.xyz; float t = uT + id * 3., br = .5 + .5 * sin(uT * 1.7 + id), fo = g.w;
    if (kd < 6.5) { float s = g.x + (sd < 0. ? 3.1416 : 0.), up = max(cos(s), 0.); p.y = o.y + (p.y - o.y) * (1. - .13 * up * g.y * (1. - fo)); a = g.y * .30 * sin(s) * (1. - fo) - 1.22 * fo + f * .13 * fo * sin(t * 1.3 - f * 2.); c = .22 * fo; } // the stilts under the belly
    else if (kd < 7.5) { fo = smoothstep(.045 * ph, .55 + .045 * ph, fo); a = f * (.11 * sin(t * .53 + ph * 1.9) + .05 * sin(t * 1.27 + ph * 3.1 - f * 2.)); c = f * (.15 * sin(t * .41 + ph * 2.7) + .06 * sin(t * 1.1 + ph * 1.3 - f * 2.)) + fo * (abs(aN.x) + f * .1 * sin(t * 1.6 + ph - f * 3.)); p.y = o.y + (p.y - o.y) * mix(1., .3, fo); } // the long thin rays of the side fins feel the water, each in its own time
    else if (kd < 8.5) a = -(.10 + .035 * br + .40 * g.z); // the jaw
    else if (kd < 9.5) p.x += sd * f * f * (.007 * br + .012 * g.z + (g.y < .001 ? min(g.x, 1.) * .008 * (.6 + .4 * sin(uT * 7. + o.z * 60.)) : 0.)); // the gill covers
    else if (kd < 10.5) a = -.92 * fo + f * .02 * sin(t * .7); // the stilt under the tail
    else if (kd < 11.5) { float s = g.x + ph + (sd < 0. ? 3.1416 : 0.), up = max(cos(s), 0.), r = abs(p.x - o.x); c = -g.y * .26 * sin(s) + .03 * sin(uT * .6 + ph * 3. + id) + .75 * fo; p.y += r * (g.y * .24 * up - .25 * fo); } // legs out to the sides, like those of a crab
    else if (kd < 12.5) { float e = aN.w > 1.5 ? 1. : 0.; a = .05 * sin(t * .7) + .09 * g.z * sin(t * 1.9 + sd) + .10 * fo; c = (.04 * sin(t * .5 + sd * 2.) - .12 * g.z * (.5 + .5 * sin(t * 1.4 + sd * 1.6))) * (1. + e * .3) - .12 * fo; } // long claws
    else if (kd < 13.5) a = -f * (.05 + .50 * g.z); // the big jaw of a megamouth shark, in one piece with its throat
    else if (kd < 14.5) { a = f * .11 * g.z; p.z += f * .008 * g.z; } // and its snout, which lifts and slides forward
    else p.xy *= 1. + f * (.012 * br + .085 * g.z + .02 * g.x); // the throat swells with water
    p.yz = o.yz + swing(p.yz - o.yz, a); n.yz = swing(n.yz, a); if (c != 0.) { p.xz = o.xz + swing(p.xz - o.xz, c * sd); n.xz = swing(n.xz, c * sd); } return;
  }
  if (kd < 1.5) { // walking legs: forward through the water, back along the ground. Kind 1 are the hind legs, which fold the other way
    float t = g.x + ph + (sd < 0. ? 3.1416 : 0.), up = max(cos(t), 0.), hind = kd > .5 ? 1. : -1.; a = g.y * .30 * sin(t) + .025 * sin(uT * .8 + ph * 3. + id); b = -hind * g.y * .55 * up * up;
    float still = .5 + .5 * sin(uT * 1.3 + ph * 2. + id); a = mix(a, (kd > .5 ? -.42 : -.75) - .06 * still, g.w); b = mix(b, (kd > .5 ? -.25 : -.9) + .1 * still, g.w); c = -.05 * g.w; }
  else if (kd < 2.5) { float t = w.x + ph, k = .06 + .62 * clamp(w.y, 0., 1.3); a = -.25 * g.w - .1 + k * sin(t); b = k * .7 * sin(t - 1.1) - .1; } // swimmerets: a wave of strokes, and the soft blades trail behind
  else if (kd < 3.5) { float t = uT * (2.2 + 2.6 * g.z) + ph + id, k = .05 + .30 * g.z; a = k * sin(t) + .12 * g.z - .35 * g.w; b = k * 1.3 * max(sin(t + .9), -.3); c = .06 * sin(t * .5 + 1.) * g.z; } // front claws that bring food to the mouth
  else if (kd < 4.5) { a = f * (.10 * sin(uT * .9 + ph + id) + .05 * sin(uT * 2.3 + ph * 2. + id) - .35 * g.w); c = f * (.16 * sin(uT * .63 + ph * 1.7 + id * 1.3) - .12 * g.w); } // feelers
  else { a = .10 * w.w; c = .10 * clamp(w.w, -1., 1.); } // the fan at the tail
  vec3 h = aJ.xyz; if (aN.w > 1.5 && kd < 3.5) { p.yz = aN.yz + swing(p.yz - aN.yz, b); n.yz = swing(n.yz, b); }
  p.yz = h.yz + swing(p.yz - h.yz, a); n.yz = swing(n.yz, a); if (c != 0.) { vec2 q = swing(p.xz - h.xz, c * sd); p.xz = h.xz + q; n.xz = swing(n.xz, c * sd); }
}
#endif`;

// Skin seen close up. uSk: 1 fish scales, 2 smooth wet skin, 3 jelly, 4 shell and spines.
// vRay marks the part: above 50 a fin (and which fin ray), below -50 an eye, otherwise the body.
const SKIN = `
float skA = 0., skH = 0., hideS = .4;
#ifdef REEF
vec2 scUv(vec3 o){ return vec2(-o.z, o.y * 1.1) * uSc.x; }
#else
vec2 scUv(vec3 o){ return vec2(-o.z * 92., atan(o.y, abs(o.x) + .004) * 13.); }
#endif
#ifdef REEF
// scales lie like tiles on a roof: each one covers the front of the next, and its round edge points to the tail
float scale1(vec2 p){ float i = ceil((p.x - .64) / .5), d = 1.; for (int k = 0; k < 4; k++) { float o = mod(i, 2.) * .5; vec2 c = vec2(i * .5, floor(p.y - o + .5) + o); float q = length((p - c) * vec2(1., .98)) / .64; if (q < 1.) { d = q; break; } i += 1.; } return 1. - smoothstep(.35, 1., d); }
#else
float scale1(vec2 p){ p.x += .5 * mod(floor(p.y), 2.); vec2 f = fract(p) - .5; return 1. - smoothstep(.1, .72, length(vec2(f.x * .85 + .26, f.y))); }
#endif
float skinH(vec3 o, float r){
  if (r > 50.) { float q = abs(fract(r) - .5) * 2.; return 1. - q * q; }
  if (r < -50.) return 0.;
  if (uSk < 1.5) return mix(scale1(scUv(o)), .55 + .45 * n31(o * 120.), clamp(r, 0., 1.)); // scales on the body, bare skin on the head
  if (uSk < 2.5) return n31(o * 64.) * .65 + n31(o * 170.) * .35;
  if (uSk < 3.5) return 0.;
  if (uSk > 4.5) return r > -.5 ? n31(o * 260.) * .6 + n31(o * 48.) * .4 : r > -1.5 ? .6 + .3 * n31(o * 90.) : r > -2.5 ? n31(o * 30.) * .55 + n31(o * 9.) * .45 : r > -3.5 ? .5 + .5 * sin(o.z * 1300.) * sin((o.x + o.y) * 1300.) : r > -4.5 ? .55 + .45 * n31(o * 330.) : .8;
  return n31(o * 34.) * .65 + n31(o * 96.) * .35;
}`;

// The skin of a dolphin, painted point by point: the dark cape on its back, the pale belly, the mouth, the blowhole, old scratches and spots.
// vColor holds [height on the body, which part, size or place along a fin]. uDo: 1 bottlenose, 2 Atlantic spotted, 3 common. uDe: eye [z, height], where the snout starts, blowhole.
const HIDE = `
#ifdef DOLPHIN
uniform float uDo; uniform vec4 uDe;
float bell(float v, float w) { v /= w; return exp(-v * v); }
float mouthAt(vec3 o) { float u = (o.z - uDe.z + .052) / (.552 - uDe.z); return o.y - mix(-.0165, -.0290, smoothstep(0., .5, u)) - .0014 * sin(u * 7.); }
float slit(vec3 o) { vec2 q = vec2(o.x, o.z - uDe.w); float w = max(fwidth(o.z), fwidth(o.x)); return o.y > .02 ? (1. - smoothstep(.0009, .0017 + w, abs(length(q * vec2(1., 1.25)) - .0082))) * smoothstep(.004, .0, q.y) : 0.; }
float lips(vec3 o) { float w = fwidth(o.y); return (1. - smoothstep(.0006, .0013 + w, abs(mouthAt(o)))) * smoothstep(uDe.z - .055, uDe.z - .046, o.z); }
float hideH(vec3 o) { return n31(o * vec3(50., 50., 330.)) * .22 + n31(o * 150.) * .16 + n31(o * 520.) * .12 - 2.2 * lips(o) - 3. * slit(o); }
vec2 h22(vec2 p) { vec3 q = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973)); q += dot(q, q.yzx + 33.33); return fract((q.xx + q.yz) * q.zy); }
float spots(vec2 p, float few, float soft) { vec2 i = floor(p), f = p - i; float s = 0.; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = vec2(float(x), float(y)), h = h22(i + g); vec2 d = g + .15 + .7 * h - f; float r = .16 + .34 * fract(h.x * 17.3 + h.y * 5.1); d.x *= .72; if (fract(h.y * 31.7) > few) s = max(s, 1. - smoothstep(r - soft, r + soft, length(d) + .1 * sin(atan(d.y, d.x) * 3. + h.x * 6.))); } return s; }
float rakes(vec2 p) { float s = 0.; for (int k = 0; k < 2; k++) { vec2 q = p * (k == 0 ? 6.5 : 9.) + float(k) * 3.7, i = floor(q), h = h22(i + 9.), f = q - i - .25 - .5 * h; float a = h.x * 5. + .4, c = cos(a), d = sin(a); f = mat2(c, d, -d, c) * f; if (h.y > .55) { float n = f.y * 34. + sin(f.x * 5. + h.x * 9.) * .5; s = max(s, (1. - smoothstep(.10, .26 + fwidth(n), abs(fract(n) - .5))) * smoothstep(.055, .02, abs(f.y)) * smoothstep(.34 * h.y, .1, abs(f.x))); } } return s; }
vec3 hide(vec3 o, vec3 c, out float shine) {
  float z = o.z, h = c.r * 2. - 1., part = floor(c.g * 4. + .5), nz = n31(o * vec3(16., 16., 9.)), nf = n31(o * 70.), ns = n31(vec3(o.x * 60., o.y * 90., z * 11.)), v = h + (nz - .5) * .20 + (nf - .5) * .05 + (ns - .5) * .08; bool B = uDo < 1.5, S = uDo > 1.5 && uDo < 2.5; vec2 skin = vec2(z, asin(clamp(h, -.99, .99)) * .09 + sign(o.x) * 3.);
  vec3 dk = B ? vec3(.070, .080, .096) : S ? vec3(.040, .044, .050) : vec3(.0135, .0165, .0215), md = B ? vec3(.185, .200, .220) : S ? vec3(.120, .130, .142) : vec3(.200, .222, .240), lt = B ? vec3(.50, .475, .45) : vec3(.62, .61, .58), col; shine = .36 + .16 * nf;
  if (part < .5) {
    float head = smoothstep(uDe.x - .04, uDe.x + .03, z), under = bell(z + .015, B ? .13 : .085);
    float hc = B ? .50 - .34 * under - .1 * smoothstep(-.1, -.4, z) + .12 * head : S ? .22 - .25 * under + .1 * head : .50 - .98 * under - .32 * smoothstep(-.08, -.30, z) - .30 * smoothstep(uDe.x - .02, uDe.z, z), wd = B ? .26 : S ? .24 : .12;
    float hb = B ? -.44 + .22 * smoothstep(.22, uDe.z - .02, z) - .3 * smoothstep(-.22, -.42, z) : S ? -.42 + .16 * head - .4 * smoothstep(-.2, -.4, z) : -.40 + .10 * head - .15 * smoothstep(0., -.25, z), wb = B ? .30 : S ? .22 : .16;
    vec3 side = md; if (uDo > 2.5) side = mix(md, mix(vec3(.31, .245, .145), vec3(.31, .285, .235), smoothstep(.20, .40, z)), smoothstep(-.045, .045, z + (nz - .5) * .05));
    if (B) side *= 1. + .35 * bell(h - .30 - (z + .13) * 1.7, .16) * smoothstep(.02, -.06, z) * smoothstep(-.32, -.2, z); // the pale stroke under the fin
    col = mix(side, dk, smoothstep(hc - wd, hc + wd, v)); col = mix(col, lt, smoothstep(hb + wb, hb - wb, v));
    if (uDo > 2.5) { float l = mix(-.50, -.24, smoothstep(.20, uDe.z - .02, z)); col = mix(col, dk * 1.6, .85 * bell(h - l + (nz - .5) * .05, .05) * smoothstep(.19, .24, z) * smoothstep(uDe.z + .03, uDe.z - .02, z)); }
    // the head: a dark patch around the eye with a line to the snout, lips, and a pale chin
    float e = length(vec2((z - uDe.x) * (z > uDe.x ? .75 : 1.1), (h - uDe.y) * .062)); col = mix(col, dk * .8, (B ? .72 : .92) * smoothstep(.0195, .0095, e)); vec2 q = vec2(z - uDe.x, (h - uDe.y) * .06); col = mix(col, dk, (B ? .35 : .7) * bell(q.y + q.x * .22, .0045) * smoothstep(0., .01, q.x) * smoothstep(uDe.z + .008, uDe.z - .01, z));
    if (B) col = mix(col, md * 1.35, .5 * bell(abs(o.x) - .016 - (uDe.z - z) * .16, .006) * smoothstep(.45, .7, h) * smoothstep(uDe.w - .01, uDe.w + .02, z) * smoothstep(uDe.z + .004, uDe.z - .006, z)); // two pale lines from the snout to the blowhole
    float my = mouthAt(o), snout = smoothstep(uDe.z - .05, uDe.z - .02, z); col = mix(col, uDo > 2.5 ? dk * 1.4 : mix(col, lt, .45), snout * smoothstep(.0004, -.0014, my) * smoothstep(-.0065, -.0025, my)); if (z > uDe.z && my > 0.) col = mix(col, dk * 1.15, B ? .35 : .85); if (S) col = mix(col, vec3(.55), smoothstep(.488, .496, z) * .8);
    if (S) { float w = fwidth(z) * 80. + .06, up = smoothstep(hb - .1, hb + .3, v); col = mix(col, vec3(.27, .28, .28), up * .8 * max(spots(skin * vec2(96., 118.), .60, w), .7 * spots(skin * vec2(170., 205.) + 7., .62, w * 1.6)) * smoothstep(uDe.z + .01, uDe.z - .06, z)); col = mix(col, dk * 1.8, (1. - up) * .75 * spots(skin * vec2(62., 70.) + 3., .55, w)); }
    else { float r = rakes(skin); col = mix(col, max(col * 1.4, vec3(.15, .155, .16)), r * (B ? .34 : .16) * smoothstep(uDe.x + .03, uDe.x - .06, z) * (.3 + .7 * nf)); }
    col = mix(col, vec3(.006), max(lips(o), slit(o)) * .92); shine += .1 * smoothstep(-.2, -.7, h);
  } else { float up = c.r, s = c.b, edge = smoothstep(.55, 1., s);
    col = part < 1.5 ? mix(dk, md, B ? .30 : .12) * mix(1.08, .82, edge) : part < 2.5 ? mix(mix(dk, md, .35) * 1.05, mix(dk, md, .12), smoothstep(.35, .65, up)) * mix(1.1, .85, edge) : (B ? mix(md, dk, .55) : dk * 1.5) * mix(1.15, .85, edge) * mix(1.25, 1., up);
    if (uDo > 2.5 && part < 1.5) col = mix(col, md * .7, .6 * bell(s - .42, .22)); if (S) col = mix(col, vec3(.22), .4 * spots(vec2(o.z + o.y, o.x * (part > 1.5 ? 1. : 0.) + o.y) * 120., .62, .16) * (1. - edge)); shine += .06; }
  return col * (.86 + .22 * nf) * (.88 + .22 * nz) * (.95 + .1 * ns);
}
#endif
`;

const patch = function (s) {
  const m = this.userData.u;
  Object.assign(s.uniforms, m, { uTr: U.rocks, uTc: U.crust, uTs: U.sands, uTg: U.grains, uBd: U.bed, uMe: U.me, uPx: U.px, uSt: U.stone, uT: U.time, uLight: U.light, uCa: U.caustic, uRim: U.rim, uTune: U.tune });
  s.vertexShader = s.vertexShader
    .replace('#include <common>', `#include <common>\nattribute float glow, ray; varying float vGlow, vRay; varying vec3 vO; varying vec3 vWp;\n${DEFORM}\n${JOINTS}\n#ifdef PLANT\n${SWAY}\n#endif\n#ifdef REEF\nuniform vec2 uPn; uniform vec3 uSc; varying vec2 vWho;\n#endif`)
    .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
      #ifdef PLANT
      vec3 grown = grow(position, objectNormal);
      #else
      vec4 own = stroke(); vec3 bent = position;
      #ifdef LEGS
      joints(bent, objectNormal, own);
      #endif
      objectNormal = lean(objectNormal, bent, own);
      #endif`)
    .replace('#include <begin_vertex>', `#include <begin_vertex>
      #ifdef ARMS
      { int row = 255;
      #ifdef USE_INSTANCING
      row = int(aLg.x + .5);
      #endif
      vColor.rgb *= texelFetch(uArm, ivec2(10, row), 0).rgb; } // each one has its own colour
      #endif
      vGlow = glow; float beat = ray > 1000. ? floor(ray / 1000.) * .005 : 0.; vRay = ray > 1000. ? mod(ray, 1000.) : ray;
      #ifdef PLANT
      transformed = grown;
      #else
      vO = position;
      #ifdef REEF
      float who = 0.; int nr = 0;
      #ifdef USE_INSTANCING
      nr = gl_InstanceID;
      #endif
      who = fract(float(nr) * .618 + .3); vWho = vec2(who, uPn.x > 1.5 && float(nr) >= uPn.y ? 1. : 0.);
      if (glow > 0.) transformed.x += uSc.z * glow * glow * sin(position.z * 24. + own.x * .6 + uT * 4. + who * 6.28); // a ripple runs along the soft fins
      #endif
      #ifdef LEGS
      transformed = bent;
      #endif
      transformed = deform(fins(transformed, position, beat, own), own);
      #endif`)
    .replace('#include <fog_vertex>', `#include <fog_vertex>
      vec4 wp4 = vec4(transformed, 1.);
      #ifdef USE_INSTANCING
        wp4 = instanceMatrix * wp4;
      #endif
      vWp = (modelMatrix * wp4).xyz;`);
  if (this.defines?.PLANT !== undefined) s.vertexShader = s.vertexShader.replace('#include <shadowmap_vertex>', '#ifdef USE_SHADOWMAP\n worldPosition.xyz += vec3(.345, 1., .288) * .15; // a leaf is shaded by the leaves above it, never by itself\n #endif\n#include <shadowmap_vertex>');
  s.fragmentShader = s.fragmentShader
    .replace('#include <common>', `#include <common>
      varying float vGlow, vRay; varying vec3 vWp, vO; uniform float uCa, uT, uGl, uSk, uClr; uniform vec3 uRim;
      uniform sampler2D uLight;
      float dance(vec2 p, float t, float b) { return min(texture2D(uLight, p * .19 + t * vec2(.031, .017), b).r, texture2D(uLight, p.yx * .165 - t * vec2(.022, .035), b).g + .04) * 2.1; } // sunlight bent by the waves
      uniform vec4 uTune; uniform float uRk, uSss; float grain = 0., rough = .85; // rough: the roughness map, worked out for every point from the pictures of the rock
      // how a wet surface shines when a light from L falls on it: sharp and bright where it is smooth, wide and faint where it is rough
      float sheen(vec3 N, vec3 V, vec3 L, float r){ vec3 H = normalize(L + V); float a = r * r, a2 = a * a, nh = max(dot(N, H), 0.), d = nh * nh * (a2 - 1.) + 1., lh = max(dot(L, H), .1); return a2 / (d * d) * (.04 + .96 * pow(max(1. - lh, 0.), 5.)) / (12.6 * lh * lh * (r + .5)) * smoothstep(0., .25, dot(N, L)); }
      // subsurface scattering: light that goes into skin, fins, jellyfish and soft corals, spreads out inside, and comes out on the other side
      float seep(vec3 N, vec3 V, vec3 L, float thin){ float nl = dot(N, L); return pow(clamp(dot(V, -normalize(L + N * .4)), 0., 1.), 2.5) * 1.9 * thin + (max(0., (nl + .5) / 1.5) - max(nl, 0.)) * .55; }
      float h31(vec3 p){ p = fract(p * .3183 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
      float n31(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
        return mix(mix(mix(h31(i), h31(i + vec3(1,0,0)), f.x), mix(h31(i + vec3(0,1,0)), h31(i + vec3(1,1,0)), f.x), f.y), mix(mix(h31(i + vec3(0,0,1)), h31(i + vec3(1,0,1)), f.x), mix(h31(i + vec3(0,1,1)), h31(i + vec3(1,1,1)), f.x), f.y), f.z); }
      const mat3 TWIST = mat3(0., .8, .6, -.8, .36, -.48, -.6, -.48, .64); float fineK = 1.; // each layer is turned, so the grain never lines up into squares
      float grit(vec3 p){ vec3 q = vec3(p.x, p.y * 1.5, p.z), r = TWIST * p; return n31(q * .7) * .48 + n31(r * 2.6) * .32 + (n31(TWIST * r * 6.3) * fineK + .5 * (1. - fineK)) * .2; }
      // Real rock: height and slope come from pictures that are laid on from three sides, so nothing stretches on a steep wall.
      uniform sampler2D uTr, uTc, uTs; uniform float uSt; vec3 rkG = vec3(0.);
      vec4 tri(sampler2D t, vec3 p, vec3 w) { vec4 o = vec4(0.);
        if (w.x > .01) { vec3 a = texture2D(t, p.zy).rgb; o += w.x * vec4(0., a.b * 2. - 1., a.g * 2. - 1., a.r); }
        if (w.y > .01) { vec3 a = texture2D(t, p.xz).rgb; o += w.y * vec4(a.g * 2. - 1., 0., a.b * 2. - 1., a.r); }
        if (w.z > .01) { vec3 a = texture2D(t, p.xy).rgb; o += w.z * vec4(a.g * 2. - 1., a.b * 2. - 1., 0., a.r); }
        return o; }
      // Real sand. Ripples about 15 cm apart that fork and fade, single grains when you are close, darker crumbs in the troughs, and a little sand that slides along with the current.
      uniform sampler2D uTg; uniform vec4 uBd; float sandK = 0.; const mat2 T1 = mat2(.921, .389, -.389, .921), T2 = mat2(.454, -.891, .891, .454);
      vec4 ripples(vec2 p, float m) { vec4 o = vec4(0.); // height, slope in x and z
        if (m < .99) { vec3 a = texture2D(uTs, T1 * p / 2.4).rgb; vec2 g = (a.gb * 2. - 1.) * T1; o += (1. - m) * vec4(a.r, g, 0.); }
        if (m > .01) { vec3 a = texture2D(uTs, T2 * p / 3.1 + .37).rgb; vec2 g = (a.gb * 2. - 1.) * T2; o += m * vec4(a.r, g, 0.); }
        return o; }
      vec3 sandy(vec3 p, vec3 E, vec3 tint, float dep, float dist, out vec3 g) {
        float n1 = n31(vec3(p.x * .085, 3., p.z * .085)), n2 = n31(vec3(p.x * .31, 9., p.z * .31)), n3 = n31(vec3(p.x * 1.9, 5., p.z * 1.9)), m = smoothstep(.47, .56, n1 * .8 + n2 * .2), mud = smoothstep(160., 420., dep);
        float up = (.35 + .85 * smoothstep(.2, .55, n31(vec3(p.x * .13 + 40., 1., p.z * .13)))) * (1. - .75 * mud), close = smoothstep(7., 1.5, dist), mid = smoothstep(26., 6., dist); vec2 q = p.xz;
        ${lite ? '' : 'if (close > .01) { vec2 k = E.xz / max(E.y, .35) * .042 * up * close * smoothstep(.3, 1., dist); q -= k * (ripples(q, m).r - .5); q -= k * (ripples(q, m).r - .5) * .4; } // the near side of a ripple hides what lies behind it'}
        vec4 r = ripples(q - uBd.zw * uBd.x * .02, m); vec3 wide = texture2D(uTs, T2 * p.xz / 17. + .11).rgb; float h = mix(.5, r.r, min(up, 1.)); g = vec3(r.y, 0., r.z) * up * .82; { vec2 w = (wide.gb * 2. - 1.) * T2; g += vec3(w.x, 0., w.y) * .30 * (1. - .5 * mud); }
        vec3 c = mix(vec3(.40, .285, .175), vec3(.60, .485, .335), smoothstep(.28, .62, n1 * .55 + n2 * .45)); c = mix(c, vec3(.70, .60, .455), smoothstep(.5, .78, h + (n3 - .5) * .3) * .55); // light brown, beige, and paler crests
        c = mix(c, vec3(.36, .30, .235), mud * .8); c = mix(c, tint, .16); c *= .80 + .34 * smoothstep(.18, .72, h) + .10 * (wide.r - .5) + .10 * (n3 - .5);
        float had = smoothstep(6000., 6440., dep);
        if (had > 0.) { // the mud of the deepest trenches: pale, very fine and soft, full of small lumps, burrows and the trails of sea cucumbers
          vec3 lump = texture2D(uTr, T1 * p.xz / 3.7).rgb, l2 = texture2D(uTr, T2 * p.xz / .93 + .3).rgb; vec2 s1 = (lump.gb * 2. - 1.) * T1, s2 = (l2.gb * 2. - 1.) * T2; g *= 1. - .75 * had; g += had * (vec3(s1.x, 0., s1.y) * .34 + vec3(s2.x, 0., s2.y) * .26 * mid);
          vec3 ooze = mix(vec3(.40, .325, .225), vec3(.53, .455, .34), smoothstep(.3, .7, n1 * .5 + n2 * .5)); ooze = mix(ooze, vec3(.235, .20, .135), smoothstep(.52, .74, n2 * .55 + n3 * .3 + l2.r * .15) * .55); ooze *= .66 + .5 * (lump.r * .55 + l2.r * .45); // brown patches: food that sank from far above
          if (dist < 13.) { float see = smoothstep(13., 6., dist); vec2 ce = floor(p.xz / .62), fr = p.xz - ce * .62; float a = h31(vec3(ce, 3.)), b = h31(vec3(ce, 8.)); vec2 o = fr - (.17 + .28 * vec2(h31(vec3(ce, 5.)), h31(vec3(ce, 6.)))); float ra = length(o) + 1e-4, R = .012 + .026 * b * b;
            if (a > .55) { float hole = smoothstep(R, R * .6, ra), hill = exp(-ra * ra / (R * R * 9.)); ooze *= 1. - .88 * hole * see; g -= had * see * vec3(o.x, 0., o.y) / ra * (hill * 1.1 * smoothstep(R * .7, R * 1.6, ra)); ooze = mix(ooze, vec3(.58, .51, .40), hill * .35 * see * (1. - hole)); } // a burrow, with the paler mud that was pushed out of it
            vec2 k = p.xz * .30; float e = .02, f0 = n31(vec3(k.x, 11., k.y)) - .5, fx = n31(vec3(k.x + e, 11., k.y)) - .5, fz = n31(vec3(k.x, 11., k.y + e)) - .5; vec2 gr = vec2(fx - f0, fz - f0) / e * .30; float gl = max(length(gr), .05), dd = f0 / gl, w = .055, on = smoothstep(.50, .62, n31(vec3(p.x * .11, 21., p.z * .11))) * see * step(abs(dd), w * 2.2);
            if (on > 0.) { float gro = smoothstep(w, w * .55, abs(dd)), tick = .5 + .5 * sin(dot(p.xz, vec2(-gr.y, gr.x) / gl) * 95.); ooze *= 1. - on * gro * (.16 + .20 * tick); g += had * on * vec3(gr.x, 0., gr.y) / gl * sign(dd) * (smoothstep(w * .5, w, abs(dd)) - smoothstep(w, w * 1.9, abs(dd)) * 1.3) * .5; } } // a trail
          c = mix(c, ooze, had); up *= 1. - had; }
        c *= vec3(.665, .632, .575); float dirt = smoothstep(.52, .26, h) * smoothstep(.38, .68, n2 * .6 + n3 * .4) * .5 * up; c = mix(c, vec3(.14, .115, .07), dirt); // crumbs of weed and shell gather in the troughs
        if (mid > .01) { float sw = smoothstep(.4, .6, n31(vec3(q.x * 1.1, 7., q.y * 1.1))); vec3 a = mix(texture2D(uTg, q / .86).rgb, texture2D(uTg, T2 * q / .74 + .5).rgb, sw); vec3 hue = mix(vec3(.62, .52, .42), vec3(1.), min(a.g * 2., 1.)); hue = mix(hue, vec3(1.12, 1.13, 1.16), max(a.g * 2. - 1., 0.));
          c *= mix(vec3(1.), hue * pow(a.r / .47, 1.55), mid);
          float go = smoothstep(.50, .74, n31(vec3(p.x * .42 - uBd.x * uBd.z * .6, uT * .035, p.z * .42 - uBd.x * uBd.w * .6))); // here and there the current is just strong enough to move the finest grains
          if (go > .01) { vec2 d = uBd.zw, s = vec2(-d.y, d.x), k = q - d * uBd.x + s * .012 * sin(dot(q, d) * 21. + uT * .3); float b = texture2D(uTg, k / .61).r, v = n31(vec3(dot(q, d) * 1.6 - uBd.x * 2.2, dot(q, s) * 9., 2.)); // rolling grains, and thin streaks of them
            c = mix(c, vec3(.58, .50, .37), go * (smoothstep(.60, .78, b) * .55 * close + smoothstep(.5, .9, v) * .07) * (.5 + .7 * smoothstep(.4, .7, h))); } }
        return c; }
      #ifdef REEF
      uniform sampler2D uPt; uniform vec4 uPz; uniform vec2 uPn; uniform vec3 uSc, uSe; varying vec2 vWho;
      #endif
      ${SKIN}${HIDE}
      #ifdef PLANT
      ${LEAF}
      #endif`)
    .replace('#include <color_fragment>', `#include <color_fragment>
      #ifdef WRECK
      { // a steel wreck. vColor: how much light reaches the spot, how rusty it is, how near the mud; vRay: which kind of surface it is
        float ao = vColor.r, low = vColor.b, dist = length(vViewPosition), near = smoothstep(16., 3., dist); int kd = int(vRay + .5); bool back = !gl_FrontFacing;
        vec3 wn = normalize((vec4(normalize(vNormal) * (back ? -1. : 1.), 0.) * viewMatrix).xyz), w = pow(abs(wn), vec3(4.)); w /= w.x + w.y + w.z; vec4 a = tri(uTr, vWp / 2.9 + .13, w), b = near > .01 ? tri(uTc, vWp / .47, w) : vec4(0., 0., 0., .5), c = tri(uTr, vWp.zyx / .83, w.zyx); c.xyz = c.zyx;
        float n1 = n31(vWp * .42), n2 = n31(vec3(vWp.x * 1.9, vWp.y * .23, vWp.z * 1.9)), n3 = n31(vWp * 3.1), n4 = n31(vec3(vWp.x * 7.5, vWp.y * .8, vWp.z * 7.5)), side = 1. - abs(wn.y);
        vec3 paint = kd == 1 ? vec3(.115, .135, .15) : kd == 2 ? vec3(.20, .055, .038) : kd == 3 ? vec3(.045, .05, .054) : kd == 4 ? vec3(.27, .285, .275) : kd == 6 ? vec3(.20, .14, .085) : kd == 8 ? vec3(.23, .19, .085) : kd == 9 ? vec3(.02, .03, .034) : vec3(.165, .205, .22);
        paint *= .80 + .36 * a.a + .18 * (n3 - .5); if (kd == 0) { vec2 q = vec2(vO.z / 6.1, vO.y / 2.13); vec2 f = abs(fract(q + .5) - .5) * vec2(6.1, 2.13), aa = vec2(fwidth(vO.z), fwidth(vO.y)) + .006; float seam = max(smoothstep(aa.x + .012, .004, f.x), smoothstep(aa.y + .012, .004, f.y)) * smoothstep(.4, .8, side) * smoothstep(22., 6., dist); paint *= 1. - .35 * seam; } // welds between the plates
        float eat = vColor.g * .62 + n1 * .34 + a.a * .26 + (n2 - .5) * .42 * side + (n4 - .5) * .20 * side + (c.a - .5) * .30; if (kd == 1) eat += .10; if (kd == 4) eat -= .03; float ru = kd == 5 || back ? 1. : kd == 6 || kd == 7 || kd == 9 ? 0. : kd == 8 ? .25 * smoothstep(.4, .8, eat) : smoothstep(.39, .55, eat); // the paint lets go in patches and in streaks that run down
        vec3 rustC = mix(vec3(.060, .026, .015), vec3(.235, .095, .036), smoothstep(.22, .74, c.a * .55 + n3 * .45)); rustC = mix(rustC, vec3(.40, .185, .055), smoothstep(.58, .80, b.a * .5 + n4 * .5) * .55); float run = side * smoothstep(.50, .78, n4 * .55 + n2 * .45); rustC = mix(rustC, vec3(.30, .125, .042), run * .6); // rusticles: soft streaks of iron and bacteria hanging down
        rustC *= mix(vec3(1.), vec3(1.75, 1.02, .62), uGl); float stain = smoothstep(.22, .42, eat) * (1. - ru); vec3 k = mix(paint * mix(vec3(1.), vec3(.86, .62, .44), stain * .75), rustC, ru); if (kd == 8) k = mix(k, vec3(.12, .23, .18), smoothstep(.45, .7, n3 * .6 + a.a * .4) * .7); if (kd == 7) k = vec3(.004);
        float film_ = smoothstep(.50, .75, n31(vWp * .9 + 17.) * .6 + a.a * .4) * (kd == 7 ? 0. : .35); k = mix(k, vec3(.33, .30, .22) * (.6 + .6 * c.a), film_ * (back ? .3 : 1.)); // a thin coat of life and fine mud
        float silt = back || kd == 7 ? 0. : clamp(smoothstep(.30, .82, wn.y + (a.a - .5) * .55 + (1. - ao) * .35 + (n1 - .5) * .3) * .94 + smoothstep(.55, 1.05, low + (a.a - .5) * .5) * .75 * (.5 + .5 * wn.y), 0., 1.) * (1. - .55 * vColor.g) * (.62 + .38 * smoothstep(.3, .6, n3 * .5 + c.a * .5)); vec3 mudC = mix(vec3(.225, .185, .13), vec3(.31, .26, .19), n1) * (.62 + .30 * a.a + .22 * c.a); k = mix(k, mudC, silt);
        diffuseColor.rgb = k * (back ? .10 + .45 * ao : mix(.07, 1.06, ao)); sandK = silt; rough = mix(mix(kd == 9 ? .16 : .50, .90, ru), .97, silt); grain = a.a;
        rkG = (a.xyz * (.10 + .22 * ru) + c.xyz * (.12 + .95 * ru) + b.xyz * near * (.18 + .70 * ru)) * (1. - silt * .55) * smoothstep(60., 12., dist); if (kd == 7 || kd == 9) rkG *= .1; }
      #else
      if (uRk > 3.5) { // an island seen across the water: vRay is how much forest grows here, vGlow how much sand lies here
        if (uSt > .5) { vec3 wn = normalize((vec4(normalize(vNormal), 0.) * viewMatrix).xyz), w = pow(abs(wn), vec3(4.)); w /= w.x + w.y + w.z; float dist = length(vViewPosition), near = smoothstep(170., 40., dist);
          vec4 a = tri(uTr, vWp / 41., w), b = tri(uTr, TWIST * vWp / 12.5, w); b.xyz = b.xyz * TWIST; vec4 fi = near > .01 ? tri(uTr, vWp / 4.2, w) : vec4(0., 0., 0., .5);
          float h = a.a * .5 + b.a * .35 + fi.a * .15, run = n31(vec3(vWp.x * .55, vWp.y * .035, vWp.z * .55)) * .6 + n31(vec3(vWp.x * 1.7, vWp.y * .09, vWp.z * 1.7)) * .4; // dark streaks where rain runs down
          vec3 stoneC = diffuseColor.rgb * (.35 + 1.25 * smoothstep(.12, .72, h)) * mix(.55, 1.12, smoothstep(.3, .62, run));
          float wood = smoothstep(.35, .62, vRay + (a.a - .5) * .5), sand = smoothstep(.3, .7, vGlow); vec3 c1 = texture2D(uTc, vWp.xz / 31. + .3).rgb, c3 = texture2D(uTc, vWp.zx / 9.5).rgb;
          vec3 leaf = diffuseColor.rgb * (.35 + .95 * c1.r) * (.55 + .85 * c3.r); diffuseColor.rgb = mix(mix(stoneC, leaf, wood), diffuseColor.rgb * (.92 + .12 * fi.a), sand);
          rkG = mix(mix(a.xyz * 1.1 + b.xyz * .8 + fi.xyz * .5 * near, vec3(c1.g * 2. - 1., 0., c1.b * 2. - 1.) * 1.1 + vec3(c3.b * 2. - 1., 0., c3.g * 2. - 1.) * .8, wood), vec3(0.), sand); }
      } else if (uRk > 1.5) { if (uRk > 2.6 && uRk < 2.8) sandK = .8; // corals: vGlow marks the pale young tips, vRay the old overgrown foot
        vec3 cb = diffuseColor.rgb; float mx = max(cb.r, max(cb.g, cb.b)), dist = length(vViewPosition), near = smoothstep(13., 4., dist);
        cb = mix(cb, cb * .4 + vec3(.95, .88, .76) * mx * .75, clamp(vGlow, 0., 1.) * .6); cb = mix(cb, vec3(.42, .38, .28) * mx * (.7 + .6 * n31(vWp * 9.)), clamp(vRay, 0., 1.) * .75); cb *= .8 + .4 * n31(vWp * 1.9);
        if (uRk < 2.5 && uSt > .5 && near > .01) { vec3 wn = normalize((vec4(normalize(vNormal), 0.) * viewMatrix).xyz), w = pow(abs(wn), vec3(5.)); w /= w.x + w.y + w.z; vec4 po = tri(uTc, vWp / .36, w); cb *= mix(1., .68 + .66 * po.a, near); rkG = po.xyz * .5 * near; rough = mix(.62, .38 + .4 * po.a, near); }
        diffuseColor.rgb = cb;
      } else if (uRk > .5 && uSt > .5) {
        #ifdef FLAT_SHADED
        vec3 vn = normalize(cross(dFdx(vViewPosition), dFdy(vViewPosition)));
        #else
        vec3 vn = normalize(vNormal) * (gl_FrontFacing ? 1. : -1.);
        #endif
        vec3 wn = normalize((vec4(vn, 0.) * viewMatrix).xyz), w = pow(abs(wn), vec3(5.)); w /= w.x + w.y + w.z; float dep = max(-vWp.y, 0.), dist = length(vViewPosition);
        float warp = n31(vWp * .11), near = smoothstep(26., 5., dist); vec3 p1 = vWp + (warp - .5) * 2.6;
        vec4 big = tri(uTr, p1 / 9.5, w), mid = tri(uTr, (TWIST * p1).xyz / 3.1, pow(abs(TWIST * wn), vec3(5.)) / dot(pow(abs(TWIST * wn), vec3(5.)), vec3(1.)));
        mid.xyz = mid.xyz * TWIST; vec4 fine = near > .01 ? tri(uTc, vWp / .82, w) : vec4(0., 0., 0., .5);
        float flatK = smoothstep(.62, .86, wn.y + (big.a - .5) * .3) * (1. - .8 * max(vRay, 0.)), livi = (1. - smoothstep(30., 190., dep));
        float cr0 = n31(vWp * 1.7); float crustK = livi * smoothstep(.36, .72, n31(vWp * .42 + 3.) * .55 + cr0 * .3 + big.a * .35) * (1. - flatK * .8); vec4 cr = crustK > .01 ? tri(uTc, p1 / 2.3, w) : vec4(0., 0., 0., .5);
        float hR = big.a * .55 + mid.a * .45; vec3 gR = big.xyz * .95 + mid.xyz * .8 + fine.xyz * .42 * near;
        float h = mix(hR, cr.a, crustK * .65); vec3 g = mix(gR, cr.xyz * 1.25 + big.xyz * .6 + fine.xyz * .35 * near, crustK);
        float cav = smoothstep(.12, .62, h); vec3 base = diffuseColor.rgb, grey = vec3(dot(base, vec3(.3, .55, .15)));
        vec3 rockT = mix(base, grey * vec3(1.04, 1., .92), .62) * mix(vec3(.88, .97, 1.08), vec3(1.14, 1., .84), smoothstep(.3, .75, n31(vWp * .19 + 21.)));
        rockT *= (.30 + 1.05 * cav) * (.82 + .36 * mid.a) * (.86 + .28 * fine.a);
        float pick = n31(vWp * .33 + 40.); vec3 alg = mix(mix(vec3(.50, .31, .34), vec3(.36, .39, .20), smoothstep(.36, .46, pick)), vec3(.55, .42, .22), smoothstep(.56, .66, pick)); // pink crusts, green turf, brown algae
        rockT = mix(rockT, alg * (.35 + 1.15 * cr.a) * (.8 + .4 * fine.a), crustK * .8);
        if (dep > 5400.) { // trench walls: thin layers of rock, upright cracks, and mud that has settled on every ledge
          float hk = smoothstep(5400., 6300., dep), v0 = vWp.y * 1.25 + warp * 3. + mid.a * .55, l1 = n31(vec3(p1.x * .07, v0, p1.z * .07)), l1b = n31(vec3(p1.x * .07, v0 + .22, p1.z * .07)), l3 = n31(vec3(p1.x * .22, v0 * 3.6, p1.z * .22)), side = 1. - smoothstep(.45, .8, abs(wn.y));
          rockT *= mix(1., .50 + .72 * l1 + .34 * l3, hk * side); g.y += (l1b - l1) * 2.6 * hk * side; float jn = abs(n31(vec3(vWp.x * .62, vWp.y * .13, vWp.z * .62) + warp * 1.5) - .5), jk = smoothstep(.030, .004, jn) * smoothstep(.45, .6, n31(vWp * .21 + 60.)) * hk * smoothstep(60., 20., dist); rockT *= 1. - .82 * jk;
          rockT = mix(rockT, vec3(.40, .335, .25) * (.45 + .75 * h), hk * .62 * smoothstep(.12, .55, wn.y + (big.a - .5) * .5)); }
        float sk = mix(flatK * smoothstep(.75, .25, h - flatK * .35), 1., smoothstep(.05, .6, -vRay) * smoothstep(.62, .8, wn.y)); vec3 sg = vec3(0.), sandT = sk > .004 ? sandy(vWp, (vec4(normalize(vViewPosition), 0.) * viewMatrix).xyz, base, dep, dist, sg) : base; sandK = sk;
        rough = mix(mix(.86 - .42 * cav * (.45 + .55 * mid.a) - .14 * fine.a * near, .40 + .22 * cr.a, crustK * .7), .96, sk); diffuseColor.rgb = mix(rockT, sandT, sk) * (1. + min(vGlow, 0.)); /* below zero: less light gets here */ rkG = mix(g, sg, sk) * smoothstep(120., 20., dist); grain = h;
      } else if (uRk > .5 && uRk < 1.5) { vec3 q = vec3(vWp.x, vWp.y * 1.7, vWp.z); fineK = 1. - smoothstep(.12, .5, length(fwidth(vWp)) * 6.3); grain = grit(vWp); diffuseColor.rgb *= .35 + 1.3 * smoothstep(.18, .8, grain); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.gbr, .35 * smoothstep(.55, .75, n31(q * .45 + 9.))); }
      #endif
      #ifdef PLANT
      diffuseColor.rgb = leaf(vO, vColor.rgb, hideS); rough = hideS;
      #endif
      #ifdef REEF
      bool eye = vRay < -50.; if (!eye && vGlow > -.5) { vec2 q = (vO.zy - uPz.xy) * uPz.zw; diffuseColor.rgb = vColor.rgb * texture2D(uPt, vec2(q.x, (q.y + (uPn.x > 1.5 ? 1. - vWho.y : 0.)) / uPn.x)).rgb; }
      if (!eye) diffuseColor.rgb *= .92 + .16 * vWho.x; // no two of them have quite the same colour
      #endif
      #ifdef DOLPHIN
      if (vRay > -50.) { diffuseColor.rgb = hide(vO, vColor.rgb, hideS); skA = 1. - smoothstep(.10, .5, length(fwidth(vO)) * 150.); if (skA > .01) skH = hideH(vO); }
      #else
      if (uSk > .5) { vec2 w2 = fwidth(scUv(vO)); float w = vRay > 50. ? fwidth(vRay) : vRay < -50. ? 9. : uSk < 1.5 ? max(w2.x, w2.y) : length(fwidth(vO)) * 60.;
        skA = 1. - smoothstep(.22, .75, w); if (skA > .01) { skH = skinH(vO, vRay); float lo = vRay > 50. ? .62 : uSk < 1.5 ? .87 : .9;
        #ifdef REEF
        lo = vRay > 50. ? .80 : .92;
        #endif
        diffuseColor.rgb *= mix(1., lo + (1.05 - lo) * skH * 1.25, skA);
        #ifdef REEF
        if (vRay > -50. && vRay < 50.) diffuseColor.rgb = mix(diffuseColor.rgb, uSe * (.4 + dot(diffuseColor.rgb, vec3(.5))), uSc.y * smoothstep(.30, .02, skH) * skA * (1. - clamp(vRay, 0., 1.))); // the edge of every scale
        #endif
        }
        if (uSk < 2.5 && vRay > -50.) { float bl = n31(vO * 9.) * .55 + n31(vO * 27. + 7.) * .3 + n31(vO * 71.) * .15; 
        #ifdef LEGS
        diffuseColor.rgb *= mix(.86, 1.07, smoothstep(.26, .7, bl));
        #else
        diffuseColor.rgb *= mix(.6, 1.12, smoothstep(.26, .7, bl));
        #endif
         diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.06, 1., .88), smoothstep(.5, .7, bl)); } /* no skin has one even colour */
        if (vRay > -50. && uSk < 4.5 && (uSk < 2.5 || uSk > 3.5)) { float lu = dot(diffuseColor.rgb, vec3(.3, .59, .11)); /* deep, rich pigment: dark skin is nearly black, and white skin is never as white as paper */
          
          #ifdef REEF
          diffuseColor.rgb = max(vec3(0.), mix(vec3(lu), diffuseColor.rgb, 1.12)) * mix(.7, .9, smoothstep(.02, .6, lu));
          #else
          diffuseColor.rgb = max(vec3(0.), mix(vec3(lu), diffuseColor.rgb, 1.1)) * mix(.5, .8, smoothstep(.02, .7, lu));
          #endif
          if (vRay > 50.) diffuseColor.rgb *= .84; } }
      #endif`)
    .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
      roughnessFactor = vRay < -50. ? .07 : vRay > 50. ? .5 : uSk < 1.5 ? mix(.36, .56 - .3 * skH, skA) : uSk < 2.5 ? mix(.4, .5 - .2 * skH, skA) : uSk < 3.5 ? .16 : uSk < 4.5 ? .58 : vRay > -.5 ? .56 - .12 * skH : vRay > -1.5 ? .4 : vRay > -2.5 ? .4 - .16 * skH : vRay > -3.5 ? .74 : vRay > -4.5 ? .5 : .16;
      #ifdef DOLPHIN
      if (vRay > -50.) roughnessFactor = hideS;
      #endif`)
    .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>
      if (uSk > 4.5 && vRay < -1.5 && vRay > -2.5) metalnessFactor = .4;`)
    .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      if (!(dot(normal, normal) > .2)) normal = normalize(vViewPosition); if (uGl < -.5) normal *= faceDirection;
      #ifdef PLANT
      normal = normalize(normal + .55 * (viewMatrix * vec4(0., 1., 0., 0.)).xyz); // light from above is scattered between the leaves
      #endif
      // blades of grass: both sides get the same light
      // a corner without a direction would come out black
      if (uRk > .5 && uSt > .5) { vec3 gv = (viewMatrix * vec4(rkG, 0.)).xyz; normal = normalize(normal - 1.15 * (gv - normal * dot(gv, normal))); }
      else if (uRk > .5 && uRk < 1.5) { vec3 dx = dFdx(-vViewPosition), dy = dFdy(-vViewPosition), r1 = cross(dy, normal), r2 = cross(normal, dx); float det = dot(dx, r1); float far = length(vViewPosition), k = 1.1 * smoothstep(60., 8., far);
        ${lite ? 'float gx = dFdx(grain), gy = dFdy(grain);' : 'float gx = 0., gy = 0.; if (k > .02) { gx = grit(vWp + dFdx(vWp)) - grain; gy = grit(vWp + dFdy(vWp)) - grain; }'}
        normal = normalize(max(abs(det), 1e-14) * normal - k * sign(det) * (gx * r1 + gy * r2)); }
      #ifdef REEF
      #define FINK .0016
      #define SCALEK (.036 / uSc.x)
      #else
      #define FINK .0035
      #define SCALEK .0011
      #endif
      #ifdef DOLPHIN
      #define SKH(p, r) hideH(p)
      #else
      #define SKH(p, r) skinH(p, r)
      #endif
      if (skA > .01 && uSk > .5) { vec3 dx = dFdx(-vViewPosition), dy = dFdy(-vViewPosition), ox = dFdx(vO), oy = dFdy(vO), r1 = cross(dy, normal), r2 = cross(normal, dx); float det = dot(dx, r1);
        float k = skA * (length(dx) + length(dy)) / max(length(ox) + length(oy), 1e-6) * (vRay > 50. ? FINK : uSk < 1.5 ? SCALEK : uSk < 2.5 ? .0010 : uSk < 4.5 ? .006 : vRay > -.5 ? .0007 : vRay > -1.5 ? .0003 : vRay > -2.5 ? .0002 : vRay > -3.5 ? .0009 : .0003);
        normal = normalize(max(abs(det), 1e-14) * normal - k * sign(det) * ((SKH(vO + ox, vRay + dFdx(vRay)) - skH) * r1 + (SKH(vO + oy, vRay + dFdy(vRay)) - skH) * r2)); }`)
    .replace('#include <opaque_fragment>', `
      vec3 wn = normalize((vec4(normal, 0.) * viewMatrix).xyz);
      if (uCa > .01) { float dp = max(-vWp.y, 0.), c = dance(vWp.xz - vWp.y * vec2(.345, .288), uT, dp * .06) * 1.05; c = mix(c, .16 + c * c * 1.9, sandK * .8); // on pale sand the net of light stands out
        outgoingLight += diffuseColor.rgb * c * uCa * (.35 + .65 * max(wn.y, 0.)); }
      vec3 eyeV = normalize(vViewPosition); float rim = pow(max(1. - abs(dot(normal, eyeV)), 0.), 2.5); // Fresnel: edges seen at a flat angle catch more light
      outgoingLight += uRim * rim * (.55 + .45 * wn.y) * (.35 + diffuseColor.rgb) * (uSk > .5 && uSk < 2.5 ? .55 : uSk > .5 ? 1.35 : 1. - .9 * sandK) * uTune.z;
      { bool stone = uRk > .5 && (uRk < 3.5 || uRk > 4.5) && uSt > .5; float thin = uSk > .5 && uSk < 2.5 && vRay > 50. ? 1. : .28 + .72 * rim;
        #ifdef PLANT
        stone = true; thin = .8;
        #endif
        vec3 inner = diffuseColor.rgb * vec3(1.12, .96, .86) * uSss * uTune.y * .3183;
        #if NUM_DIR_LIGHTS > 0
          { vec3 L = directionalLights[0].direction, C = directionalLights[0].color; if (uSss > .01) outgoingLight += inner * C * seep(normal, eyeV, L, thin); if (stone) outgoingLight += C * uTune.x * sheen(normal, eyeV, L, rough); }
        #endif
        #if NUM_SPOT_LIGHTS > 0
          if (uSss > .01 || stone) { IncidentLight lt; getSpotLightInfo(spotLights[0], -vViewPosition, lt); if (uSss > .01) outgoingLight += inner * lt.color * seep(normal, eyeV, lt.direction, thin); if (stone) outgoingLight += lt.color * uTune.x * sheen(normal, eyeV, lt.direction, rough); }
        #endif
      }
      if (uSk > .5 && uSk < 4.5 && (uSk < 2.5 || uSk > 3.5) && vRay > -50.) { float up = vRay > 50. ? .5 + .5 * abs(wn.y) : wn.y * .5 + .5; outgoingLight *= mix(.34, 1.04, smoothstep(.02, .82, up)); } // the sea is dark below: light fades softly down the sides and the belly lies in shadow
      outgoingLight += diffuseColor.rgb * max(vGlow, 0.) * uGl;
      if (uSk > 4.5) { float up = (inverseTransformDirection(reflect(-normalize(vViewPosition), normal), viewMatrix)).y; // the bright water above, mirrored in wet gear
        outgoingLight += uRim * smoothstep(.1, .95, up) * (vRay > -.5 ? .1 : vRay > -1.5 ? .16 : vRay > -2.5 ? .95 : vRay > -3.5 ? .03 : vRay > -4.5 ? .06 : .7); }
      if (uSk > .5 && vRay > 50.) outgoingLight += diffuseColor.rgb * uRim * .3; // light shines through thin fins
      if (uSk > 2.5 && uSk < 3.5 && uClr > .5) diffuseColor.a = clamp(diffuseColor.a * .6 + rim * .7, 0., 1.); // jelly: clear in the middle, bright at the edge
      if (vRay < -150.) { float t = (-vRay - 200.) / 90., beat = pow(max(.5 + .5 * sin(t * 40. - uT * 6.5), 0.), 3.); vec3 rb = .5 + .5 * cos(6.2832 * (t * 2.7 - uT * .5 + vec3(0., .33, .67))); outgoingLight = outgoingLight * .22 + rb * (dot(outgoingLight, vec3(.4)) + .075) * (.3 + 1.2 * beat); diffuseColor.a = clamp(.16 + .7 * beat, 0., 1.); } // the combs of a comb jelly: light breaks into colours on the beating hairs, and a faint glow of its own runs down each row
      #include <opaque_fragment>`);
};

const depthPatch = function (s) { // shadows bend with the swimming body
  Object.assign(s.uniforms, this.userData.u, { uT: U.time, uBd: U.bed, uMe: U.me, uPx: U.px }); if (this.defines?.PLANT !== undefined) { s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nuniform float uT; varying vec3 vO;\n${SWAY}`).replace('#include <begin_vertex>', '#include <begin_vertex>\n vec3 nn = vec3(0., 1., 0.); transformed = grow(position, nn);').replace('#include <project_vertex>', '#include <project_vertex>\n gl_Position.z += .0016 * gl_Position.w; // a leaf does not throw a shadow on itself'); return; }
  s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nattribute float ray;\n${DEFORM}\n${JOINTS}`).replace('#include <begin_vertex>', `#include <begin_vertex>
      vec4 own = stroke();
      #ifdef LEGS
      vec3 nn = vec3(0., 1., 0.); joints(transformed, nn, own);
      #endif
      transformed = deform(fins(transformed, position, ray > 1000. ? floor(ray / 1000.) * .005 : 0., own), own);`);
};
// mode: 0 still, 1 fish, 2 whale, 3 wings, 4 jelly, 5 legs, 6 eel, 7 squid, 8 sunfish, 9 plant
// skin: 0 plain, 1 scales, 2 smooth and wet, 3 jelly, 4 shell, 5 diving gear (part 0 neoprene, -1 rubber, -2 steel, -3 webbing, -4 a face, -5 shiny)
const SKINS = [0, 1, 2, 2, 3, 4, 2, 2, 0, 4];
const EVEN = { 1: [0.06, 0, 0.94, 0], 2: [0.05, 0, 0.95, 0], 3: [1.5, 0, 0, 0], 5: [0, 0, 0, 0], 6: [0.25, 0.75, 0, 0], 7: [1, 0, 0, 0] };
export function mat({ mode = 0, amp = 0, freq = 1, k = 1, len = 1, clear = false, opacity = 1, flat = false, side = T.DoubleSide, glow = 1.6, rock = 0, skin = 0, hide = null, plant = null, reef = null, rooted = false, legs = false, arms = null, sss = rock === 3 ? 0.9 : rock === 2 ? 0.22 : rock ? 0 : mode === 9 ? 1 : [0, 0.55, 0.38, 1.3, 0.12, 0.12][skin] } = {}) {
  const o = { vertexColors: !plant, side, flatShading: flat, transparent: clear, opacity, depthWrite: !clear };
  const m = !skin ? new T.MeshLambertMaterial(o) : skin === 1 && !lite ? new T.MeshPhysicalMaterial({ ...o, iridescence: 0.55, iridescenceIOR: 1.38, iridescenceThicknessRange: [180, 340] }) : new T.MeshStandardMaterial({ ...o });
  m.userData.u = { uM: { value: mode }, uA: { value: amp }, uF: { value: freq }, uK: { value: k }, uL: { value: len }, uPh: { value: rooted ? -1 : 0 }, uEv: { value: new T.Vector4(...(EVEN[mode] || EVEN[1])) }, uFn: { value: new T.Vector4(0.5, mode === 1 ? 0 : 1, 0.62, 2) }, uBe: { value: new T.Vector4(0, 0, 0, 1) }, uGl: { value: glow }, uRk: { value: rock }, uSss: { value: sss }, uSk: { value: skin }, uClr: { value: clear ? 1 : 0 } };
  m.onBeforeCompile = patch;
  m.customProgramCacheKey = () => 'ocean'; if (hide) { m.defines.DOLPHIN = ''; m.userData.u.uDo = { value: hide.kind }; m.userData.u.uDe = { value: hide.at }; m.customProgramCacheKey = () => 'ocean-dolphin'; }
  if (reef) { const [a, b, c, d] = reef.box; m.defines = { ...m.defines, REEF: '' }; Object.assign(m.userData.u, { uPt: { value: reef.t }, uPz: { value: new T.Vector4(a, c, 1 / (b - a), 1 / (d - c)) }, uPn: { value: new T.Vector2(reef.n, reef.first) }, uSc: { value: new T.Vector3(reef.scales[0], reef.scales[1], reef.wave) }, uSe: { value: col(reef.scales[2]) } }); m.customProgramCacheKey = () => 'ocean-reef'; }
  if (legs) { m.defines = { ...m.defines, LEGS: '' }; m.userData.u.legs = { value: 1 }; m.customProgramCacheKey = () => (arms ? 'ocean-arms' : 'ocean-legs'); if (arms) { m.defines.ARMS = ''; m.userData.u.uArm = { value: arms }; } }
  if (rock === 5) { m.defines = { ...m.defines, WRECK: '' }; m.customProgramCacheKey = () => 'ocean-wreck'; }
  if (plant) { m.defines = { ...m.defines, PLANT: '' }; const v4 = (a) => ({ value: new T.Vector4(...a, ...[0, 0, 0].slice(a.length - 1)) }); Object.assign(m.userData.u, { uPa: v4(plant.a), uPb: v4(plant.b), uPc: v4(plant.c) }); m.customProgramCacheKey = () => 'ocean-plant'; }
  return m;
}
export function depthMat(u, plant) { const m = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, side: T.DoubleSide }); m.userData.u = u; m.onBeforeCompile = depthPatch; m.customProgramCacheKey = () => (plant ? 'ocean-depth-plant' : u.uArm ? 'ocean-depth-arms' : u.legs ? 'ocean-depth-legs' : 'ocean-depth'); if (plant) m.defines = { ...m.defines, PLANT: '' }; if (u.legs) m.defines = { ...m.defines, LEGS: '' }; if (u.uArm) m.defines.ARMS = ''; return m; }

// Water light for the detailed models (boat, submarine, suit): the dancing sunlight, and brighter edges.
export function wet(m) {
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uLight: U.light, uCa: U.caustic, uT: U.time, uRim: U.rim });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp;').replace('#include <fog_vertex>', '#include <fog_vertex>\n vWp = (modelMatrix * vec4(transformed, 1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vWp; uniform sampler2D uLight; uniform float uCa, uT; uniform vec3 uRim;`).replace('#include <opaque_fragment>', `
      if (vWp.y < .3) { vec3 wn = normalize((vec4(normal, 0.) * viewMatrix).xyz); if (uCa > .01) { vec2 p = vWp.xz - vWp.y * vec2(.345, .288); float b = max(-vWp.y, 0.) * .06; outgoingLight += diffuseColor.rgb * uCa * (.35 + .65 * max(wn.y, 0.)) * 2.2 * min(texture2D(uLight, p * .19 + uT * vec2(.031, .017), b).r, texture2D(uLight, p.yx * .165 - uT * vec2(.022, .035), b).g + .04); }
        outgoingLight += uRim * pow(max(1. - abs(dot(normal, normalize(vViewPosition))), 0.), 3.) * (.5 + .5 * wn.y) * (.2 + diffuseColor.rgb) * .8; }
      #include <opaque_fragment>`);
  }; m.customProgramCacheKey = () => 'wet'; return m;
}

function haloMat(u) {
  return new T.ShaderMaterial({
    uniforms: { ...u, uT: U.time, uPx: U.px, uSw: { value: new T.Vector4() }, uD: { value: 0.03 }, uHdr: U.hdr },
    transparent: true, depthWrite: false, blending: T.AdditiveBlending,
    vertexShader: `attribute float size; attribute vec3 color; varying vec3 vC; uniform float uPx; uniform vec4 uSw; ${DEFORM}
      void main(){ vec4 mv = modelViewMatrix * vec4(deform(position, uSw.y > 0. ? uSw : stroke()), 1.); float d = length(mv.xyz);
      float sc = length(modelMatrix[0].xyz); vC = color * exp(-d * .028) * (.75 + .25 * sin(uT * 2.3 + position.z * 20.));
      gl_PointSize = clamp(size * sc * uPx / max(d, .1), 0., 260.); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `${FILM} varying vec3 vC; void main(){ float r = length(gl_PointCoord - .5) * 2.; float a = pow(max(1. - r, 0.), 2.2); gl_FragColor = vec4(vC * a * (uHdr > .5 ? 1. : 1.5), 1.); }`,
  });
}

export function xf({ p = [0, 0, 0], r = [0, 0, 0], s = 1 } = {}) {
  return new T.Matrix4().compose(new T.Vector3(...p), new T.Quaternion().setFromEuler(new T.Euler(...r)), Array.isArray(s) ? new T.Vector3(...s) : new T.Vector3(s, s, s));
}

/* ---------- mesh builder: many parts in, one draw call out ---------- */
export class Build {
  constructor() { this.a = this.buf(); this.b = this.buf(); this.halos = []; }
  buf() { return { p: [], n: [], c: [], g: [], r: [], i: [], j: [], k: [] }; }
  // color: a hex, a Color, or f(x, y, z, nx, ny, nz) returning a Color
  add(geo, color, { m = null, glow = 0, clear = false, part = 0, jt = null } = {}) { // part: -100 marks an eye. jt: [where the limb turns, kind * 10 + its turn in the walk, the knee, 1 above the knee or 2 below it, or a function of the place]
    const o = clear ? this.b : this.a, base = o.p.length / 3, g = m ? geo.clone().applyMatrix4(m) : geo;
    if (!g.attributes.normal) g.computeVertexNormals();
    const P = g.attributes.position, N = g.attributes.normal, Y = g.attributes.ray, W = g.attributes.glow, fn = typeof color === 'function' ? color : null, c0 = fn ? null : color.isColor ? color : col(color);
    for (let i = 0; i < P.count; i++) {
      const x = P.getX(i), y = P.getY(i), z = P.getZ(i), nx = N.getX(i), ny = N.getY(i), nz = N.getZ(i), c = fn ? fn(x, y, z, nx, ny, nz) : c0;
      o.p.push(x, y, z); o.n.push(nx, ny, nz); o.c.push(c.r, c.g, c.b); o.g.push(W ? W.getX(i) : typeof glow === 'function' ? glow(x, y, z) : glow); o.r.push(Y ? Y.getX(i) : part); if (this.legged) { if (jt) { o.j.push(...jt[0], jt[1]); o.k.push(...jt[2], typeof jt[3] === 'function' ? jt[3](x, y, z) : jt[3]); } else { o.j.push(0, 0, 0, 0); o.k.push(0, 0, 0, 0); } }
    }
    const flip = m && m.determinant() < 0, I = g.index, cnt = I ? I.count : P.count;
    for (let i = 0; i < cnt; i += 3) {
      const q = (k) => base + (I ? I.getX(i + k) : i + k);
      if (flip) o.i.push(q(0), q(2), q(1)); else o.i.push(q(0), q(1), q(2));
    }
    return this;
  }
  // the same part on both sides of the body
  pair(geo, color, opt = {}) {
    const m = opt.m || new T.Matrix4();
    this.add(geo, color, { ...opt, m });
    const j = opt.jt, f = (p) => [-p[0], p[1], p[2]]; return this.add(geo, color, { ...opt, m: new T.Matrix4().makeScale(-1, 1, 1).multiply(m), jt: j && [f(j[0]), j[1], f(j[2]), typeof j[3] === 'function' ? (x, y, z) => j[3](-x, y, z) : j[3]] });
  }
  halo(x, y, z, r, color) { this.halos.push([x, y, z, r, color.isColor ? color : col(color)]); return this; }
  geo(o = this.a) {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(o.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(o.n, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(o.c, 3)); g.setAttribute('glow', new T.Float32BufferAttribute(o.g, 1)); g.setAttribute('ray', new T.Float32BufferAttribute(o.r, 1)); g.setIndex(o.i); if (this.legged) { g.setAttribute('aJ', new T.Float32BufferAttribute(o.j, 4)); g.setAttribute('aN', new T.Float32BufferAttribute(o.k, 4)); }
    return g;
  }
  done(o = {}) {
    const opt = { skin: SKINS[o.mode || 0] || 0, ...o }, G = new T.Group(), mats = [];
    if (this.a.p.length) { const m = mat(opt); mats.push(m); G.add(new T.Mesh(this.geo(this.a), m)); }
    if (this.b.p.length) { const m = mat({ ...opt, clear: true, opacity: opt.opacity ?? 0.5 }); mats.push(m); const q = new T.Mesh(this.geo(this.b), m); q.renderOrder = 2; G.add(q); }
    if (this.halos.length) {
      const g = new T.BufferGeometry(), H = this.halos;
      g.setAttribute('position', new T.Float32BufferAttribute(H.flatMap((h) => h.slice(0, 3)), 3)); g.setAttribute('size', new T.Float32BufferAttribute(H.map((h) => h[3]), 1));
      g.setAttribute('color', new T.Float32BufferAttribute(H.flatMap((h) => [h[4].r, h[4].g, h[4].b]), 3));
      const q = new T.Points(g, haloMat(mats[0].userData.u)); q.renderOrder = 3; q.frustumCulled = false; G.add(q);
    }
    G.traverse((o) => { o.frustumCulled = false; });
    G.userData.u = mats.map((m) => m.userData.u);
    return G;
  }
}

/* ---------- shapes ---------- */
const cr = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
export function sample(sec, u) { // u in 0..1 along the list of sections
  const n = sec.length - 1, f = clamp(u) * n, i = Math.min(n - 1, Math.floor(f)), t = f - i, g = (k) => sec[clamp(k, 0, n)];
  return [0, 1, 2, 3].map((j) => cr(g(i - 1)[j] || 0, g(i)[j] || 0, g(i + 1)[j] || 0, g(i + 2)[j] || 0, t));
}
// A smooth body. sections: [z, halfWidth, halfHeight, y] from nose to tail.
export function loft(sec, { seg = 14, rings = 26, pow = 1 } = {}) {
  if (detail.q < 1) { seg = Math.max(5, Math.round(seg * detail.q)); rings = Math.max(sec.length + 1, Math.round(rings * detail.q)); }
  const p = [], idx = [], sp = (v) => Math.sign(v) * Math.abs(v) ** pow;
  for (let r = 0; r <= rings; r++) {
    const [z, w, h, y] = sample(sec, r / rings);
    for (let s = 0; s < seg; s++) { const a = (s / seg) * TAU; p.push(Math.max(w, 0.0008) * sp(Math.cos(a)), y + Math.max(h, 0.0008) * sp(Math.sin(a)), z); }
  }
  for (let r = 0; r < rings; r++) for (let s = 0; s < seg; s++) { const a = r * seg + s, b = r * seg + ((s + 1) % seg), c = a + seg, d = b + seg; idx.push(a, c, b, b, c, d); }
  const cap = (r, f) => { const c = p.length / 3, [z, , , y] = sample(sec, r / rings); p.push(0, y, z); for (let s = 0; s < seg; s++) { const a = r * seg + s, b = r * seg + ((s + 1) % seg); if (f) idx.push(c, a, b); else idx.push(c, b, a); } };
  cap(0, true); cap(rings, false);
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}
// A surface given by P(s, t) -> [x, y, z] with s and t from 0 to 1. `from` is a point behind it, so it knows which side is out.
export function sheet(P, ns, nt, from = [0, 0, 0]) {
  const p = [], n = [], idx = [], W = ns + 1, e = 1e-3;
  for (let j = 0; j <= nt; j++) for (let i = 0; i <= ns; i++) { const s = i / ns, t = j / nt, s0 = Math.max(0, s - e), s1 = Math.min(1, s + e), t0 = Math.max(0, t - e), t1 = Math.min(1, t + e), a = P(s0, t), b = P(s1, t), c = P(s, t0), d = P(s, t1);
    const ax = b[0] - a[0], ay = b[1] - a[1], az = b[2] - a[2], bx = d[0] - c[0], by = d[1] - c[1], bz = d[2] - c[2]; let x = ay * bz - az * by, y = az * bx - ax * bz, z = ax * by - ay * bx; const l = Math.hypot(x, y, z) || 1; p.push(...P(s, t)); n.push(x / l, y / l, z / l); }
  const q = (Math.floor(nt / 2) * W + Math.floor(ns / 2)) * 3, o = typeof from === 'function' ? from(0.5, 0.5) : from, flip = n[q] * (p[q] - o[0]) + n[q + 1] * (p[q + 1] - o[1]) + n[q + 2] * (p[q + 2] - o[2]) < 0; if (flip) for (let i = 0; i < n.length; i++) n[i] = -n[i];
  for (let j = 0; j < nt; j++) for (let i = 0; i < ns; i++) { const a = j * W + i, b = a + 1, c = a + W, d = c + 1; if (flip) idx.push(a, c, b, b, c, d); else idx.push(a, b, c, b, d, c); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); g.setIndex(idx); return g;
}
// A limb or a trunk you can dress: panels, pads and straps are laid on its surface and follow its curves.
// sec: [z, halfWidth, halfHeight, y] from head to foot. mold(z, a): how far muscles push out. Angle a: 0 is +x, a quarter turn is +y.
export class Form {
  constructor(sec, mold = null) { this.sec = sec; this.mold = mold; this.z0 = sec[0][0]; this.z1 = sec[sec.length - 1][0]; this.memo = new Map(); }
  cut(z) { const k = Math.round(z * 1e6); let v = this.memo.get(k); if (v) return v; let a = 0, b = 1; for (let i = 0; i < 24; i++) { const m = (a + b) / 2; if (sample(this.sec, m)[0] > z) a = m; else b = m; } v = sample(this.sec, (a + b) / 2); v[0] = z; if (this.memo.size > 4000) this.memo.clear(); this.memo.set(k, v); return v; }
  at(z, a, lift = 0) { const [, w, h, y] = this.cut(z), c = Math.cos(a), s = Math.sin(a), W = Math.max(w, 1e-3), H = Math.max(h, 1e-3), l = Math.hypot(c * H, s * W) || 1, q = lift + (this.mold ? this.mold(z, a) : 0); return [W * c + (c * H / l) * q, y + H * s + (s * W / l) * q, z]; }
  body(seg, rings) { return sheet((s, t) => this.at(lerp(this.z0, this.z1, t), s * TAU), seg, rings, () => [0, this.cut((this.z0 + this.z1) / 2)[3], (this.z0 + this.z1) / 2]); }
  // f(s, t) -> [z, a]. A lifted patch has rounded edges, like a sewn-on pad.
  patch(f, ns, nt, lift = 0.002, soft = 0.12) {
    const mid = f(0.5, 0.5), c = this.cut(mid[0]), ez = (v) => 0.5 - 0.5 * Math.cos(Math.PI * v), g = (s, t) => { const S = ez(s), T2 = ez(t), e = Math.min(1, Math.min(S, 1 - S, T2, 1 - T2) / soft), [z, a] = f(S, T2); return this.at(z, a, lift * Math.sqrt(Math.max(0, 1 - (1 - e) * (1 - e))) - 0.0006); };
    return sheet(g, ns, nt, [0, c[3], mid[0]]);
  }
  line(f, n, lift = 0.001) { return Array.from({ length: n + 1 }, (_, i) => this.at(...f(i / n), lift)); }
}
export function rbox(x, y, z, r = 0.006) { // a box with rounded edges
  const K = Math.max(x, y, z) < 0.04 ? 3 : 5, g = new T.BoxGeometry(1, 1, 1, K, K, K), P = g.attributes.position, N = g.attributes.normal, H = [x / 2, y / 2, z / 2], v = [0, 0, 0];
  for (let i = 0; i < P.count; i++) { const o = [P.getX(i), P.getY(i), P.getZ(i)]; for (let k = 0; k < 3; k++) { const q = Math.round((o[k] + 0.5) * K), h = H[k], R = Math.min(r, h); v[k] = (K === 3 ? [-h, -h + R, h - R, h] : [-h, -h + R * 0.3, -h + R, h - R, h - R * 0.3, h])[q]; }
    const c = v.map((q, k) => clamp(q, -Math.max(0, H[k] - r), Math.max(0, H[k] - r))), d = v.map((q, k) => q - c[k]), l = Math.hypot(...d) || 1; P.setXYZ(i, ...c.map((q, k) => q + (d[k] / l) * Math.min(r, H[k]))); N.setXYZ(i, d[0] / l, d[1] / l, d[2] / l); }
  return g;
}
export const detail = { fin: 2, q: 1 }; // q below 1 builds the simpler bodies used far away
 // big schools use simpler fins
// A fin drawn as an outline in the (z, y) plane. It is thickest in the middle and thin at the rim, and
// each point knows which fin ray it sits on, counted as an angle from a spot behind the fin's root.
export function fin(pts, { thick = 1, rays = 1 } = {}) {
  const v = pts.map((q) => new T.Vector2(q[0], q[1])), n = v.length; let tri = T.ShapeUtils.triangulateShape(v, []).map((t) => [...t]), area = 0;
  for (let i = 0; i < n; i++) { const a = v[i], b = v[(i + 1) % n]; area += (a.x * b.y - b.x * a.y) / 2; } area = Math.abs(area);
  const mid = new Map(), half = (a, b) => { const k = a < b ? a * 1e5 + b : b * 1e5 + a; if (!mid.has(k)) { mid.set(k, v.length); v.push(v[a].clone().lerp(v[b], 0.5)); } return mid.get(k); };
  for (let q = Math.min(detail.fin, n > 24 ? 1 : 2); q > 0; q--) tri = tri.flatMap(([a, b, c]) => { const x = half(a, b), y = half(b, c), z = half(c, a); return [[a, x, z], [x, b, y], [z, y, c], [x, y, z]]; });
  const dist = (p) => { let m = 1e9; for (let i = 0; i < n; i++) { const a = v[i], b = v[(i + 1) % n], dx = b.x - a.x, dy = b.y - a.y, t = clamp(((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy || 1)); m = Math.min(m, Math.hypot(p.x - a.x - dx * t, p.y - a.y - dy * t)); } return m; };
  const cap = Math.sqrt(area) * 0.055 * thick, A = v[0], B = v[n - 1], rx = (A.x + B.x) / 2, ry = (A.y + B.y) / 2; let cx = 0, cy = 0; for (let i = 0; i < n; i++) { cx += v[i].x / n; cy += v[i].y / n; }
  let ox = cx - rx, oy = cy - ry; const ol = Math.hypot(ox, oy) || 1, back = Math.max(Math.hypot(A.x - B.x, A.y - B.y) * 0.8, ol * 0.25); ox /= ol; oy /= ol; const qx = rx - ox * back, qy = ry - oy * back;
  const p = [], ray = [], N = v.length;
  for (const s of [1, -1]) for (const q of v) { const dx = q.x - qx, dy = q.y - qy; p.push(s * Math.min(dist(q) * 0.3, cap), q.y, q.x); ray.push(200 + (Math.atan2(ox * dy - oy * dx, ox * dx + oy * dy) / 0.075) * rays); }
  const idx = []; for (const [a, b, c] of tri) { const w = (v[b].x - v[a].x) * (v[c].y - v[a].y) - (v[b].y - v[a].y) * (v[c].x - v[a].x) > 0; if (w) idx.push(a, c, b, a + N, b + N, c + N); else idx.push(a, b, c, a + N, c + N, b + N); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('ray', new T.Float32BufferAttribute(ray, 1)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}
export function tube(points, r0, r1 = r0, { seg = 6, rings = 12, bulge = null } = {}) {
  if (detail.q < 1) { seg = Math.max(3, Math.round(seg * detail.q)); rings = Math.max(2, Math.round(rings * detail.q)); }
  const c = new T.CatmullRomCurve3(points.map((q) => new T.Vector3(...q))), F = c.computeFrenetFrames(rings), p = [], idx = [], v = new T.Vector3();
  for (let i = 0; i <= rings; i++) {
    const t = i / rings, r = bulge ? bulge(t) : lerp(r0, r1, t); c.getPointAt(t, v);
    for (let s = 0; s < seg; s++) { const a = (s / seg) * TAU, x = Math.cos(a) * r, y = Math.sin(a) * r; p.push(v.x + F.normals[i].x * x + F.binormals[i].x * y, v.y + F.normals[i].y * x + F.binormals[i].y * y, v.z + F.normals[i].z * x + F.binormals[i].z * y); }
  }
  for (let i = 0; i < rings; i++) for (let s = 0; s < seg; s++) { const a = i * seg + s, b = i * seg + ((s + 1) % seg); idx.push(a, b, a + seg, b, b + seg, a + seg); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}
export const ball = (r = 1, w = 12, h = 9) => new T.SphereGeometry(r, detail.q < 1 ? Math.max(5, Math.round(w * detail.q)) : w, detail.q < 1 ? Math.max(3, Math.round(h * detail.q)) : h);
export const box = (x, y, z) => new T.BoxGeometry(x, y, z);
export const cyl = (a, b, h, s = 12) => new T.CylinderGeometry(a, b, h, detail.q < 1 ? Math.max(5, Math.round(s * detail.q)) : s);
export const cone = (r, h, s = 6) => new T.ConeGeometry(r, h, s);
