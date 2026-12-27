// How sea plants bend in the water, and how their leaves look: two pieces of shader that geo.js puts into the material of every plant.
/* ---------- how plants move ----------
   sea(): the water pushes to and fro with the swell, slowly and less with depth, and drifts one way with the current. Soft waves run over a meadow.
   A blade can't stretch: it is added up in short steps, each leaning over a bit more than the last. The tip follows the root late, as the water holds it back. */
export const SWAY = `
uniform vec4 uPa, uPb, uPc, uBd, uMe; uniform float uPx; attribute vec4 aB; attribute vec2 aW; varying vec4 vPl; varying vec3 vPk;
vec2 sea(vec2 p, float dep, float t) {
  const vec2 S = vec2(.36, -.933); vec2 C = uBd.zw, N = vec2(-C.y, C.x); float a = dot(p, S), k = .28 + .72 * exp(-dep * .05);
  float swell = sin(t * .92 - a * .11) + .5 * sin(t * 1.31 - a * .19 + 1.7) + .35 * sin(t * .37 + a * .06 + .6);
  float roll = sin(dot(p, C) * .95 - t * .62 + 1.2 * sin(dot(p, N) * .4 + t * .13)), swirl = sin(p.x * .83 + t * .29) * sin(p.y * .71 - t * .23 + 1.);
  return S * (.46 * k * swell) + C * (.26 + .17 * roll) + N * .16 * swirl;
}
vec3 grow(vec3 p, inout vec3 n) {
  #ifdef USE_INSTANCING
    mat4 M = instanceMatrix;
  #else
    mat4 M = mat4(1.);
  #endif
  vec3 at = M[3].xyz; float sc = max(length(M[1].xyz), 1e-4), seed = fract(sin(dot(at.xz, vec2(12.9898, 78.233))) * 43758.5453), t = uT + seed * .5; vec2 X = M[0].xz / sc, Z = M[2].xz / sc;
  vec3 d = at + vec3(0., uPa.x * sc * .45, 0.) - uMe.xyz; float q = uMe.w > .01 ? 1. - smoothstep(.2, 1., length(d * vec3(1., .75, 1.)) / uMe.w) : 0.; vec2 push = normalize(d.xz + 1e-3) * q * 1.5; // a diver who swims through pushes the plants aside
  vec2 w0 = sea(at.xz, max(-at.y, 0.), t) * uPb.x * (.8 + .4 * seed) + push * .6, w1 = sea(at.xz, max(-at.y, 0.), t - uPb.y) * uPb.x * (.8 + .4 * seed) + push; vec2 l0 = vec2(dot(w0, X), dot(w0, Z)), l1 = vec2(dot(w1, X), dot(w1, Z));
  vec4 r = fract(vec4(aB.z * 7.13, aB.w * 5.71, aB.z * 3.37 + aB.w, aB.w * 9.1 + aB.z * 2.) + seed * vec4(3.1, 5.3, 7.7, 11.3)); vec3 T1 = vec3(0., 1., 0.), C = vec3(0.);
  if (uPc.x < .5) { // a blade. p: across (-1 to 1), along (0 to 1), front or back
    float s = p.y, len = uPa.x * mix(uPc.z, 1.12, pow(r.x, .75)), a = 6.28318 * r.y + (r.z - .5) * uPc.w * s, b = 6.28318 * r.z, m = t * (.8 + .8 * r.x) - s * 3.1 + r.w * 6.28318; vec2 own = (vec2(cos(b), sin(b)) * (.3 + r.w) + aB.xy / (length(aB.xy) + .02) * .5) * uPb.w, fl = vec2(sin(m), cos(m * .83 + 1.)) * uPb.z;
    for (int i = 0; i < 4; i++) { float g = s * (float(i) + .5) * .25; vec2 f = own * g * 1.5 + mix(l0, l1, g) * smoothstep(0., .5, g) * (.4 + g) + fl * g; f /= 1. + .28 * length(f); T1 = normalize(vec3(f.x, 1., f.y)); C += T1; }
    C *= len * s * .25; vec3 A = vec3(cos(a), 0., sin(a)); A = normalize(A - T1 * dot(A, T1)); vec3 B = cross(A, T1);
    float w = uPa.y * aW.x * (.7 + .6 * r.w) * mix(.7, 1., smoothstep(0., .2, s)) * mix(1., 1. - .55 * s, aW.y) * sqrt(max(0., 1. - .92 * pow(smoothstep(.88, 1., s), 2.))); 
    w = max(w, .5 * distance(at, cameraPosition) / (uPx * sc)); // never thinner than one point on the screen, so that far blades don't flicker
    n = normalize(A * n.x + B * n.z); vPl = vec4(p.x, s, r.x, seed); vPk = vec3(s * len / uPa.x, 1., 0.); vO = vec3(p.x * w, s * len, r.y * 40.); return vec3(aB.x, -.02, aB.y) + C + A * p.x * w + B * p.z * uPa.z;
  }
  // a plant with stems and leaves. aB: which leaf, how freely this point of it moves, across, along
  float s = clamp(p.y / uPa.x, 0., 1.), f1 = 40. * aB.x; vec3 o = p + vec3(sin(f1), .22, cos(f1)) * aB.y * uPb.z * (sin(t * uPc.z * (.75 + .5 * fract(aB.x * 7.)) + f1 * 2. - aB.w * 1.8) + .4 * sin(t * uPc.z * 1.7 + f1));
  float b = 6.28318 * fract(seed * 7.7); vec2 own = vec2(cos(b), sin(b)) * uPb.w;
  for (int i = 0; i < 4; i++) { float g = s * (float(i) + .5) * .25; vec2 f = own * g + mix(l0, l1, g) * smoothstep(-.1, .5, g) * (.5 + .8 * g); f /= 1. + .28 * length(f); T1 = normalize(vec3(f.x, 1., f.y)); C += T1; }
  C *= .25 * o.y; vec3 A = normalize(vec3(1., 0., 0.) - T1 * T1.x), B = cross(A, T1); n = normalize(A * n.x + T1 * n.y + B * n.z); vPl = vec4(aB.z, aB.w, aB.x, seed); vPk = vec3(s, aW); vO = p; return C + A * o.x + B * o.z;
}`;

/* ---------- the look of a leaf ---------- */
export const LEAF = `
varying vec4 vPl; varying vec3 vPk; uniform vec4 uPc;
float lines(float x, float n) { float w = fwidth(x) * n; return mix(1., abs(fract(x * n) - .5) * 2., 1. - smoothstep(.25, .8, w)); }
vec3 leaf(vec3 o, vec3 tint, out float wet) {
  float id = uPc.y, x = vPl.x, s = vPl.y, old = vPl.z, seed = vPl.w, ax = abs(x); vec3 c; wet = .46;
  if (id < 3.5) { // seagrass: 0 shoal grass, 1 turtle grass, 2 tape grass, 3 eelgrass
    float fine = 1. - smoothstep(.25, 1.1, length(fwidth(o.xy)) * 130.), n1 = mix(.5, n31(o * vec3(150., 26., 1.)), .35 + .65 * fine), n2 = n31(o * vec3(420., 150., 1.) + 5.), n3 = n31(o * vec3(1., 9., 3.));
    c = id < .5 ? vec3(.112, .142, .046) : id < 1.5 ? vec3(.100, .168, .044) : id < 2.5 ? vec3(.052, .122, .038) : vec3(.082, .186, .044);
    c *= mix(.72, 1.24, n1) * mix(.8, 1.2, fract(old * 5.7)); c = mix(c, c * vec3(1.35, 1.12, .7), n3 * .6);
    c = mix(vec3(.30, .285, .165), c, smoothstep(.03, .24, s)); // pale at the foot, where the blade is still in its sheath
    if (id > .5) { c *= .84 + .26 * lines(x * .5 + .5, id > 1.5 && id < 2.5 ? 11. : 7.); c *= 1. - .3 * (1. - smoothstep(.03, .16, ax)) * step(1.5, id); }
    c = mix(c, c * .55, smoothstep(.78, .98, ax) * (id > 1.5 && id < 2.5 ? .8 : .4));
    float brown = smoothstep(.42 + .62 * fract(old * 7.3), 1.12, s + (n1 - .5) * .4); c = mix(c, mix(vec3(.155, .088, .034), vec3(.26, .20, .11), n2), brown * .86); // old tips turn brown
    float crust = smoothstep(.56, .70, n31(o * vec3(210., 95., 1.) + 11.)) * smoothstep(.2, .85, s) * smoothstep(.3, .85, old); c = mix(c, fract(old * 13.) > .6 ? vec3(.34, .20, .20) : vec3(.33, .31, .25), mix(.10 * smoothstep(.3, .85, old) * s, crust * .62, fine)); wet += .3 * crust; // tiny algae settle on old blades
    c *= mix(.30, 1., smoothstep(.0, .62, vPk.x)); // little light comes down between the blades
  } else {
    float n1 = n31(o * 38.), n2 = n31(o * 150.), n3 = n31(o * 9. + old * 9.);
    if (id < 4.5) { c = mix(vec3(.150, .122, .034), vec3(.090, .112, .036), seed) * mix(.65, 1.25, n3); c = mix(c, c * 1.7 + .015, (1. - smoothstep(.02, .10, ax)) * .55 * (1. - s * .6)); c *= .92 + .13 * lines(s * 3. - ax * .5, 6.); c = mix(c, vec3(.24, .17, .065), smoothstep(.62, 1., ax) * .35 * n1 + smoothstep(.8, 1.1, s + n1 * .2) * .5); c = mix(c, vec3(.055, .035, .016), smoothstep(.66, .74, n31(o * 60. + 3.)) * .5); wet = .30; }
    else if (id < 5.5) { c = seed > .74 ? vec3(.215, .060, .050) : mix(vec3(.150, .225, .050), vec3(.105, .150, .040), fract(seed * 5.)); c *= mix(.7, 1.3, n3) * mix(.65, 1.25, s); }
    else if (id < 6.5) { if (vPk.z > 1.5) { c = vec3(.42, .28, .070) * mix(.75, 1.2, n1); wet = .22; } else if (vPk.z > .5) c = vec3(.125, .070, .022) * mix(.7, 1.2, n1); else { c = mix(vec3(.330, .215, .045), vec3(.205, .165, .042), fract(old * 5.)) * mix(.68, 1.25, n1); c = mix(c, c * .55, (1. - smoothstep(.03, .14, ax)) * .7); c = mix(c, vec3(.30, .22, .085), smoothstep(.75, 1., s) * .5); float dots = smoothstep(.70, .78, n31(o * 230.)); c = mix(c, vec3(.05, .03, .012), dots * .6); wet = .36; } }
    else if (id < 7.5) { c = mix(vec3(.130, .215, .060), vec3(.225, .275, .125), n3) * mix(.8, 1.15, n1); c = mix(c, vec3(.44, .46, .36), smoothstep(.72, 1., max(ax, abs(s * 2. - 1.))) * .5); c = mix(c, vec3(.52, .50, .43), smoothstep(.35, .0, vPk.x) * step(.45, fract(old * 11.)) * .8); wet = .6; } // lime makes old joints white
    else if (id < 8.5) { float z = s * 7. + .5 * n1 + .3 * n3; c = mix(vec3(.185, .135, .062), vec3(.30, .250, .155), smoothstep(.15, .85, abs(fract(z) - .5) * 2.) * (.55 + .6 * n1)); c = mix(c, vec3(.47, .44, .36), smoothstep(.93, 1., s) * .7); c = mix(c, vec3(.12, .13, .045), smoothstep(.45, .75, n3) * .4); c *= mix(.62, 1.1, s) * (.85 + .3 * n2); wet = .62; }
    else { c = mix(vec3(.105, .235, .040), vec3(.190, .290, .055), n3) * mix(.8, 1.2, n2); wet = .20; }
    c *= vPk.y;
  }
  return c * tint;
}`;
