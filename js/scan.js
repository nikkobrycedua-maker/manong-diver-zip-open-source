// The scanner in the right claw of the Leviathan-V: a fan of light that finds the animal in front of the bow, with a frame around it that says what it is and how far away it is ("Species ID").
// It only shows what the game knows already: an animal you have not met yet stays a new animal until you are close enough to know it.
import { T, U, FILM, lerp, clamp, smooth } from './geo.js';

const a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3(), damp = (k, dt) => 1 - Math.exp(-k * dt), REACH = 62, WIDE = 0.72; // REACH: how far it sees, in metres. WIDE: how far to the side, in radians
const long = (m) => (m < 1 ? `${Math.max(1, Math.round(m * 100))} cm` : `${m < 10 ? Math.round(m * 10) / 10 : Math.round(m)} m`);
export class Scanner {
  constructor(scene, hud) {
    const N = 30, g = new T.BufferGeometry(), p = [], q = [], x = []; // a cone with its tip in the claw: x round, y how far along
    for (let j = 0; j <= 1; j++) for (let i = 0; i <= N; i++) { const w = (i / N) * Math.PI * 2; p.push(Math.cos(w) * j, Math.sin(w) * j, j); q.push(i / N, j); } for (let i = 0; i < N; i++) x.push(i, i + N + 1, i + 1, i + 1, i + N + 1, i + N + 2);
    g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(q, 2)); g.setIndex(x);
    this.u = { uHdr: U.hdr, uT: U.time, uK: { value: 0 }, uLong: { value: 10 } };
    this.m = new T.Mesh(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: this.u, vertexShader: 'varying vec2 u; varying float d; void main(){ u = uv; vec4 m = modelViewMatrix * vec4(position, 1.); d = -m.z; gl_Position = projectionMatrix * m; }',
      fragmentShader: `${FILM} varying vec2 u; varying float d; uniform float uT, uK, uLong; void main(){ float y = u.y, z = y * uLong, rays = smoothstep(.10, .0, abs(fract(u.x * 30.) - .5)), rings = smoothstep(.08, .0, abs(fract(z * 1.1 - uT * 1.6) - .5)), beat = smoothstep(.10, .0, abs(y - fract(uT * .55)));
        float k = (.10 + .30 * rays + .34 * rings + .8 * beat) * mix(1.5, .30, y) * smoothstep(.0, .015, y) * (1. - smoothstep(.93, 1., y)) * exp(-d * .018); gl_FragColor = vec4(film(vec3(.10, .92, 1.) * k * uK), 1.); }` }));
    this.m.frustumCulled = false; this.m.renderOrder = 6; this.m.visible = false; this.m.name = 'scanner'; scene.add(this.m);
    this.box = document.createElement('div'); this.box.id = 'scan'; this.box.hidden = true; this.box.setAttribute('aria-hidden', 'true'); this.box.innerHTML = '<i></i><i></i><i></i><i></i><p><b>Species ID</b><span></span><em></em></p>'; this.name = this.box.querySelector('span'); this.line = this.box.querySelector('em'); hud.append(this.box);
    this.k = 0; this.pod = null; this.see = 0; this.wait = 0; this.at = new T.Vector3(); this.r = 1; this.w = 60;
  }
  stop() { this.pod = null; this.see = 0; this.k = 0; this.m.visible = false; this.box.hidden = true; }
  // o: on (it can work now), show (the frame may be shown), from: the claw in the world, dir: where the bow points, pods, found: the animals you have met, clear(p): is there no rock in between, cam, w, h: the size of the picture on the page
  update(dt, t, o) {
    if (!o.on) { if (this.k || this.pod) this.stop(); return; }
    const worth = (d) => { a.copy(d.pos).sub(o.from); const l = a.length(), s = Math.min(d.size, 12), w = Math.acos(clamp(a.dot(o.dir) / (l || 1), -1, 1)); return !d.root.visible || l < 2.2 || l > Math.min(REACH, 16 + s * 9) || w > WIDE ? 1e9 : l * (1 + 1.6 * w) * (d === this.pod ? 0.6 : 1); };
    if ((this.wait -= dt) < 0) { this.wait = 0.3; let best = null, bw = 1e8; for (const d of o.pods) { const w = worth(d); if (w < bw) { bw = w; best = d; } } if (best && !o.clear(best.pos)) best = null; if (best !== this.pod) { if (best && !this.pod) this.at.copy(best.pos); this.pod = best; this.see = 0; } }
    const d = this.pod; this.k = lerp(this.k, d ? 1 : 0, damp(d ? 5 : 3, dt)); this.m.visible = this.k > 0.02; if (d) { this.see += dt; this.at.lerp(d.pos, damp(9, dt)); this.r = lerp(this.r, clamp(Math.min(d.size, 14) * 0.42, 0.35, 5), damp(4, dt)); }
    if (this.m.visible) { a.subVectors(this.at, o.from); const l = Math.max(1, a.length()); this.m.position.copy(o.from); this.m.quaternion.setFromUnitVectors(c.set(0, 0, 1), a.divideScalar(l)); this.m.scale.set(this.r, this.r, l); this.u.uK.value = this.k * (0.55 + 0.45 * smooth(6, 160, -o.from.y)); this.u.uLong.value = l; }
    // the frame around it on the screen
    let show = !!d && o.show && this.see > 0.25; if (show) { b.copy(this.at).project(o.cam); show = b.z < 1 && Math.abs(b.x) < 0.94 && Math.abs(b.y) < 0.88; }
    if (show) {
      const far = this.at.distanceTo(o.cam.position), px = (d.size * o.h) / (2 * Math.tan((o.cam.fov * Math.PI) / 360) * Math.max(far, 1)), w = (this.w = lerp(this.w, clamp(px * 1.15 + 14, 54, Math.min(320, o.w * 0.4)), damp(8, dt))), x = ((b.x + 1) / 2) * o.w, y = ((1 - b.y) / 2) * o.h, s = this.box.style, known = o.found.has(d.sp.id);
      s.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; s.setProperty('--w', `${w.toFixed(0)}px`); this.box.classList.toggle('low', y < 150); this.box.classList.toggle('left', x > o.w - 210);
      const n = known ? d.sp.name : 'New animal', e = this.see < 1.1 ? 'Reading…' : known ? `${long(d.sp.L)} long, ${Math.round(this.at.distanceTo(o.from))} m away` : `${Math.round(this.at.distanceTo(o.from))} m away. Come closer to know it`; if (this.name.textContent !== n) this.name.textContent = n; if (this.line.textContent !== e) this.line.textContent = e;
    }
    if (this.box.hidden === show) this.box.hidden = !show;
  }
}
