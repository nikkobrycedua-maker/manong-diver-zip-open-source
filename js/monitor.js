// The big screen on the wall of the submarine: a photo and the details of every animal you have met.
import { T, clamp } from './geo.js';
import { photoOf, aboutOf, range, STATUS, photoURL } from './about.js';
import { sizeOf } from './real.js';

const W = 1280, H = 720, TX = '"Barlow Semi Condensed", Arial, sans-serif', BIG = `Bungee, ${TX}`, INK = '#eafcff', SOFT = '#8fc9d2', DIM = '#134653', HOT = '#ffd43a', ROWS = 7, LIST = 372;
const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const x = cv.getContext('2d'), tex = new T.CanvasTexture(cv); tex.flipY = false; tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 8; tex.generateMipmaps = true; tex.minFilter = T.LinearMipmapLinearFilter;
export const monitorMat = new T.MeshBasicMaterial({ map: tex, color: 0xd6d6d6 });

const pics = new Map(); let all = [], total = 0, at = 0, dirty = true, idle = 0, fresh = 0, used = false, areas = [], depth = 0, once = false;
const img = (sp) => { const p = photoOf(sp); if (!p) return null; let i = pics.get(sp.id); if (!i) { i = new Image(); i.onload = () => { dirty = true; }; photoURL(p[0]).then((u) => { i.src = u; }, () => {}); pics.set(sp.id, i); } return i.complete && i.naturalWidth ? i : null; };
const cover = (i, a, b, w, h) => { const k = Math.max(w / i.naturalWidth, h / i.naturalHeight), sw = w / k, sh = h / k; x.save(); x.beginPath(); x.roundRect(a, b, w, h, 10); x.clip(); x.drawImage(i, (i.naturalWidth - sw) / 2, (i.naturalHeight - sh) * 0.45, sw, sh, a, b, w, h); x.restore(); };
const blank = (a, b, w, h) => { x.fillStyle = DIM; x.beginPath(); x.roundRect(a, b, w, h, 10); x.fill(); };
function lines(s, a, b, w, lh, max) { const out = []; let l = ''; for (const k of s.split(' ')) { const n = l ? `${l} ${k}` : k; if (x.measureText(n).width > w && l) { out.push(l); l = k; } else l = n; } out.push(l); if (out.length > max) { out.length = max; out[max - 1] = out[max - 1].replace(/[\s,.;:]*$/, '…'); } out.forEach((q, i) => x.fillText(q, a, b + i * lh)); return b + out.length * lh; }
const fit = (s, w) => { if (x.measureText(s).width <= w) return s; while (s.length > 2 && x.measureText(`${s}…`).width > w) s = s.slice(0, -1); return `${s.trim()}…`; };

function draw() {
  dirty = false; areas = []; x.fillStyle = '#062029'; x.fillRect(0, 0, W, H); x.fillStyle = '#0b3340'; x.fillRect(0, 0, W, 66); x.textBaseline = 'middle'; x.textAlign = 'left'; x.fillStyle = INK; x.font = `30px ${BIG}`; x.fillText('Animals you have met', 28, 36); x.textAlign = 'right'; x.fillStyle = HOT; x.font = `30px ${BIG}`; x.fillText(`${all.length}/${total}`, W - 28, 36); x.fillStyle = SOFT; x.font = `600 25px ${TX}`; x.fillText(`${Math.round(depth)} m deep`, W - 190, 36); x.textAlign = 'left';
  if (!all.length) { x.textAlign = 'center'; x.fillStyle = INK; x.font = `44px ${BIG}`; x.fillText('No animals yet', W / 2, 320); x.fillStyle = SOFT; x.font = `600 30px ${TX}`; x.fillText('Drive on and look around. Every animal you meet is added here.', W / 2, 384); tex.needsUpdate = true; return; }
  at = clamp(at, 0, all.length - 1); const page = Math.floor(at / ROWS), pages = Math.ceil(all.length / ROWS);
  for (let i = 0; i < ROWS; i++) { // the list on the left, newest first
    const n = page * ROWS + i, sp = all[n]; if (!sp) break; const y = 82 + i * 82; if (n === at) { x.fillStyle = '#ffd43a'; x.beginPath(); x.roundRect(16, y, LIST, 76, 10); x.fill(); } const p = img(sp); if (p) cover(p, 24, y + 8, 88, 60); else blank(24, y + 8, 88, 60); x.fillStyle = n === at ? '#062029' : INK; x.font = `700 27px ${TX}`; x.fillText(fit(sp.name, LIST - 116), 126, y + 27); x.fillStyle = n === at ? '#3d3204' : SOFT; x.font = `600 21px ${TX}`; x.fillText(range(sp), 126, y + 54); areas.push([16, y, LIST, 78, 'go', n]);
  }
  if (pages > 1) { x.fillStyle = SOFT; x.font = `600 24px ${TX}`; x.textAlign = 'center'; x.fillText(`Page ${page + 1} of ${pages}`, 16 + LIST / 2, 688); x.fillStyle = INK; x.font = `700 40px ${TX}`; x.fillText('‹', 60, 684); x.fillText('›', LIST - 28, 684); x.textAlign = 'left'; areas.push([16, 656, 110, 64, 'page', -1], [LIST - 78, 656, 110, 64, 'page', 1]); }
  const sp = all[at], a = aboutOf(sp), X = LIST + 40, w = W - X - 28, p = img(sp); if (p) cover(p, X, 82, 500, 318); else { blank(X, 82, 500, 318); x.fillStyle = SOFT; x.font = `600 24px ${TX}`; x.textAlign = 'center'; x.fillText(photoOf(sp) ? 'Loading the photo' : 'No photo of this one', X + 250, 241); x.textAlign = 'left'; } areas.push([X, 82, 500, 318, 'open', at]);
  const cx = X + 524, cw = W - cx - 24; let y = 100; for (const [k, v] of [['Lives at', range(sp)], ['Real size', sizeOf(sp)], ['Eats', a.eats], ['Status', a.status && (STATUS[a.status] || a.status)]]) { if (!v) continue; x.fillStyle = SOFT; x.font = `600 21px ${TX}`; x.fillText(k, cx, y); x.fillStyle = INK; x.font = `600 27px ${TX}`; y = lines(v, cx, y + 29, cw, 30, 3) + 14; }
  x.fillStyle = INK; x.font = `44px ${BIG}`; let s = 44; while (x.measureText(sp.name).width > w && s > 24) { s -= 2; x.font = `${s}px ${BIG}`; } x.fillText(sp.name, X, 438); x.fillStyle = SOFT; x.font = `italic 600 26px ${TX}`; x.fillText(sp.sci, X, 478); x.fillStyle = INK; x.font = `600 30px ${TX}`; y = lines(sp.fact, X, 522, w, 36, 3); if (a.also && y < 600) { x.fillStyle = SOFT; x.font = `600 25px ${TX}`; lines(a.also, X, y + 6, w, 30, 2); }
  if (used) { x.fillStyle = SOFT; x.font = `600 22px ${TX}`; x.fillText(matchMedia('(pointer: coarse)').matches ? 'Tap an animal in the list, or tap the photo for its page' : 'Arrow keys: next animal   Enter: its page', X, 694); } else if (p) { x.fillStyle = '#5d99a3'; x.font = `600 20px ${TX}`; x.fillText(fit(`Photo: ${photoOf(sp)[1]}, ${photoOf(sp)[2]}`, w), X, 694); }
  tex.needsUpdate = true;
}
export const monitor = {
  // list: the animals you have met, newest first
  set(list, n) { const was = all[at]?.id, more = list.length > all.length; total = n; all = list; at = more && !used ? 0 : Math.max(0, all.findIndex((q) => q.id === was)); if (more) fresh = 8; dirty = true; },
  use(on) { used = on; dirty = true; idle = 0; }, move(d) { if (!all.length) return; at = (at + d + all.length) % all.length; dirty = true; }, get now() { return all[at] || null; }, get size() { return all.length; },
  // a click on the screen: u and v run from 0 to 1
  hit(u, v) { const a = u * W, b = v * H; for (const [l, t, w, h, what, n] of areas) if (a >= l && a <= l + w && b >= t && b <= t + h) { if (what === 'go') { at = n; dirty = true; return 'go'; } if (what === 'page') { at = clamp((Math.floor(at / ROWS) + n) * ROWS, 0, all.length - 1); dirty = true; return 'go'; } if (what === 'open') return 'open'; } return null; },
  // seen: can you see it now? Performance: while you drive it hangs behind you, and drawing this big picture again and again would stop the game for a moment each time
  tick(dt, d, seen = true) { fresh -= dt; if (!used && all.length > 1 && fresh < 0 && (idle += dt) > 7) { idle = 0; at = (at + 1) % all.length; dirty = true; } if (Math.abs(d - depth) > (used ? 20 : 5)) { depth = d; dirty = true; } if (dirty && (seen || !once)) { once = true; draw(); } },
};
document.fonts?.load?.('40px Bungee').then(() => { dirty = true; }).catch(() => {});
