// The inside of the submarine (models/cabin.glb, made in Blender by the scripts in the project): its surfaces and its light.
// The light was worked out beforehand and is kept in three parts, so that it can change while you play: red is the lamps, green the daylight
// through the glass, blue the glow of the screens. The big surfaces have a picture of it, the small things a colour at every corner.
import { T } from './geo.js';
import { reader } from './models.js';

export const cabinLight = { value: 0.8 }, cabinDay = { value: 1 }, cabinSea = { value: new T.Color(0.45, 0.85, 1) }; // how bright the lamps are, the daylight, and the colour of the water outside
const LAMP = '.90, .955, 1.', GLOW = { glow_white: [1.98, 2.14, 2.30], glow_green: [0.22, 1.5, 0.6], glow_red: [1.6, 0.16, 0.07], glow_yellow: [1.6, 0.95, 0.16], glow_cyan: [0.20, 1.22, 1.75], glow_core: [0.07, 0.72, 2.0], glow_tank: [0.03, 0.46, 0.72], glow_jelly: [0.62, 0.86, 1.15], glow_coral: [1.15, 0.36, 0.22], glow_weed: [0.20, 0.72, 0.20] };
// What lives in the glass cylinders of the laboratory: how bright it is from straight ahead, how much its edge glows, how much the light from above does, and how far it sways
const LIVE = { glow_tank: [0.30, 0.55, 0.45, 0], glow_jelly: [0.10, 1.05, 0.35, 1], glow_coral: [0.24, 0.40, 0.75, 0], glow_weed: [0.26, 0.35, 0.70, 0.8] }; export const living = { value: 0 }; // seconds
const alive = (m, look) => { if (!look) return m; const was = m.onBeforeCompile, v = new T.Vector4(...look); m.side = T.DoubleSide; m.onBeforeCompile = (s) => { was(s); s.uniforms.uLiving = living; s.uniforms.uLook = { value: v };
  s.vertexShader = 'uniform float uLiving;\nuniform vec4 uLook;\nvarying vec3 vLn, vLe;\nvarying float vLy;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvLy = position.y; vLn = normal; vLe = (inverse(modelViewMatrix) * vec4(0., 0., 0., 1.)).xyz - position;\nfloat hangs = floor(position.z * 1.37) * 2.1;\ntransformed += uLook.w * vec3(sin(uLiving * 1.1 + position.y * 7. + hangs) * .008, sin(uLiving * .8 + hangs) * .018 * step(.95, uLook.w), cos(uLiving * .9 + position.y * 6. + hangs) * .008);');
  s.fragmentShader = 'uniform vec4 uLook;\nvarying vec3 vLn, vLe;\nvarying float vLy;\n' + s.fragmentShader.replace('#include <opaque_fragment>', 'vec3 n9 = normalize(vLn); float f9 = abs(dot(n9, normalize(vLe))), r9 = 1. - f9;\noutgoingLight *= uLook.x + uLook.y * (uLook.w + uLook.z < .46 ? f9 : r9 * r9) + uLook.z * (.35 + .65 * abs(n9.y)) * smoothstep(-.7, 1., vLy);\n#include <opaque_fragment>'); };
  m.customProgramCacheKey = () => 'dry living'; return m; };
export const lightMats = {}; // the glowing parts, by name: the battery core beats softly with them
// picture, colour (linear), metal, how rough compared with the picture, how strong the small bumps are
const MADE = {
  lining: ['lining', [0.115, 0.124, 0.138], 0, 0.95, 0.16], sage: ['paint', [0.052, 0.057, 0.066], 0, 0.85, 0.8], rib: ['paint', [0.235, 0.245, 0.26], 0, 0.85, 0.8], white: ['paint', [0.46, 0.475, 0.49], 0, 0.8, 0.7], door: ['paint', [0.12, 0.13, 0.145], 0, 0.75, 0.7],
  red: ['paint', [0.42, 0.03, 0.018], 0, 0.7, 1], yellow: ['paint', [0.80, 0.36, 0.012], 0, 0.7, 1], orange: ['paint', [0.58, 0.15, 0.025], 0, 0.6, 1], blue: ['paint', [0.035, 0.105, 0.22], 0, 0.7, 1], green: ['paint', [0.05, 0.22, 0.09], 0, 0.7, 1],
  steel: ['steel', [0.92, 0.93, 0.94], 1, 1, 1], dsteel: ['steel', [0.36, 0.37, 0.39], 1, 1.15, 1], chrome: ['steel', [1.25, 1.26, 1.28], 1, 0.55, 1], brass: ['steel', [1.15, 0.8, 0.36], 1, 0.9, 1], copper: ['steel', [1.05, 0.52, 0.3], 1, 0.9, 1],
  tread: ['tread', [0.46, 0.48, 0.51], 0.75, 1, 1], stud: ['rubber', [1.1, 1.12, 1.16], 0, 1, 1], leather: ['leather', [0.04, 0.042, 0.047], 0, 0.9, 0.8], tan: ['leather', [0.125, 0.13, 0.14], 0, 0.95, 0.8], black: ['plastic', [0.050, 0.052, 0.057], 0, 0.95, 1], grey: ['plastic', [0.085, 0.09, 0.098], 0, 1, 1], grip: ['plastic', [0.03, 0.03, 0.032], 0, 1.2, 1],
  web: ['weave', [0.055, 0.057, 0.062], 0, 1, 1], labels: ['labels', [1, 1, 1], 0, 1, 1], rleather: ['leather', [0.20, 0.017, 0.015], 0, 0.9, 0.8], panel: ['lining', [0.165, 0.175, 0.19], 0, 0.85, 0.16], dred: ['paint', [0.20, 0.013, 0.012], 0.25, 0.55, 0.6],
};

const VARY = 'varying vec3 vCab; varying vec4 vBake;', chunk = (n, a, b) => { const s = T.ShaderChunk[n]; if (!s.includes(a)) console.info('Shader part has changed:', n); return s.replace(a, b); };
const LIGHT = `
  vec3 geometryPosition = -vViewPosition, geometryNormal = normal, geometryViewDir = normalize(vViewPosition), geometryClearcoatNormal = vec3(0.), irradiance = vec3(0.), clearcoatRadiance = vec3(0.);
  #ifdef CAB_MAP
    vec3 bake = texture2D(uBake, vBake.xy).rgb;
  #else
    vec3 bake = vBake.rgb;
  #endif
  bake *= bake * 4.;
  // which room this is, between the walls in front of it and behind it
  float zl = -99., zh = 99.; for (int i = 0; i < 4; i++) { float w = uWalls[i]; if (w < vCab.z) zl = max(zl, w); else zh = min(zh, w); }
  float r0 = max(uRow.z, zl + .1), r1 = min(uRow.w, zh - .1), rl = max(r1 - r0, .1);
  // the light comes from two long rows of lamps under the ceiling: small bumps turn toward them or away from them
  float rowZ = clamp(vCab.z, r0, r1), more = 0., flat_ = 0.; vec3 shine = vec3(0.), seen = reflect(-geometryViewDir, normal);
  for (int i = 0; i < 2; i++) {
    float side = i == 0 ? -uRow.x : uRow.x; vec3 to = vec3(side, uRow.y, rowZ) - vCab; float w = 1. / max(dot(to, to), .04); vec3 l = normalize(normalMatrix * to); more += w * (.3 + .7 * max(dot(normal, l), 0.)); flat_ += w * (.3 + .7 * max(dot(nonPerturbedNormal, l), 0.));
    vec3 a = normalMatrix * (vec3(side, uRow.y, r1) - vCab), d = normalMatrix * vec3(0., 0., -rl); float rd = dot(seen, d), t = clamp((dot(seen, a) * rd - dot(a, d)) / (rl * rl - rd * rd), 0., 1.); vec3 p = a + d * t; vec3 c = dot(p, seen) * seen - p; p += c * clamp(.03 / max(length(c), 1e-4), 0., 1.); float q = length(p); p /= q;
    float al = material.roughness * material.roughness, wide = clamp(al + .16 / q, 0., 1.); shine += BRDF_GGX(p, geometryViewDir, normal, material) * saturate(dot(normal, p)) * (al / wide) / (.35 + q);
  }
  float dark = smoothstep(.0, .42, bake.r), lum;
  vec3 lampC = vec3(${LAMP}) * uCab, given = lampC * (bake.r + .07) * clamp(more / max(flat_, 1e-4), .35, 1.7) + uSea * uDay * bake.g * mix(1., .55, dark) + vec3(.10, .62, 1.) * (.62 * min(bake.b, 1.1)); given = max(given, vec3(.012, .013, .015));
  vec3 iblIrradiance = given * PI, radiance = vec3(0.);
  #ifdef USE_ENVMAP
    vec3 rv = normalize(mix(seen, normal, material.roughness * material.roughness)) * normalMatrix, lo = vec3(uLo.xy, max(uLo.z, zl)), hi = vec3(uHi.xy, min(uHi.z, zh)), far = (mix(lo, hi, step(vec3(0.), rv)) - vCab) / (rv + step(abs(rv), vec3(1e-5)) * 1e-4); vec3 hit = vCab + rv * max(min(far.x, min(far.y, far.z)), 0.) - vec3(uMid.xy, uWalls.x > -90. ? .5 * (lo.z + hi.z) : uMid.z);
    radiance = textureCubeUV(envMap, normalize(vec3(-hit.z, hit.y, hit.x)), material.roughness).rgb; lum = dot(given, vec3(.33)); radiance *= mix(vec3(uCab), given / max(lum, 1e-3) * lum * 1.7, .5) * mix(.22, 1., smoothstep(0., .35, lum));
  #endif
`;
const CAB = { uCab: cabinLight, uDay: cabinDay, uSea: cabinSea }; // the same in every submarine. own: the picture of the light, the rows of lamps and the walls of this one
function fit(m, map, at, noFog, own) {
  m.defines = { ...m.defines, ...(map ? { CAB_MAP: 1 } : {}) };
  m.onBeforeCompile = (s) => {
    noFog(s); Object.assign(s.uniforms, CAB, own, { uAt: { value: at } });
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${VARY} uniform vec3 uAt;\n#ifdef CAB_MAP\nattribute vec2 uv1;\n#else\nattribute vec4 color;\n#endif`).replace('#include <begin_vertex>', '#include <begin_vertex>\nvCab = position + uAt;\n#ifdef CAB_MAP\nvBake = vec4(uv1, 0., 1.);\n#else\nvBake = color;\n#endif');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${VARY} uniform float uCab, uDay; uniform vec3 uSea, uLo, uHi, uMid; uniform vec4 uRow, uWalls; uniform mat3 normalMatrix;\n#ifdef CAB_MAP\nuniform sampler2D uBake;\n#endif`)
      .replace('#include <roughnessmap_fragment>', chunk('roughnessmap_fragment', 'texelRoughness.g', 'texelRoughness.b'))
      .replace('#include <normal_fragment_maps>', chunk('normal_fragment_maps', 'mapN.xy *= normalScale;', 'mapN.xy *= normalScale; mapN.z = sqrt(max(1. - dot(mapN.xy, mapN.xy), .05));'))
      .replace('#include <lights_fragment_begin>', LIGHT).replace('#include <lights_fragment_maps>', '').replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n  reflectedLight.directSpecular += shine * lampC * dark * 2.6;');
  }; m.customProgramCacheKey = () => 'fit' + (map ? 1 : 0); return m;
}

let shared = null; // the pictures of the surfaces, which every submarine uses
// kit: which submarine (fleet.js). R: the renderer. special(n): the materials of the screens and of clear things. Gives back { cabin, seat, stick }
export async function loadFittings(kit, R, lite, special, noFog, clearAir) {
  const load = new T.TextureLoader(), sharp = Math.min(8, R.capabilities.getMaxAnisotropy()), half = (t) => { if (!lite || t.image.width < 1024) return t; const c = document.createElement('canvas'); c.width = t.image.width >> 1; c.height = t.image.height >> 1; c.getContext('2d').drawImage(t.image, 0, 0, c.width, c.height); t.dispose(); return new T.CanvasTexture(c); };
  const pic = async (f, colour, many) => { const t = half(await load.loadAsync(`pictures/cab-${f}.jpg`)); t.flipY = false; t.colorSpace = colour ? T.SRGBColorSpace : T.NoColorSpace; t.anisotropy = lite ? 4 : sharp; if (many) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(64, 64); } return t; };
  const sets = ['paint', 'lining', 'steel', 'tread', 'rubber', 'leather', 'plastic', 'weave'], light = kit.light, own = { uBake: { value: null }, uRow: { value: new T.Vector4(...light.row) }, uLo: { value: new T.Vector3(...light.lo) }, uHi: { value: new T.Vector3(...light.hi) }, uMid: { value: new T.Vector3(...light.mid) }, uWalls: { value: new T.Vector4(...light.walls) } };
  shared ||= (async () => { const pics = {}, jobs = sets.flatMap((k) => [pic(`${k}-c`, 1, 1).then((t) => { pics[k] = t; }), pic(`${k}-d`, 0, 1).then((t) => { pics[k + '+'] = t; })]); jobs.push(pic('labels', 1).then((t) => { pics.labels = t; })); const [around] = await Promise.all([load.loadAsync('pictures/cab-around.jpg'), ...jobs]); around.colorSpace = T.SRGBColorSpace; const pm = new T.PMREMGenerator(R), env = pm.fromEquirectangular(around).texture; pm.dispose(); around.dispose(); return { pics, env }; })();
  const [g, bake, { pics, env }] = await Promise.all([reader().loadAsync(`models/${kit.files.cabin}${lite ? '-lite' : ''}.glb`), load.loadAsync(`pictures/${kit.files.light}${lite ? '-lite' : ''}.jpg`), shared]);
  bake.flipY = false; bake.colorSpace = T.NoColorSpace; bake.anisotropy = 4; own.uBake.value = bake;
  const done = {}, AT = { seat: new T.Vector3(0, -0.98, -0.30), stick: new T.Vector3(0.25, -0.30, 0.215) }, ZERO = new T.Vector3();
  const use = (n, part) => {
    const k = n + '/' + part; if (done[k]) return done[k]; if (GLOW[n]) return (done[k] = lightMats[n] ||= alive(clearAir(new T.MeshBasicMaterial({ color: new T.Color(...GLOW[n]) })), LIVE[n])); const s = special(n); if (s) return s;
    const [set, c, metal, rough, bump] = MADE[n] || (console.info('No surface called', n), MADE.grey), m = new T.MeshStandardMaterial({ color: new T.Color(...c), metalness: metal, roughness: rough, envMap: env, side: T.DoubleSide }); if (set) { m.map = pics[set]; if (pics[set + '+']) { m.normalMap = m.roughnessMap = pics[set + '+']; m.normalScale.set(bump, bump); } }
    return (done[k] = fit(m, part === 'room', AT[part] || ZERO, noFog, own));
  };
  const out = {}; g.scene.updateMatrixWorld(true);
  for (const o of [...g.scene.children]) { o.traverse((q) => { if (!q.isMesh) return; q.updateWorldMatrix(true, false); const p = q.geometry.attributes.position, a = new Float32Array(p.count * 3), v = new T.Vector3(); for (let i = 0; i < p.count; i++) v.fromBufferAttribute(p, i).applyMatrix4(q.matrixWorld).toArray(a, i * 3); q.geometry.setAttribute('position', new T.BufferAttribute(a, 3)); q.geometry.computeBoundingSphere(); q.geometry.computeBoundingBox(); q.material = use(q.material.name, o.name); q.castShadow = q.receiveShadow = false; if (q.material.transparent) q.renderOrder = 3; }); o.traverse((q) => { q.position.set(0, 0, 0); q.quaternion.identity(); q.scale.set(1, 1, 1); q.updateMatrix(); }); out[o.name] = o; }
  const cabin = new T.Group(); for (const n in out) if (n !== 'seat' && n !== 'stick') cabin.add(out[n]); return { cabin, seat: out.seat, stick: out.stick };
}
