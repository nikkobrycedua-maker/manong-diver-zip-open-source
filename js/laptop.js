// The logbook is a real laptop: a tough yellow one that can go under water. It comes up in front of you, opens, and its screen is the page (#scr), laid exactly over the glass.
// The model is made in Blender (model-source/laptop) and kept in models/laptop.js.
import { T, clamp, lerp, smooth } from './geo.js';
import { reader } from './models.js';
import { win } from './frame.js';

const GLASS = { w: 0.312, h: 0.195, y: 0.0225 }, SIDE = 0.019, TOP = 0.0185, LID = 0.236; // metres, measured from the hinge: the glass, and the frame around it
const OPEN = 1.85, TILT = OPEN - Math.PI / 2, FOV = 24, NIGHT = new T.Color(0x04141c), px = (v) => `${v}px`; // OPEN: how far the lid opens. TILT: how much the keys then lean towards you
const back = (x) => 1 + 2.2 * (x - 1) ** 3 + 1.2 * (x - 1) ** 2, out = (x) => 1 - (1 - x) ** 3; // a little too far, and back

export class Laptop {
  constructor(R, scr) {
    this.R = R; this.scr = scr; this.k = 0; this.to = 0; this.t = 0; this.model = null; this.rect = { x: 0, y: 0, w: 800, h: 500 }; this.tall = -1; this.still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const s = this.scene = new T.Scene(), c = this.cam = new T.PerspectiveCamera(FOV, 1, 0.05, 12); this.G = new T.Group(); s.add(this.G);
    this.sun = new T.DirectionalLight(0xffffff, 1); this.sun.position.set(-0.5, 1.2, 0.9); this.glow = new T.PointLight(0x9fdcec, 0, 0, 2); s.add(this.sun, this.glow);
    this.veil = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ blending: T.CustomBlending, depthTest: false, depthWrite: false, toneMapped: false, uniforms: { k: { value: 0 } }, vertexShader: 'varying vec2 q; void main(){ q = position.xy; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: 'varying vec2 q; uniform float k; void main(){ gl_FragColor = vec4(.008, .06, .085, k * mix(.30, .66, smoothstep(.3, 1.5, length(q)))); }' })); // the sea behind it gets darker
    this.veil.frustumCulled = false; this.veil.renderOrder = -1; s.add(this.veil); this.cam = c; this.pts = [0, 1, 2, 3].map(() => new T.Vector3());
  }
  load() { return (this.loading ||= this.bring()); }
  async bring() {
    const { default: glb, keys } = await import('../models/laptop.js'), bin = atob(glb), raw = new Uint8Array(bin.length); for (let i = 0; i < raw.length; i++) raw[i] = bin.charCodeAt(i);
    const g = await reader().parseAsync(raw.buffer, ''), n = (k) => g.scene.getObjectByName(k), letters = await new T.TextureLoader().loadAsync(keys), many = this.R.capabilities.getMaxAnisotropy(); letters.colorSpace = T.SRGBColorSpace; letters.flipY = false; letters.anisotropy = many;
    this.base = n('base'); this.lid = n('lid'); this.keys = n('keys'); this.half = new T.Group(); this.half.add(this.base, this.keys); this.lamps = []; this.metal = [];
    for (const o of [this.half, this.lid]) o.traverse((m) => { if (!m.isMesh) return; const q = m.material; q.side = T.FrontSide; for (const k of ['map', 'normalMap', 'roughnessMap']) if (q[k]) q[k].anisotropy = Math.min(8, many); if (q.name.startsWith('led')) { q.color.set(0x10301c); q.emissive.set(0x58ff9a); this.led = q; } if (q.name === 'keys') { q.vertexColors = true; q.emissive.set(0xcdeef2); q.emissiveMap = letters; this.type = q; } });
    this.lid.traverse((m) => { if (m.isMesh) this.metal.push([m.geometry.attributes.position, m.geometry.attributes.position.array.slice()]); });
    this.pane = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ color: NIGHT, toneMapped: false })); this.pane.position.z = -0.0013; this.lid.add(this.pane);
    this.G.add(this.half, this.lid); this.scene.updateMatrixWorld(true); await this.R.compileAsync(this.scene, this.cam); this.model = g; this.tall = -1; this.layout(); this.scr.classList.remove('plain'); if (this.k >= 1) this.pose(1);
  }
  // where the screen goes, for this size of window. On a tall phone the lid is made taller, so that there is room to read
  layout() {
    const W = win.w, H = win.h, small = W < 700, low = H < 480, r = this.rect, a = GLASS.w / GLASS.h; let h = H * (low ? 0.9 : small ? 0.82 : 0.775), side = small ? 0.0075 : SIDE, w = Math.min(h * a, ((small ? W : W * 0.965) * GLASS.w) / (GLASS.w + 2 * side)); const s = w / GLASS.w, tall = W < H ? clamp(h / s - GLASS.h, 0, 0.42) : 0;
    h = (GLASS.h + tall) * s; r.w = Math.round(w); r.h = Math.round(h); r.x = Math.round((W - r.w) / 2); const top = Math.min(TOP * s, low ? 5 : small ? 12 : 30), spare = H - top - r.h - (GLASS.y + 0.045) * s; r.y = Math.round(top + Math.max(0, spare * 0.42)); this.s = s;
    if (this.tall !== tall && this.model) { this.tall = tall; const mid = GLASS.y + GLASS.h / 2; for (const [p, was] of this.metal) { for (let i = 1; i < was.length; i += 3) p.array[i] = was[i] + (was[i] > mid ? tall : 0); p.needsUpdate = true; } for (const m of this.lid.children.concat(this.lid)) m.geometry?.computeBoundingSphere(); this.pane.scale.set(GLASS.w + 0.002, GLASS.h + tall + 0.002, 1); this.pane.position.y = GLASS.y + (GLASS.h + tall) / 2; } this.extra = tall;
    const c = this.cam; c.aspect = W / H; c.updateProjectionMatrix(); const D = this.D = H / (2 * Math.tan((FOV * Math.PI) / 360) * s); this.home = new T.Vector3((r.x + r.w / 2 - W / 2) / s, (H / 2 - (r.y + r.h)) / s - GLASS.y, -D + 0.0013); // so that one metre of glass is exactly s dots
    Object.assign(this.scr.style, { width: px(r.w), height: px(r.h), fontSize: px(r.w < 560 ? 15.5 : clamp(r.w / 60, 14.5, 18.5)) }); if (this.k >= 1 || !this.model) { this.pose(1); this.rest(); }
  }
  rest() { Object.assign(this.scr.style, { left: px(this.rect.x), top: px(this.rect.y), transform: 'none', visibility: 'visible' }); }
  away() { Object.assign(this.scr.style, { visibility: 'hidden', left: '0px', top: '0px', transform: 'translateX(-9999px)' }); } // until the lid is up, the page waits far outside the window
  show() { this.to = 1; this.layout(); this.scr.style.visibility = 'hidden'; if (this.k < 1) this.away(); this.scr.classList.toggle('plain', !this.model); if (this.still || !this.model) { this.t = 1; this.k = 1; this.pose(1); this.rest(); } }
  hide() { this.to = 0; if (this.still || !this.model) { this.t = 0; this.k = 0; } }
  get on() { return this.k > 0 || this.to > 0; }
  // k: 0 shut and out of sight, 1 open in front of you
  pose(k) {
    if (!this.model) return; const up = out(clamp(k / 0.62)), op = clamp((k - 0.24) / 0.76), turn = this.to ? lerp(smooth(0, 1, op), back(op), 0.75) : smooth(0, 1, op), h = this.home, lean = lerp(0.98, TILT, smooth(0.1, 1, k)); // it comes up, and opens on the way
    this.half.rotation.x = lean; this.lid.rotation.x = k >= 1 ? 0 : lean + Math.PI / 2 - OPEN * turn; const tall = win.h / this.s;
    this.G.position.set(h.x * k, lerp(-tall * 0.95, lerp(tall * 0.10, h.y, smooth(0.15, 1, k)), up), h.z + 0.06 * (1 - k)); this.G.rotation.set(0, 0, (1 - up) * 0.16); if (k >= 1) { this.G.position.copy(h); this.G.rotation.set(0, 0, 0); this.half.rotation.x = TILT; }
    this.G.updateMatrixWorld(true);
  }
  // light: { day: 0 to 1, how bright it is around you, tint: the colour of the water, env }
  tick(dt, light) {
    if (!this.on) return; const was = this.k; if (this.to && this.t < 1) this.t = Math.min(1, this.t + dt / 1.05); else if (!this.to && this.t > 0) this.t = Math.max(0, this.t - dt / 0.5); this.k = this.t; const k = this.k; if (!this.model) return;
    if (k < 1 || was < 1) this.pose(k); const lit = smooth(0.5, 0.86, k), d = light.day; this.scene.environment = light.env; this.scene.environmentIntensity = lerp(0.14, 0.6, d); this.sun.color.copy(light.tint).lerp(WHITE, 0.35); this.sun.intensity = lerp(0.42, 1.7, d); this.veil.material.uniforms.k.value = smooth(0, 0.6, k);
    this.pane.material.color.copy(NIGHT).multiplyScalar(this.to ? lit : lit * 0.7); this.glow.intensity = lit * lerp(0.11, 0.05, d) * (1 + this.extra * 2); this.glow.position.set(0, GLASS.y + 0.075, 0.085).applyMatrix4(this.lid.matrixWorld); this.type.emissiveIntensity = lerp(0.55, 0.34, d) * smooth(0.3, 0.6, k); this.led.emissiveIntensity = 1.6 * smooth(0.25, 0.3, k);
    if (k >= 1) { if (was < 1) this.rest(); return; } if (this.to) this.follow(k);
  }
  follow(k) { // keeps the page on the glass while the lid still moves
    const S = this.scr.style, p = this.pts, x = GLASS.w / 2, y = GLASS.y, t = y + GLASS.h + this.extra, W = win.w, H = win.h; if (k < 0.45) { this.away(); return; }
    p[0].set(-x, t, -0.0013); p[1].set(x, t, -0.0013); p[2].set(x, y, -0.0013); p[3].set(-x, y, -0.0013); const q = p.map((v) => { v.applyMatrix4(this.lid.matrixWorld).project(this.cam); return [((v.x + 1) / 2) * W, ((1 - v.y) / 2) * H]; }), side = (q[1][0] - q[0][0]) * (q[3][1] - q[0][1]) - (q[1][1] - q[0][1]) * (q[3][0] - q[0][0]);
    if (side < 40) { this.away(); return; } S.visibility = 'visible'; S.left = S.top = '0px'; S.transform = `matrix3d(${warp(this.rect.w, this.rect.h, q).map((v) => +v.toFixed(8)).join(',')})`;
  }
  draw() { if (!this.on || !this.model) return; const R = this.R, a = R.autoClear, s = R.shadowMap.needsUpdate; R.autoClear = false; R.setRenderTarget(null); R.clearDepth(); R.render(this.scene, this.cam); R.autoClear = a; R.shadowMap.needsUpdate = s; }
}
const WHITE = new T.Color(1, 1, 1);
// the transform that puts a page of w by h dots on four corners: left top, right top, right bottom, left bottom
function warp(w, h, [a, b, c, d]) {
  const x1 = b[0] - c[0], x2 = d[0] - c[0], x3 = a[0] - b[0] + c[0] - d[0], y1 = b[1] - c[1], y2 = d[1] - c[1], y3 = a[1] - b[1] + c[1] - d[1], n = x1 * y2 - x2 * y1, g = (x3 * y2 - x2 * y3) / n, i = (x1 * y3 - x3 * y1) / n;
  return [(b[0] - a[0] + g * b[0]) / w, (b[1] - a[1] + g * b[1]) / w, 0, g / w, (d[0] - a[0] + i * d[0]) / h, (d[1] - a[1] + i * d[1]) / h, 0, i / h, 0, 0, 1, 0, a[0], a[1], 0, 1];
}
