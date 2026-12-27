// The compass at the top of the screen: where the boat is, which places are still waiting, and your marker.
import { clamp, smooth } from './geo.js';
import { PLACES } from './terrain.js';

const NAMES = { 0: 'N', 45: 'NE', 90: 'E', 135: 'SE', 180: 'S', 225: 'SW', 270: 'W', 315: 'NW' }, font = (n, w = 600) => `${w} ${n}px "Barlow Semi Condensed", Arial, sans-serif`;
// How big a picture on the page is. Performance: asking the page for it in every frame makes the browser lay out the whole page again, so it is only measured when it really changes
const SIZES = new WeakMap(); export function pageSize(o) { let s = SIZES.get(o); if (!s) { SIZES.set(o, (s = [o.clientWidth, o.clientHeight])); new ResizeObserver(() => { s[0] = o.clientWidth; s[1] = o.clientHeight; }).observe(o); } return s; }
const WORDS = new WeakMap(); export const write = (o, s) => { if (WORDS.get(o) !== s) { WORDS.set(o, s); o.textContent = s; } }; // only touches the page when the words change
const fit = (cv) => { const [w, h] = pageSize(cv), q = Math.min(devicePixelRatio || 1, 2), W = Math.round(w * q), H = Math.round(h * q); if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; } const g = cv.getContext('2d'); g.setTransform(q, 0, 0, q, 0, 0); return [g, w, h]; };
const boatShape = (g, x, y, s) => { g.beginPath(); g.moveTo(x - s, y - s * 0.1); g.lineTo(x + s, y - s * 0.1); g.lineTo(x + s * 0.55, y + s * 0.6); g.lineTo(x - s * 0.55, y + s * 0.6); g.closePath(); g.fill(); g.beginPath(); g.moveTo(x - s * 0.05, y - s * 0.25); g.lineTo(x - s * 0.05, y - s * 1.15); g.lineTo(x + s * 0.65, y - s * 0.25); g.closePath(); g.fill(); };
const nf = new Intl.NumberFormat('en'), far = (d) => `${nf.format(d < 100 ? Math.round(d) : Math.round(d / 10) * 10)} m`;

export function nextPlace(p, seen) { let best = null, bd = 1e9; for (const q of PLACES) if (!seen.has(q.id)) { const d = Math.hypot(q.x - p.x, q.z - p.z) + 0.25 * Math.max(0, Math.abs(q.y - p.y) - 60); if (d < bd) { bd = d; best = q; } } return best; }

const subShape = (g, x, y, s) => { g.beginPath(); g.ellipse(x, y, s * 1.15, s * 0.55, 0, 0, Math.PI * 2); g.fill(); g.fillRect(x - s * 0.35, y - s * 0.95, s * 0.6, s * 0.6); g.fillRect(x - s * 0.02, y - s * 1.35, s * 0.16, s * 0.5); };
export function compass(cv, p, yaw, seen, sub = null, trk = null, goal = null) { // sub: the submarine that waits while he swims; trk: what the sonar follows { x, z from you, sure, line }; goal: the marker you set on the map
  const [g, w, h] = fit(cv); if (!w) return ''; g.clearRect(0, 0, w, h); const head = ((-yaw * 180) / Math.PI) % 360, span = 150, at = (deg) => { let a = (deg - head) % 360; if (a > 180) a -= 360; if (a < -180) a += 360; return a; }, X = (a) => w / 2 + (a / span) * w;
  g.textAlign = 'center'; g.textBaseline = 'middle'; for (let d = 0; d < 360; d += 15) { const a = at(d); if (Math.abs(a) > span / 2) continue; const x = X(a), f = 1 - smooth(0.62, 1, Math.abs(a) / (span / 2)), n = NAMES[d]; g.fillStyle = `rgba(255,247,226,${f * (n ? 1 : 0.6)})`; if (n) { g.font = font(n.length < 2 ? 17 : 13, 700); g.fillText(n, x, 14); } else g.fillRect(x - 0.75, 9, 1.5, 9); }
  g.fillStyle = 'rgba(255,247,226,.9)'; g.beginPath(); g.moveTo(w / 2 - 5, 0); g.lineTo(w / 2 + 5, 0); g.lineTo(w / 2, 6); g.fill();
  const mark = (x, z, draw) => { const a = at((Math.atan2(x - p.x, -(z - p.z)) * 180) / Math.PI), b = clamp(a, -span / 2 + 9, span / 2 - 9); draw(X(b), a !== b); }, q = nextPlace(p, seen);
  if (q) mark(q.x, q.z, (x) => { g.fillStyle = '#5fe3ea'; g.beginPath(); g.moveTo(x, 25); g.lineTo(x + 7, 32); g.lineTo(x, 39); g.lineTo(x - 7, 32); g.fill(); g.fillStyle = '#05222e'; g.font = font(11, 700); g.fillText('?', x, 32.5); }); mark(0, 0, (x) => { g.fillStyle = sub ? '#fff7e2' : '#ffd43a'; boatShape(g, x, 33, 8); }); if (sub) mark(sub.x, sub.z, (x) => { g.fillStyle = '#ffd43a'; subShape(g, x, 33, 9); });
  if (trk && trk.sure && trk.flat > 6) mark(p.x + trk.x, p.z + trk.z, (x) => { g.strokeStyle = '#ff8a5a'; g.lineWidth = 2; for (const r of [3, 7]) { g.beginPath(); g.arc(x, 32, r, 0, 7); g.stroke(); } });
  if (goal) mark(goal.x, goal.z, (x) => { g.fillStyle = '#ff6a4d'; g.strokeStyle = 'rgba(5,34,46,.9)'; g.lineWidth = 2; g.beginPath(); g.moveTo(x, 41); g.lineTo(x - 7, 32); g.lineTo(x - 2.6, 32); g.lineTo(x - 2.6, 24); g.lineTo(x + 2.6, 24); g.lineTo(x + 2.6, 32); g.lineTo(x + 7, 32); g.closePath(); g.stroke(); g.fill(); });
  if (sub) { const up = sub.y - p.y; return `Submarine ${far(Math.hypot(sub.x - p.x, up, sub.z - p.z))}${Math.abs(up) > 8 ? `, ${Math.round(Math.abs(up))} m ${up > 0 ? 'above' : 'below'} you` : ` · Boat ${far(Math.hypot(p.x, p.z))}`}`; }
  if (trk) return trk.line; if (goal) return `${goal.name || 'Marker'} ${far(Math.hypot(goal.x - p.x, goal.z - p.z))} · Boat ${far(Math.hypot(p.x, p.z))}`; const deep = q && p.y - q.y > 45; return `Boat ${far(Math.hypot(p.x, p.z))}${q ? ` · Unknown place ${far(Math.hypot(q.x - p.x, q.z - p.z))}${deep ? `, ${nf.format(Math.round(-q.y / 10) * 10)} m deep` : ''}` : ''}`;
}
