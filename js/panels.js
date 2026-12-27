// The displays in the cockpit. Every number, bar and dot on them comes from the submarine itself (helm.js): nothing is painted on.
import { T, clamp } from './geo.js';

const pic = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const t = new T.CanvasTexture(c); t.flipY = false; t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return { c, x: c.getContext('2d'), t, w, h }; };
const A = pic(512, 320), B = pic(512, 512); // A: the large screen with the sonar; B: all small screens together, each in its own part
export const mainMat = new T.MeshBasicMaterial({ map: A.t, color: 0xf0f0f0 }), smallMat = new T.MeshBasicMaterial({ map: B.t, color: 0xe8e8e8 });
const NIGHT = '#020b18', DEEP = '#06203a', LINE = '#0f4f7d', DIM = '#4a93bd', CYAN = '#35d0ff', WHITE = '#eaf7ff', GREEN = '#69f0a8', GOLD = '#ffcf3d', RED = '#ff7355', FONT = '"Barlow Semi Condensed", sans-serif', TAU = Math.PI * 2;
const text = (x, s, px, py, size, colour = WHITE, align = 'left', weight = 600) => { x.fillStyle = colour; x.font = `${weight} ${size}px ${FONT}`; x.textAlign = align; x.fillText(s, px, py); };
const metres = (v) => (v >= 1e4 ? `${(v / 1000).toFixed(1)} km` : `${Math.round(v < 100 ? v : Math.round(v / 10) * 10).toLocaleString('en')} m`), pct = (v) => `${Math.round(v)}%`;
const charge = (v) => (v < 10 ? RED : v < 20 ? GOLD : GREEN), KIND = { animal: GOLD, person: '#ffffff', wreck: RED, boat: GREEN, thing: CYAN };
const fit = (x, s, w, size, weight = 700) => { do x.font = `${weight} ${size}px ${FONT}`; while (x.measureText(s).width > w && --size > 11); return size; };

/* ---------- the large screen ---------- */
// o: { now, depth, max, yaw, speed (m/s), helm, near (how many new animals), track, hatch, warn }
const CX = 154, CY = 156, RR = 132, glass = document.createElement('canvas'); glass.width = 512; glass.height = 320;
{ // what never changes is drawn once
  const x = glass.getContext('2d'); x.fillStyle = NIGHT; x.fillRect(0, 0, 512, 320); const g = x.createRadialGradient(CX, CY, 8, CX, CY, RR); g.addColorStop(0, '#0b3a5e'); g.addColorStop(1, '#04162a'); x.fillStyle = g; x.beginPath(); x.arc(CX, CY, RR, 0, TAU); x.fill();
  x.strokeStyle = LINE; x.lineWidth = 1.5; for (const k of [1 / 3, 2 / 3]) { x.beginPath(); x.arc(CX, CY, RR * k, 0, TAU); x.stroke(); } x.strokeStyle = CYAN; x.lineWidth = 2; x.beginPath(); x.arc(CX, CY, RR, 0, TAU); x.stroke(); x.strokeStyle = LINE; x.lineWidth = 1; x.beginPath(); x.moveTo(CX - RR, CY); x.lineTo(CX + RR, CY); x.moveTo(CX, CY - RR); x.lineTo(CX, CY + RR); x.stroke();
  x.strokeStyle = CYAN; for (let i = 0; i < 72; i++) { const a = (i / 72) * TAU, l = i % 6 ? 4 : 9; x.globalAlpha = i % 6 ? 0.45 : 1; x.beginPath(); x.moveTo(CX + Math.cos(a) * (RR - l), CY + Math.sin(a) * (RR - l)); x.lineTo(CX + Math.cos(a) * RR, CY + Math.sin(a) * RR); x.stroke(); } x.globalAlpha = 1;
  x.strokeStyle = LINE; x.strokeRect(306, 10, 196, 300); for (const y of [84, 158, 232]) { x.beginPath(); x.moveTo(306, y); x.lineTo(502, y); x.stroke(); }
}
function main(o) {
  const { x } = A, h = o.helm, s = h.sonar, now = o.now, c = Math.cos(h.yaw), n = Math.sin(h.yaw), R = h.range, spot = (p) => { const rx = c * p.x - n * p.z, rz = n * p.x + c * p.z, l = Math.hypot(rx, rz) || 1, k = (Math.min(l / R, 1) * RR) / l; return [CX + rx * k, CY + rz * k, l]; }; x.drawImage(glass, 0, 0);
  { // the compass turns around the picture
    x.save(); x.beginPath(); x.rect(0, 0, 306, 320); x.clip(); for (const [name, a] of [['N', 0], ['E', Math.PI / 2], ['S', Math.PI], ['W', -Math.PI / 2]]) { const w = a + h.yaw; text(x, name, CX + Math.sin(w) * (RR + 13), CY - Math.cos(w) * (RR + 13) + 6, 17, name === 'N' ? GOLD : DIM, 'center', 700); } x.restore(); }
  if (s.on) {
    if (s.ring > 0 && s.ring < R) { const r = (s.ring / R) * RR; x.lineWidth = 3; x.strokeStyle = CYAN; x.globalAlpha = 0.9 * (1 - 0.6 * (s.ring / R)); x.beginPath(); x.arc(CX, CY, r, 0, TAU); x.stroke(); x.globalAlpha *= 0.35; x.lineWidth = 9; x.beginPath(); x.arc(CX, CY, Math.max(1, r - 6), 0, TAU); x.stroke(); x.globalAlpha = 1; }
    x.lineWidth = 4; for (let i = 0; i < s.rock.length; i++) { const f = 1 - (now - s.rockT[i]) / (h.c.sonar.every * 2.1); if (f <= 0) continue; const w = (i / s.rock.length) * TAU, a = Math.atan2(Math.sin(w) * c + Math.cos(w) * n, Math.cos(w) * c - Math.sin(w) * n) - Math.PI / 2, r = (s.rock[i] / R) * RR; x.globalAlpha = 0.75 * f; x.strokeStyle = '#2f8fc4'; x.beginPath(); x.arc(CX, CY, r, a - 0.075, a + 0.075); x.stroke(); } x.globalAlpha = 1; // rock
    for (const b of s.blips) { const f = clamp(1 - (now - b.t) / h.c.sonar.fade), [px, py] = spot(b), fresh = clamp((now - b.t) / 0.5); x.globalAlpha = f; x.fillStyle = KIND[b.kind] || CYAN; x.beginPath(); x.arc(px, py, b.kind === 'animal' ? 4 : 5.5, 0, TAU); x.fill(); if (fresh < 1) { x.strokeStyle = x.fillStyle; x.lineWidth = 2; x.globalAlpha = f * (1 - fresh); x.beginPath(); x.arc(px, py, 5 + 13 * fresh, 0, TAU); x.stroke(); x.globalAlpha = f; } if (Math.abs(b.y) > 8) { const u = b.y > 0 ? -1 : 1; x.beginPath(); x.moveTo(px - 4, py + 9 * u); x.lineTo(px + 4, py + 9 * u); x.lineTo(px, py + 15 * u); x.fill(); } } x.globalAlpha = 1; // a small arrow says that it is above or below you
  } else text(x, 'SONAR OFF', CX, CY + 40, 24, DIM, 'center', 700);
  x.fillStyle = WHITE; x.beginPath(); x.moveTo(CX, CY - 11); x.lineTo(CX + 7, CY + 8); x.lineTo(CX, CY + 4); x.lineTo(CX - 7, CY + 8); x.fill();
  const g = o.track; if (g) { const [px, py, l] = spot(g), e = Math.atan2(px - CX, CY - py), w = (now * 0.8) % 1; if (g.sure) { x.strokeStyle = RED; x.lineWidth = 2.5; x.beginPath(); x.arc(px, py, 8 + 3 * w, 0, TAU); x.stroke(); if (l > R) { x.save(); x.translate(CX + Math.sin(e) * (RR - 12), CY - Math.cos(e) * (RR - 12)); x.rotate(e); x.fillStyle = RED; x.beginPath(); x.moveTo(0, -10); x.lineTo(8, 8); x.lineTo(-8, 8); x.fill(); x.restore(); } } }
  text(x, s.on ? `RANGE ${R} M` : 'RANGE', 10, 24, 15, DIM); text(x, `${s.blips.length || 'NO'} CONTACT${s.blips.length === 1 ? '' : 'S'}`, 10, 312, 15, DIM);
  // the right side
  text(x, 'DEPTH', 318, 32, 16, DIM); text(x, `MAX ${o.max.toLocaleString('en')}`, 492, 32, 14, DIM, 'right'); text(x, `${Math.max(0, Math.round(o.depth)).toLocaleString('en')} m`, 318, 74, 42, o.depth > o.max * 0.97 ? RED : WHITE, 'left', 700);
  text(x, 'OXYGEN', 318, 104, 15, DIM); text(x, pct(h.oxygen), 318, 146, 36, h.oxygen < 70 ? GOLD : WHITE, 'left', 700); text(x, 'BATTERY', 410, 104, 15, DIM); text(x, pct(h.battery), 410, 146, 36, h.battery < 20 ? charge(h.battery) : WHITE, 'left', 700);
  if (g) { text(x, 'FOLLOWING', 318, 178, 15, DIM); text(x, g.name, 318, 200, fit(x, g.name, 176, 21), RED, 'left', 700); text(x, g.sure ? `${metres(g.flat)}${Math.abs(g.up) > 8 ? `, ${metres(Math.abs(g.up))} ${g.up > 0 ? 'up' : 'down'}` : ''}` : `${metres(Math.abs(g.up))} ${g.up > 0 ? 'up' : 'down'}`, 318, 223, 19, WHITE); }
  else { const b = s.blips.reduce((p, q) => (!p || q.d < p.d ? q : p), null); text(x, 'NEAREST CONTACT', 318, 178, 15, DIM); text(x, b ? metres(b.d) : '––', 318, 218, 34, b ? WHITE : DIM, 'left', 700); if (b) { const w = Math.atan2(c * b.x - n * b.z, -(n * b.x + c * b.z)); x.save(); x.translate(470, 206); x.rotate(w); x.fillStyle = CYAN; x.beginPath(); x.moveTo(0, -15); x.lineTo(10, 12); x.lineTo(0, 5); x.lineTo(-10, 12); x.fill(); x.restore(); } }
  if (o.warn) { const on = (now * 1.6) % 1 < 0.7; x.fillStyle = on ? '#5a1a10' : '#2c0f0c'; x.fillRect(307, 233, 194, 76); text(x, 'WARNING', 404, 260, 18, RED, 'center', 700); text(x, o.warn, 404, 288, fit(x, o.warn, 178, 20), WHITE, 'center', 700); }
  else { text(x, 'SPEED', 318, 252, 15, DIM); text(x, `${(o.speed * 1.944).toFixed(o.speed < 5 ? 1 : 0)} kn`, 318, 288, 30, WHITE, 'left', 700); text(x, 'HEADING', 410, 252, 15, DIM); text(x, `${String(o.heading).padStart(3, '0')}°`, 410, 288, 30, WHITE, 'left', 700); }
  A.t.needsUpdate = true;
}

/* ---------- the small screens ---------- */
const box = (x, px, py, w, h, title) => { x.fillStyle = NIGHT; x.fillRect(px, py, w, h); x.fillStyle = DEEP; x.fillRect(px + 5, py + 5, w - 10, title ? 30 : 0); if (title) text(x, title, px + 14, py + 26, 18, CYAN, 'left', 700); x.strokeStyle = LINE; x.lineWidth = 2; x.strokeRect(px + 5, py + 5, w - 10, h - 10); };
const bar = (x, px, py, w, h, k, colour, n = 0) => { x.fillStyle = DEEP; x.fillRect(px, py, w, h); x.fillStyle = colour; if (!n) { x.fillRect(px, py, w * clamp(k), h); return; } for (let i = 0; i < n; i++) if (i / n < k) x.fillRect(px + (i * w) / n, py, w / n - 3, h); };
function small(o) {
  const { x } = B, h = o.helm, t = h.th, s = h.sonar;
  box(x, 0, 0, 256, 192, 'DEPTH'); text(x, `${Math.max(0, Math.round(o.depth)).toLocaleString('en')} m`, 128, 88, 50, WHITE, 'center', 700); bar(x, 16, 102, 224, 8, o.depth / o.max, CYAN); text(x, 'OXYGEN', 16, 140, 18, DIM); text(x, pct(h.oxygen), 240, 144, 32, h.oxygen < 70 ? GOLD : WHITE, 'right', 700); bar(x, 16, 158, 224, 14, h.oxygen / 100, h.oxygen < 70 ? GOLD : CYAN, 20);
  box(x, 256, 0, 256, 192, 'BATTERY'); text(x, pct(h.battery), 384, 88, 50, h.battery < 20 ? charge(h.battery) : WHITE, 'center', 700); bar(x, 272, 100, 224, 16, h.battery / 100, charge(h.battery), 16); const net = h.give - h.use; text(x, net > 0.05 && h.battery < 99.9 ? 'CHARGING' : h.saving ? 'SAVING POWER' : 'SPEED', 272, 150, 18, net > 0.05 && h.battery < 99.9 ? GREEN : h.saving ? GOLD : DIM); text(x, `${(o.speed * 1.944).toFixed(o.speed < 5 ? 1 : 0)} kn`, 496, 156, 34, WHITE, 'right', 700);
  box(x, 0, 192, 256, 192, 'NAVIGATION'); text(x, `${String(o.heading).padStart(3, '0')}°`, 16, 268, 36, WHITE, 'left', 700); text(x, ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][Math.round(o.heading / 45) % 8], 240, 268, 36, GOLD, 'right', 700); { for (let i = -6; i <= 6; i++) { const d = Math.round(o.heading / 15) * 15 + i * 15, px = 128 + (d - o.heading) * 2.4; if (px < 14 || px > 242) continue; x.fillStyle = d % 45 ? LINE : CYAN; x.fillRect(px - 1, 280, 2, d % 45 ? 9 : 16); } x.fillStyle = GOLD; x.fillRect(127, 277, 3, 22); } text(x, 'BOAT', 16, 330, 18, DIM); text(x, metres(o.home), 240, 332, 26, WHITE, 'right', 700); text(x, 'BOTTOM', 16, 364, 18, DIM); text(x, o.under === null ? '––' : metres(o.under), 240, 366, 26, o.under !== null && o.under < 8 ? GOLD : WHITE, 'right', 700);
  box(x, 256, 192, 256, 192, 'SYSTEMS'); [['HEADLIGHTS', h.lights > 0.02 ? (h.lights > 0.98 ? 'ON' : 'WARMING UP') : 'OFF', h.lights > 0.02], ['THRUSTERS', h.load > 0.03 ? pct(h.load * 100) : 'IDLE', h.load > 0.03], ['SONAR', s.on ? `${h.range} m` : 'OFF', s.on], ['HATCH', o.hatch, o.hatch === 'LOCKED'], ['DEPTH HOLD', h.hold !== null ? 'ON' : 'OFF', h.hold !== null]].forEach(([n, v, on], i) => { const y = 252 + i * 29; x.fillStyle = on ? (n === 'HATCH' ? GREEN : CYAN) : LINE; x.fillRect(270, y - 11, 9, 9); text(x, n, 286, y, 17, DIM); text(x, v, 498, y, 18, on ? WHITE : DIM, 'right', 700); });
  const small4 = (i, name, value, on, k) => { const px = i * 128; box(x, px, 384, 128, 128); text(x, name, px + 64, 412, 17, CYAN, 'center', 700); text(x, value, px + 64, 456, fit(x, value, 108, 34), on ? WHITE : DIM, 'center', 700); if (k !== undefined) bar(x, px + 14, 474, 100, 14, k, on ? CYAN : LINE, 8); };
  small4(0, 'THRUST', pct(Math.abs(t.ahead) * 100), Math.abs(t.ahead) > 0.02, Math.abs(t.ahead)); small4(1, 'LIGHTS', h.lights > 0.02 ? 'ON' : 'OFF', h.lights > 0.02, h.lights); small4(2, 'SONAR', s.on ? `${h.range} m` : 'OFF', s.on, s.on ? h.range / 300 : 0); small4(3, 'HATCH', o.hatch === 'LOCKED' ? 'LOCKED' : 'OPEN', o.hatch === 'LOCKED', o.hatch === 'LOCKED' ? 1 : 0);
  B.t.needsUpdate = true;
}

let tA = -9, tB = -9;
// calm: a slow computer, or nobody close enough to read it. ask(): gives the numbers, and is only called when a screen is drawn
export function panels(now, calm, ask) {
  if (now < tA) tA = tB = -9; const a = now - tA > (calm ? 0.5 : 0.11), b = now - tB > (calm ? 1.6 : 0.42); if (!a && !b) return; const o = ask(); o.now = now; if (b && (!a || now - tB > 1)) { tB = now; small(o); if (!calm) return; } if (a) { tA = now; main(o); } // never both in one picture
}
