// The submarine from outside, for a swimmer: where its hatch is, how deep he may swim out, the shape of the hull, and the lights that show him the way back.
import { T, lerp, clamp } from './geo.js';

const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), damp = (k, dt) => 1 - Math.exp(-k * dt);
export const HOLE = V(0, 2.13, -3.76), LIMIT = 200; // HOLE: the middle of the hatch, at its top

/* ---------- the shape of the hull, made of a few thick rods: [from x, y, z, to x, y, z, how thick] ---------- */
export const RODS = [[0, -0.10, 0.10, 0, -0.10, -4.90, 1.72], [0, -0.09, -4.90, 0, -0.09, -7.05, 1.02], [2.0, -1.05, -2.95, 2.0, -1.05, -4.05, 0.52], [-2.0, -1.05, -2.95, -2.0, -1.05, -4.05, 0.52], [1.55, -1.0, 1.85, 1.55, -1.0, 0.30, 0.40], [-1.55, -1.0, 1.85, -1.55, -1.0, 0.30, 0.40], [0, 1.30, -2.95, 0, 1.30, -4.65, 0.78]];
const n = V(), best = { d: 0, n: V() };
// how far a point is from the hull, and which way is out. q is measured from the submarine
export function skin(q) { best.d = 1e9; for (const [ax, ay, az, bx, by, bz, r] of RODS) { const dx = bx - ax, dy = by - ay, dz = bz - az, k = clamp(((q.x - ax) * dx + (q.y - ay) * dy + (q.z - az) * dz) / (dx * dx + dy * dy + dz * dz)); n.set(q.x - ax - dx * k, q.y - ay - dy * k, q.z - az - dz * k); const l = n.length(), d = l - r; if (d < best.d) { best.d = d; best.n.copy(n).divideScalar(l || 1); } } return best; }

// where they are: [x, y, z, colour, size, does it blink]
export const LAMPS = [[0, 2.66, -4.66, 0xff5a34, 1.4, 1], [0, 1.90, -2.92, 0xffc777, 1.6, 0], [-1.55, -1.01, 2.3, 0xe4f1ff, 2.2, 0], [1.55, -1.01, 2.3, 0xe4f1ff, 2.2, 0], [-2.01, -1.05, -2.7, 0x46b4ff, 1.5, 0], [2.01, -1.05, -2.7, 0x46b4ff, 1.5, 0]];
// Lights on the submarine that you can see from far away in dark water: the two headlights, the light in front of the hatch, and a blinking light on the mast.
export class Beacon {
  constructor(scene) {
    const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.16, 'rgba(255,255,255,.55)'); g.addColorStop(0.45, 'rgba(255,255,255,.12)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); const map = new T.CanvasTexture(c);
    this.list = LAMPS.map(([X, Y, Z, color, size, blink]) => { const o = new T.Sprite(new T.SpriteMaterial({ map, color, transparent: true, depthWrite: false, fog: false, blending: T.AdditiveBlending, opacity: 0 })); o.renderOrder = 8; scene.add(o); return { o, at: V(X, Y, Z), size, blink }; }); this.k = 0;
  }
  // another submarine: its lights are in other places
  refit() { LAMPS.forEach(([X, Y, Z, color, size, blink], i) => { const q = this.list[i]; q.at.set(X, Y, Z); q.o.material.color.setHex(color); Object.assign(q, { size, blink }); }); }
  // on: 0..1; far: how far away you are; dark: 0 at the surface, 1 where the sun no longer reaches
  update(dt, t, sub, on, far, dark) { this.k = lerp(this.k, on, damp(2.5, dt)); for (const q of this.list) { const b = q.blink ? Math.exp(-((t % 1.6) * 5)) * 1.4 + 0.12 : 1, a = this.k * dark * b * Math.exp(-far * 0.011) * (q.blink ? 1 : 0.8); q.o.visible = a > 0.006; if (!q.o.visible) continue; sub.localToWorld(q.o.position.copy(q.at)); q.o.scale.setScalar(q.size * (0.55 + far * 0.022)); q.o.material.opacity = Math.min(1, a); } }
}
