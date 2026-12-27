// The sky: dark blue above, pale at the horizon, a bright soft sun, and real clouds.
// The clouds were worked out beforehand, light and all (pictures/clouds.jpg). In that round picture the middle is straight up and the edge is
// the horizon. Red is the sunlight that they send to you, green the light of the sky on them, blue how much of the sky they cover.
import { T, U, lite } from './geo.js';

export const SUN = new T.Vector3(30, 36, 25).normalize(), SUN_LIGHT = 0xfff0d6;
export const SUN_WATER = new T.Vector3(SUN.x / 1.333, 0, SUN.z / 1.333); SUN_WATER.y = Math.sqrt(1 - SUN_WATER.lengthSq()); // where it stands after its light bends into the water
export const v3 = (v) => `vec3(${[v.x, v.y, v.z].map((q) => q.toFixed(5)).join(',')})`;
export const HORIZON = 0x86b8dc, HAZE = 'vec3(.525,.722,.863)';
const none = new T.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); none.needsUpdate = true; U.clouds = { value: none }; U.wind = { value: new T.Vector2() };

export function loadClouds(aniso = 4) { return new T.TextureLoader().loadAsync(`pictures/clouds${lite ? '-lite' : ''}.jpg`).then((t) => { t.anisotropy = aniso; U.clouds.value = t; }); }
// the wind carries them along, so slowly that you only notice when you look away for a while
export function blow(t) { const k = 0.8 * Math.sin(t * 0.0011); U.wind.value.set(0.86 * k, -0.51 * k); }

export const SKY = `uniform sampler2D uClouds; uniform vec2 uWind; const vec3 SUN = ${v3(SUN)};
  vec4 cloudsAt(vec3 v){ float y = max(v.y, .0015); vec3 q = normalize(vec3(v.xz + uWind * y, y)); vec2 h = normalize(q.xy + 1e-5); return texture2D(uClouds, .5 + h * acos(clamp(q.z, 0., 1.)) * .31831); }
  // sunny: 1 with the disc of the sun, 0 without it (the sea draws its own glitter)
  vec3 skyAt(vec3 v, float sunny){ float y = max(v.y, 0.), g = max(dot(v, SUN), 0.);
    vec3 c = mix(vec3(.020, .105, .30), vec3(.055, .27, .60), exp(-y * 3.2)); c = mix(c, ${HAZE}, exp(-y * 9.));
    vec3 gl = vec3(1., .93, .80) * (.50 * pow(g, 90.) + .26 * pow(g, 22.)) + vec3(.62, .80, 1.) * (.20 * pow(g, 7.) + .10 * pow(g, 2.5)); c = 1. - (1. - c) * (1. - gl * .92); // the glow melts into the blue
    vec4 q = cloudsAt(v); vec3 k = vec3(1., .955, .885) * q.r * q.r * 2.96 + vec3(.42, .56, .74) * q.g * q.g * .95; k = k / (1. + max(k - .75, 0.) * .8);
    float far = exp(-.085 / max(y, .004)); c = c * (1. - q.b) + k * far + ${HAZE} * q.b * (1. - far);
    float a = acos(min(g, 1.)); c += vec3(1., .97, .88) * (1.7 * smoothstep(.030, .012, a) + .55 * exp(-a / .055)) * (1. - .85 * q.b) * sunny; return c; }
`;
